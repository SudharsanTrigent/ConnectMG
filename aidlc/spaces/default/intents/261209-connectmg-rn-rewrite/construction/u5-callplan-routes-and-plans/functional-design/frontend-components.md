# Frontend Components: u5-callplan-routes-and-plans (U5)

Upstream inputs: `functional-spec.md`, `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`. Answers Q1 to Q6 are in `functional-design-questions.md`. The workflows and state rules are in `functional-spec.md`; this file names the screens, their parts, props and state, and where each part calls the domain layer. Colors come only from the Theme tokens (C3). Screens follow the Figma v2.0 frames 3.3 (Optimize Routes) and 3.4 (Call Plan with selection) in light and dark mode, at frame size 810 by 1236 portrait.

## Screens Built or Changed

| Screen or part | New or changed | Stories |
|----------------|----------------|---------|
| OptimizeRoutesScreen | new | US4.6, US4.7 |
| WorkScreen | new | US4.8 |
| Scheduler card button row (U4's `SchedulerCard`) | changed: adds Update Call Plan in Edit mode | US4.7 |
| Call Plan stack wiring (U4's `CallPlanStack`) | changed: supplies `onOptimize` and `onWork` | US4.6, US4.8 |

## Component Hierarchy

```
CallPlanStack (U4)
  CallPlanHomeScreen (U4)          --onWork(weekStart)--> WorkScreen
  SetRegionScreen (U4)
  SearchResultsScreen (U4)         --onOptimize--> OptimizeRoutesScreen
    SchedulerCard (U4, one button added)
  OptimizeRoutesScreen (new)
    BackPill
    WeekHeader
    DayChips (badge = stop count, "Not optimized" mark)
    RouteMap
    RouteDayPanel
      RouteSummaryLine
      StopRow (numbered, selectable)
      DayMessage (empty, no route, failed with Retry)
    PlanActionBar (Back to List, Create or Update Call Plan)
  WorkScreen (new)
    BackPill
    WeekHeader (arrows, date range)
    DayChips (tick count)
    WorkMap
    VisitList
      VisitRow (tick box, selectable)
    DayMessage (empty, error with Retry)
```
<!-- Text fallback: the Call Plan stack holds Call Plan home, Set Region and Search Results from Unit 4, plus the new Optimize Routes and Work screens. Optimize Routes has a back pill, week header, day chips, route map, a day panel with stop rows and messages, and an action bar. Work has a back pill, week header, day chips, a map, and a visit list with tick boxes. -->

## OptimizeRoutesScreen

**Props**: `weekStart: string`, `mode: 'create' | 'edit'` (read from the scheduler), `onBack(): void`, `onDone(): void` (back to Call Plan home).

**State** (from a `useOptimizeRoutes` hook over the domain layer): `selectedDay`, `routeDays: Record<Day, RouteDayState>`, `selectedStop: string | null` (agent number), `sending: 'idle' | 'checking' | 'sending'`, `notice: string | null`, `error: Failure | null`.

**Behavior**
- On mount the hook asks for every day with agents, Monday to Friday, one after another (`functional-spec.md` W2). It cancels the open request on unmount.
- `DayChips` show the day name and a badge with the stop count; a day whose result failed shows the small label "Not optimized" under the badge. The label is text, never color alone.
- `RouteMap` draws the line from `DayRoute.path`, one numbered pin per stop in route order, and a distinct pin for the origin when the origin was used. A pin with no position is absent; its row shows "No position, not routed".
- `RouteDayPanel` lists the stops. While a day is `asking` it shows a loading state in place of the stop numbers and keeps the rep's order visible. A `failed` day shows the message and a Retry button. A `noRoute` day shows its message with no Retry.
- `PlanActionBar`: **Back to List** (secondary) and **Create Call Plan** (primary) in Create mode or **Update Call Plan** (primary) in Edit mode. Both buttons are disabled while `sending` is not `idle`; the primary shows a spinner while sending.
- Messages (`notice`, `error`) show in a banner above the action bar. The development notice reads "This plan was not sent to the server because this is a development build." A server or network failure shows its message with Retry. "Call plan already exists for this week" and "Please add at least one agent" show in the same banner.

**Interaction flows**
1. Mount, ask for all days, results arrive day by day; the selected day updates as its result arrives.
2. Tap a day chip: show that day's panel; no new request.
3. Tap Retry on a failed day: only that day is asked again.
4. Tap a stop row or a pin: selects it (`functional-spec.md` W7).
5. Tap Back to List: go to Search Results; the scheduler is unchanged.
6. Tap Create or Update: W4. On success in a release build, `onDone`.

## SchedulerCard (U4), button row

- Create mode: one primary button, **Optimize Routes** (as U4 built it).
- Edit mode: two buttons, **Optimize Routes** (secondary) and **Update Call Plan** (primary), both disabled while every day is empty or a send runs.
- New props on the card: `onUpdate(): void`, `updating: boolean`. `onOptimize` stays as U4 built it.
- Tapping Update Call Plan on Search Results runs W4 with the rep's own order; the result banner shows on Search Results in the same place U4 shows its development notice.

## WorkScreen

**Props**: `weekStart: string`, `onBack(): void`, `onWeekChange(weekStart: string): void`.

**State** (from a `useCallPlanWork` hook): `week: WorkWeek | null`, `selectedDay`, `selectedVisit: string | null` (visit id), `routeDays: Record<Day, RouteDayState>`, `status: 'loading' | 'ready' | 'empty' | 'error'`, `error: Failure | null`.

**Behavior**
- On mount and on a week change, read the week (R3). While reading, `VisitList` shows a loading state and the previous content stays. A failed read shows the error with Retry; an empty week shows "No call plan for this week".
- `WeekHeader` shows the date range and the previous and next arrows; the screen keeps no Create or Edit buttons.
- `VisitRow` shows the agent name and number, address, status, and a tick box in a current or future week. In a past week the tick box is not rendered. The row's accessibility label states "visited" or "not visited" so state is never shown by color alone.
- Ticking calls the tick store (tablet only) and updates the day's "N of M visited" line at once. No server call is made.
- `WorkMap` shows pins for the selected day (green when ticked) and the route line; a failed line shows its message with Retry over the map and does not hide the pins or the list. The numbers on the pins follow the list order.
- A past week shows the map, the line and the list, with no tick boxes.

**Interaction flows**
1. Open from Call Plan home: read the week, then ask for the day lines (`functional-spec.md` W6).
2. Tap a day chip: show that day's visits and pins; ask for its line if it has none.
3. Tick or untick a row: saved on the tablet for the server, user and week.
4. Tap a row or a pin: selection (W7).
5. Tap the week arrows: read that week; drop an older answer that arrives late.

## Validation Rules

There are no typed fields in this Unit. The checks are:

| Check | Where it applies | Message |
|-------|------------------|---------|
| At least one agent on some day | Create and Update | "Please add at least one agent" |
| The week has no visits yet | Create only | "Call plan already exists for this week" |
| Every send is single-flight | Create and Update | buttons disabled while sending |
| An agent's position is valid before a route request | Route requests | "No position, not routed" |
| The Google key is present | Route requests | names the missing setting, never its value |
| Ticking only in a current or future week | Work | no tick box in a past week |

## API Integration Points

| Action | Call | Kind | In development builds |
|--------|------|------|-----------------------|
| Read the week for Create's check and for Work | getCallPlan (R3) through the gateway | read | allowed |
| Create or Update the plan | createCallPlan through the gateway | write | blocked by the guard, no mock called |
| Route for a day | Google directions (E2), 20-second limit | read | allowed |
| Tablet position | Location (C4) | local | allowed |
| Refresh the call plan copy | C7 `refresh` | read | allowed |
| Clear the scheduler after success | C8 `clear` | local | allowed |
| Ticks and route results | tablet storage and memory | local | allowed |

## States Each Screen Shows

| State | OptimizeRoutesScreen | WorkScreen |
|-------|----------------------|------------|
| Loading | each asking day shows a loading state; the rep's order stays visible | week read spinner; previous content stays |
| Empty | "No agents on this day" | "No call plan for this week" |
| Error | day message with Retry; banner for a send failure | error with Retry; line failure on the map with Retry |
| Not optimized | chip label "Not optimized" and the rep's order | not applicable |
| Past week | not applicable | read-only list with no tick boxes |

## Accessibility and Design Checks

- Every tap target is at least 44 by 44 points. Tick boxes, chips and the action buttons keep that size at the frame size.
- State is shown by text or icon as well as color: "Not optimized", "visited", and the stop numbers.
- Each screen is checked against its Figma frame in light and dark mode, and every difference is listed for the designer (US1.3).

## Assumptions & Open Questions

- The Figma exports show no loading or error state for Optimize Routes or Work; the states above use the shared loading, empty and error building blocks from U1. [assumption]
- The origin pin on the Optimize Routes map has no Figma frame; it uses the same marker as the locate button on Set Region. [assumption]
- The "Not optimized" label and the "N of M visited" line are not in the Figma frames and are added to meet the failure rule (Q2) and to show progress. [assumption]
