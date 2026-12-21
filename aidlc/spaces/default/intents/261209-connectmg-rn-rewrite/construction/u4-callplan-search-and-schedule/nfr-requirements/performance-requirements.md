# Performance Requirements: u4-callplan-search-and-schedule (U4)

Answers: Q1 (B), Q2 (C), Q3 (B) in `nfr-requirements-questions.md`. Workflow references (W1 to W8) are to `functional-spec.md` of this Unit, and the NFR IDs are those of `requirements.md`. This is a UI Unit that reads from the servers and Google and keeps small JSON records on the tablet, so scalability, reliability and observability files are not produced. The U1 and U2 rules still hold: the 30 second call timeout (U1 NFR2.1) and the tablet floor are not repeated beyond what this Unit adds.

## Targets

| ID | Requirement | Measure | Source |
|----|-------------|---------|--------|
| NFR7.1 | Search Results opens with its list within 3 seconds of Show Results on a good connection, for up to 200 agents, when the server answers within 1.5 seconds. The app's own share (building the call, parsing up to 200 rows, saving the results and drawing the first rows) is at most 1 second after the answer arrives. A server error answer is shown within the same 3 seconds; a server that does not answer is shown as a failure only at the 30 second timeout (NFR2.1). | Stopwatch run on one Android tablet and one iPad against a server answering within 1.5 seconds. Jest test with a 200-row mock that parsing and saving finish without waiting on anything else, and that the search sends one call. | Q1 B, W3 |
| NFR7.2 | Switching to Map View shows the map with every pin (up to 200 agents with valid coordinates) within 2 seconds. The pins are sent to the map page in one message, not one message per agent. | Stopwatch run on both tablets with a 200-agent mock. Jest test that one message carries the whole pin list. | Q1 B, Q2 C, W4 step 3 |
| NFR7.3 | Adding, removing (an agent with no saved visit) or moving an agent up or down shows in the day list and the pin colour within half a second. These actions send no server call. | Jest test that the scheduler updates in the same tick with no gateway call; manual timing on one tablet. | Q1 B, Q3 B, W5 steps 2 to 4 |
| NFR7.4 | Filtering the result list by name or number sends no call and updates the list within half a second for 200 rows. | Jest test with a 200-row mock that no gateway call is made. | W4 step 2 |
| NFR7.5 | getCallPlan reads are bounded at every entry point: Call Plan home sends one read on open (the current Monday to two months ahead), which also refreshes the copy; a week outside that range sends one read for that week only, once per visit to it; Edit and the card's week switcher send one read per week opened; Home focus sends one copy refresh, skipped when the copy was loaded less than 1 minute before; `todaysVisitId` sends at most one refresh per call; the Goals overlay sends at most one read per opening. | Jest tests counting gateway calls at each entry point. | W1 steps 2 and 3, W5 step 6, W6, W7, W8 |
| NFR7.6 | The place search sends one geocoding call per tap of the search button or the keyboard's search key, never per keystroke. | Jest test that typing sends no call. | W2 step 3 |
| NFR7.7 | `todaysVisitId` answers within 100 milliseconds from a copy loaded today (no call). When it must refresh, it answers within the 30 second call timeout. | Jest test with fake timers for both paths. | W7 steps 3 and 4 |
| NFR2.1 | Every server and Google call keeps a timeout: 30 seconds for the server calls through the gateway (U1), 20 seconds for geocoding. A timeout gives a `network` failure with a visible message and Retry. | Jest tests that a never-answering mock ends in the error state with Retry. | U1 NFR2.1, `api-documentation.md` E2 |
| NFR2.2 | A failed read keeps what was already on screen (the week markers, the results, the day lists) and shows its own error with Retry. | Jest tests of a failing reload with old values present. | W1 step 6, W4, W6 step 4 |
| NFR7.8 | The map page receives its agents in one message after it reports ready, and a later change (an agent scheduled or removed) sends one small message with the changed agent numbers only, not the whole list. | Jest test of the messages sent on open and on one add. | Q2 C, W4 step 3, W5 |

## Notes

- The targets are checked on a release build on a good connection. Development builds are slower and are not measured.
- The map page loads Google Maps JavaScript over the network the first time it opens; that first load is inside the 2 second target only when the page is already loaded once in the session. A cold first load can take longer and is measured and recorded, not counted as a breach. [assumption]
- The results list renders with a virtualised list so 200 rows scroll without the filter field lagging. No frame-rate target is set, as in U1 and U2. [assumption]

## Assumptions & Open Questions

- "Good connection" is not tied to a network speed. The developers record the tablets and network used with the first measurement, as in U2. [assumption]
