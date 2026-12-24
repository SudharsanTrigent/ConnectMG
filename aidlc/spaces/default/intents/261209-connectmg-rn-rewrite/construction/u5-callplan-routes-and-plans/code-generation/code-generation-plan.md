# Code Generation Plan: u5-callplan-routes-and-plans (U5)

## Summary

- Builds: Optimize Routes (one Google route per day, numbered stops, the 100 km origin rule), Create Call Plan and Update Call Plan (blocked in development builds), the Edit-mode Update button on Search Results, the Work view with ticks saved on the tablet and the route line, and row and pin selection
- Touches: `src/config/settings.ts`, `src/core`, `src/data` (new files plus a builder added to `callPlanSource.ts` and one kept prefix in `localStore.ts`), `src/domain`, `src/presentation` (new screens and components plus small changes to `SchedulerCard.tsx`, `SearchResultsScreen.tsx`, `CallPlanStack.tsx`, `navigation/types.ts`, `mapBridge.ts` and the map page under `src/presentation/assets/map/`), `inception/contract-design/contract-summary.md`, and tests under `__tests__/u5-callplan-routes-and-plans/`
- Tests: about 75 Jest tests (5 to 8 per component, unit tests plus integration tests for the gateway and write guard, the tick store with sign-out, and the screens with the map double), all on mock server and Google responses

Inputs: `functional-spec.md` and `frontend-components.md` (Functional Design), `performance-requirements.md`, `security-requirements.md` and `tech-stack-decisions.md` (NFR Requirements), `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md`, `monitoring-design.md` and `cicd-pipeline.md` (Infrastructure Design), `contract-summary.md` (C0 to C8, E1, E2), `unit-of-work.md` and `requirements.md`. The Testing Contract is test-after (for each layer, write the code first, then write and run that layer's tests), 80% line coverage floor, Jest, mock server responses only. Stories built: US4.6, US4.7 and US4.8.

## Assumptions

- Settings added to `src/config/settings.ts` (not secrets): `DIRECTIONS_TIMEOUT_MS` 20000, `WAYPOINT_LIMIT` 23, `ORIGIN_LIMIT_KM` 100, `MAX_TICKS_PER_WEEK` 1000, `MAX_ROUTE_POINTS` 50000, `MAX_ENCODED_LINE` 100000. Added in Step 1.
- U1's sign-out already keeps keys by prefix (`KEPT_PREFIXES` in `src/data/localStore.ts`). Keeping ticks is one added prefix, `callPlanTicks:`. This settles NFR Design R-08 and Infrastructure Design R-03 for the sign-out change. Changed in Step 1.
- Tick keys are `callPlanTicks:<server>:<userHash>:<weekStart>`, using `userHash` from U4's `planningStore.ts` (security-design Ticks on the Tablet). Added in Step 5.
- The Google Directions call uses the existing `mapsKey` from `src/config/config.ts` (`GOOGLE_MAPS_KEY`, Infrastructure Design Q1 A); no new setting name.
- The map page gains a route mode, switched on by a `setMode` message the app sends after `mapReady`. Set Region and Search Results never send it, so their page keeps U4's behaviour (a pin tap does nothing). Added in Step 9.
- Before Step 9 changes the map page, the developer confirms that U4's `build:map`, `check:map` and `check:credentials` scripts exist and pass on the unchanged tree; if one is missing, the build stops and says so (Infrastructure Design R-03).
- No new data-model element is added beyond those the design names; this plan has no `Adds:` line.

## Steps

### Step 1: Project setup and configuration
- [x] `src/config/settings.ts`: the settings listed under Assumptions.
- [x] `src/data/localStore.ts`: add `callPlanTicks:` to `KEPT_PREFIXES` so sign-out keeps ticks (NFR1.13, the decided exception to AC2.5.1).
- [x] `src/presentation/navigation/types.ts`: add `OptimizeRoutes: { weekStart: string; mode: 'create' | 'edit' }` and `Work: { weekStart: string }` to `CallPlanStackParamList`.
- Stories: US4.6, US4.7, US4.8; requirements: NFR1.13, NFR2.1, NFR4.1.

### Step 2: Verify the test runner and record the unit-scoped command
- [x] Add `__tests__/u5-callplan-routes-and-plans/` with a `fixtures.ts` file; reuse the U1, U2 and U4 setup files (network closed, keychain, AsyncStorage, location and WebView doubles). The 80% line threshold stays as it is.
- [x] Confirm the command in `unit-test-instructions.md` runs.
- Requirements: NFR3.1.

### Step 3: Pure route and plan logic (data model and business rules) - implement
- [x] `src/core/polyline.ts`: decodes Google's encoded line (5 decimal places) into points; returns a failure on malformed text, never partial points (Q3 of NFR Requirements, NFR1.10).
- [x] `src/core/geo.ts`: straight-line (haversine) distance in metres; a valid-position check (finite numbers, within range, not `0` and `0`) (W3 step 3).
- [x] `src/domain/routePlanner.ts`: `buildRouteRequest(stops, origin)` (valid-position filter, the centre, the origin rule under 100 km, start, end and waypoints with or without the origin, `optimize:true` only for 2 or more waypoints, the 23-waypoint limit refused as "Too many stops for one route") and `applyRouteAnswer(request, answer)` (the three-tier checks: a bad line fails the day; a bad or wrong-length `waypoint_order` keeps the rep's order with the line; bad leg totals drop the totals line); stops without a position kept after the routed ones (W3, AC4.6.1, AC4.6.2, AC4.6.3).
- [x] `src/domain/createPlan.ts`: builds the create payload from the scheduler's days (route order when the day's route result still matches its stops, otherwise the rep's order), `{ id }` for a saved visit and `{ number }` otherwise, `YYYYMMDD` dates, days in Monday to Friday order, empty days left out (W4 step 4, AC4.7.1, NFR1.5).
- [x] `src/domain/ticks.ts`: tick key `MM/dd/yyyy` plus visit id, `isPastWeek`, the "N of M visited" count (W5).
- Stories: US4.6, US4.7, US4.8; requirements: AC4.6.1, AC4.6.2, AC4.6.3, AC4.7.1, AC4.8.2, NFR1.5, NFR1.10.

### Step 4: Pure route and plan logic tests
- [x] Write and run tests (about 18): decoder on a known line, an empty line and malformed text; distance on known points; one agent with and without the origin; two agents; three or more agents with the origin inside and outside 100 km; agents without a position kept after the routed ones; 23 and 24 waypoints with and without the origin; a valid `waypoint_order` applied, a wrong-length or repeated one keeping the rep's order with the line; missing totals; the payload with saved and new agents, route order versus a changed day, empty days left out; tick keys and past weeks.
- Requirements: AC4.6.1, AC4.6.2, AC4.6.3, AC4.7.1, AC4.8.2, NFR1.5, NFR1.10, NFR3.2.

### Step 5: Data layer (repository and data access) - implement
- [x] `src/data/directionsSource.ts`: the only caller of the Google Directions address; one `fetch` GET with a 20 s abort timer and an outside `AbortSignal`; the key from `config.mapsKey`, a `config` failure naming `GOOGLE_MAPS_KEY` and no call when it is missing; coordinates only in the request (6 decimals); HTTP status, JSON body and `status` checked; `ZERO_RESULTS` gives "No route found for this day"; other statuses, a timeout or no connection give a failure with the status word only; the request address is never logged or returned (NFR1.6, NFR1.7, NFR1.9, NFR2.1).
- [x] `src/data/callPlanSource.ts`: add `buildCreateCallPlanCall(serverCode, username, payload)` with path `/callPlan/`, action `createCallPlan`, form fields `action`, `username` and `call_plan` (JSON text) (NFR1.1, NFR1.5).
- [x] `src/data/tickStore.ts`: ticks per server, user hash and week over the U1 local store; value a JSON array of tick keys; a corrupt value removed; at most 1,000 ticks per week ("Too many ticks for this week"); writes queued per key; `cleanup(currentMonday)` removes every `callPlanTicks:` key whose week is before this week's Monday, for any server and user, run on first use in a session and when Work opens; `pruneWeek(week, visitIds)` drops ticks whose visit is no longer in the week (NFR1.12, NFR1.14, NFR1.15).
- [x] Fixtures in `__tests__/u5-callplan-routes-and-plans/fixtures.ts`: Directions `OK` with a known line and `waypoint_order`, `OK` with a wrong-length and a repeated `waypoint_order`, `OK` with missing totals, `ZERO_RESULTS`, `REQUEST_DENIED`, `OVER_QUERY_LIMIT`, a malformed body, a never-answering fetch; getCallPlan weeks for Work, a week with visits for the Create check, and an empty week. Invented data only (NFR1.17).
- Stories: US4.6, US4.7, US4.8; requirements: NFR1.1, NFR1.5, NFR1.6, NFR1.7, NFR1.9, NFR1.12, NFR1.14, NFR1.15, NFR1.17, NFR2.1; AC4.8.1.

### Step 6: Data layer tests
- [x] Write and run tests (about 15): the Directions request built from agents holding names and addresses carries coordinates only; each status maps to its failure; the 20 s timeout; the outside abort; no key gives the config failure and no fetch; no request address or key in any log (spy); the create form built exactly and classed as a write by the guard, getCallPlan classed as a read; tick keys per server and user, a corrupt value removed, the 1,000 cap, cleanup across servers and users, prune after a read; sign-out (`clearForSignOut`) keeps a `callPlanTicks:` key and removes U4's `callplan.` keys.
- Requirements: NFR1.1, NFR1.2, NFR1.6, NFR1.7, NFR1.9, NFR1.12, NFR1.13, NFR1.14, NFR1.15, NFR1.18, NFR2.1; AC4.8.1.

### Step 7: Domain services (business logic) - implement
- [x] `src/domain/routeQueue.ts`: one queue per open screen; days with stops asked one at a time, Monday to Friday; a tapped waiting day or a retried day moves to the front; results kept per week and day with the day's stops key; a token of week, server code and session `epoch()` checked before a result is applied; `onServerChanged` and `onSignedOut` abort the running request and empty the queue; `close()` and `changeWeek()` do the same (performance-design Route Request Queue, NFR2.3, NFR7.1, NFR7.2).
- [x] `src/domain/planService.ts`: one module-level instance; `send(mode, weekStart, days, routes)` with the single `sending` flag across screens; in Create mode one getCallPlan for the week first ("Call plan already exists for this week" on any visit, the read's failure stops the send); "Please add at least one agent" with no agent; one createCallPlan through the gateway, never retried; `blockedByGuard` with action key `createCallPlan` returns the development notice "This plan was not sent to the server because this is a development build." and keeps everything; a release success refreshes the copy (C7 `refresh`), calls `Scheduler.clear(weekStart)` and clears the stored search results (`planningStore.clearResults`); a release failure returns the message and clears nothing; a reply after a server switch or sign-out is dropped (W4, NFR1.1, NFR1.3, NFR1.4, AC4.7.2, AC4.7.3).
- [x] `src/domain/workWeek.ts`: reads a week through U4's `callPlanReads`, groups visits by day in the server's order, restores ticks, prunes stale ticks, and refuses a tick in a past week (W5, AC4.8.1, AC4.8.2).
- Stories: US4.6, US4.7, US4.8; requirements: NFR1.1, NFR1.3, NFR1.4, NFR2.2, NFR2.3, NFR7.1, NFR7.2, NFR7.5; AC4.7.1, AC4.7.2, AC4.7.3, AC4.8.1, AC4.8.2.

### Step 8: Domain services tests
- [x] Write and run tests (about 16): the queue asks Monday first and one at a time; a tapped day and a Retry go to the front; a late answer after a week change, a server switch and a sign-out is dropped; a day already optimized with the same stops is not asked again; Create refuses a week with visits and sends nothing; a failed check read sends nothing; two quick sends make one call, also from a second screen; the development block keeps the scheduler and routes and shows the notice; a release success clears the scheduler and search results and refreshes the copy; a release failure clears nothing and is not retried; Work groups visits, restores ticks, refuses a tick in a past week.
- Requirements: NFR1.1, NFR1.3, NFR1.4, NFR2.2, NFR2.3, NFR7.2, NFR7.5; AC4.7.1, AC4.7.2, AC4.7.3, AC4.8.1, AC4.8.2.

### Step 9: Map page route mode (integration boundary) - implement
- [x] Confirm `build:map`, `check:map` and `check:credentials` exist and pass on the unchanged tree.
- [x] `src/presentation/assets/map/` page: route mode switched on by `setMode`; draws `routeLine` as a polyline in the theme's line colour; draws `numberedPins` with their numbers; `tickColour` turns one pin green; `selectPin` highlights and centres one pin; in route mode a pin tap sends `pinTapped` with its agent number. All data read with `JSON.parse` and drawn with text nodes; no console output, no `innerHTML`, no `eval`. Then run `build:map` (NFR1.11, W6, W7).
- [x] `src/presentation/map/mapBridge.ts`: add the app-to-page messages `setMode`, `routeLine`, `numberedPins`, `tickColour` and `selectPin`, and the page-to-app message `pinTapped`; shape checks with the limits in security-design (at most 50,000 points, 200 pins with numbers 1 to 200, agent numbers under 20 characters); `pinTapped` accepted only in route mode; held until `mapReady` and sent again on every `mapReady` (NFR1.11, NFR7.7).
- Stories: US4.6, US4.8; requirements: NFR1.11, NFR7.6, NFR7.7; AC4.6.1, AC4.8.1.

### Step 10: Map page route mode tests
- [x] Write and run tests (about 10): `setMode` sent after `mapReady` and again on a second `mapReady`; one `routeLine` and one `numberedPins` on open; one `tickColour` per tick; one `selectPin` per selection; a line over 50,000 points and a pin number over 200 refused by the builder; `pinTapped` ignored outside route mode and for an agent not on the selected day; malformed messages ignored; names with quotes and `</script>` sent as data; `check:map` passes on the changed page.
- Requirements: NFR1.11, NFR7.6, NFR7.7.

### Step 11: Screens and components (frontend behaviour) - implement
- [x] `src/presentation/screens/callPlan/OptimizeRoutesScreen.tsx` with `useOptimizeRoutes`, `RouteDayChips` (stop-count badge, loading mark with the word "Loading", "Not optimized" label), the route `MapView` in route mode, `RouteDayPanel` with `RouteSummaryLine`, numbered `StopRow`s ("No position, not routed" label) and `DayMessage` (empty, no route, failed with Retry), and `PlanActionBar` (Back to List; Create Call Plan or Update Call Plan); opens on Monday; while a send runs every button is disabled and the Android back button and the iPad back gesture are blocked; the banner shows the development notice, the existing-week message, the no-agent message or a failure with Retry (W2, W3, W4, W7).
- [x] `src/presentation/screens/callPlan/WorkScreen.tsx` with `useCallPlanWork`, `WeekHeader` (arrows, date range, no Create or Edit), `DayChips` with "N of M visited", `VisitList` of `VisitRow`s (tick box only in a current or future week; accessibility label "visited" or "not visited"), the route `MapView` (green pins for ticked visits, numbers in list order, a failed line shown with Retry over the map), and the loading, empty ("No call plan for this week") and error states; opens on Monday (W5, W6, W7).
- [x] `src/presentation/components/SchedulerCard.tsx`: in Edit mode two buttons, Optimize Routes (secondary) and Update Call Plan (primary); new props `onUpdate` and `updating`; both disabled while every day is empty or a send runs; "Please add some agents" on a disabled tap (W1, Q1 of Functional Design).
- [x] `src/presentation/screens/callPlan/SearchResultsScreen.tsx`: passes `onUpdate` to the card, runs the plan service with the rep's own order, shows its result in the existing notice place, and goes back to Call Plan home on a release success.
- [x] `src/presentation/navigation/CallPlanStack.tsx`: adds the `OptimizeRoutes` and `Work` screens; `onOptimize` opens Optimize Routes for the week and mode, `onWork` opens Work; a release success returns to Call Plan home.
- [x] Every interactive element has a `testID` and an accessibility label; colours only from theme tokens (C3, frontend-components).
- Stories: US4.6, US4.7, US4.8; requirements: NFR7.1, NFR7.3, NFR7.4, NFR7.6, NFR2.2; AC4.6.1 to AC4.8.2.

### Step 12: Screens and components tests
- [x] Write and run tests (about 16): Optimize Routes opens on Monday and shows the stops in route order with numbers; a failed day shows its message, Retry and "Not optimized", and Create stays enabled; a day with one agent is not reordered; Create shows the existing-week message; the development notice keeps the screen; every button and back are disabled during a send; a release success returns to Call Plan home; Edit mode shows both buttons and Update sends with no route step; Work shows tick boxes in a current week and none in a past week; a tick updates the row, the count and the pin at once with no call; a failed week read shows Retry; tapping a row sends `selectPin` and a pin tap selects its row.
- Requirements: NFR7.1, NFR7.3, NFR7.4, NFR7.6, NFR2.2; AC4.6.1, AC4.6.2, AC4.6.3, AC4.7.1, AC4.7.2, AC4.7.3, AC4.8.1, AC4.8.2.

### Step 13: Contracts, documentation and traceability
- [x] Update `inception/contract-design/contract-summary.md`: the `RoutePlanner` interface owned by U5, the createCallPlan use of C2, the map page route mode added to U4's map bridge, and the decided exception to AC2.5.1 (ticks kept at sign-out by the `callPlanTicks:` prefix).
- [x] Write `code-summary.md` with the file list, the deviations, the hand-check list for both platforms (with the Directions API turned on) and the measurement table (Monday route 5 s, week 20 s, tick and selection 0.5 s).
- [x] Write `traceability.json` with `aidlc engine sensor-traceability --stage code-generation --output-path <path> --write-upstream` and set every row; device checks `Deferred` until they are run.
- [x] Write `source-manifest.json` listing every source path this Unit created, modified or deleted.
- Requirements: NFR3.1, NFR4.1, NFR4.2.

### Step 14: Unit device check
- [ ] After this stage, stop and ask the person to run `/aidlc-unit-device-check` on an Android tablet emulator or an iPad simulator and wait for a Pass or Fail before the next Unit starts (project rule, learned 2026-12-13).

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "For each layer we write its code first, then write and run that layer's tests.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: The person chose test-after in the interview (Q4). The project has no test history, and its only test has no checks in it.\n- **Ordering**: For each layer we write its code first, then write and run that layer's tests.\n- We keep an 80% line coverage floor (Q5).\n- We use Jest for tests.\n- Automated tests always use mock server responses and never reach the real servers (Q6).\n- Development builds block every call that creates or changes data (Q6)."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:5bbd93167f5b11869b6f6cd27a83cf52d0d245a9b73df122529b28ee4b472308",
  "contract_sha256": "sha256:dcbf85c7928460e117214e4ccbafa219ac5776ed1361dca68b9108a6b92d612b"
}
```
