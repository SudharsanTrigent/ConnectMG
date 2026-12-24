## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-23T11:54:19Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/nfr-design/performance-design.md > Position and Nearby List > Read time bound, and traceability.json > NFR7.1 | NFR7.1 requires every Home block, nearby included, to show a result or an error within 5 seconds of Home opening. The design counts the nearby 5 seconds from the moment a position is known, so the worst case is 10 seconds (position read 3 plus 2 seconds, then the search). It still marks NFR7.1 as OK in traceability.json, and the shortfall appears only as an unresolved assumption. No design question asked the person to accept the longer time. The Android permission dialog, which waits on the rep, is not counted at all. | Either design the nearby block to meet 5 seconds (for example a shorter position budget or starting the search from the last held position when it is under the 4-minute reuse age), or record the 10-second nearby target as an explicit change to NFR7.1 that the person approves. Change the NFR7.1 row in traceability.json so it does not read OK for a target the design misses. | New |
| R-02 | Major | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/nfr-design/security-design.md > Server Switch and Stale Data > Drop on mismatch, and Stored Data > Sign-out | The stale-answer rule compares only the server code. A call sent for rep A that answers after A signs out and rep B signs in on the same server passes that check, so rep B would see rep A's statistics, nearby agents or search results. NFR1.10 also requires the search results to be cleared at sign-out, but the Sign-out row lists only the two recent lists, the last viewed agent, the record cache and the position. The code already guards this with a sign-in epoch (`originOf` and `isCurrent` in src/domain/serverGuard.ts, used by useBlock.ts). The design does not name that mechanism, and useAgentSearch.ts does not subscribe to `signedOut`. | State in the design that the origin of a call is the server code plus the sign-in identity (the session epoch), and that an answer is dropped when either differs. Add the search results and the Home block values to the sign-out clear list, and say how an in-flight search is cancelled at sign-out. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/nfr-design/performance-design.md > Position and Nearby List > Android fallback (Q5 A) | The design and the Q5 answer say the fallback runs when Play services are missing. src/data/locationSource.ts `readPosition` falls back on every failure except permission denied, including a plain 3 second timeout. With `maximumAge: 0` and high accuracy, a slow first fix therefore also starts the fallback. | Say in the design that the fallback follows any non-permission failure on Android, or change the code to match the stated condition. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/nfr-design/performance-design.md > Home Load > Reload on every return | The row says a server switch "aborts or drops the load in progress", but Header Search says the Home loads are not aborted and only dropped by the check. A reader cannot tell what the Home loads do on a switch. | Use one statement: Home loads are not aborted and their answers are dropped. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/nfr-design/security-design.md > Search Input and Server Text > Input limits | The 60-character cap is applied to the value sent. The design does not say whether the field itself stops accepting text at 60. useAgentSearch.ts keeps the full typed text in `textRef` and the field. | State whether the field is limited or only the query is capped. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Code check of the named mechanisms | Abort signal (gateway.ts `ServerCall.signal`, `withTimeout`, no warning log on abort), 50-row limit (`SEARCH_ROW_LIMIT`) and 60-character cap (`SEARCH_MAX_CHARS`) exist as designed. Android fallback exists with the broader condition noted above. `signedOut` exists on Session and is used by Location and the agent directory. | Mechanisms match the design except for the points in the findings. |
| Test, lint and type-check commands | Not run in this review (read-only review of design artifacts and named code). | The brief named no recorded verification command. The design makes no coverage claim. |

### Summary

The design is implementable and its named mechanisms exist in the code. It has two Major gaps: it knowingly misses the NFR7.1 5-second nearby target while marking it covered, and it guards stale answers by server code alone while the code relies on a sign-in identity as well. Neither is a Critical flaw, so the count of Major findings (2) stays within the READY rule, and both should be fixed before the design is treated as final.
