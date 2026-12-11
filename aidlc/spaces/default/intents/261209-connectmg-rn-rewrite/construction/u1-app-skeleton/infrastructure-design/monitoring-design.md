# Monitoring Design: u1-app-skeleton (U1)

Inputs: `performance-design.md` and `security-design.md` (NFR Design), `logical-components.md`, `infrastructure-specification.md` in this folder and the functional-spec (`functional-spec.md`). Answer Q3 (A) in `infrastructure-design-questions.md`: no crash or analytics service in this Unit. No observability design was produced for this UI Unit, so this file covers only what the Unit itself can show.

## Approach

Problems are noticed on the screen by the rep and on the device by the logger. Nothing is sent off the tablet. A crash-reporting service is revisited when field testing is planned.

## Metrics and KPIs

| Metric | Source | Threshold | Why it matters |
|--------|--------|-----------|----------------|
| Start to Login or Home | Stopwatch on a release build against the local mock server | 4 s with a 2 s server answer (NFR7.1) | The only start target |
| Tap to visible result | Manual timing on one tablet of each kind | 1 s (NFR7.2) | Moon, server and tab buttons |
| Call timeout | Jest test with fake timers | 30 s (NFR2.1) | Bounds how long a screen waits |
| Line coverage | Jest coverage report | 80% (NFR3.1) | Team practice floor |

These are checked by hand or in tests; there is no live collection.

## Alerts

| Alert | Condition | Severity | Routes to |
|-------|-----------|----------|-----------|
| Failure message on screen | A call returns a typed failure | Information to the rep | The rep sees a plain message with Retry |
| Warning or error log line | Logger records a failure kind and server code | Local only | Stays on the device |
| Configuration problem | A required setting is missing at start | Blocking | The Configuration Problem screen names the setting (never its value) |

No paging or alert delivery exists.

## SLIs and SLOs

| SLI | SLO target | Measurement window |
|-----|-----------|--------------------|
| Start time to a usable screen | 4 s with a 2 s server answer | Median of 5 cold starts per measurement |
| Tap response without a server call | 1 s | Each measurement session |

No availability SLO is set: the servers are not ours.

## Logs and Tracing

| Item | Design |
|------|--------|
| Log writer | One logger module (NFR1.8); event names, failure kinds and server codes only; no form body, header or URL query |
| Release level | Warnings and errors only |
| Retention | None beyond the device's own log buffer; no log shipping |
| Tracing | None. There is no call chain across services of ours |
| Dashboards | None |

## Assumptions & Open Questions

- When field testing is planned, a crash-reporting service is chosen with a privacy review of what leaves the tablet. [assumption]
