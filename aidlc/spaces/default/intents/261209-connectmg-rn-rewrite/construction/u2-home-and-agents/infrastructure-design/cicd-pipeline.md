# CI/CD Pipeline: u2-home-and-agents (U2)
Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md` in this folder, the component catalogue `components.md`, the functional-spec (`functional-spec.md`) and `contract-summary.md`. Answer Q3 (A) in `infrastructure-design-questions.md`. The team has no build or release automation for now (team practices): this design names the local checks that stand in for a pipeline. No pipeline file is created now. U1's design for the merge flow, build stages, distribution and secrets still holds and is not repeated.
## Local Checks Before a Pull Request
Each developer runs these npm scripts before opening a pull request. The pull request description notes both results and the reviewer confirms.
| Order | Script | What it checks | Gate |
|-------|--------|----------------|------|
| 1 | `check` | Runs, in order: `lint`, `format:check`, `typecheck` and `test:coverage` | All must pass (NFR3.1, NFR4.1, NFR4.2) |
| 2 | `check:credentials` | Runs `node scripts/credential-search.js` against the real `.env` files | Finds none and exits 0 (NFR1.11) |
`check` is a new script in `package.json` that calls the four existing scripts one after the other and stops at the first failure. `check:credentials` is a new script that calls the credential search script. Both are added in Code Generation. The coverage floor is 80% line coverage on the whole suite, as in U1.
## What Changes in the Checks for U2
| Item | Design |
|------|--------|
| Test setup | The shared Jest setup keeps the network closed. The location library and the permission API are replaced by a mock in the setup, so no test needs a device or a position. |
| Fixtures | Mock answers for R4 to R8 are added to the shared fixtures folder, with invented data only (NFR1.11). |
| Native setup | `pod install` on macOS and the manifest and `Info.plist` changes are done once and checked by hand on one Android tablet and one iPad before the checkpoint approval (Q1 A). They are not part of `check`. |
| Hand measurements | The 5 second, 400 ms and 1 second targets are measured by hand on a release build and written in the Build and Test results (Q2 A). |
| Pre-merge credential search | Required before each merge; it needs the real `.env` files on the developer's machine. |
## Merge Flow
A Unit claim branch from `develop` (the project's integration branch), a pull request into `develop` that the other developer reviews but never merges on GitHub, and the landing through AI-DLC's pin, gate and land steps, which merge the reviewed commit into `develop`. A change to a contract (C1, C2, C4, C5 or C6) needs both developers' review in the pull request, and `contract-summary.md` is updated in the same pull request.
## Build Stages and Deployment
| Item | Design |
|------|--------|
| Build | A developer's machine, development and release as in U1 |
| Distribution | By hand to the test tablets, as in U1 |
| Rollback | Install the previous build |
| Promotion | None |
## Secrets in Builds
Unchanged: `.env` files per build kind are kept out of git; only `.env.example` is committed. U2 adds no secret. The search text and the position are never put in a build setting or a fixture.
## Pipeline to Add Later
When distribution is planned, a hosted pipeline runs `check` and `check:credentials` on each pull request and builds both platforms. U2's scripts are reused as they are.
## Assumptions & Open Questions
- A pre-commit hook was not chosen. It can be added without changing the scripts. [assumption]
- The `pod install` step needs a Mac, so a Windows developer cannot complete the iOS part of the native check. [assumption]
- The project does not build for iOS yet: the iOS project uses Swift Package Manager, which cannot build four of the app's native libraries. Until the iOS build is set up in its own change, the native hand check runs on the Android tablet emulator only. [assumption]
