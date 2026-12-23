# Functional Spec: u5-callplan-routes-and-plans (U5)

Upstream inputs: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`. Answers Q1 to Q6 are in `functional-design-questions.md`. This Unit builds the second half of the CallPlan component: Optimize Routes, Create Call Plan, the Update path of an existing plan, and the Work view. It implements the stories US4.6, US4.7 and US4.8 from `stories.md`.

This is a UI Unit, so this file is self-contained: it specifies the workflows, data shapes and state transitions. The screen layout is in `frontend-components.md`. Logic follows the Flutter code (`optimise_routes_view_model.dart`, `google_maps_directions_service.dart`, `call_plan_tableview_view_model.dart`, `call_plan_work_view_model.dart`, `call_plan_work_checklist_service.dart`), which is the source of truth, except where an answer in `functional-design-questions.md` or a story criterion says otherwise.

## Scope and Boundaries

- Builds: the button choice under the scheduler (W1), Optimize Routes with its route requests (W2, W3), Create Call Plan and Update Call Plan (W4), the Work view with ticks and the route line (W5, W6), and selection states (W7). Also the test fixtures (automated tests only) for the Google directions answer (E2) and for getCallPlan reads that Work uses. A blocked write needs no fixture: the write guard answers it with `blockedByGuard` and calls no mock (C2).
- Does not build: Search Results, the scheduler, Set Region and the Call Plan home (U4). U5 reads and writes the scheduler only through the C8 members `week`, `mode` and `clear`, and calls `CallPlanLookup.refresh` (C7) after a plan is created or saved.
- Server calls: createCallPlan (W1 in `api-documentation.md`) is a write. The write guard blocks it in development and test builds (FR8.2). getCallPlan (R3) and Google directions (E2) are reads and are allowed in every build. Automated tests use mock responses only.
- The Google key comes from build-time configuration (FR8.4). Google requires the key in the request address, so the address is never logged and no failure message contains it.
- Hand-over points already placed by U4: `onOptimize` on the Search Results screen and `onWork(weekStart)` on Call Plan home. U5 supplies both handlers through the Call Plan stack in `presentation/navigation`.

## Contract Changes Made by This Unit

None of the existing contracts change in shape.

- **C8 Scheduler** is used as U4 completed it. U5 reads `week()` and `mode()`, and calls `clear(weekStart)` after a successful create or update.
- **C7 Call plan lookup**: U5 calls `refresh()` after a successful create or update.
- **C2 Server gateway**: U5 adds the two form calls `createCallPlan` (action `createCallPlan`, field `call_plan`) and the existing `getCallPlan` read for a week. `createCallPlan` is classified as a write by its action value.
- One new internal interface, owned by U5 and used by no other Unit:
  ```typescript
  interface RoutePlanner {
    routeForDay(stops: ScheduledAgent[], origin: LatLng | null): Promise<Result<DayRoute>>;
  }
  interface DayRoute {
    orderedStops: ScheduledAgent[];   // the day's agents in route order
    path: LatLng[];                   // the decoded line for the map
    distanceText: string | null;      // for example "42.3 km"
    durationText: string | null;      // for example "1h 12m"
  }
  ```
- `contract-summary.md` is updated in the same pull request, as the contract rules require.

## Data Shapes

**Week and day keys**: `weekStart` is the Monday as `YYYY-MM-DD`; days are `MON` to `FRI` as in U4. Dates sent to the server are `YYYYMMDD` numbers.

**RouteDayState** (per day of the open week, held in memory only): `{ status: 'idle' | 'asking' | 'optimized' | 'failed' | 'noRoute', route?: DayRoute, failure?: Failure, stopsKey }`. `stopsKey` is the day's agent numbers joined in order when the request was made; a day whose agents changed since then goes back to `idle`.

**Create payload**: a list of `{ checkin_date, visits }`, one entry per day that has at least one agent, in Monday to Friday order. `checkin_date` is the day as a `YYYYMMDD` number. Each visit is `{ id: <savedVisitId> }` for an agent that has a saved visit and `{ number: <agentNumber> }` for any other agent. The list is sent as JSON text in the `call_plan` field.

**WorkWeek**: `{ weekStart, isPast, days: Record<Day, PlannedVisit[]>, ticks: Set<string> }`. A **tick key** is the visit date as `MM/dd/yyyy` followed by the visit id, for example `12/22/2026` plus the id. Only a saved visit has a visit id, so every Work row can be ticked.

**LatLng**: `{ latitude, longitude }`. A position is **valid** when both values are numbers (not null, not blank, not NaN).

## Workflow W1: The Button Under the Scheduler [Q1]

1. In Create mode, Search Results shows **Optimize Routes**. It is enabled when at least one day has an agent, and it opens Optimize Routes (W2).
2. In Edit mode (the week already has a plan), Search Results shows two buttons: **Optimize Routes** and **Update Call Plan**. [Q1]
   - **Optimize Routes** opens Optimize Routes (W2). On that screen the final button reads **Update Call Plan**.
   - **Update Call Plan** sends the week straight away with the rep's own order, with no route step (W4).
3. Both buttons are disabled while every day is empty, and while a send is running. Tapping a disabled button explains why in one line: "Please add some agents".

## Workflow W2: Optimize Routes Screen [US4.6, Q6]

1. The screen opens on the week the scheduler holds, with the day chips (a badge shows each day's stop count), the map, and the day's numbered stops. **Back to List** returns to Search Results with the scheduler unchanged.
2. The origin is the tablet's position: `currentPosition()` from Location (C4), else `lastFix()`; with neither, there is no origin.
3. On opening, the app asks for a route for every day that has agents, one day after another, Monday to Friday. Each day's request is W3. The selected day shows its result as soon as it arrives. [Q6]
4. A day is asked again only when its agents change (add, remove or reorder on Search Results, then back to Optimize Routes) or the rep taps Retry on that day. Selecting a day that is `idle` or `failed` does not ask by itself.
5. For a day with a result, the list shows the stops in route order with numbers 1, 2, 3 and so on, the map shows the line and numbered pins, and a summary line shows the day's total distance and drive time when Google returned them.
6. The last button is **Create Call Plan** in Create mode and **Update Call Plan** in Edit mode (W4). It is enabled when at least one day has an agent, including while some days are still being asked or have failed. [Q2]
7. A day with no agents shows "No agents on this day" and is never asked.

## Workflow W3: Route for One Day [US4.6, Q2]

1. Keep only the agents with a valid position. Agents without one stay on the day, in the rep's order after the routed stops, with the label "No position, not routed", and are never sent to Google.
2. No valid agent: the day is `noRoute` with the message "None of this day's agents has a position" and no call is made.
3. Find the centre of the valid agents (the average of their latitudes and of their longitudes). Use the origin only when it exists and its straight-line distance to that centre is under 100 km. [AC4.6.3] An origin that is 100 km or more away is dropped and the first valid agent is the origin instead.
4. One valid agent (one stop): no reorder is done. [AC4.6.2] When the origin is used, ask for the road from the origin to the agent. Otherwise ask for a round trip from the agent to the same agent so the map shows only that stop. The day's order is unchanged.
5. Two or more valid agents: [AC4.6.1]
   - With the origin: origin is the start, every agent except the last is a waypoint, and the last agent is the end.
   - Without the origin: the first agent is the start, every agent except the first and last is a waypoint, and the last agent is the end.
   - Google reorders the waypoints only when there are at least 2 of them (the request carries `optimize:true`). With fewer, the order is the rep's order.
6. When Google answers `OK` with a `waypoint_order`, the day's stops become: the waypoints in that order, then the end agent, with the first agent in front when there is no origin. The start and the end stay where the rep put them. The order is applied only when the number of values equals the number of waypoints; any other answer keeps the rep's order and the line is still shown.
7. The request has a 20-second limit. Results are kept as `optimized` with the new order, the decoded line and the totals.
8. Failures, each shown on that day only: Google status `ZERO_RESULTS` gives "No route found for this day". Any other status (for example `REQUEST_DENIED`, `OVER_QUERY_LIMIT`, `INVALID_REQUEST`, `NOT_FOUND`), a timeout, no connection, or an answer that cannot be read gives `failed` with a plain message and a **Retry** button. A failed day keeps the rep's own order, its chip shows "Not optimized", and Create Call Plan stays available. [Q2]
9. A missing Google key is a `config` failure that names the setting, never its value; every day fails with it and Retry does not call Google.
10. An answer that arrives after the rep left the screen, switched server, or signed out is dropped. The 20-second request is cancelled when the screen closes.

## Workflow W4: Create Call Plan and Update Call Plan [US4.7, Q1, Q3]

1. The rep taps **Create Call Plan** (Create mode) or **Update Call Plan** (Edit mode, on Search Results or on Optimize Routes). The button shows a spinner and every button on the screen is disabled until the call ends, so a second tap never sends twice.
2. Create mode only: read the week from the server first (R3, Monday to Friday, `include_cancelled_visits=N`). If any day has a visit, the message "Call plan already exists for this week" shows and nothing is sent. [AC4.7.2] If the read fails, the failure message with Retry shows and nothing is sent, so a plan is never created over an unknown week. Edit mode makes no such check.
3. No agent on any day: the message "Please add at least one agent" shows and nothing is sent.
4. Build the payload (Data Shapes). A day that has a route result whose `stopsKey` still matches uses the route order; any other day uses the rep's order. An agent with no agent number and no visit id is left out. [AC4.7.1]
5. Send createCallPlan once, with the whole week in one call. [AC4.7.1] The call is never retried automatically, because it has a side effect.
6. **Development or test build**: the write guard answers with `blockedByGuard` and the action key `createCallPlan`. The screen shows the notice "This plan was not sent to the server because this is a development build." The scheduler, the route results and the screen stay as they are, so the rep can go back and try again. Call Plan home still shows the week as it is on the server. [AC4.7.3] [Q3] This failure kind, and no other, selects this path.
7. **Release build, success**: refresh the call plan copy (C7 `refresh`), call `Scheduler.clear(weekStart)`, drop the week's route results, delete the stored search results, filters and centre for the week, and return to Call Plan home, which reads the week and shows it as planned. The next Refine Search starts empty. A success message says "Call plan created" or "Call plan updated".
8. **Release build, failure**: the failure message with Retry shows (the server's own message for a `server` failure). The scheduler and the route results are kept, nothing is cleared, and a Retry sends again only after the rep taps it.
9. A reply that arrives after a server switch or a sign-out is dropped and nothing is cleared for the new server.

## Workflow W5: Work View, Week and Ticks [US4.8, Q5]

1. Work opens from Call Plan home for a week that has a plan (the current week, a future week, or a past week). It reads the week from the server (R3, Monday to Friday, `include_cancelled_visits=N`) and shows each day's saved visits in the order the server gives them. Day chips show each day's count. The week arrows move one week at a time and read that week; Work does not offer Create or Edit.
2. A failed read shows the error with Retry and keeps what was shown; nothing can be ticked over an unknown week. An empty week shows "No call plan for this week".
3. **Current or future week**: each row has a tick box. Ticking saves the tick on the tablet only; no server call is made. [AC4.8.1] Unticking removes it. Ticks are stored for the server, user and week, so Texas and Florida never share them.
4. **Past week** (its Monday is before this week's Monday): the rows show no tick boxes and no ticks, and nothing can be ticked. [AC4.8.2] [Q5]
5. When a new week starts, the stored ticks of every finished week are deleted. This runs the first time Work or Call Plan home opens in the new week. [Q5]
6. After each read of a week, ticks whose visit is no longer in the week are dropped, and the rest are restored on their rows.
7. The tick count for the day shows as "N of M visited".
8. Signing out keeps the ticks on the tablet: they belong to the user, and FR2.6 removes only the user data and credentials. A different rep who signs in on the same tablet sees only their own ticks. [assumption]

## Workflow W6: Work View, Map and Route Line [US4.8, Q4]

1. The map shows one pin per visit with a valid position, for the selected day. A pin is green when its visit is ticked, and the status colour otherwise (the same colours as Search Results). A visit with no valid position has no pin and still shows in the list.
2. The route line for a day comes from a request to Google for that day's visits, built as in W3 steps 1 to 5 and 7 to 10. As the rep chose, Google may reorder the stops for the line, and the list keeps the saved order: the Work view never writes the Google order back to the list. [Q4] The numbers on the pins follow the saved order of the list.
3. Lines are asked for every day that has visits when the week has been read, one after the other, and for the selected day when it has no line yet. A failed day shows no line, shows the failure message with Retry on the map, and does not stop ticking.
4. A past week shows the map and the line as well; only the tick boxes are missing.
5. The origin is the tablet's position as in W2 step 2.

## Workflow W7: Selection States [US4.6, US4.8]

1. Tapping a row selects it: the row is highlighted and its pin is highlighted and centred on the map. Tapping the same row again clears the selection.
2. Tapping a pin selects its row and scrolls the list to it.
3. Selecting never ticks. Changing the day, the week or the server clears the selection. The selection is not saved.
4. The same selection works on the Optimize Routes screen (stop rows and numbered pins).

## State Transitions

**Route day** (W2, W3): `idle` to `asking` when the day is requested; `asking` to `optimized`, `noRoute` or `failed`; `failed` to `asking` on Retry; `optimized` and `failed` return to `idle` when the day's agents change.

**Plan send** (W4): `idle` to `checking` (Create mode only) to `sending`; `sending` ends as `done` (release build success), `blocked` (development build, back to `idle` with the notice), or `failed` (back to `idle` with the message). `checking` ends as `exists` (message, back to `idle`) or `failed`.

**Tick** (W5): `unticked` to `ticked` and back, for a visit in a current or future week. A past week has no tick state.

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Asking: day requested
  Asking --> Optimized: route and order applied
  Asking --> NoRoute: no valid position
  Asking --> Failed: Google or network error
  Failed --> Asking: Retry
  Optimized --> Idle: day agents changed
  Failed --> Idle: day agents changed
```
<!-- Text fallback: a day's route starts idle, becomes asking when requested, and ends optimized, no route, or failed. A failed day asks again on Retry. A day whose agents change goes back to idle. -->

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Checking: Create mode tap
  Idle --> Sending: Update mode tap
  Checking --> Exists: week already has visits
  Checking --> Sending: week is empty
  Checking --> Idle: read failed
  Exists --> Idle: message shown
  Sending --> Done: release build success
  Sending --> Blocked: development build
  Sending --> Idle: failure shown
  Blocked --> Idle: notice shown
  Done --> [*]
```
<!-- Text fallback: a tap in Create mode first checks the week, and a tap in Update mode sends at once. A week that already has visits ends in a message. A send ends as done in a release build, blocked in a development build, or a failure message. -->

## Rules Summary

| Rule | Where |
|------|-------|
| Optimize Routes needs at least one agent; Edit mode also offers Update Call Plan | W1 |
| Routes are asked for every day with agents when Optimize Routes opens | W2 step 3 |
| An origin 100 km or more from the agents' centre is dropped | W3 step 3 |
| A single agent is never reordered | W3 step 4 |
| Reordering needs at least 2 waypoints; the start and end agents stay put | W3 steps 5 and 6 |
| A failed day keeps the rep's order and is marked not optimized; Create stays available | W3 step 8 |
| Create refuses a week that already has visits and a week with no agent | W4 steps 2 and 3 |
| In a development build the create call is blocked, a notice shows, the scheduler is kept | W4 step 6 |
| Visits are sent by visit id when saved, otherwise by agent number | W4 step 4 |
| Ticks are saved on the tablet only, for current and future weeks only | W5 steps 3 and 4 |
| A finished week's ticks are deleted when the next week starts | W5 step 5 |
| The Work route line may use Google's order; the list keeps the saved order | W6 step 2 |

## Error and Edge Cases

- No connection or a timeout on a read: the failure message with Retry, loaded content stays (FR1.5).
- Two agents with the same position: both stay on the day; a zero-length leg is acceptable to Google.
- An agent whose position is `0` and `0` or is outside the valid latitude and longitude range is treated as having no valid position.
- The rep changes the server while a route request runs: the answer is dropped and the screen returns to Call Plan home (the scheduler is cleared by U4 on a server switch).
- A week with more than 25 stops on one day is more than Google accepts in one request (the limit is 23 waypoints). The day is `failed` with the message "Too many stops for one route"; the rep's order is kept.
- A day whose agents were all removed after a route was found returns to `idle` with no stops.
- The create call returns an HTTP error: a `server` failure with the server's message.
- Moving to another week in the Work view while a read runs: the older read is dropped and only the latest week's answer is shown.

## Assumptions & Open Questions

- The Flutter code compares the `waypoint_order` length with the number of agents, which never matches (the answer holds only the waypoints), so the optimized order is never applied there. This design applies the order as story AC4.6.1 requires (W3 step 6). [assumption]
- Ticks stay after sign-out because they are stored per user, as the Flutter checklist does. Flutter also keeps a separate history of tick keys across weeks; this design drops that history because Q5 deletes finished weeks' ticks. [assumption]
- The 23-waypoint limit and the origin rule come from the Google Directions service as Flutter uses it. [assumption]
- A tablet clock set to a wrong date changes which weeks count as past. The design trusts the tablet's calendar date. [assumption]
- The route totals (distance and drive time) are shown only when Google returns them. [assumption]
