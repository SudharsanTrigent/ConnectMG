# Performance Design: u2-home-and-agents (U2)
Inputs: `performance-requirements.md`, `security-requirements.md` and `tech-stack-decisions.md` from NFR Requirements, the functional-spec (`functional-spec.md`) and `contract-summary.md`. Answers Q1, Q2, Q3 and Q6 are in `nfr-design-questions.md`. This is a UI Unit that stores only small lists, so scalability, reliability and observability designs are not produced.
## Home Load (NFR7.1, NFR2.2, NFR2.3)
| Decision | Design |
|----------|--------|
| Three loads start together | On open, the hooks `useRepStats`, `useVisitCounts` and `useNearbyAgents` start in the same tick. None waits for another. The recently viewed list is read from storage and shown first, with no call. |
| Call budget | A Home load sends at most 4 calls: one reports call, two visit stats calls, one nearby search. The statistics call is not repeated when the rep switches the period. |
| Reload on every return (Q1 B) | Home reloads every time it comes back into view, and on pull-to-refresh, Retry and a server switch. A reload keeps the old values on screen and replaces them only when new ones arrive, so the screen does not flicker or clear. A reload in progress is not started a second time: a pull-to-refresh, a return to Home or a Retry that arrives while that block is loading is ignored for that block. A server switch is never ignored: it aborts or drops the load in progress (its answer is dropped by the server code check) and starts a new load on the new server for every block. |
| Position for the nearby search | A fresh position is read when Home reloads unless the position Home holds is newer than 4 minutes (functional-spec W4 step 7). The reuse lives in the Home hook, not in C4. |
| Block isolation | Each block has its own state and its own failure. The state is a small record per block (`status`, `value`, `message`), so a failure in one never touches another. |
| No automatic retry (Q6 A) | A failed read shows its message and a Retry button. The rep taps Retry. This keeps the call count bounded and matches U1. |
## Header Search (NFR7.2, NFR7.3)
| Decision | Design |
|----------|--------|
| 400 ms wait | The search hook starts a 400 ms timer on each keystroke and restarts it on the next one. A call is sent only when the timer ends with at least 3 trimmed characters. |
| Cancel, not only ignore (Q2 A) | Only the header search carries an abort signal. A new search, a cleared field, text shorter than 3 characters, and a server switch abort the call in progress. An answer that still arrives is dropped as well, by comparing the search id, the field text and the server code (functional-spec W6 step 4). Both rules stay, so a call that cannot be aborted is still harmless. The Home loads (at most 4 calls) are not aborted: on a server switch their answers are dropped by the server code check alone. |
| Gateway change | The U1 `ServerCall` gains an optional `signal` (an `AbortSignal`) and the `TransportRequest` passes it to the HTTP library. When a call is aborted the gateway returns the ordinary `network` failure and does not write the warning log line it writes for a real failure. No new failure kind is added to C0. The caller that owns the signal checks `signal.aborted` first and ignores the result, so the rep never sees a message for an abort. The 30 second timeout is kept. A Jest test covers an aborted call, a real network failure, and a call that finishes after being aborted. |
| Result list (Q3 B) | At most 50 agents are drawn. When the server returned more, a line says "Showing 50 of N. Type more to narrow the search." The 50 is a named setting in the app settings file. The list is a plain scrolling list because 50 rows are small. |
| Number search | A whole number above 99999 is sent as one agent access call (R7). It returns at most one row, so no list limit applies. |
## Number Formatting and Tiles (NFR7.4)
| Decision | Design |
|----------|--------|
| Formats are pure functions | The K, M, B display, the percent change, the loss ratio and the tone thresholds are small pure functions in the domain layer, tested with the Flutter examples. They run once when the answer arrives, not on every render. |
| Period switch | The three `PeriodMetrics` are built once from the reports answer and held in the hook. The switch only changes which one is shown, in the same tick, with no call. |
| Goals rings | A ring is drawn from `current` and `target` as two `react-native-svg` circles and an end dot, at a fixed 96-point size. Nothing is re-measured while the rep scrolls. |
## Position and Nearby List (NFR7.1)
| Decision | Design |
|----------|--------|
| Android fallback (Q5 A) | The position is read in the library's normal mode. When it cannot be read because Google Play services are missing, the read is repeated once with the system location manager before the card shows "Location is off". |
| Read time bound | A position read has a 5 second limit in total: 3 seconds for the normal read and 2 seconds for the Android fallback, so the limit holds across both attempts. After it the card moves to its error or locationOff state. The nearby block's 5 second target (NFR7.1) is counted from the moment a position is known, so in the worst case the nearby card shows its result up to 10 seconds after Home opens (5 seconds to find the position, then 5 for the search). Home shows "Finding your position" meanwhile. This is flagged for the person in the assumptions. |
| List size | The nearby list is at most 8 rows and the recently viewed list at most 19, so neither needs paging. |
## Recently Viewed Storage (NFR7.1)
- The list is read from AsyncStorage once when Home opens and kept in memory for the session. `addRecentlyViewed` updates memory first and writes behind, so U6's Summary screen never waits on a storage write.
## Assumptions & Open Questions
- The 5 second position limit (3 seconds normal plus 2 seconds fallback) and the 50-row cap are starting values, tuned after the first measurement. [assumption]
- NFR7.1 says each block shows its result or error within 5 seconds of Home opening. For the nearby block this holds only when the position is known quickly; the worst case is 10 seconds. The person should confirm this is acceptable, or ask to cache the last position to start the search at once. [assumption]
- The abort signal needs the HTTP library's cancel support; if it does not behave on a tablet, the answer-dropping rule still holds. [assumption]
