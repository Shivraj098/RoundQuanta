# Architecture

## 1. System overview

RoundQuanta is a client-side single-page application. Its central architectural boundary separates the deterministic workload model from form state, presentation, and browser integration.

The architecture is intentionally small: the current product does not need server-side calculation, an application API, a database, or user identity. Inputs are evaluated locally, and a shareable workload is represented by a versioned URL payload.

```mermaid
flowchart TD
    User[User] --> UI[React application]
    UI --> Orchestrator[WorkloadEstimator]
    Orchestrator --> Form[Workload form adapter]
    Orchestrator --> Domain[Estimator domain]
    Orchestrator --> Sharing[Workload URL adapter]
    Orchestrator --> Summary[Estimate summary adapter]
    Form --> Validation[Input parsing and validation]
    Validation --> Domain
    Domain --> Metrics[Workload metrics]
    Domain --> Cache[Cache impact calculation]
    Domain --> Scale[Scale comparison]
    Metrics --> Results[Results presentation]
    Cache --> Results
    Scale --> Results
    Metrics --> Summary
    Cache --> Summary
    Scale --> Summary
    Sharing --> URL[Browser URL]
    URL --> Sharing
    Summary --> Clipboard[Clipboard or selectable summary fallback]
    Results --> User
    Clipboard --> User
```

## 2. Architectural principles

### Domain logic is framework-independent

The estimator domain consists of TypeScript types and pure calculation, validation, and conversion functions. It has no dependency on React, the DOM, `window`, or browser storage. The UI can change without becoming the owner of business rules.

### Inputs are validated at boundaries

Form values and URL payloads are untrusted until parsed and validated. The form adapter preserves editable strings; the domain validator accepts runtime values, checks their ranges, and returns a normalized input. Calculations reject invalid or non-finite derived results.

### Derived state is not duplicated

The form owns user-editable values. Results, cache impact, scale comparisons, and share URLs are derived from those values. The feature container memoizes these evaluations rather than maintaining separate mutable copies of calculated metrics.

### Assumptions remain visible

Peak multiplier, cache hit rate, read/write mix, and stored bytes per write are explicit workload assumptions. Presentation components explain the assumptions and the boundaries of each estimate.

### Browser integration stays at the edge

URL parsing, URL creation, and clipboard access are confined to the feature-level sharing and UI modules. The calculation domain remains deterministic and usable without browser APIs.

## 3. Runtime components

| Component                       | Responsibility                                                                                                                                                | Primary location                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Application entry               | Mounts the estimator as the product experience.                                                                                                               | `src/app/App.tsx`, `src/main.tsx`                                  |
| Feature orchestrator            | Owns editable form state, selected scale factor, derived evaluations, and composition of the UI.                                                              | `src/features/estimator/WorkloadEstimator.tsx`                     |
| Form adapter                    | Converts string-backed form values into normalized domain inputs, maps validation errors to fields, and evaluates the workload.                               | `src/features/estimator/model/workload-form.ts`                    |
| Form UI                         | Collects assumptions, preserves field-level editing, and displays validation feedback.                                                                        | `src/features/estimator/components/WorkloadForm.tsx`               |
| Results UI                      | Presents traffic, bandwidth, storage, formulas, and assumptions.                                                                                              | `src/features/estimator/components/ResultsPanel.tsx`               |
| Cache UI                        | Compares total origin traffic with and without the assumed read-through cache and presents cache-served reads without claiming cache performance or capacity. | `src/features/estimator/components/CacheImpactPanel.tsx`           |
| Scale UI                        | Presents baseline and scaled metrics for supported audience-growth factors.                                                                                   | `src/features/estimator/components/ScaleScenarioPanel.tsx`         |
| Sharing UI                      | Displays the generated URL and provides clipboard copy with a manual-copy fallback; also exposes the estimate-summary action.                                 | `src/features/estimator/components/ShareWorkloadControl.tsx`       |
| Summary generation              | Builds a readable, deterministic text summary from validated inputs and the same metrics used by the UI.                                                      | `src/features/estimator/sharing/workload-summary.ts`               |
| Learning pathway                | Presents the contextual link to the SystemRound estimation lesson while retaining independent-product positioning.                                            | `src/features/estimator/components/SystemRoundLearningCard.tsx`    |
| URL serialization               | Validates, serializes, and restores a versioned workload envelope.                                                                                            | `src/features/estimator/sharing/workload-share.ts`                 |
| Formatting                      | Formats numeric outputs and decimal byte/bit-rate values for display.                                                                                         | `src/features/estimator/presentation/formatters.ts`                |
| Domain contracts and validation | Defines workload/result contracts and runtime validation.                                                                                                     | `src/domain/estimator/types.ts`, `validation.ts`                   |
| Domain calculations             | Computes throughput, bandwidth, storage, cache impact, and scale comparisons.                                                                                 | `src/domain/estimator/calculations.ts`, `cache.ts`, `scenarios.ts` |
| Unit conversions and defaults   | Defines time constants, decimal unit constants, supported scale factors, and example assumptions.                                                             | `src/domain/estimator/constants.ts`, `units.ts`                    |

## 4. Dependency direction

The intended dependency direction is:

```text
React application and feature components
                |
                v
       Feature-level adapters
       - form model
       - URL serialization
       - output formatting
                |
                v
        Estimator domain
       - types and validation
       - calculations
       - cache and scale analysis
       - unit conversions
```

The domain must not import from `src/features`, `src/app`, React, or browser globals. Feature adapters may depend on the domain. Presentation components receive calculated values through props; they do not reimplement estimator formulas. `WorkloadMetrics` includes the normalized `readRequestFraction` and `writeRequestFraction` used by the calculation engine, so the read/write visualization renders the same distribution as the traffic and storage calculations.

## 5. Workload evaluation flow

1. `WorkloadEstimator` initializes the form from the built-in example or from a valid share payload in the current query string.
2. `WorkloadForm` emits field changes. Values remain strings in React state so empty fields, partial values, and user-entered text are not coerced prematurely.
3. `evaluateWorkloadForm` parses numeric fields and the read/write ratio, applies unit multipliers, and constructs a candidate domain input.
4. `validateWorkloadInput` checks required fields, ranges, optional defaults, and the normalized domain contract.
5. If validation fails, the adapter maps errors to the relevant form fields and no result panel is presented as current.
6. If validation succeeds, `calculateWorkload` derives traffic, bandwidth, and annual logical storage. `calculateCacheImpact` derives cache-served reads and origin request traffic.
7. `calculateScaleComparison` derives the selected growth scenario from the same normalized baseline input. It changes DAU only.
8. Presentation components format the derived numbers and display the assumptions and limitations.

All calculations are synchronous and deterministic for a given normalized input.

## 6. Sharing and restoration flow

The sharing module uses the `rq` query parameter and a versioned JSON envelope. Version 1 contains the form values and selected scale factor.

When generating a link, the module:

- evaluates the current form and refuses to share invalid or incomplete values;
- verifies that the selected growth factor is supported;
- serializes only the declared form fields and scale factor;
- enforces payload and URL length limits;
- accepts only HTTP or HTTPS URLs and rejects URLs containing username/password credentials;
- removes existing query parameters and fragments before adding the `rq` payload, so unrelated URL state is not copied into the share link.

When restoring a link, the module:

- bounds the query, payload, and individual form-value lengths;
- requires exactly one `rq` parameter;
- parses the JSON as untrusted data;
- checks the payload version, exact envelope keys, exact form keys, allowed unit values, and allowed scale factors;
- sends the restored form values through the same form/domain evaluation path used for manual input.

A valid link restores the workload assumptions and selected scale factor. An absent payload uses the example workload. A malformed, unsupported, or invalid payload also falls back to the example workload and surfaces an explanatory notice.

The payload is not encrypted or signed. Anyone who receives the URL can inspect and load its assumptions. See [Security and Data Handling](SECURITY-AND-DATA-HANDLING.md).

## 7. Estimate summary and public metadata

`createWorkloadSummary` receives the normalized workload input, the calculated workload metrics, cache impact, and an optional scale comparison and share URL. It formats those supplied values into a plain-text document. It does not repeat workload, cache, or scaling calculations. The sharing control copies the text through the Clipboard API and reveals a selectable text area if clipboard access is denied. Summary generation remains local; no summary is sent to a service.

The static document head declares the product title, description, Open Graph type and description, and X/Twitter card metadata. A branded social preview image is stored in `public/roundquanta-social-card.png`. The current image URL references the public repository asset because a production domain has not yet been established. Before launch, update the canonical URL and image URL to the deployed origin.

`SystemRoundLearningCard` provides a contextual next step to the estimation lesson after the main workload workflow. It does not gate the estimator or imply that RoundQuanta is an official SystemRound product.

## 8. State ownership

| State                         | Owner                       | Treatment                                                                                                                              |
| ----------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Editable workload fields      | `WorkloadEstimator`         | React state; values are strings or enumerated form choices.                                                                            |
| Selected scale factor         | `WorkloadEstimator`         | React state constrained to 2, 5, or 10.                                                                                                |
| Validation result and metrics | Form adapter / domain       | Derived from current form values; not separately persisted.                                                                            |
| Cache impact                  | Domain cache calculation    | Includes cache-served reads, origin reads, total origin rates with and without cache, and the resulting traffic-reduction percentages. |
| Scale comparison              | Domain scenario calculation | Derived from normalized input and selected factor.                                                                                     |
| Share URL                     | Sharing adapter             | Derived from the current valid form state and scale factor.                                                                            |
| Clipboard status              | Share control               | Short-lived UI feedback only.                                                                                                          |

The application does not currently persist user workloads to local storage, a database, or a server-side account.

## 9. Quality strategy

The test suite is organized by responsibility:

- **Domain tests:** validation boundaries, unit conversions, arithmetic, cache calculations, scale invariants, and public exports.
- **Feature-model tests:** conversion from form state, parsing, field-level error mapping, and invalid-input behavior.
- **Component tests:** accessible form interaction, result rendering, cache/scenario panels, and share controls.
- **Browser tests:** critical product flows in desktop Chromium and a mobile Chromium viewport.
- **Static checks and build:** Prettier, ESLint, TypeScript project checks, coverage thresholds, and Vite production build.

The corresponding configuration is in `vitest.config.ts`, `playwright.config.ts`, and `.github/workflows/ci.yml`.

## 10. Deployment topology

The application is built as static assets by Vite and is configured for Vercel with `dist` as the output directory. The browser downloads the static application and performs workload evaluation locally. No application server or persistent data service is required by the current runtime architecture.

GitHub Actions runs quality checks and browser smoke tests on pull requests and pushes to `main`. Vercel deployment is configured separately through the Vercel project and its Git integration.

## 11. Extension boundaries

Future capabilities should preserve the existing boundaries:

- New workload models belong in the domain layer with explicit input/result contracts and invariant tests.
- New controls belong in the form adapter and UI; they should not embed formulas in components.
- Changes to the share payload must be treated as a serialization-contract change. Introduce a new version and an explicit migration or rejection policy rather than silently reinterpreting old links.
- Any future API, persistence, identity, or telemetry layer should be introduced only with a clear product requirement and a documented data/security model. The present estimator does not depend on those services.
