## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18T07:38:47Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Medium | scripts/credential-search.js (MIN_LENGTH = 4, ENV_FILES now includes `.env`) | I ran `node scripts/credential-search.js` against the real env files on this machine. It exits 1 with hits in `.kiro/`, `aidlc/` codekb and engine files, none in `src/`, `__tests__/` or `scripts/`. The 4-character login values in `.env.development` match ordinary text, and the two base address values match codekb `api-documentation.md` lines 15, 16, 18 and 107. Checked on those four lines only, the secret values (14 and 18 characters) and the map key value did not match, but the script cannot give a clean pass, so the pre-merge search is not usable as a gate. | Skip values shorter than about 8 characters and base addresses, or skip `.kiro/` and `aidlc/`. Then re-run it and record the clean result. Confirm that the codekb base address lines are acceptable to keep in documents. | New |
| R-02 | Low | src/presentation/screens/callPlan/CallPlanHomeScreen.tsx line 55, SearchResultsScreen.tsx line 215 (Work and Optimize Routes buttons) | Both buttons are live but do nothing when U5 passes no handler (`onWork?.(...)`, `onOptimize?.()`). A rep can tap a control that gives no feedback. The deviation is acceptable for the handover, but it ships as a dead control until U5. | Disable or hide both buttons while their handler is undefined, or record in the U5 plan that wiring them is a required first task. | New |
| R-03 | Low | CG/traceability.json and the stage's `sensor-traceability` check | I could not run `aidlc engine sensor-traceability`: this reviewer's shell profile denied it. The developer also wrote `traceability.json` by hand for the same reason. The file reads consistently (44 upstream ids, 44 coverage rows, 39 OK, 4 Deferred with owners, 1 N/A with a reason), and the conductor reports a pass with zero gaps. | The person should rely on the conductor's run, not mine. No code change. | New |
| R-04 | Low | __tests__/u4-callplan-search-and-schedule/map/mapView.test.tsx line 86, map/placeSearch.test.tsx line 84 | `expect(renderer).toBeTruthy()` and `expect(result.message).toBeTruthy()` assert almost nothing. They are tail asserts after real checks, so the tests are not always-passing. 409 `expect` calls across 125 tests otherwise carry concrete values. | Replace them with the expected message text or drop them. | New |
| R-05 | Low | Working tree, about 64 untouched U1 and U2 files under `src/` | Prettier changed their line endings from CRLF to LF. `git diff --ignore-cr-at-eol` shows only 16 files with real changes, all listed in the manifest or in contract and state files, and Git warns that LF will turn back into CRLF. The change adds noise to every later diff and a risk of accidental commits. | Add `.gitattributes` or an `endOfLine` setting so the editor and Prettier agree. Commit no line-ending-only files. | New |
| R-06 | Low | contract-summary.md C7 and Open Items | U7 consumes the C7 lookup but the approved Unit dependency edge from u7-checkin to this Unit is missing. U4's interface is complete and tested, so this is an integration risk for Delivery Planning, not a defect in U4. | Add the edge, or confirm that U7 is built after U4. I did not open U7's design. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx jest --coverage=false --runInBand __tests__/u4-callplan-search-and-schedule` | PASS: 16 suites, 125 tests, exit 0 | Matches the developer's report. |
| `npm run typecheck` | PASS: `tsc --noEmit`, exit 0 | Strict TypeScript holds. |
| `npm run check:map` | PASS: exit 0 | The generated `map.html.ts` is current. The page has no `console.`, `innerHTML`, `eval`, key-like value or second placeholder, and has exactly one key slot. |
| `aidlc engine sensor-traceability ...` | NOT RUN: denied by this reviewer's permission profile | See the Low finding above. |
| Extra: `npx jest --coverage --coverageReporters=text-summary` (whole suite) | PASS: 43 suites, 435 tests, lines 93.75% (2584 of 2756) | Matches the developer's report. The `coverageThreshold` in `jest.config.js` is still 80 lines; only `moduleNameMapper` and `testTimeout: 20000` were added. |
| Extra: `node scripts/credential-search.js` | EXIT 1 (hits only outside `src/`, `__tests__/`, `scripts/`) | See the Medium finding above. |

### Summary

The code holds on every point you asked me to check. The write guard is sound: `ALLOWED_WRITES` in `src/data/gateway.ts` holds only checkIn, checkOut and autoCheckOut, so `updateVisits` is blocked outside release builds. The scheduler takes the development path only on `blockedByGuard` with action key `updateVisits`. Tests cover both the development and release paths, and also `blockedByGuard` for a `test` build.

I found no secret in `src/`, `__tests__/` or `scripts/`. The map page and WebView follow security-design: the key is checked against a format before it goes into the page, only a limited origin list is allowed, file access is off, and the page accepts only two messages (under 1 KB, coordinates range-checked). The page gets agent numbers, coordinates and status only. C7, C8 and the optional `onRingPress` prop match the contract. The no-pin, buttons-only reorder, current-and-later weeks, past-week cleanup and call-plan-copy-for-check-in behaviours are all implemented. I judge the developer-reported deviations acceptable. The one change to fix before merge is the credential search script, which cannot pass as written.
