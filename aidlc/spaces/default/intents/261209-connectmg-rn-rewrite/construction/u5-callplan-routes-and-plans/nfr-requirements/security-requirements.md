# Security Requirements: u5-callplan-routes-and-plans (U5)

Answers: Q2 (A) in `nfr-requirements-questions.md`. Upstream: `functional-spec.md` of this Unit, `requirements.md`, `contract-summary.md`. Project rules apply: no passwords or keys in code or AI-DLC documents; no data-changing call reaches a real server beyond check-in, check-out and the automatic check-out. The U1 rules (credentials in the keychain only, the write guard, no credential or header in a log), U2's rule that the tablet's position is held in memory only, and U4's rules for the Google key and the map page (NFR1.4 to NFR1.8, NFR1.13, NFR1.15) still hold and are not repeated.

## Server writes

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.1 | createCallPlan is the only write this Unit sends, for both Create Call Plan and Update Call Plan. It goes only through `gateway.send` with its action key `createCallPlan`, so the write guard blocks it in development and test builds and returns `blockedByGuard`. The screen shows the development notice and calls no mock. | Jest test that the call is classed as a write and blocked in a development build; test that a blocked call shows the notice, keeps the scheduler and route results, and does not clear anything. | FR8.2, W4 step 6 |
| NFR1.2 | Every other call (getCallPlan R3 and the Google directions call) is a read. The getCallPlan call is in the guard's allow-list and is sent only with the selected server code. | Jest test that each call's key is classed as a read. | W4 step 2, W5 step 1 |
| NFR1.3 | The create call is single-flight and is never retried automatically: while it runs every button on the screen is disabled, and a second send needs a new tap after a failure. This stops a double tap from creating two plans. | Jest test that two quick taps send one call and that a failed call is not sent again without a tap. | W4 steps 1 and 5 |
| NFR1.4 | In Create mode the week is read first, and a week that already has visits is refused with "Call plan already exists for this week" before any write is sent. A read that fails stops the send. | Jest tests of both paths with mock reads. | W4 step 2, AC4.7.2 |
| NFR1.5 | The create payload holds only visit ids and agent numbers and the `YYYYMMDD` dates. It carries no credential, no position and no agent name or address. | Jest test of the payload built from a scheduler with names and addresses. | W4 step 4 |

## Google calls and the key

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.6 | The Google directions call uses the one Google key from build-time configuration (U4 NFR1.4). The key is never in source, AI-DLC documents, fixtures or logs. A build without it makes every day's route fail with a message naming the missing setting, not its value, and Retry does not call Google. | The credential search script (`scripts/credential-search.js`) before each merge; Jest test of the missing-setting message. | FR8.4, NFR1, W3 step 9 |
| NFR1.7 | The directions request address holds the key, so it is never logged and never put in a failure message, a screen, a fixture, or a crash report. A failure shows a plain message and the Google status word only (for example `OVER_QUERY_LIMIT`). | Jest test with a logging spy over a successful call, a Google error and a timeout. | NFR1, W3 step 8 |
| NFR1.8 | The key restriction stays open as U4 recorded it (no restriction for now, decided before release). This Unit adds one fact to that decision: the Directions API must be allowed on the key, and it is a web call from the tablet, so it can be limited by API but not by app id. | Open item tracked to release. | U4 Q5 B |
| NFR1.9 | What is sent to Google for a route is the positions of the day's agents and, when it is used, the tablet's position. No agent name, number, address or note is sent. The tablet's position is sent only when the rep opens Optimize Routes or Work, and is dropped when it is over 100 km from the agents' centre. | Review of the Google call; Jest test of the request built from agents holding names and addresses. | W3 steps 1 to 3, W6 step 5, NFR6 |
| NFR1.10 | The route answer is treated as untrusted data: the status is checked before use, the encoded line is decoded by the project's own decoder and a line that cannot be decoded is dropped (the day shows no line and the failure message), and every number is checked before it is passed to the map page. Distance and drive time text is shown as plain text. | Jest tests with a malformed answer, a missing line, a wrong type and a very long text. | W3, Q3 A |
| NFR1.11 | The map page receives the route line and pins only as the JSON messages U4 defined (NFR1.8 of U4): the Optimize Routes and Work screens add two message kinds (route line, tick colour) with their own shape checks, and an unknown or malformed message is ignored. A stop name holding quotes, `</script>` or markup is shown as plain text. | Jest test of the message builder and handler with those names. | U4 NFR1.7, NFR1.8 |

## Data stored on the tablet

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.12 | Ticks are kept as JSON in the ordinary local store (AsyncStorage) behind the storage service, per server, user and week. A tick key is the visit date and the visit id only; it holds no agent name or address. | Jest test of the stored shape. | Q2 A, W5 step 3 |
| NFR1.13 | Ticks stay on the tablet after sign-out, as Flutter does. They are stored per server and user, so another rep who signs in sees only their own ticks. Sign-out still removes the scheduler, the search data and the call plan copy (U4), the user data and the credentials. This decision is an exception to the plain reading of AC2.5.1 and is recorded here and in `contract-summary.md` so the sign-out Unit keeps the tick keys. | Jest test that sign-out keeps tick keys and removes the scheduler and the copy; test that a second user sees none of the first user's ticks. | Q2 A, W5 step 8 |
| NFR1.14 | Ticks of a finished week are deleted when a new week starts, the first time Work opens in that week and when the app starts. A tick whose visit is no longer in the week is dropped after each read. Stored ticks do not pile up. | Jest test with stored past weeks that they are removed on open and on start. | Q2 A, W5 steps 5 and 6 |
| NFR1.15 | A stored tick record that cannot be read as the expected JSON is ignored and removed, and the week starts with no ticks. | Jest test with a corrupt stored value. | W5 |
| NFR1.16 | The route results are held in memory only and are never written to the tablet. | Review; Jest test that no route result reaches the store. | W2, W3 |
| NFR1.17 | Mock fixtures for the directions answer and for the week reads contain invented agents, addresses, coordinates and visit ids only. | Review in the pull request; credential search script. | U2 NFR1.11 |

## Logging

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.18 | No agent name, number, address, coordinate, visit id, tick key, route line or Google key is written to a log. Logs may carry the call kind, the server code, the day, the count of stops and the failure kind. | Jest test with a logging spy over a route request, a create call and a tick. | NFR1 |

## Privacy

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR6.1 | No prospect data is read, stored or sent by this Unit. | Review of the Unit's calls. | NFR6 |
| NFR6.2 | The tablet's position is read only when Optimize Routes or Work opens, is held in memory only, and is not written to the tablet, a log or a payload. | Jest test that no store write or log line carries the position. | U2 NFR1.1, W2 step 2 |

## Threat considerations

- A double tap or a second tablet creating the same week twice: the single-flight rule (NFR1.3) and the existing-week check (NFR1.4) stop the common cases; two tablets creating at the same moment is not stopped by this Unit and is left to the server. [assumption]
- A lost or shared tablet: ticks hold visit dates and ids only and are tied to the user, so they reveal nothing about agents; credentials stay in the keychain. [assumption]
- A hostile or odd Google answer (huge line, wrong types, markup in names): checked, decoded safely and shown as text (NFR1.10, NFR1.11). [assumption]

## Assumptions & Open Questions

- The Google key restriction (NFR1.8) is open until release.
- Certificate pinning is not required for this Unit, as in U2 and U4. [assumption]
- The exception to AC2.5.1 (NFR1.13) needs the sign-out Unit's code to keep the tick keys; U1 owns sign-out, so the change is reviewed by the other developer in the pull request. [assumption]
