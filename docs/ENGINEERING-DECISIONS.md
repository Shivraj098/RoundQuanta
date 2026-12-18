# Engineering Decisions

This document records the main technical decisions that shape RoundQuanta. It describes the current product architecture and the reasons for its constraints; it is not a change log.

## 1. Client-side application with static delivery

**Decision:** Keep workload evaluation in the browser and deliver the application as static assets.

**Context:** The current product evaluates user-supplied assumptions with deterministic arithmetic. It does not need account management, server-side computation, collaboration, or persistent storage to provide its core value.

**Consequences:** The runtime has a small operational footprint and does not require an application API or database. Workloads remain in browser state unless a user shares a URL. Future requirements for persistence, identity, collaboration, or centralized telemetry would require a deliberate architecture and data-handling review rather than an incidental backend addition.

## 2. Pure TypeScript calculation domain

**Decision:** Keep workload types, validation, unit conversion, and calculation functions independent of React and browser APIs.

**Context:** Calculation correctness is more important than UI implementation details. A formula embedded in a component is harder to test in isolation and easier to duplicate inconsistently.

**Consequences:** Domain operations accept explicit inputs and return explicit results. They can be tested without rendering the application. UI components display domain outputs and do not recalculate domain formulas.

## 3. Strict form adapter and string-backed input state

**Decision:** Store editable form values as strings and convert them only at the form-model boundary. Validate the result before calculation.

**Context:** Browser inputs are often temporarily empty or partially edited. Eager numeric coercion can turn an empty string into zero or create `NaN`, hiding the difference between an incomplete value and a valid zero.

**Consequences:** Users can edit naturally without the application silently inventing values. Invalid fields are identified and current results are paused. The domain contract remains numeric and normalized.

## 4. Decimal units throughout the estimator

**Decision:** Use decimal SI units for byte sizes and network rates (1 KB = 1,000 bytes; 1 Mbps = 1,000,000 bits/s).

**Context:** The estimator is modelling data transfer and storage quantities, and the presentation layer should use one consistent unit convention.

**Consequences:** Unit conversions are explicit and consistent across payloads, storage, and bandwidth. Values should not be compared directly with reports that use binary KiB/MiB/GiB unless converted to the same unit system.

## 5. Separate transferred bytes from stored bytes per write

**Decision:** Model average transferred payload bytes per request separately from logical bytes added by each write. When no override is supplied, stored bytes per write inherit the transferred payload size.

**Context:** Request payload size and persisted record size are related in some systems but are not necessarily equal. Treating them as one quantity makes storage estimates misleading for APIs that accept small commands but persist larger records, or transfer large representations while storing compact state.

**Consequences:** Bandwidth uses transferred bytes per request. Annual storage uses stored bytes per write. The user must supply a separate storage assumption when the inherited value is not representative.

## 6. Peak load is an explicit multiplier

**Decision:** Calculate peak throughput by multiplying the 24-hour average rate by a user-configurable factor with a minimum of 1.

**Context:** A generic workload estimator cannot infer an application's temporal traffic distribution from DAU and daily request frequency alone.

**Consequences:** The factor makes the peak assumption visible and adjustable. It is not presented as a measured percentile or a traffic forecast. Production planning should use observed peak-to-average ratios or an explicitly justified scenario.

## 7. Cache analysis estimates request offload, not cache performance

**Decision:** Apply the assumed hit rate to eligible reads; route misses and all writes to the origin; leave client-facing bandwidth unchanged.

**Context:** A hit-rate assumption is sufficient for a first-order request-offload calculation, but it does not describe memory capacity, latency, consistency, eviction, or the cache's own network path.

**Consequences:** The product reports cache-served reads, origin reads, and total origin request traffic. It does not claim to predict cache sizing or performance. Cached responses still travel to the client, so they remain part of client-facing bandwidth.

## 8. Growth scenarios change DAU only

**Decision:** Support fixed factors of 2×, 5×, and 10× and hold all other assumptions constant.

**Context:** A useful comparison needs to isolate the effect of audience growth instead of silently changing request behavior, payload size, or cache assumptions at the same time.

**Consequences:** The output is a controlled workload comparison. Proportional changes in the model must not be interpreted as proof that infrastructure capacity, cost, or operational complexity will scale linearly.

## 9. Shareable workloads use a versioned URL envelope

**Decision:** Serialize valid form assumptions and the selected scale factor into a versioned `rq` query parameter.

**Context:** Users need to reproduce and discuss scenarios without accounts or server-side persistence.

**Consequences:** Links are portable and self-contained, but the contents are visible to anyone who receives the URL. The parser enforces length limits, exact field sets, supported enumerations, a known payload version, and the same workload validation used for manual input. Incompatible future payload changes require an explicit versioning policy.

## 10. Deterministic calculations are the source of truth

**Decision:** Keep displayed estimates derived from deterministic domain functions. Natural-language interpretation or other assisted input modes, if introduced later, must produce reviewable assumptions rather than replace the calculation engine.

**Context:** Users need to understand why an estimate has a particular value and to reproduce it with the same inputs.

**Consequences:** Every result remains traceable to explicit assumptions and formulas. Any future input-assistance feature must preserve validation and user review before calculation.

## 11. Plain-text estimate summaries and static social metadata

**Decision:** Provide an explicit copy-summary action derived from the current validated evaluation, and use a static branded social preview for the product page.

**Context:** A URL is useful for restoring the form, but it is not always convenient to inspect or paste into a design discussion. A readable summary lets an engineer communicate both the assumptions and the derived results. A static preview improves how the product is presented when its page is shared.

**Consequences:** The summary formatter consumes the same domain outputs used by the interface and does not maintain a second formula implementation. Clipboard access is opt-in and local; a selectable fallback is provided. Social metadata uses generic product information and example metrics only. The production canonical URL and preview image should move to the deployed origin when the public domain is known.

## 12. Layered automated verification

**Decision:** Use domain tests, form-model tests, component tests, browser smoke tests, type checking, linting, formatting checks, coverage thresholds, and production builds.

**Context:** Each layer detects a different class of regression. Pure-function tests verify arithmetic and invariants; component tests verify accessible interactions; browser tests exercise critical paths in a real browser.

**Consequences:** Changes should include tests at the level where behavior is introduced. Coverage is a quality signal, not a substitute for meaningful assertions or boundary-case analysis.
