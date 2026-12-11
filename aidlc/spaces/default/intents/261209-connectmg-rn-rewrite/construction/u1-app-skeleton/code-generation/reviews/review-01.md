## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-11T09:21:39Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u1-app-skeleton/code-generation/traceability.json > coverage rows AC1.1.1 and AC1.1.2 (target App.tsx) | Both rows say OK, but nothing was run on an Android tablet or an iPad, and the diff changes nothing under ios/. The Android build reads its settings by build kind, while iOS has no such wiring. code-summary.md admits AC1.2 on iPad and the iOS side of NFR1.5 are unverified. Because all seven settings are required in every build kind, an iPad build with no settings would stop on the Configuration Problem screen. App.tsx is the shell only and does not show that the app installs and starts. | Change AC1.1.2 (and the iOS part of NFR1.5) to a status that shows it is not yet verified, for example Deferred with the owner and the macOS step. Mark AC1.1.1 as unverified on a device until someone has run it on an Android tablet. | New |
| R-02 | Minor | src/data/gateway.ts > execute and classifyCall | The allow-list checks only the action or table value. The path is never checked. A call with a path such as /contacts/ and action getCallPlan would be classed as an allowed read and sent to the real server in a development build. Every current caller is internal and the missing-key case does fail closed, so nothing is exploitable today. | Later Units add the real calls, so either check the action together with its expected path in the allow-list, or record that callers must pair them correctly. | New |
| R-03 | Minor | src/data/gateway.ts > withTimeout | The 30-second timer only stops waiting. It does not cancel the request, and the transport reports `network` even if the server later applies a check-in or check-out. The axios timeout is also set, which covers most cases. | Note this for the check-in Unit. A timed-out write should be re-read from the server before the rep retries. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u1-app-skeleton/code-generation/code-summary.md > Deviations, Setting names and mock mode | Functional-spec W8.3 says mock mode needs no real logins, but src/config/config.ts requires all seven settings in every build kind. In practice a development build also sends login to the real server, so it does need real values. The Jest tests mock the settings, so they are not affected. | Settle the point with the person and align W8.3 and config.ts. Either update W8.3 to say development builds need the values, or make the settings optional for the test build kind. | New |
| R-05 | Minor | src/domain/session.ts > signOut and src/data/localStore.ts > clearForSignOut | Sign-out removes the user record before the credentials. If the keychain removal fails, the record is already gone while the saved password remains. The rep stays signed in on screen and Retry works, but if the app is closed first, the next start goes to Login with the old password still in the keychain. | Optional. Keep the record until the credentials are removed, or remove the credentials again at the next start when there is no record. | New |
| R-06 | Minor | jest.config.js > setupFilesAfterEnv, and contract-summary.md edits | The global Jest setup points into the u1-app-skeleton test folder, so later Units depend on this Unit's folder. The contract-summary.md edits (C1 signIn and restore, C2 login, C0 rejected, blocked, config) match the code. The `blocked` kind is declared but the gateway only returns `blockedByGuard`, and the contract says a mock answer is given while the code returns the failure directly. contract-summary.md is not in source-manifest.json, though code-summary.md names it. | Move the shared setup to a neutral path when the second Unit is built. Reword the C2 behavior line to say no mock is called. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| npx jest --coverage=false --runInBand __tests__/u1-app-skeleton | PASS: 13 suites, 156 tests, exit 0 | Matches code-summary.md (13 suites, 156 tests). The network is closed in setup.ts, so no real server was reached. |
| npm run typecheck | PASS: tsc --noEmit, exit 0 | Strict TypeScript compiles. |
| npm run lint | PASS: eslint ., exit 0 | No lint errors. |
| npm run test:coverage (extra) | PASS: 14 suites, 157 tests, 97.42% lines, 80% threshold met | Matches code-summary.md. jest.config.js sets the 80% line threshold and adds nothing lower. |

### Summary

The code matches workflows W1 to W9. The write guard fails closed on a missing or unknown key. Every transport error becomes a typed failure, and the logger takes no headers, form body or free text. The password is held only as a call argument and cleared on the Login screen. Sign-out keeps the listed keys and removes credentials last, and the server-changed signal fires once per switch, with a second one only on a rejected rollback as the spec says. The one Major item is that AC1.1.1 and AC1.1.2 are marked OK without a device run or iOS wiring. It is a status correction and not a code defect, so with one Major the verdict is READY.
