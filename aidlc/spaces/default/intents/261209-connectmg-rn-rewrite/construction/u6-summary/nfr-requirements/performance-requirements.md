# Performance Requirements: u6-summary (U6)

Answers: Q1 (A) and Q3 (B) in `nfr-requirements-questions.md`. Workflow references (S1 to S9) are to `functional-spec.md` of this Unit, and the NFR IDs are those of `requirements.md`. This is a UI Unit with one record read, one production read and edits that are release-build only, so scalability, reliability and observability files are not produced. The U1 rules (30 second call timeout, NFR2.1 of U1) hold and are not repeated.

## Targets

| ID | Requirement | Measure | Source |
|----|-------------|---------|--------|
| NFR7.1 | Each Summary block (agent record, agent production) shows its result, or its error with Retry, within 5 seconds of Summary opening on a good connection. The two reads start together, so neither waits for the other. An agent already in the per-server cache shows its record at once, with no call. | Jest test that both reads start without waiting for each other (fake timers, one slow mock) and that a cached agent makes no record call. Stopwatch run on the Android tablet against a server answering within 2 seconds. | Q1 A, S1 steps 3 and 4 |
| NFR7.2 | Switching Monthly, YTD and ITD on the agent Performance Metrics sends no call and changes the tiles within 1 second. | Jest test that the switch makes no gateway call. | S3 step 1 |
| NFR7.3 | Previous Notes draws the newest 50 notes first; "Show more" adds 50 at a time, and the title keeps the full count. Opening Notes on an agent with 344 notes shows the first rows within 1 second on the reference tablet. | Jest test of 50, 100 and the end of the list with a 344-note fixture. Stopwatch run on the Android tablet. | Q3 B, S5 step 2 |
| NFR7.4 | An edit dialog opens within 1 second of its tap, filled from the record already held, with no call. | Jest test that opening a dialog makes no gateway call. | S4 to S8 |
| NFR2.1 | A Summary read keeps the 30 second gateway timeout; a timeout gives the `network` failure with a message and Retry, and the old values stay on screen. | Jest test with a never-answering mock. | U1 NFR2.1, S1 step 5, S2 step 2 |
| NFR2.2 | The record block and the production block fail on their own: one failing never hides or clears the other. | Jest tests of each block failing alone. | S1 step 3 |
| NFR2.3 | Summary sends at most 2 calls when it opens (the record read and the production read) and none when the agent is cached and production is already loaded for the selected period. | Jest test counting gateway calls. | S1 step 3 |

## Notes

- The 5 second target assumes a good connection and a server answering within 2 seconds. A slower server can hold a block in loading up to the 30 second timeout; that is accepted.
- Release-build edit timing is not measured: no edit is sent during development or testing (Functional Design Q1, Q8 and NFR Requirements Q2).
- Targets are checked on a release build signed in with the test account (which can read but not edit) on the Android tablet emulator. The iPad check waits for the iOS build. [assumption]

## Assumptions & Open Questions

- The Physical Address map loads the U4 map page in a WebView; its own load time is U4's map target and is not repeated here. [assumption]
