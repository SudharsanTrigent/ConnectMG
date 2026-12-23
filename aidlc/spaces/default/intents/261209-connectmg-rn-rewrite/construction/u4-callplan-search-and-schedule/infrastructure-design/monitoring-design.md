# Monitoring Design: u4-callplan-search-and-schedule (U4)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md` in this folder and `functional-spec.md`. No observability design was produced for this UI Unit. As in U1 and U2, no new monitoring is added: problems show on the screen with Retry, and the logger keeps the call kind, the server code and the failure kind on the device only.

## Metrics and KPIs

| Metric | Source | Threshold | Why it matters |
|--------|--------|-----------|----------------|
| Search Results open time | Stopwatch on a release build, server answering in 1.5 s | 3 s (NFR7.1) | The main search target |
| App share after the answer | Jest test with a 200-row mock | Parse, save and render without other waits (NFR7.1) | The 1 s app budget |
| Map pins shown | Stopwatch, page already loaded | 2 s for 200 pins (NFR7.2) | Map usability |
| Scheduler change shown | Jest test and manual timing | 0.5 s, no call (NFR7.3) | Planning feels immediate |
| List filter | Jest test | No call for 200 rows (NFR7.4) | No server load while typing |
| Reads per entry point | Jest tests counting gateway calls | As listed in NFR7.5 | Bounds load on the servers |
| Place search calls | Jest test | One per search tap (NFR7.6) | Bounds Google calls |
| Today's visit id | Jest test with fake timers | 100 ms from a fresh copy (NFR7.7) | Check-in speed for U7 |
| Line coverage | Jest coverage report | 80% on the whole suite (NFR3.1) | Team practice floor |

Hand measurements are recorded in the Build and Test results for this Unit, with device names, OS versions, build kind and numbers, as in U2.

## Alerts

| Alert | Condition | Severity | Routes to |
|-------|-----------|----------|-----------|
| Read failure message | getCallPlan or the agent search returns a typed failure | Information to the rep | The screen shows the message with Retry and keeps what it had |
| "No place found for this search" | Geocoding answers with no result | Information to the rep | Set Region keeps the previous centre |
| "Map is not available" | No `GOOGLE_MAPS_KEY`, or the page fails to load | Information to the rep | List View and the scheduler keep working |
| Development notice | updateVisits blocked by the guard | Information to the rep | "This change was not sent to the server because this is a development build." |
| Warning log line | The logger records a failure kind and server code | Local only | Stays on the device |

No paging or alert delivery exists.

## SLIs and SLOs

| SLI | SLO target | Measurement window |
|-----|------------|--------------------|
| Search Results opened after Show Results | Within 3 s on a good connection | Median of 5 searches per tablet type, release build |
| Map pins drawn | Within 2 s, page already loaded | Median of 5 switches per tablet type |
| Gateway reads per Call Plan home open | 1 | Every Jest run |

No live SLO tracking exists; these are measured at the Unit's checkpoint.

## Logs and Tracing

- The U1 logger is the only log writer. Fields: level, tag, kind, server code, failure kind. Never an agent name, number, address, coordinate, typed place, the geocoding address or the key.
- The WebView console is not forwarded to the app (no `onConsoleMessage`), and the map page copy has no console output of data.
- No tracing and no dashboards exist.

## Assumptions & Open Questions

- Field monitoring is out of scope until field testing is planned. [assumption]
