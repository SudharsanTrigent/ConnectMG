# Monitoring Design: u6-summary (U6)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md` in this folder, `components.md`, `functional-spec.md` and `contract-summary.md`. As in U1 to U5, there is no monitoring service: the app has no back end of our own and no crash or analytics service is added. Monitoring means what the rep sees on screen, the on-device logs, and the measurements written in the Build and Test results.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|--------|--------|-----------|----------------|
| Record block and production block time | Stopwatch on a build with mock transport and Jest | Each shows a result or an error with Retry within 5 s of opening | NFR7.1 |
| Calls when Summary opens | Jest call counter | At most 2; none when the agent and production are cached | NFR2.3 |
| Period switch (Monthly, YTD, ITD) | Jest and stopwatch | 1 s, no gateway call | NFR7.2 |
| Previous Notes first rows | Stopwatch with 344 invented notes | 1 s; newest 50, "Show more" adds 50 | NFR7.3 |
| Edit dialog open | Jest and stopwatch | 1 s, no gateway call | NFR7.4 |
| Edit calls sent in development and test | Jest call counter over the fake gateway | Zero | NFR1.1, NFR1.4 |
| Line coverage | `test:coverage` | 80% on the whole suite | Team practice |

## Alerts

| Alert | Condition | Severity | Routes to |
|-------|-----------|----------|-----------|
| Block failed | Record or production read fails | Shown on screen | The rep: message and Retry on that block; the other block stays |
| Edit refused | Development or test build, test account, or missing setting | Shown on screen | The rep: the matching notice ("Editing is not set up in this build" for a missing setting) |
| Edit failed | `server` or `network` failure in a release build | Shown on screen | The rep: message and Retry |
| Coverage below the floor | `check` fails | Blocks the pull request | The developer |

No alert leaves the tablet.

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|-----|-----------|--------------------|
| Each Summary block shown within 5 s on a good connection | Every run passes | Each measurement in Build and Test |
| Period switch and dialog open within 1 s | Every run passes | Each measurement in Build and Test |
| No edit call is made in development or test | Zero edit calls on the fake gateway (Jest counter). Development builds rely on the edit guard and the U1 gateway block of W5 to W10, which Jest tests cover | Every test run |

## Logs & Tracing

- Logs go through U1's logger to the device console in development builds only, with fixed text and these fields: call kind and server code. No agent data, note, contact, edit value or username (NFR1.5).
- No tracing. No dashboard. Measurements are written in the Build and Test results with the emulator or tablet and network used.

## Assumptions & Open Questions

- A crash or analytics service is out of scope until distribution is planned, as the team decided. [assumption]
