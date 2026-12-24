# Monitoring Design: u2-home-and-agents (U2)
Inputs: `performance-design.md` and `security-design.md` (NFR Design), `logical-components.md`, `infrastructure-specification.md` in this folder and the functional-spec (`functional-spec.md`). Answer Q4 (A) in `infrastructure-design-questions.md`: no new monitoring in this Unit, as in U1. No observability design was produced for this UI Unit, so this file covers only what the Unit itself can show.
## Approach
Problems are noticed on the screen by the rep and on the device by the logger. Nothing is sent off the tablet. The logger keeps the call kind and the server code only: never a position, a search text, or an agent field (security-design). A crash-reporting service is revisited when field testing is planned.
## Metrics and KPIs
| Metric | Source | Threshold | Why it matters |
|--------|--------|-----------|----------------|
| Home block time | Stopwatch on a release build against a server answering in 2 s | 5 s per block (NFR7.1) | The main Home target. The nearby card can take up to 10 s in the worst case (position read plus search). |
| Search wait | Jest test with fake timers | No call before 400 ms, none below 3 characters (NFR7.2) | Limits calls while typing |
| Search answer time | Stopwatch | 5 s after the call is sent (NFR7.2) | Search usability |
| Period switch and row tap | Jest test and manual timing | No call, 1 s (NFR7.4) | Tiles change at once |
| Calls on Home load | Jest test counting gateway calls | At most 4 (NFR2.3) | Keeps load small |
| Call timeout | Inherited from U1 | 30 s (NFR2.1) | Bounds how long a block waits |
| Line coverage | Jest coverage report | 80% on the whole suite (NFR3.1) | Team practice floor |
These are checked by hand or in tests; there is no live collection. Hand measurements are recorded in the Build and Test results for this Unit, with device names, OS versions, build kind and numbers (Q2 A).
## Alerts
| Alert | Condition | Severity | Routes to |
|-------|-----------|----------|-----------|
| Block failure message | A Home call returns a typed failure | Information to the rep | The block shows a plain message with Retry and keeps its old value |
| "Location is off" | Permission refused or position unreadable | Information to the rep | The nearby card shows the message and Open settings |
| Search failure | A search call returns a typed failure | Information to the rep | A message under the field; the typed text stays |
| Warning log line | The logger records a failure kind and server code | Local only | Stays on the device |
No paging or alert delivery exists.
## SLIs and SLOs
| SLI | SLO target | Measurement window |
|-----|------------|--------------------|
| Home block result or error shown | Within 5 s on a good connection | Median of 5 runs per tablet type, release build |
| Search results shown after the call | Within 5 s on a good connection | Median of 5 searches per tablet type |
| Home calls per load | At most 4 | Every Jest run |
No live SLO tracking exists; these are measured at the Unit's checkpoint.
## Logs and Tracing
- The logger from U1 is the only way to write a log line. Warnings and errors only in a release build. Fields: level, tag, kind, server code. No position, search text, agent name or number.
- No tracing and no dashboards exist.
## Assumptions & Open Questions
- Field monitoring (failure counts, crash reports) is out of scope until field testing is planned. [assumption]
- Until the iOS build works, the hand measurements are taken on the Android tablet only. [assumption]
