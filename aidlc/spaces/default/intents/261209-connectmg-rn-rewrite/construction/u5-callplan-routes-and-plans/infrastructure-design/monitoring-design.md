# Monitoring Design: u5-callplan-routes-and-plans (U5)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md` in this folder, `components.md`, `functional-spec.md` and `contract-summary.md`. Answer Q1 is in `infrastructure-design-questions.md`. As in U1, U2 and U4, there is no monitoring service: the app has no back end of our own and no crash or analytics service is added. Monitoring means what the rep sees on screen, the on-device logs, and the measurements written in the Build and Test results.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|--------|--------|-----------|----------------|
| Monday route time on Optimize Routes | Stopwatch on a release build, one Android tablet and one iPad | 5 s with Google answering in 2 s | NFR7.1 as narrowed in performance-design |
| Monday line time on Work after the week read | Stopwatch on a release build | 5 s | NFR7.1 as narrowed |
| Whole week route time | Stopwatch with 5 days answering normally | 20 s | NFR7.2 |
| Tick and selection response | Stopwatch and Jest | 0.5 s | NFR7.4, NFR7.6 |
| Google calls per opening | Jest call counter | One per day with stops | NFR7.5 |
| Line coverage | `test:coverage` | 80% on the whole suite | NFR3.1 |

## Alerts

| Alert | Condition | Severity | Routes to |
|-------|-----------|----------|-----------|
| Day not optimized | A Google error, timeout or bad answer for a day | Shown on screen | The rep: the day's message and Retry, chip "Not optimized" |
| Directions not available | `config` failure (no key) or `REQUEST_DENIED` on every day | Shown on screen | The rep sees the message; the developer checks the key and that the Directions API is turned on (Q1 A) |
| Create or update failed | `server` or `network` failure in a release build | Shown on screen | The rep: message and Retry |
| Development block | `blockedByGuard` on createCallPlan | Shown on screen | The rep: the development notice |
| Coverage below the floor | `check` fails | Blocks the pull request | The developer |

No alert leaves the tablet.

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|-----|-----------|--------------------|
| Monday route shown within 5 s on a good connection | Every stopwatch run passes | Each measurement in Build and Test |
| Week routes shown within 20 s on a good connection | Every stopwatch run passes | Each measurement in Build and Test |
| No data-changing call other than check-in and check-out reaches a real server in development | No exception | Every development build |

## Logs & Tracing

- Logs go through U1's logger to the device console in development builds only, with fixed text and these fields: call kind, server code, day, stop count, failure kind, Google status word (security-design Logging). No agent data, visit id, coordinate, line text or key.
- No tracing. A day's request is tied to its result by the in-memory token (week, server code, epoch), not by a trace id.
- No dashboard. The measurements are written in the Build and Test results with the tablets and network used.

## Assumptions & Open Questions

- A crash or analytics service is out of scope until distribution is planned, as the team decided. [assumption]
