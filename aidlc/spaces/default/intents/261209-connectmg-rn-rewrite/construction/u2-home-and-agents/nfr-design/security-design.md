# Security Design: u2-home-and-agents (U2)
Inputs: `security-requirements.md`, `tech-stack-decisions.md` from NFR Requirements, the functional-spec (`functional-spec.md`), `contract-summary.md` and the U1 gateway and write guard. Answers Q2, Q4 and Q5 are in `nfr-design-questions.md`. The U1 designs for the keychain, the Authorization header and the logger are reused, not repeated.
## Position (NFR1.1, NFR1.2, NFR1.3, NFR1.4)
| Decision | Design |
|----------|--------|
| Memory only | The position is held in one in-memory object in the Location provider. Nothing in this Unit writes a coordinate to AsyncStorage, the keychain or a file. A Jest test spies on every store write during a Home load. |
| Cleared at sign-out | Session publishes a `signedOut` signal when sign-out completes (as it publishes `serverChanged`). The Location provider, Agents and the Recent store listen to it and clear their own held data, so the next rep to sign in on the tablet starts with no position. Session never calls Location or Agents, so Session has no dependency on them. A server switch does not clear the position (it belongs to the tablet, not the server). |
| Leaves the tablet only in two calls | The `location` form value is built in one function in the Agents data source and used only by the nearby and check-out range searches. No other call builds it. |
| Logging | The logger takes no coordinate, no search text and no agent field (U1 fixed field list). The Location provider and Agents write at most the call kind and the server code. |
| Permission | Only foreground permission is requested. The Android wording is the system dialog's; the app gives a short rationale text after an earlier refusal. The iOS usage text is the one in `tech-stack-decisions.md`. A refusal is never retried in a loop. |
## Search Input and Server Text (NFR1.5, NFR1.6, NFR1.7)
| Decision | Design |
|----------|--------|
| Input limits (Q4 A) | The typed text is trimmed and capped at 60 characters before it is used. It goes into the call as a plain form value. It is never put in a path, a query string or a log. |
| Number test | The agent-number test is a digits-only check on the trimmed text, with a value above 99999. Anything else is a name search. |
| Text only | Agent names, addresses, notes and messages from the servers are rendered as plain text. A name that looks like markup is shown as it is. No server value is used as a link target, a file path or a code string. |
| Missing fields | A missing or null field maps to an empty value, never to the text "null" or "undefined". |
| Read-only calls | Every call here goes through `gateway.send` with a key in the U1 allow-list as a read. The guard's key and form check from U1 blocks a call whose form names another action or table. |
## Server Switch and Stale Data (NFR1.8, NFR1.10)
| Decision | Design |
|----------|--------|
| Server code on every call | Each Metrics and Agents call is created with the selected server code and carries it through to its answer. |
| Drop on mismatch | When the answer arrives and the selected server differs, the answer is dropped: not shown, not cached, not saved. The check happens in one helper used by every call kind, so no call can skip it. |
| Cancel on switch | A `serverChanged` signal aborts a search in progress (Q2 A) and makes Home start new loads. It clears the agent record cache, the search results and the last viewed agent. Answers of Home loads that were already sent are dropped by the server code check. |
| Recently viewed per server | The two lists have separate storage keys (one per server). A switch only changes which list is read. |
## Stored Data (NFR1.9, NFR6.1)
| Decision | Design |
|----------|--------|
| Recently viewed (Q5, requirements Q5 A) | Stored in AsyncStorage as a JSON list of the five-field entries plus a time. No credential, no position and no agent record is in it. A list that cannot be read is treated as empty. |
| Sign-out | Sign-out removes both lists, the last viewed agent, the agent record cache and the position. U1 W3 clears the stored data; this Unit's components clear the in-memory pieces and the Recent store clears its keys when they hear the `signedOut` signal. |
| No prospect data | This Unit reads and writes no prospect data. |
## Test Data (NFR1.11)
- Mock fixtures for R4 to R8 use invented agents, reps and numbers with an obvious test prefix. The credential search script is run before each merge. Fixtures never copy a real server answer.
## Threats Considered
| Threat | Treatment |
|--------|-----------|
| Another rep signs in on the same tablet | Position, caches and the recently viewed lists are cleared at sign-out. |
| Texas data shown under Florida | Server code carried on every call; mismatched answers dropped; caches cleared on a switch. |
| Odd or hostile server text | Plain-text rendering; length-safe layout; missing fields become empty values. |
| Typed text used to reach another call | Text is only ever a form value for fixed call keys; the U1 guard checks key and form together. |
## Assumptions & Open Questions
- The Android rationale text after a refusal is written in Code Generation and follows the same wording as the iOS text. [assumption]
- Certificate pinning is not required for this Unit. [assumption]
- The icon and drawing libraries draw on the tablet only and send nothing over the network. [assumption]
