# Architecture

## Architecture Analysis

### System Overview

Two code bases share one repository.

- **Flutter DASH app** (`reference/flutter-windows/Amwins Dash App/`, read-only): a Windows desktop client. It talks directly to a legacy back end called OSIS (one server for Texas, one for Florida) with form-encoded POST requests and HTTP Basic auth, plus three outside services: Google Geocoding and Directions (REST), Google Maps JavaScript (inside a WebView), and Clickatell SMS (REST).
- **ConnectMG React Native app** (repo root): a stock RN 0.88.1 template (`App.tsx` renders `NewAppScreen`) with an empty layered folder skeleton under `src/`. It is the rewrite target for Android tablets and iPads.

### Architectural Style

Flutter app: clean-architecture layering in one process (presentation view models, domain use cases and repositories, data sources, core services) wired by a `get_it` service locator in `lib/core/services/dependency_injection.dart`. View models extend `BaseViewModel` (a `ChangeNotifier` with loading and error state) and are mostly lazy singletons, so tabs share state. Results use a hand-written `Either<Failure, T>`. In practice the layering leaks: several view models call data sources, storage and services directly (the summary view model takes twelve collaborators, including `AgentSearchRemoteDataSource` and `CheckInRemoteDataSource`), and a large part of the application state lives as JSON strings in `shared_preferences`.

React Native app: single-module RN app, New Architecture and Hermes enabled. The `src/` skeleton (`config`, `core`, `data`, `domain`, `presentation`) mirrors the Flutter layers one to one.

### Component Relationships

```mermaid
flowchart TD
  UI[Screens and widgets] --> VM[View models]
  VM --> UC[Use cases]
  VM --> SVC[Core services]
  VM --> DS[Data sources]
  UC --> REPO[Repositories]
  REPO --> DS
  DS --> NET[NetworkService http]
  NET --> EP[ApiEndpoints]
  EP --> SS[ServerStateService TX or FL]
  SS --> STORE[StorageService shared_preferences]
  SVC --> STORE
  SVC --> LOC[LocationService geolocator]
  SVC --> GMD[GoogleMapsDirectionsService]
  SVC --> SMS[SmsService Clickatell]
  SVC --> MAIL[EmailService mailto]
  NET --> OSIS[(OSIS TX or FL server)]
  GMD --> GOOG[(Google Directions and Geocoding)]
  SMS --> CLK[(Clickatell)]
  UI --> WV[Map WebView map.html]
  WV --> GJS[(Google Maps JS)]
```

Text fallback: screens and widgets call view models; view models call use cases, core services and data sources; use cases call repositories, which call data sources; data sources use `NetworkService`, which builds URLs and Basic auth through `ApiEndpoints`, which reads the TX or FL choice from `ServerStateService`, which persists it in `StorageService`. Location, Google Directions, SMS and email are core services. The OSIS server, Google and Clickatell are the external systems.

### Data Flow

- Reads: view model asks a use case or data source, the data source POSTs a form to `{base}/<path>` with `action` or table parameters, the response is parsed into a model or kept as a raw map, then stored in `shared_preferences` as a JSON string (for example `lastClosestAgent`, `call_plan_build_results`, `jsonOSISCallPlanWorkData`) and re-read by other screens.
- Writes: only through `CallPlanRemoteDataSource` (create call plan, update visits), `CheckInRemoteDataSource` (check in, check out) and `AgentSearchRemoteDataSource.updateAgentData` and `addAgentNote` (agentUpdate). See `api-documentation.md` for the WRITE table.
- Background: `LocationService` refreshes the GPS position every 247 seconds and runs two agent searches (8 agents within 0.155343 miles, and 50 agents within 0.7456454 miles stored as the check-out list), then calls `SummaryViewModel.updateUserCheckInStatus` (re-login poll and possible automatic check-out).
- Server switch: clears `lastClosestAgent`, `lastCheckOUTAgent`, agent cache and `lastPlaceViewedID`, saves the new state, re-fetches the call plan cache and forces location and agent search again.

### Key Design Decisions

- One POST-form protocol with an `action` field instead of REST verbs: HTTP method says nothing about whether a call writes. Writes must be recognised by `action` (`createCallPlan`, `updateVisits`, `checkIn`, `checkOut`, `agentUpdate`).
- No session token: every call re-sends Basic credentials that depend on the server; login returns a user record only (the stored `auth_token` is the email).
- Server choice is global mutable state read at call time (`ApiEndpoints` getters), not passed per request.
- Caches are keyed by user, week and server in `shared_preferences`; `AgentAccessService` keeps the agent record in memory and drops it when the server changes.
- Maps are a Google Maps JS page in a Windows WebView, driven by `executeScript` calls (`showMarker`, `hideMarker`, `updateMarkerVisibility`, `updateMarkerColors`, `navigateToLocation`, `focusAgent`) and polled JS variables (`agentToAdd`, `smsToSend`, `emailToSend`, `externalUrlToOpen`).
- Route optimization is Google Directions with `optimize:true` (needs two or more waypoints); the user's origin is used only when within 100 km of the agents' centre (Haversine).

### Improvement Opportunities

- Replace hard-coded secrets with build-time configuration or a secrets service; stop logging headers and bodies.
- Add a single write guard keyed by action name, so development and test builds cannot send the WRITE actions.
- Typed API client with request and response types and one error mapper; store the session in secure storage and do not persist the password.
- Separate pure logic (date keys, status-to-parameter mapping, route-order application, upload parsing, hours conversion) from state so it can be unit tested.
- Split `summary_view_model.dart` (3,686 lines) by concern (agent data, production, check-in, edits).

## Interaction Diagrams

### Login and server selection

```mermaid
sequenceDiagram
  participant U as Rep
  participant L as LoginScreen
  participant VM as LoginViewModel
  participant R as AuthRepository
  participant N as NetworkService
  participant E as ApiEndpoints
  participant O as OSIS server
  U->>L: enter username and password
  L->>VM: login
  VM->>R: login
  R->>N: postForm marketingRep
  N->>E: base URL and Basic header for TX or FL
  N->>O: POST username and password
  O-->>N: user record
  N-->>R: map
  R->>R: save user data and username locally
  R->>O: background getCallPlan for this week
  R-->>VM: UserEntity
  VM-->>L: success then Home
```

Text fallback: the rep submits credentials; the view model calls the repository; the network service asks `ApiEndpoints` for the TX or FL base URL and Basic header and posts the form; the server returns the user record; the repository stores user data locally, starts a background call plan fetch (read), and returns the user so the app opens Home.

### Call plan creation (WRITE path, blocked in dev and test)

```mermaid
sequenceDiagram
  participant U as Rep
  participant CP as CallPlanScreen
  participant B as CallPlanBuildViewModel
  participant T as CallPlanTableViewModel
  participant O as OptimiseRoutesViewModel
  participant G as Google APIs
  participant S as OSIS server
  U->>CP: choose week and Create
  CP->>S: getCallPlan for week (read)
  U->>B: set region and filters
  B->>G: geocode typed place (read)
  B->>S: agentSearch location (read)
  B-->>T: results saved as call_plan_build_results
  U->>T: add agents to weekdays
  T->>O: assigned agents by date
  O->>G: directions with optimize for each day (read)
  U->>O: confirm
  O->>S: getCallPlan check no plan exists (read)
  O->>S: createCallPlan (WRITE)
  O->>S: getCallPlan refresh cache (read)
```

Text fallback: the rep picks a week; the app reads the plan for that week; the rep sets a region (Google geocode) and searches agents on the server; results are stored locally and the rep schedules agents on weekdays; the optimise screen gets one Google route per day and reorders agents by `waypoint_order`; on confirm it first reads the week to make sure no plan exists, then sends the `createCallPlan` WRITE, then re-reads the plan.

### Summary, check-in and edits

```mermaid
sequenceDiagram
  participant U as Rep
  participant S as SummaryViewModel
  participant A as AgentAccessService
  participant O as OSIS server
  U->>S: open agent from Home or Call Plan
  S->>A: fetch agent by lastPlaceViewedID
  A->>O: agentAccess (read)
  S->>O: reports mobile_mktg_store (read)
  S->>O: marketingRep status poll (read)
  U->>S: edit rater competitors contact info or note
  S->>O: agentUpdate (WRITE)
  S->>O: agentAccess refresh (read)
  U->>S: check in
  S->>O: marketingRep status poll (read)
  S->>O: checkIn (WRITE)
```

Text fallback: opening an agent reads the agent record and last month's production and polls the rep's check-in status; edits send an `agentUpdate` WRITE and then re-read the agent record; check-in re-polls status, validates the 250 m nearby list, then sends the `checkIn` WRITE.

### Prospects import (local only)

```mermaid
flowchart LR
  P[Pick xlsx or csv] --> V[Validate header: Agency Address City State County]
  V --> M[Map columns to prospects]
  M --> S[Store JSON under prospectData per file name]
  S --> L[Search sort page and open map link]
```

Text fallback: the rep picks a spreadsheet; the header row is checked for the five required columns; rows become prospect records stored as JSON per file name; the list is searched, sorted, paged and can open an address in Google Maps. No server call.

## Target Architecture Notes for the Rewrite

- Keep the layered split already created in `src/`: `config`, `core/{constants,utils,theme,errors,services}`, `data/{dataSources/{local,remote},repositories,models}`, `domain/{entities,repositories,useCases}`, `presentation/{navigation,screens,components,hooks,viewModels}`.
- Navigation: bottom tabs (Home, Prospects, Call Plan, Summary) with a nested stack inside Call Plan (Build, Table, Optimise, Work), as in `MainLayout` and `CallPlanTabContainer`.
- Theme: light and dark come from the Figma `light/` and `dark/` exports; Flutter has only a light theme.
