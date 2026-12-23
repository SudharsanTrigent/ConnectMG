# CI/CD Pipeline: u3-prospects (U3)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md` in this folder, `components.md`, `functional-spec.md` and `contract-summary.md`. The answer to Q1 is in `infrastructure-design-questions.md`. The team has no build or release automation for now (`team.md` Deployment): the local `check` and `check:credentials` scripts stand in for a pipeline. No pipeline file is created.

## Feasibility Check Before Building on `exceljs`

Code Generation runs this first, before any other U3 code is built on the library:

1. Add `exceljs` and run the 1,000-row `.xlsx` fixture through it in a development build on an Android emulator and an iPad simulator, under Hermes (Q1).
2. It passes when the file parses with the Cell text rules and the parse takes about 1.5 s or less on both. The real timing on one Android tablet and one iPad is taken later, at the hand check before the checkpoint (`monitoring-design.md`).
3. When it fails to run or is clearly over 1.5 s, Code Generation stops and asks the person. The named alternative is SheetJS (`xlsx`, installed from the SheetJS download site), which was the other option in NFR Requirements Q3. No library is switched without the person's answer.

The result is recorded in the code summary.

## Local Checks Before a Pull Request

| Order | Script | What it checks | Gate |
|-------|--------|----------------|------|
| 1 | `check` | `lint`, `format:check`, `typecheck`, `check:map` and `test:coverage`, stopping at the first failure | All pass; 80% line coverage on the whole suite (NFR3.1, NFR4) |
| 2 | `check:credentials` | The credential search | Finds none and exits 0 (NFR1.2) |

## What Changes in the Checks for U3

| Item | Design |
|------|--------|
| ESLint override | `.eslintrc.js` gets an `overrides` entry for `src/domain/prospects*`, `src/data/prospect*` and `src/presentation/**/prospects/**` (the folder names Code Generation uses). It sets `no-restricted-imports` for the gateway module, `axios` and the fetch functions of `react-native-blob-util`, and `no-restricted-globals` for `fetch`, `XMLHttpRequest` and `WebSocket` (NFR6.1). |
| No-network test | The Prospects test file replaces the gateway, `fetch`, `XMLHttpRequest` and `WebSocket` with fakes that fail the test when called, then runs import, browse, search, sort and the detail sheet (AC5.3.2). |
| Test doubles | Fakes for the picker (returns a fixture path or a cancel), the reader (returns fixture bytes or text, or a failure) and the tablet store (can refuse a write or return unreadable data). |
| Fixtures | Invented data only: valid `.xlsx` and `.csv`, missing County, a blank header cell with no County, blank rows, no header row, number, date and text zip cells, a UTF-8 byte-order mark, quoted commas, and a 1,000-row file for the timed checks. |
| Native setup | `pod install` on macOS for the two new libraries; a hand check on one Android tablet and one iPad before the checkpoint that the picker opens and a fixture imports. Not part of `check`. |
| Hand measurements | NFR7.1 to NFR7.3 on a release build, written in the Build and Test results (`monitoring-design.md`). |

## Merge Flow

A short-lived branch from `develop`, a pull request reviewed by the other developer, and a squashed merge into `develop`, as the project rules now say. The Unit itself is landed through AI-DLC after its review (not by merging the claim branch on GitHub). A change to U1's `localStore`, `logger.ts` or `.eslintrc.js` is named in the pull request description for the other developer's review.

## Build Stages and Deployment

| Item | Design |
|------|--------|
| Build | A developer's machine, development and release as in U1 |
| Distribution | By hand to the test tablets |
| Rollback | Install the previous build; stored prospect data stays, since the keys are unchanged |
| Promotion | `develop` to `main` by a reviewer, as the project rules say |

## Secrets in Builds

U3 adds no secret and no setting. The credential search runs on its files as on every file.

## Pipeline to Add Later

When distribution is planned, a hosted pipeline runs `check` and `check:credentials` on each pull request and builds both platforms.

## Assumptions & Open Questions

- The `pod install` step needs a Mac. [assumption]
- The folder globs in the ESLint override are fixed by Code Generation to the folders it creates. [assumption]
