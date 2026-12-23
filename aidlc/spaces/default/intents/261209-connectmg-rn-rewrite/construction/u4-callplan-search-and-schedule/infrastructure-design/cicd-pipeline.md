# CI/CD Pipeline: u4-callplan-search-and-schedule (U4)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md` in this folder, `components.md`, `functional-spec.md` and `contract-summary.md`. Answers Q1 and Q2 are in `infrastructure-design-questions.md`. The team has no build or release automation for now: the local `check` and `check:credentials` scripts from U2 stand in for a pipeline. No pipeline file is created.

## Local Checks Before a Pull Request

| Order | Script | What it checks | Gate |
|-------|--------|----------------|------|
| 1 | `build:map` | Generates `src/presentation/assets/map/map.html.ts` from `map.html` | Run after any change to `map.html` |
| 2 | `check` | `lint`, `format:check`, `typecheck`, `check:map` and `test:coverage`, stopping at the first failure | All pass; 80% line coverage on the whole suite (NFR3.1, NFR4.1, NFR4.2) |
| 3 | `check:credentials` | The credential search, now also looking for the value of `GOOGLE_MAPS_KEY` from the real `.env` files | Finds none and exits 0 (NFR1.4, NFR1.12) |

`check:map` is a new script added to `check`. It fails when `map.html.ts` does not match a fresh generation from `map.html`, when the page holds a `console.` call, a data placeholder (`_PLACEHOLDER`), `innerHTML` with data, or `eval`, or when a key-like value appears in the file (NFR1.6, NFR1.8, NFR1.15).

## What Changes in the Checks for U4

| Item | Design |
|------|--------|
| Test setup | The shared Jest setup keeps the network closed. `react-native-webview` is replaced by a test double that records the messages sent to it and can send `mapReady`. Google Geocoding is replaced by fixtures. |
| Fixtures | getCallPlan (R3) week and range answers, empty plan `[]`, location search (R5) with up to 200 invented agents including ones with no coordinates and markup-like names, geocoding `OK`, `ZERO_RESULTS` and `REQUEST_DENIED`. Invented data only. |
| Guard paths | A development-mode guard double returns `blockedByGuard` for updateVisits; a release-mode double returns success, failure and timeout. |
| Native setup | `pod install` on macOS for `react-native-webview`, checked by hand on one Android tablet and one iPad before the checkpoint. Not part of `check`. |
| Hand measurements | 3 s search, 2 s map and 0.5 s change measured on a release build and written in the Build and Test results. |

## Merge Flow

Unchanged from U1: a short-lived branch from `main`, a pull request reviewed by the other developer, and a squashed merge. A change to a contract (C7, C8, or U2's GoalsCard prop) needs both developers' review, and `contract-summary.md` is updated in the same pull request.

## Build Stages and Deployment

| Item | Design |
|------|--------|
| Build | A developer's machine, development and release as in U1; `build:map` runs before a build |
| Distribution | By hand to the test tablets |
| Rollback | Install the previous build |
| Promotion | None |

## Secrets in Builds

`GOOGLE_MAPS_KEY` lives only in the `.env` files of each build kind, kept out of git; `.env.example` holds the name with an empty value. The key is never in `map.html`, `map.html.ts`, a fixture, a test or a log. A build without it runs and shows "Map is not available" (Q1 A).

## Pipeline to Add Later

When distribution is planned, a hosted pipeline runs `build:map`, `check` and `check:credentials` on each pull request and builds both platforms, with `GOOGLE_MAPS_KEY` from the pipeline's secret store.

## Assumptions & Open Questions

- The `pod install` step needs a Mac. [assumption]
