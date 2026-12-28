# CI/CD Pipeline: u6-summary (U6)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md` in this folder, `components.md`, `functional-spec.md` and `contract-summary.md`. Answers Q1 and Q2 are in `infrastructure-design-questions.md`. The team has no build or release automation for now: the local `check` and `check:credentials` scripts stand in for a pipeline. No pipeline file is created and no new script is added.

## Local Checks Before a Pull Request

| Order | Script | What it checks | Gate |
|-------|--------|----------------|------|
| 1 | `check` | `lint`, `format:check`, `typecheck` and `test:coverage`, stopping at the first failure | All pass; 80% line coverage on the whole suite |
| 2 | `check:credentials` | The credential search for passwords and keys | Finds none and exits 0 |

## What Changes in the Checks for U6

| Item | Design |
|------|--------|
| Test setup | The shared Jest setup keeps the network closed. Gateway answers come from fixtures. |
| Fixtures | Agent record, production (`mobile_mktg_store`) and edit answers, an agent with 344 notes, an agent with no near-by agents, and a malformed body. Invented data only. |
| Edit guard tests | Development, test and release build kinds with a real user, the test account (any letter case, with spaces), no signed-in user, a missing setting (in development and in release) and an empty or whitespace-only setting in release: all refused except release with a real user, where the edit reaches the fake gateway with only the changed fields. |
| Guard-bypass check | Two checks, both run by `check`: an ESLint `no-restricted-imports` rule that stops files under `src/presentation` from importing the gateway module, and a Jest test that signs in as the test account on a release build kind and shows a Summary save step reaches the fake gateway zero times. `agentUpdate` form building stays inside the C5 data source. |
| Hand measurements | The NFR7 timings, written in the Build and Test results. |
| Hand check | One Android tablet emulator before the checkpoint. No edit is tried (project rule). |

## Merge Flow

As the project rules say: a short-lived branch, a pull request into `develop` reviewed by the other developer, and a squashed merge. For a Unit on a claim branch the pull request is for review only and the Unit lands through AI-DLC. A change to the C5 data source, the config module or the gateway guard needs both developers' review.

## Build Stages and Deployment

| Item | Design |
|------|--------|
| Build | A developer's machine, development and release as in U1 |
| Distribution | By hand to the test tablets |
| Rollback | Install the previous build. `elevatedNotes` stays readable by a later build. |
| Promotion | None |

## Secrets in Builds

`TEST_ACCOUNT_USERNAME` comes from the settings file of each build kind (`.env.development` or `.env.release`), both kept out of git (Q1 A). The person asked for the release build to use the `.env.development` value, so the same username is copied into `.env.release`. It is a username, not a secret, but it is never hard-coded and never logged. No new password or key is added.

## Pipeline to Add Later

When distribution is planned, a hosted pipeline runs `check` and `check:credentials` on each pull request and builds both platforms, with `TEST_ACCOUNT_USERNAME` from the pipeline's settings.

## Assumptions & Open Questions

- No release checklist entry is added for the edit path (Q2 B). Accepted risk: a release build with no username in `.env.release` loses all editing; the developer who makes the release build owns that check. [accepted risk]
