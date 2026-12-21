# Functional Spec: u4-callplan-search-and-schedule (U4)

Upstream inputs: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`. Answers Q1 to Q6 are in `functional-design-questions.md`. This Unit builds the first half of the CallPlan component: the Call Plan home with the week picker, Set Region, Search Results (list and map) with the scheduler, the week's call plan reads, the call plan copy used at check-in (C7), and the Goals overlay on Home. It implements the stories US4.1, US4.2, US4.3, US4.4 and US4.5 from `stories.md`.

This is a UI Unit, so this file is self-contained: it specifies the workflows, data shapes and state transitions. The screen layout is in `frontend-components.md`. Logic follows the Flutter code (`call_plan_screen_view_model.dart`, `call_plan_build_view_model.dart`, `call_plan_tableview_view_model.dart`, `call_plan_helper_service.dart`), which is the source of truth, except where an answer in `functional-design-questions.md` says otherwise.

## Scope and Boundaries

- Builds: Call Plan home (W1), Set Region (W2), the agent search (W3), Search Results in list and map views (W4), the scheduler with add, remove and reorder (W5), Edit mode of Search Results with Refine Search (W6), the call plan copy and the C7 lookup (W7), and the Goals overlay on Home (W8). Also the test fixtures (automated tests only) for getCallPlan (R3), the agent search (R5) and Google geocoding (E2). A blocked write needs no fixture: the write guard answers it with `blockedByGuard` and calls no mock (C2).
- Does not build: Optimize Routes, Create Call Plan and saving the new agents of an edited plan (U5), the Work view and its ticks (U5), check-in itself (U7). The Optimize Routes button on Search Results is placed here and hands the scheduler state (C8) to U5. [Q4]
- Server calls: getCallPlan (R3) and the location search (R5) are reads. updateVisits (W2) is a write that the write guard blocks in development and test builds (FR8.2). Google geocoding (E2 in `contract-summary.md`) is a read. Automated tests use mock responses only.
- The Home screen is U2's. U2's code does not call U4, so U2 keeps no dependency on U4. U4 reaches Home in two ways, both wired in the app shell (the composition root in `presentation/navigation`), where U4's modules are already available:
  - the shell calls `CallPlanLookup.refresh()` when the Home tab gains focus, which is how today's call plan list is stored from Home (Q6);
  - U4 adds one optional prop to U2's GoalsCard, `onRingPress(period: 'week' | 'month')`, and the shell passes a handler that opens the Goals overlay (Q1). Without the prop the rings stay display only, as U2 built them. This one-prop change to U2's component is reviewed by the other developer in the pull request.

## Contract Changes Made by This Unit

- **C8 Scheduler** is completed with the Edit-mode fields and the mode:
  ```typescript
  type Day = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI';
  interface ScheduledAgent extends AgentSummary { savedVisitId?: string }   // the plan's VisitId from getCallPlan; only saved agents have it
  interface Scheduler {
    mode(): 'create' | 'edit';
    week(): { weekStart: string; days: Record<Day, ScheduledAgent[]> };
    add(day: Day, agent: AgentSummary): Result<void>;          // notAllowed with the day the agent is on
    remove(day: Day, agentNumber: string): Promise<Result<void>>;  // async in edit mode (W5 step 4)
    reorder(day: Day, from: number, to: number): void;
    persist(): Promise<void>;
    clear(weekStart: string): Promise<void>;                   // U5 calls it after the plan is created or saved
  }
  ```
  `remove` becomes asynchronous because removing a saved agent sends updateVisits. U5 is the only other user: it reads `week()` and `mode()` and calls `clear` after a successful create or save. `savedVisitId` is the only visit id the scheduler uses; the `visitId` that a search row may carry in `AgentSummary` is ignored here.
- **C7 Call plan lookup** gains `refresh()`, called by the app shell when Home gains focus and by U5 after a create or save:
  ```typescript
  interface CallPlanLookup {
    todaysVisitId(agentNumber: string): Promise<Result<string | null>>;  // null means visit type A
    refresh(): Promise<void>;                                            // never rejects; keeps the old copy on failure
  }
  ```
- `AgentSearchFilter` in C5 is used as written; the radius is in miles (assumption below).
- `contract-summary.md` is updated in the same pull request, as the contract rules require.

## Data Shapes

**Week**: `weekStart` is the Monday as `YYYY-MM-DD`; the week runs Monday to Friday. Dates sent to the server are `YYYYMMDD`. Day keys from getCallPlan arrive as `MM/dd/yyyy`; `YYYYMMDD` and `YYYY-MM-DD` are also accepted when reading, as Flutter does.

**WeekPlanStatus**: `{ weekStart, hasPlan, plannedDays: Day[], isPast }`. `hasPlan` is true when any day of the week has at least one visit. `isPast` is true when the week ends before the current week's Monday.

**PlannedVisit** (one row of getCallPlan): `visitId`, `day`, `agentNumber`, `agentName`, `address`, `city`, `state`, `zip`, `status`, `suspensionCode`, `marketingRep`, `latitude`, `longitude`, and seven days of open and close text. Mapped from `VisitId`, `AgentNumber`, `AgentName`, `AgentAddress`, `AgentCity`, `AgentState`, `AgentZIP`, `AgentCurrentStatus`, `AgentSuspCode`, `AgentMktRep`, `AgentLatitude`, `AgentLongitude`, `SunOpen` to `SatClose`. A coordinate that is missing or not a number is `null`.

**RegionFilter**: `{ centre: { latitude, longitude }, centreName?, statuses: { active, suspended, cancelled }, assignedToMe, radius, maxAgents }`. Defaults: active and suspended on, cancelled off, assigned to me, radius 400, max 200 agents. [Q2]

**SearchResults**: `{ agents: AgentSummary[], filter: RegionFilter, searchedAt }`, kept on the tablet so the list survives going back to Set Region.

**SchedulerState**: per server, per user and per week: `days: Record<Day, ScheduledAgent[]>`, the selected day, and the mode.

**CallPlanCopy**: per server and user: `{ status: 'loaded' | 'empty' | 'error' | 'missing', loadedAt, visitsByDate }`, covering the current Monday to two months ahead.

## Workflow W1: Call Plan Home and the Week Picker [US4.1]

1. Call Plan opens on the current week. The previous and next arrows move one week; the five day chips show Monday to Friday of that week.
2. On open, on Retry, and after a server switch, the screen reads getCallPlan (R3) from the current Monday to two months ahead with `include_cancelled_visits=N`, and marks each week that has at least one visit. The same read refreshes the call plan copy (W7).
3. For the selected week:
   - current or future week with no plan: **Create** is offered. [AC4.1.1] [Q3]
   - current or future week with a plan: **Edit** and **Work** are offered. [AC4.1.2] [Q3]
   - past week with a plan: only **Work** is offered (U5 opens it read-only; ticking is not available). [Q3]
   - past week with no plan: no action; the screen says nothing was planned that week. [Q3]
   - a week outside the read range (a past week, or a week more than two months ahead) is `unknown` until it is read: moving to it reads that week alone (Monday to Friday) before any action is offered, so Create is never offered for a week that was not checked.
4. The progress line shows "N of 5 days planned" from `plannedDays`.
5. **Upcoming Call Plans** lists each week from the current week onward that has a plan, sorted by week start; with none it shows the empty state "No call plan created". Tapping a row selects that week.
6. A failed read shows the error state with Retry and keeps what was shown before; Create and Edit stay unavailable for weeks it could not check, so a plan is never created over an unknown week.
7. **Create** opens Set Region in create mode for the week; **Edit** opens Search Results in edit mode (W6).

## Workflow W2: Set Region [US4.2]

1. Set Region opens with the map centred on the tablet's position from Location (C4 `currentPosition`). If the position cannot be read, the last position read in this session is used (C4 `lastFix`, memory only); if there is none, the map shows a default view, Show Results stays disabled, and the place search or the locate button is the way to set a centre. A centre chosen earlier for this week (kept with the SearchResults) is restored when the rep comes back through Refine Search. [AC4.2.1]
2. The locate button sets the centre to the tablet's current position and clears any typed place. [AC4.2.1]
3. The place field searches Google Maps: the rep types a place and the app looks it up through Google geocoding (E2). The first result's latitude and longitude become the search centre, its full address is shown, and the map moves to it. [AC4.2.2] [Q2]
4. A place with no result (Google status `ZERO_RESULTS`, or `OK` with an empty list) shows "No place found for this search" and the rep stays on Set Region with the previous centre. [AC4.2.3] Any other status (for example `REQUEST_DENIED`, `OVER_QUERY_LIMIT`, `INVALID_REQUEST`), a timeout or no connection is a failure: the failure message shows with Retry and the previous centre is kept.
5. The filters show the defaults of RegionFilter. At least one status stays on: switching off the last one is refused. Reset returns the filters to the defaults and the centre to the tablet's position. [Q2]
6. The radius slider runs from 10 to 1000. A typed or restored value outside the range is refused with "Radius must be between 10 and 1000" and no call is sent. [AC4.3.2]
7. **Show Results** runs the search (W3) and opens Search Results on success.

## Workflow W3: Agent Search [US4.3]

1. The search sends the location search (R5) through Agents (C5 `search`): `location` as `<lat>::<lng>` with 6 decimals, `num_agents` (1 to 200), `radius`, `mkt_rep` with the login username when "Assigned To Me" is on, and `agent_current_status` from the statuses (`A`, `S`, `C` joined by `::`, omitted when all three are on). [AC4.3.1]
2. While the search runs, Show Results shows a spinner and cannot be tapped again.
3. A success saves SearchResults on the tablet and opens Search Results. No agents is a success with an empty list.
4. A failure shows the failure message with Retry on Set Region and keeps the filters as set.

## Workflow W4: Search Results, List and Map [US4.4]

1. The header shows the count of agents found and the legend (Agent, Active, Suspended, Canceled, Scheduled).
2. **List View**: one row per agent with the add button, name and number, address and a pin. The search field filters the list by agent name or number (case-insensitive, contains) with no call. [AC4.4.1]
3. **Map View**: one pin per agent with valid coordinates, coloured by status; a scheduled agent's pin is green. An agent with no valid coordinates has no pin and still shows in the list. [AC4.4.2] [AC4.4.3]
4. An empty result shows the empty state with a Refine Search action.
5. **Refine Search** returns to Set Region with the current filters and centre. The scheduler is kept.

## Workflow W5: Scheduling Agents on Weekdays [US4.5]

1. The Call Plan card below the results shows the week, the day chips and the selected day's agents. Each chip shows that day's count.
2. **Add**: the add button places the agent on the selected day. An agent already on any day of the week is refused with "<name> is already scheduled on <day>", and its row shows a green check instead of the add button. [AC4.5.1]
3. **Reorder**: the drag handle moves an agent within the selected day; the new order shows at once and is saved. [AC4.5.2]
4. **Remove**: the red minus removes the agent from the selected day. [AC4.5.2]
   - An agent with no saved visit id (added on the tablet) is removed on the tablet only.
   - An agent with a saved visit id in edit mode sends updateVisits (W2 call) with `visit_status` `C` for that visit. While it runs, the remove controls are disabled.
   - In a development or test build the write guard blocks that call and returns the `blockedByGuard` failure with the action key `updateVisits` (C2); this failure kind, and no other, selects the development path. No re-read follows it. The agent is removed from the day list on the tablet and a notice says "This change was not sent to the server because this is a development build." The agent comes back the next time the week is read from the server. [Q5]
   - In a release build, on success the week is read again (R3) and the call plan copy is refreshed (W7). On failure the agent is put back where it was and the failure message shows with Retry, so the screen matches the server.
5. Every change to the scheduler is saved on the tablet for the server, user and week, so leaving and coming back keeps it.
6. The week switcher in the card moves only between the current week and later weeks: the previous arrow is disabled on the current week. [Q3] Moving saves the current week's scheduler, then the new week's status decides the mode, as on Call Plan home (W1 step 3): a week with no plan opens in create mode with its saved tablet scheduler; a week with a plan opens in edit mode (W6); an unknown week is read first, and while it is read or after a failed read the day lists are not shown and nothing can be added.
7. The scheduler for a week is cleared when U5 reports the plan created or saved (C8 `clear`). Leaving Search Results without creating keeps it.
8. **Optimize Routes** is enabled when at least one day has an agent. It hands the scheduler (C8) to U5. [Q4]

## Workflow W6: Edit Mode [Q4]

1. Edit opens Search Results for a current or future week that has a plan, using the same screen and controls as W4 and W5.
2. The week is read (R3, Monday to Friday) and each saved visit is placed on its day as a ScheduledAgent with `savedVisitId`. The merge rule, applied on every read of the week (on entry, after a remove in a release build, and after Refine Search):
   - The server is the source of truth for saved visits: every saved entry held on the tablet is replaced by the read, so a visit cancelled or moved elsewhere disappears from the tablet.
   - A tablet-only entry (no `savedVisitId`) is kept on its day, in its order, after that day's saved visits.
   - A tablet-only entry whose agent is now saved on any day of the week is dropped, so an agent is never on two days.
   - In a development build, an agent removed on the tablet comes back on the next read, as agreed in Q5.
3. Before any search, the list area shows the week's saved agents and a Refine Search action. Refine Search goes to Set Region (W2), and its results come back to the same Search Results screen with the saved visits kept.
4. Add, reorder and remove work as in W5. A failed week read shows the error state with Retry and no day lists, so nothing is edited over unknown data.
5. Saving the new agents of an edited plan, and Optimize Routes, belong to U5.

## Workflow W7: Call Plan Copy and Today's Visit Id (C7) [Q6]

1. The copy covers the current Monday to two months ahead for the selected server and user. It is refreshed (C7 `refresh`) when the Home tab gains focus (wired by the app shell), when Call Plan home loads (W1 step 2), after a server switch (the `serverChanged` signal), after sign-in, after a successful updateVisits in a release build, and when U5 reports a plan created or saved.
2. A refresh that fails keeps the previous copy and marks it `error`; an empty answer marks it `empty`. The copy is cleared at sign-out (the `signedOut` signal) and on a server switch before the new read.
3. `todaysVisitId(agentNumber)` makes no call when the copy is fresh: `loaded` or `empty`, and loaded today (by the tablet's calendar date). It returns the visit id when the agent is on today's list, which means visit type `C`, and `null` otherwise, which means visit type `A`. [Q6]
4. When the copy is `missing`, `error`, or was loaded before today, `todaysVisitId` first runs one refresh (a read, allowed in every build) and then answers from the result, so a stale copy never sets the visit type. If that refresh also fails, it returns the `network` or `server` failure, and U7 decides what the rep sees; it never guesses visit type `A` from a copy it could not read.

## Workflow W8: Goals Overlay on Home [Q1]

1. Tapping This Week or This Month on the Home Goals card opens an overlay listing that period's planned visits: day, agent name and number.
2. The overlay opens through the `onRingPress` prop the shell passes to U2's GoalsCard (Scope and Boundaries). It reads from the call plan copy for the period (the current Monday to Friday, or the current month). When the copy does not cover the period, was loaded before today, or is `missing` or `error`, it reads getCallPlan for the period.
3. It shows loading, empty ("No visits planned for this period") and error with Retry states. Closing it returns to Home unchanged.

## State Transitions

**Week action** (W1, W5 step 6): `unknown` (not read yet, or outside the read range) to `noPlan` or `hasPlan` on a successful read; `unknown` stays on a failed read and offers no action. Actions: `noPlan` and not past offers Create; `hasPlan` and not past offers Edit and Work; `hasPlan` and past offers Work only; `noPlan` and past offers none.

**Scheduler entry** (W5, W6): `absent` to `scheduled(day)` on add; `scheduled(day)` to `scheduled(day)` with a new position on reorder; `scheduled(day)` to `absent` on remove. In edit mode a saved entry goes `scheduled` to `removing` to `absent` on success or the guard's block, or back to `scheduled` on a failure in a release build. An agent is never in two days.

**Search** (W3): `idle` to `searching` to `results` (with zero or more agents) or `failed`; `failed` and `results` return to `searching` on Retry or Show Results.

```mermaid
stateDiagram-v2
  [*] --> Absent
  Absent --> Scheduled: add to selected day
  Scheduled --> Scheduled: reorder
  Scheduled --> Absent: remove, no saved visit
  Scheduled --> Removing: remove, saved visit in edit mode
  Removing --> Absent: success or blocked in development
  Removing --> Scheduled: failure in a release build
```
<!-- Text fallback: an agent starts absent, is added to a day, can be reordered, and is removed directly when it has no saved visit. A saved visit in edit mode goes through removing, ending absent on success or a development block, or returning to scheduled on a failure in a release build. -->

## Rules Summary

| Rule | Where |
|------|-------|
| An agent is scheduled on one day of the week only | W5 step 2 |
| Create and Edit only for the current and later weeks, on Call Plan home and in the card's week switcher | W1 step 3, W5 step 6 |
| No action on a week that has not been read | W1 step 3 |
| The server replaces saved visits on every read; tablet-only agents are kept unless now saved | W6 step 2 |
| Today's visit id comes from a copy loaded today, or from one fresh read; a failed read is a failure, not type A | W7 steps 3 and 4 |
| Radius 10 to 1000, up to 200 agents, at least one status on | W2, W3 |
| Status parameter omitted when all three statuses are on | W3 step 1 |
| Removing a saved visit is blocked in development builds and removed on the tablet only | W5 step 4 |

## Error and Edge Cases

- No connection or a timeout on any read: the failure message with Retry, loaded content stays (FR1.5).
- A week read that fails leaves Create and Edit unavailable for that week.
- An agent row with no number is dropped from the results.
- Two results with the same agent number show once.
- Changing the server clears the scheduler view, the results and the copy shown, and reads again for the new server.
- A day chip with no agents shows 0; Optimize Routes stays disabled while every day is empty.

## Assumptions & Open Questions

- The search radius is in miles: the Flutter code gives 0.155343 for 250 m and 0.7456454 for 1200 m in miles on the same search call. The API owner confirms the unit. [assumption]
- The scheduler and the call plan copy are kept per server as well as per user, because agents differ between Texas and Florida; Flutter keys them per user only. [assumption]
- In a release build, a failed remove puts the agent back; Flutter leaves it removed. [assumption]
- The Goals overlay reads the month from the copy, which covers two months ahead, so a month that started before the current Monday needs its own read. [assumption]
