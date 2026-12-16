# Performance Requirements: u1-app-skeleton (U1)

Answers: Q1 (A), Q2 (B) in `nfr-requirements-questions.md`. Workflow references (W1, W6, W7) are to the functional-spec (`functional-spec.md`) and the NFR IDs are those of `requirements.md`. This is a UI Unit with no stored data growth, so scalability, reliability and observability files are not produced. The server call timeout and failure display (NFR2) are kept here because they bound how long a screen can wait.

## Targets

| ID | Requirement | Measure | Source |
|----|-------------|---------|--------|
| NFR7.1 | Login or Home is usable within 4 seconds of tapping the app icon on a mid-range tablet, with the 2-second splash included, when the server answers within 2 seconds. | Stopwatch or profiler run on one Android tablet and one iPad, release build, mock or real server answering in 2 seconds. Median of 5 cold starts. | Q1 A, Functional Design W1 |
| NFR7.2 | A tap that needs no server call (moon button, server button, tab bar) shows its result within 1 second. No scrolling target is set. | Manual timing on one tablet of each kind, plus a Jest test that the theme and tab state change synchronously. | Q2 B |
| NFR2.1 | Every server call has a 30 second timeout. A timeout or lost connection returns a `network` failure with a visible message and a Retry button. | Jest test with a mock transport that never answers; the failure appears at 30 seconds (fake timers). | Functional Design W6.6, W7 |
| NFR2.2 | At start, a slow server holds the splash for at most 30 seconds, after which the app routes by the failure kind (W1 step 6). | Jest test of Session start with a delayed mock. | Functional Design W1.6 |
| NFR2.3 | A screen that already holds loaded data keeps showing it when a later call fails. | Jest test of the four screen states (loading, empty, error, partial). | Functional Design W7.3 |

## Notes

- The 4-second start target is met only when the server answers within 2 seconds. A slower server can hold the splash up to the 30 second timeout (NFR2.2); this is accepted and not a breach of NFR7.1.
- The start target is checked in a release build. Development builds are slower and are not measured.
- No target is set for scrolling smoothness (Q2 B). It is to be measured in a later Unit that has long lists; no value is invented here.

## Assumptions & Open Questions

- "Mid-range tablet" is not tied to a model. The two developers pick one Android tablet and one iPad and record them with the first measurement. [assumption]
