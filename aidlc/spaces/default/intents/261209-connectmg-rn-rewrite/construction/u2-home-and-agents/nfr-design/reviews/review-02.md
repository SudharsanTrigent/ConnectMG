## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-13T14:56:17Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/nfr-design/performance-design.md > Header Search > Gateway change; logical-components.md > Gateway (changed) | The abort signal is described as a small optional addition to `send`. In the existing gateway (src/data/gateway.ts, src/data/transport.ts) the `TransportRequest` has no signal field, `httpTransport` passes none to axios, `mockTransport` ignores it, and `execute` wraps every rejection in `withTimeout` and returns `{ kind: 'network' }` after logging a warn. An aborted axios call would therefore come back as a `network` failure and be logged as one. The design says an aborted call "returns no failure message", but functional-spec W7 step 2 says no new failure kind is added, and no other way for the caller to tell an abort from a real network failure is given. The U1 `ServerGateway` interface and `GatewayDeps` also change. | State the full change: the signal on `TransportRequest`, `httpTransport` and `mockTransport`; how `execute` tells an abort from a timeout or network error (for example it checks `signal.aborted` and returns a distinguishable result without a warn log); and what `send` returns to the caller. Say how the aborted case is tested in U1's gateway tests. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/nfr-design/logical-components.md > Dependencies (diagram and text); security-design.md > Stored Data > Sign-out and Server Switch and Stale Data | The diagram does not show the dependencies the text relies on. Agents, Metrics and the hooks "listen" to `serverChanged` from Session, but there is no edge from them to Session. Sign-out is said to clear the agent record cache, the search results, the last viewed agent and the recently viewed lists, yet the only edge is Session to Location. If Session clears Agents it creates a cycle with Agents listening to Session. The Server guard helper sits in `core` yet must know the selected server, which lives in `domain` Session, so either core depends on domain or the selected server is passed in; the design does not say which. | Redraw the diagram with every real dependency (listeners to Session, Server guard helper to its source of the selected server). State who clears each in-memory item at sign-out and on a server switch, for example every owner subscribes to Session and clears itself, so Session has no edge to Agents or Location. Say how the guard helper gets the selected server without core importing domain. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/nfr-design/performance-design.md > Home Load > Reload on every return | The design says a second trigger while a block is loading is ignored, and the same row lists a server switch as a reload trigger. functional-spec W1 step 6 and the Home Block state machine require a server switch to drop the old value and load again from the new server from any state. Read literally, a switch during a load is ignored, so the block can end with no load on the new server. | Make the ignore rule apply only to pull-to-refresh, Retry and a return into view. State that a server switch always aborts or discards the load in progress and starts a new one. | Resolved (reviewer) |
| R-04 | Major | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/nfr-design/logical-components.md > Component Inventory and Assumptions; security-design.md > Server Switch and Stale Data > Cancel on switch | The design adds `Location.clear()` to C4 and an abort signal to `searchByNameOrNumber`, and says a switch aborts loads in progress (Home loads, `record`, nearby), which needs a signal on those C5 and C6 methods too. contract-summary.md C4, C5 and C6 declare none of these, and functional-spec "Contract Changes Made by This Unit" says C4 is unchanged. The signal reaches the gateway only if the signature carries it, and the contract rules require the other developer to review contract changes. | Add the signal parameter or other mechanism and `clear()` to the Contract Changes list, with the method signatures, or state that loads on a switch are only dropped and not aborted. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/nfr-design/performance-design.md > Position and Nearby List > Read time bound and Android fallback | The 10 second position limit conflicts with the 5 second block target (NFR7.1), which the text tries to cover with "5 second block target plus that read". It is also not said whether the 10 seconds applies to each attempt, so with the Android fallback the wait could reach 20 seconds before "Location is off". | State that the NFR7.1 target does not cover a slow position read, or shorten the limit. Say whether the limit is per attempt or total across the fallback. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/nfr-design/security-design.md > Server Switch and Stale Data, Drop on mismatch | A Home load sent before sign-out is dropped only when the server code differs. If a different rep signs in to the same server within the 30 second timeout, the late answer still passes the check and shows the previous rep's data. | Add a session identifier to the drop rule, or abort or drop all in-flight loads on signedOut. Name which in the design. | New |

> R-01 Reviewer note: performance-design.md Gateway change now names the optional signal on ServerCall, its pass-through on TransportRequest, the ordinary network failure with no warning log, the caller checking signal.aborted first, and a Jest test for abort, real network failure and finish-after-abort. Code Generation must make the gateway check the signal itself, because the current withTimeout in src/data/gateway.ts turns every transport rejection into a timeout.

> R-02 Reviewer note: logical-components.md diagram now has the Session edges and the ServerGuard edges. The signedOut signal makes each holder clear its own data, and Session depends on none of them. The guard helper is placed in domain because it reads Session.

> R-03 Reviewer note: performance-design.md Reload on every return now ignores a repeat trigger only for pull-to-refresh, return and Retry. A server switch always aborts or drops the load in progress and starts a new one.

> R-04 Reviewer note: contract-summary.md now records C1 onSignedOut, C2 ServerCall signal, C4 clear() and C5 options.signal. functional-spec.md lists all four additions and no longer says C4 is unchanged.

> R-05 Reviewer note: The position read has a 5 second total limit (3 plus 2). The worst case of 10 seconds for the nearby block is stated and put to the person as an open question.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability sensor (nfr-design, traceability.json) | passed (fire_id 7aeebd4c) | Element-level traceability is valid. |

### Summary

All five prior findings are fixed and the design is implementable. One Minor gap remains: a late answer from a previous rep's session on the same server is not dropped.
