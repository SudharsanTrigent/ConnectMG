# Logical Components: u5-callplan-routes-and-plans (U5)

Inputs: the NFR designs in this folder (`performance-design.md`, `security-design.md`), `tech-stack-decisions.md`, `performance-requirements.md` and `security-requirements.md` from NFR Requirements, `functional-spec.md` and `contract-summary.md`. This is a UI Unit in one installed app: the components are code modules placed in the `src/` layout. U1 (Gateway, LocalStore, Session, Logger, config), U2 (Location C4) and U4 (Scheduler C8, CallPlanLookup C7, call plan data source and reads, planning store, map bridge and page) are reused; the changes to U1's sign-out and U4's map page are named below.

## Component Inventory

| Component | Layer | Responsibility | NFR patterns applied |
|-----------|-------|----------------|----------------------|
| Polyline decoder | core | Decodes Google's encoded line into points; rejects malformed text | NFR1.10, NFR3.2 |
| Distance helper | core | Straight-line distance for the 100 km origin rule | NFR3.2 |
| Directions source | data | The only caller of Google directions; 20 s abort timer; key from config; answer checks; maps statuses to failures | NFR1.6, NFR1.7, NFR1.9, NFR1.10, NFR2.1 |
| Create call builder | data (added to U4's call plan data source) | Builds the createCallPlan form from visit ids and agent numbers only | NFR1.1, NFR1.5 |
| Tick store | data | Ticks per server, user and week over the storage service; prefix `callPlanTicks:`; cleanup; corrupt-value handling | NFR1.12, NFR1.13, NFR1.14, NFR1.15 |
| Route planner | domain | Valid-position filter, centre and origin rule, waypoints, `waypoint_order` mapping, the 23-waypoint limit | NFR7.1, NFR3.2 |
| Route queue | domain | One request at a time, Monday to Friday; a tapped or retried day goes to the front; results keyed by week and day; week, epoch and server checks; abort on leave, week change, switch or sign-out | NFR7.1, NFR7.2, NFR2.3 |
| Plan service | domain | One module-level instance: existing-week check, single flight across screens, the development path, the release success and failure paths, scheduler clear and copy refresh | NFR1.1, NFR1.3, NFR1.4, NFR2.2 |
| Optimize Routes screen and hook | presentation | Day chips with loading and not-optimized marks, stop list, action bar; every button and the back gesture disabled during a send | NFR7.1, NFR7.3, NFR7.6 |
| Work screen and hook | presentation | Week read, tick rows, "N of M visited", past-week read-only view, week change that resets the route queue | NFR7.4, NFR7.5, NFR2.2, NFR2.3 |
| Map bridge and page (U4, extended) | presentation and assets | Route mode with five checked messages: route line, numbered pins, tick colour, select pin, and pin tapped (route mode only) | NFR1.11, NFR7.7 |

## Dependencies

```mermaid
flowchart TD
  OptimizeRoutesScreen --> RouteQueue
  OptimizeRoutesScreen --> PlanService
  OptimizeRoutesScreen --> MapBridge
  OptimizeRoutesScreen --> Scheduler
  WorkScreen --> RouteQueue
  WorkScreen --> TickStore
  WorkScreen --> CallPlanReads
  WorkScreen --> MapBridge
  RouteQueue --> RoutePlanner
  RouteQueue --> Session
  RoutePlanner --> DirectionsSource
  RoutePlanner --> DistanceHelper
  DirectionsSource --> PolylineDecoder
  DirectionsSource --> Config
  PlanService --> CreateCallBuilder
  PlanService --> CallPlanReads
  PlanService --> Scheduler
  PlanService --> CallPlanLookup
  CreateCallBuilder --> Gateway
  TickStore --> LocalStore
  TickStore --> Session
  OptimizeRoutesScreen --> Location
  WorkScreen --> Location
```

Text form: the two screens use the route queue, the map bridge and Location. Optimize Routes also uses the plan service and the scheduler; Work also uses the tick store and U4's call plan reads. The route queue uses the route planner and Session's signals; the planner uses the directions source and the distance helper; the directions source uses the decoder and config. The plan service uses the create call builder (which sends through the U1 gateway), U4's reads, the scheduler and the call plan lookup. The tick store uses LocalStore and Session. Nothing in U1, U2 or U4 calls these components, so there is no cycle.

## Failure Domains and Blast Radius

| Failure | Contained by | Effect |
|---------|--------------|--------|
| Google fails, times out or answers badly for one day | Route queue, directions source | That day is failed with Retry and keeps the rep's order; other days and Create still work |
| No Google key | Directions source | Every day fails naming the setting; Create and Update still work in the rep's order |
| Week read for Create's check fails | Plan service | Nothing is sent; error with Retry |
| createCallPlan blocked in development | Plan service | Notice shown; scheduler and routes kept |
| createCallPlan fails in a release build | Plan service | Message with Retry; nothing cleared |
| Work week read fails | Work hook | Error with Retry; old content stays; no ticking over an unknown week |
| Stored tick value corrupt | Tick store | That week starts with no ticks; other weeks unaffected |
| Map page fails to load | Map bridge (U4) | Map area shows "Map is not available"; lists, ticks and Create work |
| Server switch or sign-out mid-request | Route queue, plan service | Request aborted or reply dropped; back to Call Plan home |

## Shared Resources

- The Gateway is reached only through U4's call plan data source, extended with the create builder.
- LocalStore is reached only through the tick store for this Unit's records; U4's planning store keeps its own keys.
- The Google key is read only through config, by the directions source and U4's map bridge.

## Changes to Other Units Made by This Design

| Owner | Change | Why |
|-------|--------|-----|
| U1 (sign-out) | Keep every `callPlanTicks:` key at sign-out, with a test | NFR1.13, the decided exception to AC2.5.1 |
| U4 (map bridge and page) | A route mode with five message kinds and their shape checks; Set Region and Search Results keep their behaviour | Q3 A, W7 |
| U4 (call plan data source) | The createCallPlan builder is added next to the existing builders | NFR1.1 |
| `contract-summary.md` | Record the `RoutePlanner` interface, the createCallPlan use of C2, and the tick-key exception to sign-out | Contract rules |

Each change is reviewed by the other developer in this Unit's pull request.

## Assumptions & Open Questions

- Component names are proposals for Code Generation. [assumption]
