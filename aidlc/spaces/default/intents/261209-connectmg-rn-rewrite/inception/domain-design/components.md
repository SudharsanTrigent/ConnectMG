# Components: ConnectMG

Upstream inputs: `requirements.md`, `stories.md`, `architecture.md`, `component-inventory.md` (code knowledge base) and `team-practices.md`. The components below are logical building blocks of the React Native app, each placed inside the existing `src/` layers (config, core, data, domain, presentation). Deployment grouping is decided in Units Generation. Answers Q1 to Q4 are in `domain-design-questions.md`.

## Component Catalogue (machine-readable)

```yaml
components:
  - name: Session
    summary: Signs the rep in and out, holds the signed-in user and the chosen Texas or Florida server.
    behaviour: >
      Sends the username and password to the selected server's login call. Saves the user record and the credentials in the
      device's secure keychain or keystore, never in plain storage, code or logs. Opens Home when a saved user exists and Login
      otherwise. Holds the selected server (TX by default), clears the agent caches on a switch, and reads the server logins from
      build-time configuration. Sign-out removes user data and credentials and keeps prospect files.
    responsibilities:
      - Sign-in, sign-out and start-up routing
      - Server choice and the server-specific base address and logins
      - Secure storage of credentials
    depends_on:
      - component: WriteGuard
        interaction: Sends the login call through the single server gateway
        style: sync
    dependents:
      - component: Agents
        interaction: Reads the selected server and the signed-in user
      - component: CallPlan
        interaction: Reads the selected server and the signed-in user
      - component: CheckIn
        interaction: Reads the selected server and the signed-in user
      - component: Metrics
        interaction: Reads the selected server and the signed-in user
    external_dependencies:
      - name: Device keychain or keystore
        kind: other
        purpose: Secure storage of the username and password
      - name: Build-time configuration
        kind: other
        purpose: Server logins and base addresses supplied by the project owner
    entities:
      - name: UserSession
        identifier: username
        attributes: [username, fullName, email, securityTags, checkedInAgent, checkedInVisitId, lastCheckedOutAgent]
      - name: ServerSelection
        identifier: serverCode
        attributes: [serverCode, baseAddress]

  - name: Theme
    summary: Holds the Light, Dark or Follow system choice and the color tokens for each mode.
    behaviour: >
      Saves the rep's theme choice on the tablet and applies it at start. Follow system tracks the device setting live.
      Exposes the design tokens for light and dark so no screen writes a color value directly.
    responsibilities:
      - Theme choice and persistence
      - Design tokens for both modes
    depends_on: []
    dependents: []
    external_dependencies:
      - name: Local storage
        kind: other
        purpose: Remember the theme choice
    entities:
      - name: ThemePreference
        identifier: preferenceKey
        attributes: [preferenceKey, mode]

  - name: Location
    summary: Reads the tablet's position and location permission.
    behaviour: >
      Provides the current or last known position, asks for foreground and background location permission with an explanation,
      and reports when permission is refused so callers can show a message and keep working.
    responsibilities:
      - Current position and permission state
    depends_on: []
    dependents:
      - component: Agents
        interaction: Nearby agent search around the tablet
      - component: CallPlan
        interaction: Search centre from the tablet's position
      - component: CheckIn
        interaction: Position for the 247-second job
    external_dependencies:
      - name: Device GPS
        kind: other
        purpose: Position and permission
    entities:
      - name: DevicePosition
        identifier: positionKey
        attributes: [positionKey, latitude, longitude, updatedAt]

  - name: WriteGuard
    summary: The single gateway every server call passes through. Blocks data-changing calls in development and test builds.
    behaviour: >
      Classifies every call as read or write by its action or table value, not by the HTTP method, because almost every call is a
      form POST. In development and test builds it lets reads and the check-in, check-out and automatic check-out calls through to
      the selected server, and blocks every other write (create call plan, update visits, agent info, rater, competitors,
      contacts, notes, SMS), answering from a mock response. Applies a timeout to every call and maps failures to a form screens
      can show with Retry. Never logs credentials or the Authorization header.
    responsibilities:
      - Read or write classification and the allowed list
      - Blocking and mock answers in development and test builds
      - Call timeouts and failure mapping
    depends_on: []
    dependents:
      - component: Session
        interaction: Login call
      - component: Agents
        interaction: Search, agent record and agent update calls
      - component: CallPlan
        interaction: Call plan read and create calls
      - component: CheckIn
        interaction: Check-in, check-out and location search calls
      - component: Metrics
        interaction: Reports and visit statistics calls
    external_dependencies:
      - name: DASH servers (Texas and Florida)
        kind: third-party-api
        purpose: The unchanged back end
    entities:
      - name: GuardRule
        identifier: actionKey
        attributes: [actionKey, callKind, allowedInDevelopment]

  - name: Agents
    summary: Searches agents, holds the agent record and applies edits to it.
    behaviour: >
      Searches agents by location (nearby list, check-out list) and by name or number, reads the agent record, and keeps one
      in-memory cache per server, cleared on a server switch and refreshed after each edit. Keeps the recently viewed list per
      server. Sends edits (agent info and hours, rater, competitors, contacts, notes) as changed fields only, with premium volume
      padded to 12 digits; these calls are blocked in development builds by WriteGuard.
    responsibilities:
      - Agent search and the agent record
      - Per-server agent cache and recently viewed lists
      - Edits to the agent record
    depends_on:
      - component: Session
        interaction: Selected server and signed-in user
        style: sync
      - component: WriteGuard
        interaction: All server calls
        style: sync
      - component: Location
        interaction: Position for the nearby search
        style: sync
    dependents:
      - component: CallPlan
        interaction: Search results and agent details for scheduling
      - component: CheckIn
        interaction: Agent record and nearby list for check-in
    external_dependencies:
      - name: Local storage
        kind: other
        purpose: Recently viewed agents per server
    entities:
      - name: Agent
        identifier: agentNumber
        attributes: [agentNumber, name, address, city, state, zip, status, suspensionCode, latitude, longitude, storeHours, marketingRep, contractStatus, email, phone, premiumVolume, rater, lastVisit]
      - name: AgentContact
        identifier: agentNumber and slot
        attributes: [agentNumber, slot, name, title, email]
        references:
          - entity: Agent
            owned_by: Agents
            relationship: each contact slot belongs to one agent
      - name: AgentNote
        identifier: agentNumber and createdAt
        attributes: [agentNumber, subject, reasonCode, text, createdAt]
        references:
          - entity: Agent
            owned_by: Agents
            relationship: each note belongs to one agent
      - name: Competitor
        identifier: competitorId
        attributes: [competitorId, companyName, state, isAssigned]
      - name: RecentlyViewedAgent
        identifier: serverCode and agentNumber
        attributes: [serverCode, agentNumber, viewedAt]
        references:
          - entity: Agent
            owned_by: Agents
            relationship: each entry points to one agent

  - name: CallPlan
    summary: Plans a week of visits: region, search, scheduling, route optimization, creation and the work view.
    behaviour: >
      Holds the week choice and which weeks already have a plan. Builds the search from a region and filters (status, assigned to
      me, radius 10 to 1000, up to 200 agents). Schedules each agent on one weekday only, with reorder and remove. Optimizes
      each day's route through the Google directions call (2 or more waypoints to reorder; an origin over 100 km from the agents'
      centre is dropped). Creates the call plan unless the week already has visits or has no agent; creation is blocked in
      development builds by WriteGuard. The work view ticks visited agents for current and future weeks, saved on the tablet only.
    responsibilities:
      - Week choice and existing plans
      - Region, filters and search building
      - Scheduling, route optimization and plan creation
      - Work view ticks
    depends_on:
      - component: Session
        interaction: Selected server and signed-in user
        style: sync
      - component: WriteGuard
        interaction: Call plan read and create calls
        style: sync
      - component: Location
        interaction: Search centre from the tablet's position
        style: sync
      - component: Agents
        interaction: Agent search results and details
        style: sync
    dependents: []
    external_dependencies:
      - name: Google geocoding and directions
        kind: third-party-api
        purpose: Place lookup and route ordering
      - name: Local storage
        kind: other
        purpose: Scheduler state and visited ticks per user and week
    entities:
      - name: CallPlanWeek
        identifier: weekStart
        attributes: [weekStart, hasPlan, plannedDays]
      - name: CallPlanVisit
        identifier: visitId
        attributes: [visitId, weekStart, day, order, status]
        references:
          - entity: Agent
            owned_by: Agents
            relationship: each visit is for one agent
      - name: RoutePlan
        identifier: weekStart and day
        attributes: [weekStart, day, orderedStops, totalDistance, totalDuration]

  - name: CheckIn
    summary: Owns the checked-in state, check-in and check-out, the 247-second location job and the automatic check-out.
    behaviour: >
      Allows check-in only when the rep is not checked in elsewhere and the agent is in the 250 m nearby list; the visit type is C
      with the visit id when the agent is on today's plan, otherwise A. After check-in a recurring background job runs every 247
      seconds and searches for agents within about 1.2 km; 4 consecutive misses of the checked-in agent send an automatic
      check-out, and a hit resets the count. The job stops on check-out or sign-out. A failed call leaves the state unchanged and
      offers Retry. If background permission is refused, automatic check-out is reported as unavailable and manual check-out
      still works. Summary reads this state and asks this component to check in or out.
    responsibilities:
      - Checked-in state and the single-checked-in-agent rule
      - Check-in, check-out and automatic check-out
      - The recurring location job and its miss count
    depends_on:
      - component: Session
        interaction: Selected server and signed-in user
        style: sync
      - component: WriteGuard
        interaction: Check-in, check-out and location search calls
        style: sync
      - component: Agents
        interaction: Agent record and nearby list
        style: sync
      - component: Location
        interaction: Position for each run
        style: sync
    dependents: []
    external_dependencies:
      - name: Platform background task support
        kind: other
        purpose: Run the recurring job in the background where the platform allows
    entities:
      - name: CheckInSession
        identifier: visitKey
        attributes: [visitKey, agentNumber, visitType, checkedInAt, missCount, state]
        references:
          - entity: Agent
            owned_by: Agents
            relationship: each check-in is at one agent

  - name: Prospects
    summary: Imports and browses prospect agencies stored on the tablet only.
    behaviour: >
      Imports xlsx and csv files, requiring the header row Agency, Address, City, State and County (case-insensitive, partial
      match allowed) and skipping blank rows. Keeps several files, lets the rep pick and delete one, and supports search, sort and
      paging. Opens an address in a maps app, and phone and email in their apps. Makes no server call.
    responsibilities:
      - File import and validation
      - Local storage of files and rows
      - Search, sort and paging
    depends_on: []
    dependents: []
    external_dependencies:
      - name: Device file picker and local storage
        kind: other
        purpose: Choose files and keep their rows
    entities:
      - name: ProspectFile
        identifier: fileName
        attributes: [fileName, importedAt, rowCount]
      - name: Prospect
        identifier: fileName and rowNumber
        attributes: [fileName, rowNumber, agency, contact, rank, address, city, state, county, zip, country, phone, email, note]
        references:
          - entity: ProspectFile
            owned_by: Prospects
            relationship: each prospect row belongs to one imported file

  - name: Metrics
    summary: Reads and presents the rep's and the agent's statistics and the visit counts.
    behaviour: >
      Reads the previous-month rep statistics, the weekly and monthly completed-visit counts, and each agent's production
      figures for Monthly, YTD and ITD. A failed read leaves the previous value and shows its own error tile. Goals rings show
      This Week and This Month progress; the source of the goal targets is not yet known.
    responsibilities:
      - Rep statistics, visit counts and agent production
      - Goals progress
    depends_on:
      - component: Session
        interaction: Selected server and signed-in user
        style: sync
      - component: WriteGuard
        interaction: Reports and visit statistics calls
        style: sync
    dependents: []
    external_dependencies:
      - name: DASH reports service
        kind: third-party-api
        purpose: Statistics and production figures
    entities:
      - name: RepStats
        identifier: username and reportMonth
        attributes: [username, reportMonth, premiumVolume, agencies, offices, newBusinessApps, lossRatio, writtenPremium, inforcePolicyCount, requotes, penetration]
      - name: VisitStats
        identifier: username and periodStart
        attributes: [username, periodStart, periodEnd, visitsCompleted]
      - name: AgentProduction
        identifier: agentNumber and reportMonth
        attributes: [agentNumber, reportMonth, newBusinessApps, lossRatio, writtenPremium, inforcePolicyCount, requotes, penetration]
        references:
          - entity: Agent
            owned_by: Agents
            relationship: each production record is for one agent
      - name: Goal
        identifier: goalPeriod
        attributes: [goalPeriod, target, progress]
```

## Component Diagram

```mermaid
flowchart TD
  Session -->|login call| WriteGuard
  Agents -->|server and user| Session
  Agents -->|all calls| WriteGuard
  Agents -->|position| Location
  CallPlan -->|server and user| Session
  CallPlan -->|calls| WriteGuard
  CallPlan -->|region position| Location
  CallPlan -->|search and details| Agents
  CheckIn -->|server and user| Session
  CheckIn -->|check-in and check-out calls| WriteGuard
  CheckIn -->|agent record and nearby| Agents
  CheckIn -->|position each run| Location
  Metrics -->|server and user| Session
  Metrics -->|reports calls| WriteGuard
  Theme
  Prospects
```
<!-- Text fallback: Session calls WriteGuard. Agents calls Session, WriteGuard and Location. CallPlan calls Session, WriteGuard, Location and Agents. CheckIn calls Session, WriteGuard, Agents and Location. Metrics calls Session and WriteGuard. Theme and Prospects stand alone. -->

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|-----------|---------|------------|------------|----------------|
| Session | Sign-in, sign-out, server choice | WriteGuard | Agents, CallPlan, CheckIn, Metrics | UserSession, ServerSelection |
| Theme | Theme choice and tokens | none | none | ThemePreference |
| Location | Position and permission | none | Agents, CallPlan, CheckIn | DevicePosition |
| WriteGuard | Single gateway; blocks writes in development | none | Session, Agents, CallPlan, CheckIn, Metrics | GuardRule |
| Agents | Agent search, record and edits | Session, WriteGuard, Location | CallPlan, CheckIn | Agent, AgentContact, AgentNote, Competitor, RecentlyViewedAgent |
| CallPlan | Week planning, routes, creation, work view | Session, WriteGuard, Location, Agents | none | CallPlanWeek, CallPlanVisit, RoutePlan |
| CheckIn | Check-in and out, location job, auto check-out | Session, WriteGuard, Agents, Location | none | CheckInSession |
| Prospects | Local prospect files | none | none | ProspectFile, Prospect |
| Metrics | Statistics, visit counts, production, goals | Session, WriteGuard | none | RepStats, VisitStats, AgentProduction, Goal |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|--------|------------------|------------|------------|------------|
| UserSession | Session | username | username, fullName, email, securityTags, checkedInAgent, checkedInVisitId, lastCheckedOutAgent | none |
| ServerSelection | Session | serverCode | serverCode, baseAddress | none |
| ThemePreference | Theme | preferenceKey | preferenceKey, mode | none |
| DevicePosition | Location | positionKey | positionKey, latitude, longitude, updatedAt | none |
| GuardRule | WriteGuard | actionKey | actionKey, callKind, allowedInDevelopment | none |
| Agent | Agents | agentNumber | name, address, status, hours, rater, and more | none |
| AgentContact | Agents | agentNumber and slot | name, title, email | Agent |
| AgentNote | Agents | agentNumber and createdAt | subject, reasonCode, text | Agent |
| Competitor | Agents | competitorId | companyName, state, isAssigned | none |
| RecentlyViewedAgent | Agents | serverCode and agentNumber | viewedAt | Agent |
| CallPlanWeek | CallPlan | weekStart | hasPlan, plannedDays | none |
| CallPlanVisit | CallPlan | visitId | weekStart, day, order, status | Agent |
| RoutePlan | CallPlan | weekStart and day | orderedStops, totals | none |
| CheckInSession | CheckIn | visitKey | agentNumber, visitType, checkedInAt, missCount, state | Agent |
| ProspectFile | Prospects | fileName | importedAt, rowCount | none |
| Prospect | Prospects | fileName and rowNumber | agency, contact, rank, address, city, state, county, and more | ProspectFile |
| RepStats | Metrics | username and reportMonth | premiumVolume, agencies, offices, six metrics | none |
| VisitStats | Metrics | username and periodStart | periodEnd, visitsCompleted | none |
| AgentProduction | Metrics | agentNumber and reportMonth | six metrics | Agent |
| Goal | Metrics | goalPeriod | target, progress | none |

## External Dependencies

| Component | Dependency | Kind | Purpose |
|-----------|------------|------|---------|
| Session | Device keychain or keystore | other | Secure credentials |
| Session | Build-time configuration | other | Server logins and base addresses |
| Theme | Local storage | other | Theme choice |
| Location | Device GPS | other | Position and permission |
| WriteGuard | DASH servers (Texas and Florida) | third-party-api | The unchanged back end |
| Agents | Local storage | other | Recently viewed agents |
| CallPlan | Google geocoding and directions | third-party-api | Place lookup and route ordering |
| CallPlan | Local storage | other | Scheduler state and ticks |
| CheckIn | Platform background task support | other | Recurring job |
| Prospects | Device file picker and local storage | other | Import and keep files |
| Metrics | DASH reports service | third-party-api | Statistics and production |

## Rationale

| Component | Why it is a separate building block |
|-----------|--------------------------------------|
| Session | Distinct lifecycle (sign-in to sign-out) and data (credentials) with its own security rules |
| Theme | Distinct concern with no server data; changes only with the design |
| Location | One shared source of position and permission, used by three components |
| WriteGuard | One place to enforce the rule that no write reaches the servers in development; changes with the safety rules, not the features |
| Agents | Owns the agent record, which several features read; has its own cache and edit rules |
| CallPlan | A distinct workflow with its own data (weeks, visits, routes) and the largest change rate |
| CheckIn | A distinct lifecycle (checked in to checked out) with a background job; isolating it makes the automatic check-out testable and switchable |
| Prospects | Local-only data with no server dependency |
| Metrics | Read-only statistics with their own failure handling |

### Component-boundary options and decision

- Option A, by feature inside the existing layers (chosen, Q1): each feature owns its data and changes for its own reasons; easy to build in parallel by 2 developers; the layers stay as the project's `src/` folders.
- Option B, one block per screen: matches the screens but splits shared data (the agent record is used by Home, Call Plan and Summary) and repeats server logic.
- Alternatives Rejected: Option B, because the screens share data and calls. Recorded in ADR-001 in `decisions.md`.

## Assumptions & Open Questions

- The source of the Goals targets is not known; the Goal entity is a placeholder. [assumption]
- The header search and profile button are not assigned to a component until their behavior is defined (the Agents component is the likely owner of the search). [assumption]
- WriteGuard also applies timeouts and failure mapping; this widens its role slightly beyond blocking writes. [assumption]
- Frame states that were read by name only in Refined Mockups are not reflected here. [assumption]
