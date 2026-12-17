# RoundQuanta

**System Design Workload Estimator**

RoundQuanta is an independent companion utility for engineers preparing for system design interviews. It is being built to turn workload assumptions into understandable estimates and to explain the reasoning behind those numbers.

> RoundQuanta is not an official SystemRound product. It links to relevant SystemRound learning resources as a next step for users.

## Current status

The repository is in **Phase 1 — Engineering Foundation**. The application shell, tooling, test infrastructure, CI workflow, and Vercel build configuration are included. The GitHub and Vercel connections must still be created by the repository owner. The estimation engine and user-facing estimator are intentionally scheduled for later phases.

## Technology

- React 19 + TypeScript
- Vite 8
- Tailwind CSS 4
- Vitest + React Testing Library
- Playwright for browser smoke tests
- ESLint + Prettier
- GitHub Actions for continuous integration
- Vercel Git integration for preview and production deployments

The project requires Node.js `>=22.12.0` and npm `>=10.8.0`.

## Getting started

```bash
npm install
npm run dev
```

The first `npm install` generates `package-lock.json`; commit that lockfile before pushing so GitHub Actions can use `npm ci`. After the lockfile has been committed, prefer `npm ci` for clean, reproducible installs. Open the local URL printed by Vite (normally `http://localhost:5173`).

## Quality commands

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:coverage
npm run build
```

Run the browser smoke tests after installing the Playwright Chromium browser:

```bash
npx playwright install chromium
npm run test:e2e
```

## Architecture direction

The application is intentionally client-side and divided into three responsibilities:

1. **Presentation:** React components for inputs, results, explanations, scale scenarios, and sharing.
2. **Domain:** Pure TypeScript functions for validation, normalization, workload calculations, and unit conversions.
3. **Browser integration:** Versioned URL serialization, clipboard/share behavior, and outbound learning links.

The calculation domain must not depend on React or browser APIs. No backend or database is required for the version-one product scope.

## Planned estimator scope

- Required inputs: daily active users, requests per user per day, average payload size per request, and read-to-write ratio.
- Required outputs: average requests per second, peak load, annual storage growth, and bandwidth.
- Enhancements: read/write traffic breakdown, configurable peak multiplier, separate stored bytes per write, optional cache impact, transparent formulas and assumptions, shareable workloads, example workloads, and 2x/5x/10x scale comparisons.
- SystemRound learning links are contextual and must not imply official affiliation.
- AI-assisted natural-language workload extraction is a documented future enhancement only. Deterministic code remains responsible for calculations.

## CI and deployment

GitHub Actions runs formatting, linting, type checking, unit/component tests with coverage, a production build, and Playwright browser smoke tests on pull requests to `main` and pushes to `main`.

Continuous deployment is handled through Vercel's Git integration:

- Pull requests receive preview deployments.
- Merges to `main` trigger production deployments.
- Configure the Vercel project with the repository root as the project directory, `npm ci` as the install command, `npm run build` as the build command, and `dist` as the output directory.
- Set `main` as the production branch.
- Configure GitHub branch protection/rulesets to require the `Quality checks` and `Browser smoke tests` checks before merging.

No application secrets are required for the current client-side scope. Do not commit `.env` files, access tokens, or deployment credentials.

## Repository conventions

Use short-lived feature branches and conventional commit messages:

- `feat:` user-facing capability
- `fix:` bug fix
- `test:` test coverage or test infrastructure
- `refactor:` internal restructuring without behavior change
- `docs:` documentation
- `ci:` CI/CD or repository automation
- `chore:` maintenance and setup

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the workflow and validation expectations.
