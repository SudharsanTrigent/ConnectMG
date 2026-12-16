## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-11T06:30:05Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u1-app-skeleton/nfr-requirements/security-requirements.md > Server calls and logging (NFR1.8 to NFR1.11) | No requirement says the app talks to the servers only over HTTPS. The rep's password goes in a form body and the server login goes in a Basic Authorization header on every call. The known base addresses in the code knowledge base are all https, but nothing in NFR1 stops a build setting from pointing at an http address or the app from allowing cleartext traffic. | Add an NFR1.x requirement that the base addresses must start with https, that the configuration check (NFR1.6) refuses a base address that does not, and that cleartext traffic stays disabled on Android and iPadOS. Add a check for it. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u1-app-skeleton/nfr-requirements/security-requirements.md > Threat considerations (stolen build file) | The threat list covers a stolen `.env` file but not the shipped app. Values read with `react-native-config` are compiled into the installed app, so the server logins and the map key can be extracted from a release build on a tablet. The Flutter app has the same exposure. This residual risk is not recorded. | Record it as an accepted risk or assumption, with the owner who accepts it, and state that the logins are limited to what the project owner agrees may ship in the app. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u1-app-skeleton/nfr-requirements/performance-requirements.md > NFR7.1 Measure and Notes | The start time is measured in a release build against "mock or real server". In a release build the write guard allows all calls (functional-spec W6.5) and the mock transport is not described as available. The measurement therefore runs against a real server with the guard off, which sits badly with the project rule that real-server calls are limited. Between a 2 second and a 30 second server answer the start time has no target either. | State which server the measurement uses (a local mock server, or the test account sending only the login read). State that the measurement sends no other call. Record the 2 to 30 second case as an open question or give it a target. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u1-app-skeleton/nfr-requirements/traceability.json > coverage NFR2 | Inception NFR2 has two parts: the timeout with a visible failure state, and "a failed check-in or check-out never leaves the screen showing a wrong checked-in state". The second part is not mentioned anywhere in this Unit's documents. U1 builds no check-in, but the row is `OK` for the whole of NFR2. | Name the check-in part in the NFR2 target as deferred to the Unit that builds check-in (U7 in unit-of-work.md), or state it in `performance-requirements.md`. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u1-app-skeleton/nfr-requirements/security-requirements.md > Authentication and Privacy | The saved user record (full name, email, security tags) is kept in AsyncStorage, which is not encrypted. The keychain accessibility level (for example only while the device is unlocked) is not set. The Authorization section lists no authorization model, although the stage asks for one. | Add one line each: where the user record is stored and that it is accepted as non-secret, the keychain accessibility setting to use, and that U1 has no authorization model beyond the server's security tags. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u1-app-skeleton/nfr-requirements/tech-stack-decisions.md > Process and quality (NFR1.5) | NFR1.5 is defined in full in both `security-requirements.md` and `tech-stack-decisions.md`, with different wording. The two definitions can drift apart. | Keep the full text in one file and have the other refer to it by ID. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| none listed in the stage definition | not run | Checked by hand instead: the IDs in `traceability.json` (NFR1 to NFR7 and their NFRx.y targets) all appear in the three documents, and the documents define no ID that `traceability.json` omits. |

### Summary

The NFR set covers NFR1 to NFR7 with matching IDs, its numbers agree with answers A, B, A, A, B and with the functional spec, and the 4 second start target and the 30 second timeout are reconciled in the Notes. The one Major gap is a missing HTTPS-only requirement for credential-bearing calls. The remaining findings are Minor, so a developer can build from this.
