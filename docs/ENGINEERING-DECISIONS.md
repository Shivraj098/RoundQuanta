# Engineering decisions

## Phase 1 decisions

### Vite instead of a full-stack framework

The v1 estimator is a client-side utility. Its calculations do not require a server, database, authentication, or server rendering. Vite keeps the development and deployment model small and direct.

### Domain logic remains framework-independent

Calculation and validation code will be pure TypeScript functions. React components will gather inputs and render results, but will not own formulas. This makes core logic easier to test and prevents UI refactors from changing calculation behavior.

### Deterministic calculations; AI is future scope

Version one will produce estimates with deterministic code. A future AI-assisted input mode may extract structured assumptions from natural-language descriptions, but users must review those values and the calculation engine must remain deterministic.

### No backend or database in v1

Shareable workload configurations will be represented by versioned URL parameters. This supports sharing without accounts, persistence infrastructure, or a server-side API.

### CI and CD responsibilities

GitHub Actions validates code on pull requests and pushes to `main`. Vercel Git integration provides preview deployments for pull requests and production deployment from `main`. This avoids storing deployment tokens in GitHub Actions for a static Vite application.

### Testing layers

- Vitest + React Testing Library: fast domain/component tests.
- Playwright: a small number of browser-level critical-path checks.
- Production build: catches bundling and type-check issues before deploy.

Tests should assert meaningful behavior and invariants, not implementation details or arbitrary coverage counts.
