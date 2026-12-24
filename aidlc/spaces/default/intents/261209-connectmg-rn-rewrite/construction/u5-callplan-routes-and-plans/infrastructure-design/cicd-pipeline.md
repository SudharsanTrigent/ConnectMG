# CI/CD Pipeline: u5-callplan-routes-and-plans (U5)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md` in this folder, `components.md`, `functional-spec.md` and `contract-summary.md`. Answer Q1 is in `infrastructure-design-questions.md`. The team has no build or release automation for now: the local `build:map`, `check` and `check:credentials` scripts from U2 and U4 stand in for a pipeline. No pipeline file is created and no new script is added.

## Local Checks Before a Pull Request

| Order | Script | What it checks | Gate |
|-------|--------|----------------|------|
| 1 | `build:map` | Generates `map.html.ts` from `map.html` after the route-mode change | Run after any change to `map.html` |
| 2 | `check` | `lint`, `format:check`, `typecheck`, `check:map` and `test:coverage`, stopping at the first failure | All pass; 80% line coverage on the whole suite (NFR3.1, NFR4.2) |
| 3 | `check:credentials` | The credential search, including the value of `GOOGLE_MAPS_KEY` | Finds none and exits 0 (NFR1.6, NFR1.17) |

`check:map` (from U4) also covers the route-mode code in the page: no `console.` call with data, no `innerHTML` with data, no `eval`, no key-like value (NFR1.11).

## What Changes in the Checks for U5

| Item | Design |
|------|--------|
| Test setup | The shared Jest setup keeps the network closed. `fetch` for Google Directions is replaced by fixtures. U4's WebView test double records the five route-mode messages and can send `pinTapped`. |
| Fixtures | Directions answers: `OK` with a known encoded line and `waypoint_order`; `OK` with a wrong-length or repeated `waypoint_order`; `OK` with missing leg totals; `ZERO_RESULTS`; `REQUEST_DENIED`; `OVER_QUERY_LIMIT`; a malformed body; a never-answering mock for the 20 s timeout. getCallPlan (R3) weeks for Work, a week with visits for the Create check, and an empty week. Invented data only. |
| Guard paths | A development-mode guard double returns `blockedByGuard` for createCallPlan; a release-mode double returns success, a `server` failure and a timeout. |
| Route logic tests | The NFR3.2 list: one, two and three or more agents; origin inside and outside 100 km; agents without a valid position; the 23-waypoint limit with and without an origin; status errors; timeout; missing key; bad `waypoint_order`. |
| Sign-out test | U1's sign-out keeps a `callPlanTicks:` key and removes U4's planning keys (NFR1.13). |
| Hand measurements | Monday route 5 s, week 20 s, tick and selection 0.5 s, measured on a release build and written in the Build and Test results. |
| Hand checks | On one Android tablet and one iPad before the checkpoint, with the Directions API turned on (Q1 A). |

## Merge Flow

As the project rules say: a short-lived branch from `develop`, a pull request into `develop` reviewed by the other developer, and a squashed merge. A change to a contract or to another Unit's code (U4's map bridge, page and data source; U1's sign-out) needs both developers' review, and `contract-summary.md` is updated in the same pull request.

## Build Stages and Deployment

| Item | Design |
|------|--------|
| Build | A developer's machine, development and release as in U1; `build:map` runs before a build |
| Distribution | By hand to the test tablets |
| Rollback | Install the previous build. Ticks stored by this build stay readable by a later build, since the key format is fixed. |
| Promotion | None |

## Secrets in Builds

The Directions call uses `GOOGLE_MAPS_KEY` from the `.env` files of each build kind, kept out of git (Q1 A). No new secret is added. The key is never in `map.html`, `map.html.ts`, a fixture, a test or a log. A build without it runs: routes fail with the missing-setting message, and Create and Update still work in the rep's order.

## Pipeline to Add Later

When distribution is planned, a hosted pipeline runs `build:map`, `check` and `check:credentials` on each pull request into `develop` and builds both platforms, with `GOOGLE_MAPS_KEY` from the pipeline's secret store.

## Assumptions & Open Questions

- The Directions API is turned on before the first test build (Q1 A). [assumption]
