# Units of Work: ConnectMG

Upstream inputs: `components.md`, `decisions.md`, `requirements.md`, `stories.md`, `mockups.md`, `interaction-spec.md`. Answers Q1 to Q5 are in `units-generation-questions.md`. The deployment topology is one mobile app for Android tablets and iPads, so every Unit is built into the same app.

## Unit Table

| Unit ID | Directory | Kind | Complexity | Deployment | Components built |
|---------|-----------|------|------------|------------|------------------|
| U1 | u1-app-skeleton | ui | L | embedded in the app | Theme, WriteGuard, Session, Agents (read side), Location |
| U2 | u2-home-and-agents | ui | M | embedded in the app | Metrics, Home screen, agent lists and header search |
| U3 | u3-prospects | ui | M | embedded in the app | Prospects |
| U4 | u4-callplan-search-and-schedule | ui | L | embedded in the app | CallPlan (part 1) |
| U5 | u5-callplan-routes-and-plans | ui | L | embedded in the app | CallPlan (part 2) |
| U6 | u6-summary | ui | L | embedded in the app | Agents edits, Metrics (agent) |
| U7 | u7-checkin | ui | M | embedded in the app | CheckIn |

## Unit Definitions

### U1 u1-app-skeleton

- **Description**: The first runnable slice: the app shell, the bottom tab navigation, the header, the light and dark theme, the write guard with mock server answers, and sign-in and sign-out on mock data. It is the walking skeleton required by the team practice. It also owns the shared foundation that later Units read: the agent read side, Location, the services wiring and the server check (Q4, Q5).
- **Responsibilities**:
  - App shell, bottom tabs (Home, Prospects, Call Plan, Summary), and the header buttons (search, theme toggle, server TX or FL, profile)
  - Theme component: Light, Dark and Follow system, the 37 color tokens, Theme Change screen
  - WriteGuard: read or write classification by action or table value, blocking of every write except check-in, check-out and automatic check-out, mock answers, timeouts, failure mapping, and the loading, empty and error building blocks
  - Session component: sign-in, sign-out, secure credential storage, start-up routing, server choice with the Switch District screen, and build-time configuration of the server logins
  - Login screen, Logout confirmation, and the mock server fixtures used by every later Unit's tests
  - Agents read side: the agent types, agent search by location and by name or number, the agent record read, the per-server agent cache and its data source (`src/domain/agents.ts`, `src/domain/agentDirectory.ts`, `src/data/agentsSource.ts`)
  - Location component: device position and permission state (`src/domain/location.ts`, `src/data/locationSource.ts`)
  - The services wiring that hands these to the screens (`src/presentation/providers/ServicesProvider.tsx`) and the server check (`src/domain/serverGuard.ts`)
- **Boundaries**: owns no call plan, prospect or check-in data, and no agent edits (U6). Owns no screen beyond the shell, Login, Logout, Switch District and Theme Change.
- **Implementation notes**: runs end to end on mock data (sign in, reach Home, switch theme and server, sign out). Frame size 810 by 1236 portrait. U1 is approved and its built work stays as it is: the shared foundation files are already in the project, and this plan names U1 as their owner so that U4 can depend on U1 alone. No new story or acceptance criterion is added to U1.
- **Constraints**: no secrets in code or documents; no call that changes data reaches a real server.

### U2 u2-home-and-agents

- **Description**: The Home screen and the agent lists on it.
- **Responsibilities**:
  - Home screen: hero (Premium Volume, Agencies, Offices), Performance Metrics with Monthly, YTD and ITD, and the Goals rings
  - Metrics component: rep statistics, visit counts, goals progress
  - Nearby (250 m, up to 8 agents) and recently viewed lists on Home, and the recently viewed store
  - The header search behavior, using U1's agent search
- **Boundaries**: reads agents and position through U1; edits belong to U6. The View Call Plan button and the Goals visits overlay on Home belong to U4.
- **Implementation notes**: the source of the Goals targets is not known. U2 builds on the Home screen files as they stand, including U4's changes to `HomeScreen.tsx` and `GoalsCard.tsx`.
- **Constraints**: read calls only; the Agents cache clears on a server switch.

### U3 u3-prospects

- **Description**: The Prospects tab, fully local.
- **Responsibilities**: Prospects screen, `.xlsx` and `.csv` import with header validation, several files, file picker and delete, Columns picker, search, sort, paging, the row detail sheet with Open in Google Maps and the phone and email buttons.
- **Boundaries**: makes no server call.
- **Constraints**: required headers Agency, Address, City, State, County.

### U4 u4-callplan-search-and-schedule

- **Description**: Planning a week up to the scheduled agents.
- **Responsibilities**: Call Plan home (week picker, Create and Edit, the 4 steps card, Upcoming Call Plans), Set Region (place search, map, filters, radius 10 to 1000), Search Results (list and map views, agent search, add and remove, drag reorder, one-day-per-week rule), the week's call plan reads, and its two Home screen changes: the View Call Plan button and the Goals visits overlay (`HomeScreen.tsx`, `GoalsCard.tsx`).
- **Boundaries**: stops before route optimization and plan creation. Reads agents and position through U1.
- **Constraints**: radius unit is not stated in the Flutter code.

### U5 u5-callplan-routes-and-plans

- **Description**: Finishing and working a call plan.
- **Responsibilities**: Optimize Routes (route per day through the Google directions call, numbered stops, 100 km origin rule), Create Call Plan (blocked in development builds), the Edit path of an existing plan, the Work view (ticks saved on the tablet, route overlay), and selection states.
- **Boundaries**: uses U4's scheduler state.

### U6 u6-summary

- **Description**: The Summary tab: view and edit an agent.
- **Responsibilities**: Summary screen (agent card, refresh, Edit), Performance Metrics block, Codes card, E and O or License card, edit agent info and hours, Notes, Rater, Competitors, Edit contact (5 slots), and the sheets for each.
- **Boundaries**: the Check In switch is placed by U7.
- **Constraints**: every edit call is blocked in development builds and answered from a mock.

### U7 u7-checkin

- **Description**: Check-in, check-out and the automatic check-out.
- **Responsibilities**: CheckIn component, the Check In switch with its confirmation dialogs and disabled reasons, check-in and check-out calls, the 247-second background job, the 4-miss automatic check-out, background location permission handling and its messages.
- **Boundaries**: reads the agent record through Agents.
- **Constraints**: the only data-changing calls allowed on the real servers in development.

## Assumptions & Open Questions

- The 7 Units come to one fewer than the "about 8" chosen in Q2; the Call Plan split and the feature split already give the requested granularity. [assumption]
- Home and Summary screens span Units (the Home screen is built in U2 with U4's View Call Plan button and Goals visits overlay, and the Summary screen is built in U6 with U7's Check In switch). [assumption]
- Whether the header search is a search for agents only is not defined. [assumption]
- U2 must not change the agent types, agent search or Location in a way that breaks U4; those now belong to U1, so a change to them is a change to U1's work. [assumption]
