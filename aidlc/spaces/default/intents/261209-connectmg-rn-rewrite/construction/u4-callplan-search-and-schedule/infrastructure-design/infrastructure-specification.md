# Infrastructure Specification: u4-callplan-search-and-schedule (U4)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` from NFR Design, the component catalogue `components.md`, `functional-spec.md` and `contract-summary.md`. Answers Q1 and Q2 are in `infrastructure-design-questions.md`. U4 runs inside the same installed tablet app as U1 and U2. No cloud resource is created and no AWS service is selected. Only what U4 adds is listed; U1's build kinds, `.env` files, keychain and AsyncStorage choices and U2's location setup stay as they are.

## Deployment

| Facet | Choice | Rationale |
|-------|--------|-----------|
| Compute model | The installed React Native app on an Android tablet or iPad, with a WebView for the map page. No server, container or function of our own. | The back end and Google are existing services (contract-summary E1, E2). |
| Networking | Outbound HTTPS: getCallPlan (R3, read) and updateVisits (W2, write, blocked in development) through the U1 gateway; the location search (R5) through U2's Agents; Google Geocoding through `fetch`; Google Maps JavaScript, tiles and images loaded by the WebView. Inbound: none. | functional-spec W1 to W8; security-design Map Page and WebView. |
| Storage strategy | On the tablet only: scheduler, last search results and call plan copy as JSON in AsyncStorage, keys `callplan.<server>.<userHash>.<kind>`. The tablet position and a position-based centre are in memory only. | security-design Stored Data. |
| Build kinds | Unchanged from U1: development and release. The write guard blocks updateVisits in development; tests mock every call. | Project rules, NFR1.1. |
| Settings files | `GOOGLE_MAPS_KEY` added to the `.env` file of each build kind, supplied by the project owner; `.env.example` lists the name with an empty value. Non-secret app settings added: map base address `https://connectmg.local/map/`, geocoding timeout 20 s, Home refresh skip 1 minute, radius range 10 to 1000, max agents 200. | Q1 A; performance-design. |
| Map page packaging | `src/presentation/assets/map/map.html` is the editable page. `npm run build:map` generates `src/presentation/assets/map/map.html.ts` exporting the page text; it ships in the JavaScript bundle. No Android or iOS asset change. | Q2 A. |
| Native setup | `react-native-webview` added; `pod install` on macOS for iOS. No new Android permission (the map uses the network only); the location permissions are U2's. Checked by hand on one Android tablet and one iPad before the checkpoint. | tech-stack-decisions. |
| Environments | No server environments of our own. In a development build the reads reach TX or FL and updateVisits is blocked. Google calls go to Google in every build that has the key. | Project rules. |
| IaC approach | None. | No infrastructure to provision. |
| Resource sizing | Not applicable; the 3 s search, 2 s map, 0.5 s change and 100 ms lookup targets are the limits. | performance-design Performance Budget. |
| Device support | Android 10 or later and iPadOS 16 or later, as in U1. | NFR5.1. |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---------|------|---------------|-------|
| `react-native-webview` | Hosts the map page | Settings from security-design: origin list, navigation filter, file access off, debugging only in development | Reached only through the map bridge. |
| Google Maps JavaScript | Map tiles and pins in the WebView | Loaded by the page with `GOOGLE_MAPS_KEY` | Key not restricted for now; release open item. |
| Google Geocoding | Place search | `fetch` with a 20 s abort timer | Reached only through the geocoding source. |
| AsyncStorage | Local key-value store | `callplan.*` keys per server, user hash and kind | Reached only through U1 LocalStore via the planning store. |
| DASH servers TX and FL | Existing back end (consumed) | Form POSTs through the gateway | Not provisioned here. |
| Local mock transport | Tests and stopwatch runs | Fixtures for R3, R5 and geocoding with invented data; a WebView test double | Built in Code Generation. |

No database, cache service, queue, search service, CDN, DNS or load balancer is created.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|-----------------|------------|----------------|-----------------|
| Scheduler state (C8) | U4 | U5 | TypeScript interface C8 |
| Call plan lookup and copy (C7) | U4 | U7, the app shell (Home focus), U5 (refresh after create) | TypeScript interface C7 |
| Map bridge and map page | U4 | U5 (route view) | Map bridge module; U5 adds its own messages for the route |
| `GOOGLE_MAPS_KEY` setting | U4 | U5 (directions) | Config module only |
| Fixtures for R3 | U4 | U5, U7 tests | The shared fixtures folder from U1 |

## Traceability

See `traceability.json`. Requirements that need a resource or setting map to the rows above; requirements about code behaviour map to the design documents and are marked N/A with the reason.

## Assumptions & Open Questions

- The `.env` value of `GOOGLE_MAPS_KEY` is supplied by the project owner before the first build that shows a map. [assumption]
- The iOS part of the native setup can only be done on macOS. [assumption]
