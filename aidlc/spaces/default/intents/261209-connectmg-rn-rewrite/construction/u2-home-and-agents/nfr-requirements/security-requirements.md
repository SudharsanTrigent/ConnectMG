# Security Requirements: u2-home-and-agents (U2)
Answers: Q4 (A, after one change request), Q5 (A), Q6 (A) in `nfr-requirements-questions.md`. Project rules apply: no passwords or keys in code or AI-DLC documents; no data-changing call reaches a real server beyond check-in, check-out and the automatic check-out. The U1 rules (credentials in the keychain only, the write guard, no credential or header in a log) still hold and are not repeated.
## Location data
| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.1 | The tablet's position is kept in memory only. It is never written to storage (not AsyncStorage, not the keychain, not a file), never written to a log, and it is cleared at sign-out. A fresh position is read again at the next start. | Jest test that no store write receives a coordinate; logging spy test; sign-out test that the held position is gone. | Q4 A, W4 |
| NFR1.2 | The position leaves the tablet only inside the nearby search and the check-out range search (`location` value) sent to the selected server through the gateway. It is never sent to any other service. | Review of the gateway call list for this Unit; Jest test of the form the nearby search sends. | Q4 A, W4 steps 2 and 9 |
| NFR1.3 | Only foreground location permission is asked for in this Unit. The permission text shown to the rep is "ConnectMG uses your location to show agents near you." Background permission is requested by U7 only. | Check of `Info.plist` and the Android manifest in the build; Jest test that `requestPermission(false)` is the only call Home makes. | Q6 A, W4 step 1 |
| NFR1.4 | When permission is refused or the position cannot be read, the app does not retry on its own in a loop; it shows "Location is off" and waits for a rep action (Open settings, refresh). | Jest test of the refused state. | W4 steps 5 and 6 |
## Calls and data handling
| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.5 | Every call in this Unit (R4 visit stats, R5 location search, R6 name search, R7 agent access, R8 reports) is a read in the write guard's allow-list, and each is sent only through `gateway.send` with the selected server code. No call here changes data. | Jest test that each call's key is classed as a read; test that a mismatch between the declared key and the form is blocked (U1 guard). | Functional Design Scope and Boundaries |
| NFR1.6 | Nothing typed in the header search, no agent name, agent number, address or search answer is written to a log. Logs may carry the call kind and server code only. | Jest test with a logging spy over a search and a nearby load. | Q2, W6 |
| NFR1.7 | Server text (agent names, notes, messages) is shown as plain text only. No server field is run as code, opened as a link, or used to build a file path. | Code review point; Jest render tests with markup-like names. | W6 step 6 |
| NFR1.8 | An answer for a server that is no longer selected is never shown, never cached and never saved, so one server's agents cannot appear under the other server. | Jest tests of W1 step 7 for each call kind. | W1 step 7, W7 step 2 |
## Data stored on the tablet
| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.9 | The recently viewed lists (agent number, name, city, state, status, time, at most 19 per server) are kept in the ordinary local store (AsyncStorage), not in the keychain, and are removed at sign-out. They contain no credential and no position. | Jest test of the stored shape and of the sign-out clear. | Q5 A, W5 |
| NFR1.10 | The agent record cache and the header search results live in memory only and are cleared on a server switch and at sign-out. | Jest tests of clear on `serverChanged` and sign-out. | W6 step 7, W7 steps 4 and 5 |
| NFR1.11 | Mock fixtures for R4 to R8 contain invented agents, reps and numbers only. No real agent, rep, address or credential is copied into a fixture. | Review in the pull request; the credential search script (`scripts/credential-search.js`) is run before each merge. | W9 step 3, U1 NFR1.7 |
## Privacy
| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR6.1 | No prospect data is read, stored or sent by this Unit. Agent data shown comes only from the servers and the local recently viewed list. | Review of the Unit's calls. | Requirements NFR6 |
## Threat considerations
- A lost or shared tablet: the position is not stored, the recently viewed list holds business names only, and credentials stay in the keychain, all removed at sign-out. The device passcode is not enforced by the app. [assumption]
- A hostile or odd server answer (very long names, markup, missing fields): the screens show text only and treat missing fields as empty (NFR1.7). [assumption]
- Test account use against real servers is limited by the guard to reads and the check-in family; this Unit adds reads only.
## Assumptions & Open Questions
- The position kept in memory means a rep who closes and reopens the app waits for a fresh position before the nearby list loads. This is accepted (Q4 A). [assumption]
- Certificate pinning is not required for this Unit. [assumption]
- The icon and drawing libraries (`lucide-react-native`, `react-native-svg`) draw only on the tablet and make no network call. [assumption]
