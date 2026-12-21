# Logical Components: u4-callplan-search-and-schedule (U4)

Inputs: the NFR designs in this folder (`performance-design.md`, `security-design.md`), `tech-stack-decisions.md`, `performance-requirements.md` and `security-requirements.md` from NFR Requirements, `functional-spec.md` and `contract-summary.md`. This is a UI Unit in one installed app: the components are code modules placed in the `src/` layout. U1 (Gateway, LocalStore, Session, Theme, Logger, config) and U2 (Agents C5, Location C4) components are reused unchanged.

## Component Inventory

| Component | Layer | Responsibility | NFR patterns applied |
|-----------|-------|----------------|----------------------|
| Call plan data source | data | Builds getCallPlan and updateVisits forms, maps visits to `PlannedVisit`, parses day keys | NFR1.1, NFR1.2, NFR1.3 |
| Geocoding source | data | The only caller of Google Geocoding; 20 s abort timer; maps `ZERO_RESULTS` to no place and other statuses to failures | NFR1.13, NFR1.16, NFR2.1, NFR7.6 |
| Planning store | data | JSON records per server and user hash over LocalStore, shape checks, queued writes, retention and sign-out clear | NFR1.9, NFR1.10, NFR1.11, NFR1.14, NFR7.3 |
| Call plan reads | domain | Shared in-flight getCallPlan, week status, out-of-range week reads | NFR7.5, NFR2.2 |
| CallPlanLookup (C7) | domain | Call plan copy, `refresh`, `todaysVisitId` with the freshness rule | NFR7.7, NFR7.5 |
| Scheduler (C8) | domain | One-day rule, add, remove, move up and down, edit-mode merge, release and development remove paths | NFR1.1, NFR2.3, NFR7.3 |
| Map bridge | presentation | Loads the page with the key check, holds messages until ready, validates page messages, WebView settings | NFR1.6, NFR1.7, NFR1.8, NFR1.15, NFR7.2, NFR7.8 |
| Map page (`assets/map/map.html`) | assets | Adapted Flutter page: pins by status, scheduled colour, no info window, no console data | NFR1.6, NFR1.8, NFR1.15 |
| Call Plan home, Set Region, Search Results screens and hooks | presentation | Screen states, filters, list with in-memory filter, scheduler card | NFR7.1, NFR7.4, NFR2.2 |
| Goals overlay | presentation | Planned visits for a period from the copy or one read | NFR7.5 |

## Dependencies

```mermaid
flowchart TD
  CallPlanScreens --> Scheduler
  CallPlanScreens --> CallPlanReads
  CallPlanScreens --> MapBridge
  CallPlanScreens --> GeocodingSource
  CallPlanScreens --> Agents
  CallPlanScreens --> Location
  GoalsOverlay --> CallPlanLookup
  Scheduler --> CallPlanDataSource
  Scheduler --> PlanningStore
  CallPlanReads --> CallPlanDataSource
  CallPlanLookup --> CallPlanReads
  CallPlanLookup --> PlanningStore
  CallPlanDataSource --> Gateway
  PlanningStore --> LocalStore
  MapBridge --> MapPage
  MapBridge --> Config
  GeocodingSource --> Config
  Scheduler --> Session
  CallPlanReads --> Session
  CallPlanLookup --> Session
  PlanningStore --> Session
```

Text form: the screens use the Scheduler, the reads, the map bridge, the geocoding source, and U2's Agents and Location. The Scheduler and reads use the call plan data source, which uses the U1 Gateway. The lookup uses the reads and the planning store, which uses U1 LocalStore. The map bridge and geocoding source read the key from config. Session is read for the server code, the user and its signals; nothing in U1 or U2 depends on these components, so there is no cycle.

## Failure Domains and Blast Radius

| Failure | Contained by | Effect |
|---------|--------------|--------|
| getCallPlan fails | Call plan reads | Week markers and day lists keep what they had, error with Retry; no action on unread weeks |
| Agent search fails | Search hook | Set Region shows the error with Retry; filters kept |
| Geocoding fails or no key | Geocoding source, config | Place search shows its message; the locate button and saved centre still work |
| Map page fails to load or no key | Map bridge | Map View shows "Map is not available"; List View and the scheduler work |
| updateVisits blocked or fails | Scheduler | Development notice, or the agent restored with Retry in a release build |
| Stored record corrupt | Planning store | That record treated as empty; other records unaffected |
| Copy refresh fails | CallPlanLookup | Old copy kept; `todaysVisitId` returns the failure when it needed the refresh |

## Shared Resources

- LocalStore is reached only through the planning store for this Unit's records.
- The Gateway is reached only through the call plan data source and U2's Agents.
- The Google key is read only through config by the map bridge and the geocoding source.

## Contract Changes Made by This Design

- None beyond those named in Functional Design (C7 `refresh`, C8 `clear` and `savedVisitId`, GoalsCard `onRingPress`). The page message types above are internal to this Unit.

## Assumptions & Open Questions

- Component names are proposals for Code Generation. [assumption]
