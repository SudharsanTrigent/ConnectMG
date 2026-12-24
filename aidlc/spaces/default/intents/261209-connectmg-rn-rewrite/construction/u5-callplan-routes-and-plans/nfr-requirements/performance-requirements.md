# Performance Requirements: u5-callplan-routes-and-plans (U5)

Answers: Q1 (A) in `nfr-requirements-questions.md`. Workflow references (W1 to W7) are to `functional-spec.md` of this Unit, and the NFR IDs are those of `requirements.md`. This is a UI Unit that reads from the servers and Google, sends one write, and keeps small JSON records on the tablet, so scalability, reliability and observability files are not produced. The earlier rules still hold and are not repeated: the 30 second call timeout (U1 NFR2.1), the tablet floor, and U4's rules for the getCallPlan reads and the map page messages.

## Targets

| ID | Requirement | Measure | Source |
|----|-------------|---------|--------|
| NFR7.1 | On a good connection, the selected day's route and line appear within 5 seconds of opening Optimize Routes or Work, when Google answers within 2 seconds. The app's own share (building the request, decoding the line, applying the order and sending the pins to the map page) is at most 0.5 second after Google's answer arrives. | Stopwatch run on one Android tablet and one iPad against a Google answer within 2 seconds. Jest test with a mock answer that decoding and ordering finish with no waiting on anything else. | Q1 A, W2 step 3, W3, W6 step 3 |
| NFR7.2 | On a good connection, the whole week (up to 5 days with agents) has its routes within 20 seconds of opening. The days are asked one after another, Monday to Friday, so the selected day is not delayed by the days after it when it comes first; when the rep selects a later day that is still waiting, that day is asked next before the remaining days. | Stopwatch run with 5 mock days answering in 2 seconds each. Jest test that the selected day moves to the front of the queue. | Q1 A, W2 step 3 |
| NFR7.3 | The screen is usable while days are still loading. Back to List, Create Call Plan, Update Call Plan, the day chips and the stop rows respond within half a second at all times, and no button waits for the route requests. | Jest test that every button handler runs while a route mock has not answered; manual timing on one tablet. | Q1 A, W2 steps 3 and 6 |
| NFR7.4 | Ticking a visit in Work updates the row, the pin colour and the "N of M visited" line within half a second. Ticking sends no server call. | Jest test that the tick store updates in the same tick with no gateway call; manual timing on one tablet. | W5 step 3 |
| NFR7.5 | Send calls are bounded. Create Call Plan sends one getCallPlan read (the check) and then one createCallPlan call; Update Call Plan sends one createCallPlan call and no read; Work sends one getCallPlan read per week opened. Each route request is one Google call per day, and a day is asked again only on a change of its agents or a Retry. | Jest tests counting gateway and Google calls at each entry point. | W2 step 4, W4, W5 step 1 |
| NFR7.6 | Selecting a row or a pin updates the highlight on the list and the map within half a second and sends no call. | Jest test that selection changes send no call and send one small message to the map page. | W7 |
| NFR7.7 | The map page receives the day's pins and its line in one message each, and a later change (a tick, a selection) sends one small message with the changed visit only, not the whole list. | Jest test of the messages sent on open and on one tick. | W6, U4 NFR7.8 |
| NFR2.1 | Every Google directions call keeps a 20 second timeout (as Flutter does), and every server call keeps the 30 second timeout through the gateway (U1). A timeout gives a `network` failure with a visible message and a Retry on that day only. | Jest tests that a never-answering mock ends in the failed state with Retry. | U1 NFR2.1, W3 step 7 |
| NFR2.2 | A failed route, week read or send keeps what was already on screen (the stop rows, the rep's order, the scheduler, the ticks) and shows its own error with Retry. | Jest tests of a failing request with old values present. | W3 step 8, W4 step 8, W5 step 2 |
| NFR2.3 | A route answer that arrives after the rep left the screen, switched server or signed out is dropped and cancelled, so a late answer never changes the next screen's state. | Jest test with a late mock answer after each of the three events. | W3 step 10, W4 step 9 |

## Notes

- The targets are checked on a release build on a good connection. Development builds are slower and are not measured.
- The five route calls are sequential, as in Flutter, which keeps the Google request rate low and the order of results simple. Running them in parallel would shorten the week but is not asked for. [assumption]
- The first load of the map page can be longer than the 5 second target when the page is not yet loaded in the session; U4 records the same case. The first load is measured and recorded, not counted as a breach. [assumption]

## Assumptions & Open Questions

- "Good connection" is not tied to a network speed. The developers record the tablets and network used with the first measurement, as in U2 and U4. [assumption]
- The 2 second Google answer time used in NFR7.1 and NFR7.2 is an assumption for planning; the real time depends on Google and the number of stops. [assumption]
