# Units of Work: ConnectMG

Upstream inputs: `components.md`, `decisions.md`, `requirements.md`, `stories.md`, `mockups.md`, `interaction-spec.md`. Answers Q1 to Q3 are in `units-generation-questions.md`. The deployment topology is one mobile app for Android tablets and iPads, so every Unit is built into the same app.

## Unit Table

| Unit ID | Directory | Kind | Complexity | Deployment | Components built |
|---------|-----------|------|------------|------------|------------------|
| U1 | u1-app-skeleton | ui | L | embedded in the app | Theme, WriteGuard, Session |
| U2 | u2-home-and-agents | ui | L | embedded in the app | Agents, Location, Metrics |
| U3 | u3-prospects | ui | M | embedded in the app | Prospects |
| U4 | u4-callplan-search-and-schedule | ui | L | embedded in the app | CallPlan (part 1) |
| U5 | u5-callplan-routes-and-plans | ui | L | embedded in the app | CallPlan (part 2) |
| U6 | u6-summary | ui | L | embedded in the app | Agents edits, Metrics (agent) |
| U7 | u7-checkin | ui | M | embedded in the app | CheckIn |

## Unit Definitions

### U1 u1-app-skeleton

- **Description**: The first runnable slice: the app shell, the bottom tab navigation, the header, the light and dark theme, the write guard with mock server answers, and sign-in and sign-out on mock data. It is the walking skeleton required by the team practice.
- **Responsibilities**:
  - App shell, bottom tabs (Home, Prospects, Call Plan, Summary), and the header buttons (search, theme toggle, server TX or FL, profile)
  - Theme component: Light, Dark and Follow system, the 37 color tokens, Theme Change screen
  - WriteGuard: read or write classification by action or table value, blocking of every write except check-in, check-out and automatic check-out, mock answers, timeouts, failure mapping, and the loading, empty and error building blocks
  - Session component: sign-in, sign-out, secure credential storage, start-up routing, server choice with the Switch District screen, and build-time configuration of the server logins
  - Login screen, Logout confirmation, and the mock server fixtures used by every later Unit's tests
- **Boundaries**: owns no agent, call plan, prospect or check-in data.
- **Implementation notes**: runs end to end on mock data (sign in, reach Home, switch theme and server, sign out). Frame size 810 by 1236 portrait.
- **Constraints**: no secrets in code or documents; no call that changes data reaches a real server.

### U2 u2-home-and-agents

- **Description**: Home and the agent search and record that other Units read.
- **Responsibilities**:
  - Home screen: hero (Premium Volume, Agencies, Offices), Performance Metrics with Monthly, YTD and ITD, Goals rings, and the View Call Plan button
  - Metrics component: rep statistics, visit counts, goals progress
  - Agents component: search by location and by name or number, the agent record read, the per-server agent cache, recently viewed lists, and the header search
  - Nearby (250 m, up to 8 agents) and recently viewed lists on Home
  - Location component: position and permission state
- **Boundaries**: reads the agent record only; edits belong to U6.
- **Implementation notes**: the source of the Goals targets is not known.
- **Constraints**: read calls only; the Agents cache clears on a server switch.

### U3 u3-prospects

- **Description**: The Prospects tab, fully local.
- **Responsibilities**: Prospects screen, `.xlsx` and `.csv` import with header validation, several files, file picker and delete, Columns picker, search, sort, paging, the row detail sheet with Open in Google Maps and the phone and email buttons.
- **Boundaries**: makes no server call.
- **Constraints**: required headers Agency, Address, City, State, County.

### U4 u4-callplan-search-and-schedule

- **Description**: Planning a week up to the scheduled agents.
- **Responsibilities**: Call Plan home (week picker, Create and Edit, the 4 steps card, Upcoming Call Plans), Set Region (place search, map, filters, radius 10 to 1000), Search Results (list and map views, agent search, add and remove, drag reorder, one-day-per-week rule), and the week's call plan reads.
- **Boundaries**: stops before route optimization and plan creation.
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
- Home and Summary screens span Units (the Summary screen is built in U6 and the Check In switch in U7). [assumption]
- Whether the header search is a search for agents only is not defined. [assumption]
