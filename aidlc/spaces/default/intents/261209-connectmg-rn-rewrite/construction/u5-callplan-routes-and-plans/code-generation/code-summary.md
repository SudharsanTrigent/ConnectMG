# Code Summary: u5-callplan-routes-and-plans (U5)

Stories built: US4.6 (Optimize Routes), US4.7 (Create Call Plan and Update Call Plan), US4.8 (Work view with ticks). Methodology: test-after, layer by layer (Testing Contract `sha256:dcbf85c7…612b`). All tests run on mock server and Google answers with the network closed.

## Files Created

| Layer | File | Purpose |
|-------|------|---------|
| core | `src/core/geo.ts` | `LatLng`, haversine distance, valid-position check (not `0,0`, in range), centre |
| core | `src/core/polyline.ts` | Decodes Google's encoded line; a malformed or over-long line is a failure, never partial points |
| data | `src/data/directionsSource.ts` | The only caller of Google Directions: one GET, 20 s abort timer plus an outside `AbortSignal`, key from config, coordinates only, status word only in failures, address never logged |
| data | `src/data/tickStore.ts` | Ticks per server, user hash and week (`callPlanTicks:`), 1,000 cap, corrupt value removed, per-key write queue, cleanup of finished weeks, prune after a read |
| domain | `src/domain/routePlanner.ts` | `buildRouteRequest`, `applyRouteAnswer` (three tiers), `createRoutePlanner` (C10 `RoutePlanner`) |
| domain | `src/domain/createPlan.ts` | Create payload: `{ id }` or `{ number }`, `YYYYMMDD` numbers, Monday to Friday, route order only while the day's stops key matches |
| domain | `src/domain/ticks.ts` | Tick key `MM/dd/yyyy` plus visit id, past-week rule, "N of M visited" |
| domain | `src/domain/routeQueue.ts` | One request at a time, Monday first, tapped or retried day to the front, week, server and epoch token, abort on close, week change, server switch and sign-out |
| domain | `src/domain/planService.ts` | One instance for every screen, single `sending` flag, Create check read, development notice on `blockedByGuard` for `createCallPlan`, release success clears scheduler and search results and refreshes the copy, no retry, late reply dropped |
| domain | `src/domain/workWeek.ts` | Week read grouped by day in server order, ticks restored and pruned, past week refuses ticks, cleanup when Work opens |
| presentation | `src/presentation/components/RouteDayChips.tsx` | Day chips with count badge and a text mark ("Loading", "Not optimized") |
| presentation | `src/presentation/components/RouteDayPanel.tsx` | `RouteDayPanel`, `RouteSummaryLine`, numbered stop rows, "No position, not routed", day messages with Retry |
| presentation | `src/presentation/components/PlanActionBar.tsx` | Back to List and Create or Update Call Plan |
| presentation | `src/presentation/components/WeekHeader.tsx` | Date range with optional arrows |
| presentation | `src/presentation/components/VisitRow.tsx` | Work row with tick box (current and future weeks only) and "visited" or "not visited" label |
| presentation | `src/presentation/hooks/useOptimizeRoutes.ts` | Optimize Routes state over the queue, the scheduler and the plan service |
| presentation | `src/presentation/hooks/useCallPlanWork.ts` | Work state: week read, ticks, line queue, selection |
| presentation | `src/presentation/hooks/usePlanSend.ts` | The shared `sending` flag and a send of the open week |
| presentation | `src/presentation/screens/callPlan/OptimizeRoutesScreen.tsx` | Optimize Routes screen; Android back blocked and `onSendingChange` for the iPad back gesture during a send |
| presentation | `src/presentation/screens/callPlan/WorkScreen.tsx` | Work screen |
| tests | `__tests__/u5-callplan-routes-and-plans/` | `fixtures.ts`, `logic/` (3 files), `data/` (2), `services/` (3), `map/` (1), `presentation/` (harness plus 4 files) |

## Files Modified

| File | Change |
|------|--------|
| `src/config/settings.ts` | Six U5 settings (`DIRECTIONS_TIMEOUT_MS`, `WAYPOINT_LIMIT`, `ORIGIN_LIMIT_KM`, `MAX_TICKS_PER_WEEK`, `MAX_ROUTE_POINTS`, `MAX_ENCODED_LINE`) |
| `src/data/localStore.ts` | `callPlanTicks:` added to `KEPT_PREFIXES`; `listKeys()` helper for the tick cleanup |
| `src/core/logger.ts` | Fixed event names `route.failure`, `plan.failure`, `plan.dropped` |
| `src/data/callPlanSource.ts` | `buildCreateCallPlanCall(serverCode, username, payload)` |
| `src/domain/callPlanServices.ts` | Adds `planner`, `plan` and `work` to `CallPlanServices`; new deps `directions` and `ticks` |
| `src/presentation/assets/map/map.html` and generated `mapPageHtml.ts` | Route mode: `setMode`, `routeLine`, `numberedPins`, `tickColour`, `selectPin`, and `pinTapped` (route mode only); `build:map` was run |
| `src/presentation/map/mapBridge.ts` | New message types, `buildRouteLine`, `buildNumberedPins` with the security-design limits, `pinTapped` parsing, held until and resent on every `mapReady` |
| `src/presentation/map/MapView.tsx` | Optional route-mode props; one `tickColour` per changed tick; `pinTapped` accepted only in route mode and for a pin on the shown day |
| `src/presentation/components/SchedulerCard.tsx` | Edit mode: Optimize Routes (secondary) and Update Call Plan (primary); `onUpdate` and `updating` props; "Please add some agents" on a disabled tap |
| `src/presentation/screens/callPlan/SearchResultsScreen.tsx` | Runs Update Call Plan with the rep's order, shows the result in the notice place, `onPlanSent` on a release success |
| `src/presentation/navigation/CallPlanStack.tsx` | Adds `OptimizeRoutes` and `Work`; wires `onOptimize`, `onWork`, `popToTop` on success; the `onWork` and `onOptimize` props are gone because the stack now handles them |
| `src/presentation/navigation/types.ts` | `OptimizeRoutes` and `Work` route params |
| `inception/contract-design/contract-summary.md` | C10 `RoutePlanner`, the createCallPlan use of C2, the map route mode, the AC2.5.1 tick exception (record file, not in the source manifest) |

## Key Decisions

- The Google `ZERO_RESULTS` answer and "no valid position" both come back as `invalid` with field `noRoute`. The queue turns that into the `noRoute` state with no Retry. Every other failure becomes `failed` with Retry.
- The planner sends only `origin`, `destination`, `waypoints` and `optimize` to the directions source, so no agent field can reach the address (NFR1.9).
- The plan service holds no screen state. Screens read its `sending` flag through `usePlanSend`, so a second screen cannot start a send (NFR1.3).
- A tick changes the screen first and the tablet write follows. A failed write undoes the tick and shows the message (NFR7.4).
- The map page stays in browse mode unless the app sends `setMode`. Set Region and Search Results keep U4's behaviour.

## Test Coverage Summary

- Unit-scoped command: `npx jest --coverage=false --runInBand __tests__/u5-callplan-routes-and-plans` gives 13 suites and 94 tests, all passed. By layer: logic 23, data 19, services 23, map 9, presentation 20.
- Full suite with coverage (`npm test -- --runInBand --ci --coverage`): 55 suites and 527 tests passed. All-files line coverage is 93.9%, above the 80% floor. The threshold was not changed.
- Line coverage of the new U5 modules, from the unit-scoped coverage run: geo 100, polyline 94.9, directionsSource 94.6, tickStore 95.8, routePlanner 100, createPlan 94.1, ticks 88.9, routeQueue 93.3, planService 96.3, workWeek 93.1, mapBridge 96.5, MapView 97.9, useOptimizeRoutes 94.4, useCallPlanWork 94.1, OptimizeRoutesScreen 100, WorkScreen 100, and 100 for each new component.
- `npm run typecheck`: no errors. `npm run lint`: 0 errors and 75 warnings. One warning is in new code (`no-void` in `tickStore.ts`, the same queue pattern as U4's `planningStore.ts`); the rest are in files from earlier Units. `npm run format:check` and `npm run check:map` pass.

## Tests Written but Not Executed

None. Every test written was run.

## Deviations from the Plan

- `src/core/logger.ts` gained three fixed event names, and `src/data/localStore.ts` gained `listKeys()`. Neither file was named in the plan for these changes. They are needed for the fixed-text logging rule (NFR1.18) and the tick cleanup across servers and users (NFR1.14). Neither adds a data-model element.
- `CallPlanStack` no longer takes the `onWork` and `onOptimize` props that U4 left as hand-over points. The stack handles both itself, as the plan's Step 11 says.
- New components were added besides those the plan names: `WeekHeader`, `VisitRow`, the `usePlanSend` hook, and a stack-wiring test. The Work screen reuses `RouteDayChips` instead of U4's `DayChips`, because it needs the count badge.
- The test count is 94, against about 75 planned.
- Step 9 baseline: `check:map` on the unchanged tree reported `mapPageHtml.ts` out of date. The cause is that the Windows checkout has CRLF line endings (git stores LF); the content is equal after line-end normalisation. `check:credentials` exists but cannot pass in this worktree because there are no `.env` files. `check:map` passes after `build:map` on the changed page.
- This worktree had no `node_modules`. It was linked with a Windows directory junction to the sibling checkout `D:\ConnectMga rn\ConnectMG`, whose `package.json` and `package-lock.json` are byte-identical. Nothing was installed. `node_modules/` is ignored by git.
- `traceability.json` was written by hand in the documented shape. `aidlc engine sensor-traceability ... --write-upstream` was refused by this subagent's permission profile, so the conductor should run it to check the file.

## Hand-Check List (Android tablet and iPad, Directions API turned on for the key's Google Cloud project)

1. Optimize Routes opens on Monday and shows the numbered route and the line. Monday appears within 5 seconds and the whole week within 20 seconds on a good connection.
2. Without `GOOGLE_MAPS_KEY`, every day shows the missing-setting message and Create Call Plan still works.
3. In a development build, Create Call Plan and Update Call Plan (on Optimize Routes and on Search Results) show the development notice, and the scheduler stays as it was.
4. Work shows the saved week with the route line. Ticking updates the row, the count and the pin within half a second. A past week shows no tick boxes.
5. Tapping a row highlights its pin, and tapping a numbered pin selects its row. On Set Region and Search Results a pin tap still does nothing.
6. While a send runs, the Android back button and the iPad back gesture do nothing on Optimize Routes.
7. Light and dark mode match the Figma frames 3.3 and 3.4. List every difference for the designer.

## Measurement Table (fill in on the devices)

| Measure | Target | Android tablet | iPad |
|---------|--------|----------------|------|
| Monday route shown after opening Optimize Routes | 5 s | not measured | not measured |
| Whole week of routes | 20 s | not measured | not measured |
| Work: Monday line after the week read | 5 s | not measured | not measured |
| Tick: row, count and pin updated | 0.5 s | not measured | not measured |
| Selection: row and pin highlighted | 0.5 s | not measured | not measured |
