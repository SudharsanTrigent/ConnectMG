# Infrastructure Specification: u2-home-and-agents (U2)
Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` from NFR Design, the component catalogue `components.md`, the functional-spec (`functional-spec.md`) and `contract-summary.md`. Answers Q1 to Q4 are in `infrastructure-design-questions.md`. U2 runs inside the same installed tablet app as U1. No cloud resource is created and no AWS service is selected. Only what U2 adds to U1's infrastructure is listed here; the build kinds, the `.env` settings, the keychain and AsyncStorage choices of U1 stay as they are.
## Deployment
| Facet | Choice | Rationale |
|-------|--------|-----------|
| Compute model | The installed React Native app on an Android tablet or iPad. No server, container or function of our own. | The back end already exists (contract-summary E1). |
| Networking | Outbound HTTPS form calls through the U1 gateway: visit stats (R4), location search (R5), name search (R6), agent access (R7) and reports (R8). All are reads. Inbound traffic: none. | Functional-spec W2 to W7. |
| Storage strategy | On the tablet only: the recently viewed lists in AsyncStorage (two keys, one per server). The position, the agent record cache and the search results are in memory only. | security-design: Stored Data, Position. |
| Build kinds | Unchanged from U1: development and release. The Jest run is not a build and mocks every call. | U1 Q1 A. |
| Settings files | Unchanged. U2 adds named app settings (not secrets) for the Goals targets (30 and 130), the search row limit (50), the search wait (400 ms) and the position limits (5 s). Home reloads every time it comes back into view (NFR Design Q1 B), so no reload age is set. They live in the app settings file with the other non-secret settings. | functional-spec W3; performance-design. |
| Native setup | Android: fine and coarse location permissions in the manifest, no background permission. iOS: `NSLocationWhenInUseUsageDescription` with "ConnectMG uses your location to show agents near you.", and `pod install` on macOS. Checked by hand on one Android tablet and one iPad before the checkpoint approval, with the result noted in the code summary (Q1 A). | tech-stack-decisions, NFR1.3. |
| Environments | No server environments of our own. In a development build every call here is a read, so all of them reach TX or FL. Tests use mocks only. | Project rules, NFR1.5. |
| IaC approach | None. | No infrastructure to provision. |
| Resource sizing | Not applicable. The Home 5 second, search 400 ms and tap 1 second targets are the only limits (performance-design). | NFR7.1 to NFR7.4. |
| Device support | Android 10 or later and iPadOS 16 or later, as in U1. An Android tablet without Google Play services is handled by the system location manager fallback. | NFR5.1, Q5 of NFR Design. |
## Infrastructure Services
| Service | Role | Configuration | Notes |
|---------|------|---------------|-------|
| `react-native-geolocation-service` | Reads the foreground position | Normal mode, then the system location manager when Play services are missing; 3 s plus 2 s limit | Added by this Unit; reached only through the Location source. |
| Android permission API and iOS location permission | Foreground location consent | Foreground only | Background permission is U7's. |
| AsyncStorage | Local key-value store | Two recently viewed keys (`recentlyViewedAgentsTX`, `recentlyViewedAgentsFL` or equivalent) | Reached only through the U1 LocalStore, used by the Recent store. |
| DASH servers TX and FL | Existing back end (consumed) | Form POSTs through the gateway | Not provisioned here. |
| Local mock transport | Tests and the stopwatch runs | Mock fixtures for R4 to R8 with invented data | Built in Code Generation. |
No database, cache service, queue, search service, CDN, DNS or load balancer is created.
## Shared Infrastructure
| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|-----------------|------------|----------------|-----------------|
| Location provider (C4) and the held position | U1 (moved from U2 in the Units re-plan) | U2, U4, U7 | TypeScript interface C4; `currentPosition()` always reads a fresh position |
| Agent Directory (C5): search and record cache | U1 (read side, moved from U2 in the Units re-plan) | U2, U4, U6, U7 | TypeScript interface C5 |
| Agent Directory (C5): recently viewed lists | U2 | U6 | TypeScript interface C5 |
| Metrics (C6) | U2 | U6 (agent production only) | TypeScript interface C6 |
| Mock fixtures for R4 to R8 | U2 | U4, U6, U7 tests | The shared fixtures folder from U1 |
## Traceability
See `traceability.json`. Requirements that need a resource or setting map to the rows above; requirements about code behavior map to the design documents and are marked N/A here with the reason.
## Assumptions & Open Questions
- The exact storage key names for the two recently viewed lists are set in Code Generation; the old Flutter names are used as a guide. [assumption]
- The iOS part of the native setup can only be done on macOS. [assumption]
- The iOS build is not working yet (the iOS project uses Swift Package Manager, which cannot build four of the app's native libraries), so the iPad part of the hand check waits for that separate change. [assumption]
