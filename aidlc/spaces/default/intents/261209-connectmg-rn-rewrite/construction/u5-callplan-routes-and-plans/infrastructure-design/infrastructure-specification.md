# Infrastructure Specification: u5-callplan-routes-and-plans (U5)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` from NFR Design, the component catalogue `components.md`, `functional-spec.md` and `contract-summary.md`. Answer Q1 is in `infrastructure-design-questions.md`. U5 runs inside the same installed tablet app as U1, U2 and U4. No cloud resource is created and no AWS service is selected. Only what U5 adds is listed; U1's build kinds, `.env` files and storage choices, U2's location setup, and U4's map page, WebView settings and `GOOGLE_MAPS_KEY` setting stay as they are.

## Deployment

| Facet | Choice | Rationale |
|-------|--------|-----------|
| Compute model | The installed React Native app on an Android tablet or iPad. The route line is drawn on U4's map page in its WebView. No server, container or function of our own. | The back end and Google are existing services (contract-summary E1, E2). |
| Networking | Outbound HTTPS only: getCallPlan (R3, read) and createCallPlan (W1, write, blocked in development) through the U1 gateway; Google Directions through `fetch` with a 20 s abort timer; the map page's existing Google Maps JavaScript loads. Inbound: none. | functional-spec W2 to W6; security-design Google Directions Source. |
| Storage strategy | On the tablet only: ticks as JSON in AsyncStorage under keys `callPlanTicks:<server>:<userHash>:<weekStart>`. Route results and the tablet position are held in memory only. | security-design Ticks on the Tablet. |
| Build kinds | Unchanged from U1: development and release. The write guard blocks createCallPlan in development; tests mock every call. | Project rules, NFR1.1. |
| Settings files | No new setting name. The Directions call uses the existing `GOOGLE_MAPS_KEY` (Q1 A). Non-secret app settings added: directions timeout 20 s, waypoint limit 23, origin distance limit 100 km, ticks per week limit 1,000. | Q1 A; performance-design; security-design. |
| Google Cloud project | The project owner turns on the Directions API in the same Google Cloud project as the Maps JavaScript and Geocoding APIs, before this Unit's first test build. No console change is made by the developers. | Q1 A. |
| Map page packaging | Unchanged: `src/presentation/assets/map/map.html` is edited to add route mode and its messages, and `npm run build:map` generates `map.html.ts`. No Android or iOS asset change. | U4 Q2 A; security-design Map Page Messages. |
| Native setup | None added. No new library, permission or pod. | tech-stack-decisions. |
| Environments | No server environments of our own. In a development build the reads reach TX or FL and createCallPlan is blocked. Google Directions is called in every build that has the key. | Project rules. |
| IaC approach | None. | No infrastructure to provision. |
| Resource sizing | Not applicable; the 5 s Monday route, 20 s week, 0.5 s tick and selection targets are the limits. | performance-design. |
| Device support | Android 10 or later and iPadOS 16 or later, as in U1. | NFR5.1. |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---------|------|---------------|-------|
| Google Directions | Route order and line per day | `fetch` GET with a 20 s abort timer; `GOOGLE_MAPS_KEY` from config | Reached only through the directions source. The Directions API must be turned on for the key's project. |
| `react-native-webview` and the map page (U4) | Route line, numbered pins, tick colour, selection | Route mode with the five checked messages | Reached only through U4's map bridge. |
| AsyncStorage | Local key-value store | `callPlanTicks:*` keys | Reached only through the tick store via the storage service. |
| DASH servers TX and FL | Existing back end (consumed) | Form POSTs through the gateway | Not provisioned here. |
| Local mock transport | Tests and stopwatch runs | Fixtures for the directions answer and week reads with invented data; development and release guard doubles; U4's WebView test double | Built in Code Generation. |

No database, cache service, queue, search service, CDN, DNS or load balancer is created.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|-----------------|------------|----------------|-----------------|
| Map bridge and map page | U4 | U5 (route mode) | Map bridge module; U5 adds route mode and five messages, reviewed in the pull request |
| `GOOGLE_MAPS_KEY` setting | U4 | U5 (directions) | Config module only |
| Call plan data source | U4 | U5 (createCallPlan builder) | Module in `data`; U5 adds one builder |
| Sign-out storage clear | U1 | U5 (keeps `callPlanTicks:` keys) | Session sign-out; U5 changes it to skip the tick prefix, with a test |
| Fixtures for R3 | U4 | U5 tests | The shared fixtures folder from U1 |

## Traceability

See `traceability.json`. Requirements that need a resource or setting map to the rows above; requirements about code behaviour map to the design documents and are marked N/A with the reason.

## Assumptions & Open Questions

- The Directions API is turned on by the project owner before the first test build of this Unit (Q1 A). [assumption]
- U1's sign-out clear method is read in Code Generation before the change is sized (NFR Design R-08). [assumption]
