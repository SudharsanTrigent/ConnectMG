# CI/CD Pipeline: u1-app-skeleton (U1)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md` in this folder, the component catalogue `components.md`, the functional-spec (`functional-spec.md`) and `contract-summary.md`. Answer Q2 (A) in `infrastructure-design-questions.md`. The team has no build or release automation for now (team practices): this design describes the local checks that stand in for a pipeline and the shape of a pipeline to add later. No pipeline file is created now.

## Local Checks Before a Pull Request

Each developer runs these npm scripts before opening a pull request. The pull request description notes the result and the reviewer confirms.

| Order | Script | What it checks | Gate |
|-------|--------|----------------|------|
| 1 | `lint` | ESLint using the existing setup | Must pass (NFR4.2) |
| 2 | `format:check` | Prettier using the existing setup | Must pass (NFR4.2) |
| 3 | `typecheck` | Strict TypeScript, no emit | Must pass (NFR4.1, NFR4.2) |
| 4 | `test:coverage` | Jest with mock server responses only and the network disabled; coverage report | All tests pass and line coverage is at least 80% (NFR3.1) |
| 5 | credential search | Search of code, fixtures and documents for the credential values | Finds none (NFR1.7) |

Script names are set when the Unit is built; the existing ones in `package.json` are reused where they exist.

## Merge Flow

| Step | Rule | Source |
|------|------|--------|
| Branch | Short-lived branch from `main` | team practices |
| Pull request | The other developer reviews | team practices |
| Merge | Squashed into `main` as one commit | team practices |

## Build Stages

| Stage | Development | Release |
|-------|-------------|---------|
| Settings | `.env` for development | `.env` for release |
| Build | Developer's machine | Developer's machine |
| Write guard | Reads and the three check-in family calls reach the server; others blocked and mocked | All calls allowed |
| Measurement | Not measured | Start time measured on one Android tablet and one iPad (NFR7.1) |

## Deployment Strategy and Rollback

| Item | Design |
|------|--------|
| Distribution | By hand to the test tablets until field testing and distribution are planned |
| Strategy | Not applicable: no staged rollout exists |
| Rollback | Install the previous build |
| Environment promotion | None |

## Secrets in Builds

| Item | Design |
|------|--------|
| Where settings live | `.env` per build kind, listed in `.gitignore`, handed over by the project owner |
| In git | Only `.env.example` with empty values |
| In a future pipeline | Settings come from the pipeline's secret store, never from the repository |
| Accepted risk | Values compiled into a release build can be extracted (security-design, accepted risk, owner: project owner) |

## Pipeline to Add Later

When distribution is planned, a hosted pipeline runs the same five checks on every pull request, builds the release for both platforms and publishes it to testers. It reuses the scripts above, so nothing here is redone.

## Assumptions & Open Questions

- A pre-commit hook was not chosen (Q2 B). It can be added without changing the scripts. [assumption]
