# Monitoring Design: u3-prospects (U3)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` from NFR Design, `functional-spec.md`, `components.md` and `contract-summary.md`. The answer to Q1 is in `infrastructure-design-questions.md`. The team has no monitoring service and no release automation yet (`team.md` Deployment), and U3 makes no network call, so nothing is sent to a monitoring back end. Monitoring for this Unit is the on-device log, the messages the rep sees, and the timed checks before the checkpoint.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|--------|--------|-----------|----------------|
| Import time, 1,000-row `.xlsx` and `.csv` | Hand-timed on one Android tablet and one iPad, release build, slowest of 3 runs | 3 s or less | NFR7.1 |
| Search, sort or page change, 1,000 rows | Hand-timed, same devices | 0.5 s or less | NFR7.2 |
| Tab open with a stored 1,000-row file | Hand-timed, same devices | 1 s or less | NFR7.3 |
| `exceljs` parse of the 1,000-row fixture under Hermes | Rough timing on an Android emulator and an iPad simulator in the feasibility check of `cicd-pipeline.md` (Q1); real timing at the hand check | 1.5 s or less | `performance-design.md` budget |
| Line coverage of U3 code | `npm run test:coverage` | 80% or more | NFR3.1 |

Results are written in the Build and Test results with the device names.

## Alerts

| Alert | Condition | Severity | Routes to |
|-------|-----------|----------|-----------|
| Import failed | Any W1 failure | Shown to the rep | The import message on the screen (`functional-spec.md` W1) |
| Stored file unreadable | W2 step 4 | Shown to the rep | The "could not be read" message |
| A timed target missed | A hand measurement above its threshold | Defect | The developer, recorded in Build and Test results |

There is no paging or remote alerting: the app has no monitoring back end.

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|-----|------------|--------------------|
| Import time for files up to 1,000 rows | 3 s or less | Each hand check before the Unit checkpoint |
| Table change time for files up to 1,000 rows | 0.5 s or less | Each hand check before the Unit checkpoint |

## Logs & Tracing

- U1's logger is the only log path. U3 adds one event, `prospects.importFailed`, written with the failure kind only. A failed store write uses U1's existing `store.failure` event. No file name, file type, header or cell value is logged (NFR1.1).
- Release builds keep warnings and errors only, as U1 set.
- No tracing: there is no request across services. No dashboard.

## Assumptions & Open Questions

- A monitoring back end is added later, when field testing and distribution are planned (`team.md` Deployment). [assumption]
