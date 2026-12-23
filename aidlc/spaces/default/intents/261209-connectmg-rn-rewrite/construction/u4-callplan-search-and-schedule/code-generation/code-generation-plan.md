# Code Generation Plan: u4-callplan-search-and-schedule (U4)

## Summary

- Builds: the Call Plan tab (week picker and Upcoming Call Plans, Set Region with the place search and map, Search Results in list and map views, the weekday scheduler with Edit mode), the call plan copy and today's visit id lookup for check-in, and the Goals overlay on Home
- Touches: `src/config`, `src/data`, `src/domain`, `src/presentation` (new files plus small changes to `config.ts`, `mockTransport.ts`, `MainTabs.tsx`, `GoalsCard.tsx` and `HomeScreen.tsx`), `src/presentation/assets/map/`, `scripts/build-map.js`, `scripts/check-map.js`, `scripts/credential-search.js`, `package.json`, `.env.example`, and tests under `__tests__/u4-callplan-search-and-schedule/`
- Tests: about 80 Jest tests (5 to 8 per component, unit tests plus integration tests for the gateway and guard, the planning store and Session sign-out, and the screens), all on mock server and Google responses with a WebView test double

Inputs: `functional-spec.md` and `frontend-components.md` (Functional Design), `performance-requirements.md`, `security-requirements.md` and `tech-stack-decisions.md` (NFR Requirements), `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md`, `monitoring-design.md` and `cicd-pipeline.md` (Infrastructure Design), `contract-summary.md` (C0 to C8, E1, E2), `unit-of-work.md` and `requirements.md`. The Testing Contract is test-after (for each layer, write the code first, then write and run that layer's tests), 80% line coverage floor, Jest, mock server responses only. Stories built: US4.1, US4.2, US4.3, US4.4 and US4.5. The call plan copy (C7) and the Goals overlay belong to no story of this Unit (Functional Design W7, W8).

## Assumptions

- `GOOGLE_MAPS_KEY` becomes optional in `src/config/config.ts`: `AppConfig.mapsKey` turns into `string | null`, and a missing key no longer stops the app. Infrastructure Design Q1 A says a build without the key runs and shows "Map is not available"; U1 listed the key with the required server logins. Changed in Step 1.
- The key slot in the map page is the one token `__GOOGLE_MAPS_KEY__`. `check:map` allows exactly that token once and fails on any other placeholder or key-like text (closes Infrastructure Design R-01). Added in Step 1.
- Storage key names: `callplan.<server>.<userHash>.scheduler`, `callplan.<server>.<userHash>.results`, `callplan.<server>.<userHash>.copy`, where `userHash` is the first 16 hex characters of the SHA-256 of the lower-cased username (closes NFR Design R-07). Added in Step 5.
- Four NFR Design concerns the person left open are handled in the build because the design already implies them: the week re-read after a remove goes through the shared read service and refreshes the copy (R-01); a remove that times out re-reads the week before restoring (R-02); sign-out drains the queued writes before it clears the keys (R-03); every `mapReady` resends the current centre, agents and scheduled numbers, and Map View sends a `show` message when it becomes visible (R-04). Added in Steps 5, 7, 9 and 11.
- `npm start` and the build scripts run `build:map` first (`prestart`, `prebuild:android`, `prebuild:ios`), so a stale map page cannot ship (closes Infrastructure Design R-04). `check:credentials` prints "no key value to search" when no `.env` file holds `GOOGLE_MAPS_KEY`, instead of a clean pass (closes Infrastructure Design R-02). Added in Step 1.
- Library versions are chosen at install time for React Native 0.88 and the New Architecture (tech-stack-decisions).
- Settings names added to `src/config/settings.ts` (not secrets): `MAP_BASE_URL` `https://connectmg.local/map/`, `GEOCODE_TIMEOUT_MS` 20000, `HOME_REFRESH_SKIP_MS` 60000, `RADIUS_MIN` 10, `RADIUS_MAX` 1000, `RADIUS_DEFAULT` 400, `MAX_AGENTS` 200, `PLAN_RANGE_MONTHS` 2.
- No new data-model element is added beyond those the design names; this plan has no `Adds:` line.

## Steps

### Step 1: Project setup, map page and scripts
- [x] Install `react-native-webview` (tech-stack-decisions). `pod install` on macOS is recorded in the native checklist.
- [x] `src/config/config.ts`: `GOOGLE_MAPS_KEY` optional; `mapsKey: string | null`; other settings unchanged (Infrastructure Design Q1 A, NFR1.4).
- [x] `.env.example`: `GOOGLE_MAPS_KEY=` with an empty value.
- [x] `src/config/settings.ts`: the settings listed under Assumptions.
- [x] `src/presentation/assets/map/map.html`: the adapted copy of the Flutter page (the Flutter file is not changed): Google Maps JavaScript loaded with `__GOOGLE_MAPS_KEY__`, pins by status colour and a scheduled colour, no info window, no click handler, no console output, no data placeholders, data read only from `setCentre`, `setAgents`, `setScheduled` and `show` messages with `JSON.parse`, sends only `mapReady` and `centreMoved` (Q1, Q2 of NFR Design; NFR1.6, NFR1.8, NFR1.15).
- [x] `scripts/build-map.js`: writes `src/presentation/assets/map/map.html.ts` exporting the page text. `scripts/check-map.js`: fails when the module does not match a fresh generation, or the page holds `console.`, `_PLACEHOLDER`, `innerHTML`, `eval`, a key-like value, or the key slot other than exactly once.
- [x] `scripts/credential-search.js`: also searches for the `GOOGLE_MAPS_KEY` value from every `.env` file present, and prints "no key value to search" when there is none.
- [x] `package.json`: `build:map`, `check:map` (added to `check` before `test:coverage`), `prestart`, `prebuild:android`, `prebuild:ios`.
- Stories: US4.2, US4.4; requirements: NFR1.4, NFR1.6, NFR1.8, NFR1.15, NFR4.2.

### Step 2: Verify the test runner and record the unit-scoped command
- [x] Add `__tests__/u4-callplan-search-and-schedule/setup.ts` mocking `react-native-webview` with a test double that records messages and can send `mapReady` and `centreMoved`; list it after the U1 and U2 setup files in `setupFilesAfterEnv`. The 80% line threshold stays as it is.
- [x] Confirm the command in `unit-test-instructions.md` runs.
- Requirements: NFR3.1.

### Step 3: Domain types and pure logic (data model and business rules) - implement
- [x] `src/domain/callPlan.ts`: the types `Day`, `WeekPlanStatus`, `PlannedVisit`, `RegionFilter`, `SearchResults`, `ScheduledAgent`, `SchedulerState`, `CallPlanCopy` (functional-spec Data Shapes).
- [x] `src/domain/weeks.ts`: Monday of a date, week label `MMM d - MMM d`, `YYYYMMDD` and `YYYY-MM-DD` formats, the day-key parser for `MM/dd/yyyy`, `YYYYMMDD` and `YYYY-MM-DD`, `isPast`, the read range (current Monday to two months ahead) (W1).
- [x] `src/domain/regionFilter.ts`: defaults (Active and Suspended on, Canceled off, Assigned To Me, radius 400, 200 agents), radius check 10 to 1000, the at-least-one-status rule, the `agent_current_status` value (omitted when all three) (W2, W3).
- [x] `src/domain/scheduleRules.ts`: the one-day-per-week rule, move up and move down, and the Edit-mode merge (server replaces saved visits, tablet-only kept unless now saved) (W5, W6).
- [x] `src/domain/weekActions.ts`: Create, Edit, Work or none from a week status (W1 step 3, Q3).
- Stories: US4.1, US4.3, US4.5; requirements: AC4.1.1, AC4.1.2, AC4.3.2, AC4.5.1, AC4.5.2.

### Step 4: Domain types and pure logic tests
- [x] Write and run tests (about 16): week boundaries across a month and a year end, the three day-key formats, past and out-of-range weeks, filter defaults and Reset, radius 9 and 1001 refused, the last status kept on, the status parameter for every combination, the one-day rule refusal naming the day, move at both ends, the merge rules, week actions for the four cases.
- Requirements: AC4.1.1, AC4.1.2, AC4.3.2, AC4.5.1, AC4.5.2.

### Step 5: Data layer (repository and data access) - implement
- [x] `src/data/callPlanSource.ts`: builds the getCallPlan form (`action=getCallPlan`, `username`, `start_date`, `end_date`, `include_cancelled_visits=N`) and the updateVisits form (`action=updateVisits`, `visits` as `[{"visit_id": <id>, "visit_status": "C"}]`); maps visits to `PlannedVisit`; `[]` is the empty plan (NFR1.1, NFR1.3).
- [x] `src/data/geocodingSource.ts`: one `fetch` per search with a 20 s abort timer; `ZERO_RESULTS` or an empty `OK` is no place; any other status, timeout or no connection is a failure; the request address is never logged (NFR1.13, NFR1.16, NFR2.1).
- [x] `src/data/planningStore.ts`: JSON records over the U1 LocalStore with the keys under Assumptions, shape checks, a corrupt record removed, writes queued per key, `drain()` and `clearUser()` for sign-out, past weeks removed on request (NFR1.9, NFR1.10, NFR1.11, NFR1.14; NFR Design R-03, R-07).
- [x] `src/data/mockTransport.ts`: answers for getCallPlan (a range with three weeks of visits, one week, the empty plan, a failure) and updateVisits (success, failure, held for the timeout test). Fixtures in `__tests__/u4-callplan-search-and-schedule/fixtures.ts` for R3, R5 (up to 200 invented agents, some with no coordinates, some with markup-like names) and geocoding (`OK`, `ZERO_RESULTS`, `REQUEST_DENIED`) (NFR1.12).
- Stories: US4.1, US4.2, US4.5; requirements: NFR1.1, NFR1.3, NFR1.9, NFR1.10, NFR1.12, NFR1.13, NFR1.14, NFR1.16, NFR2.1.

### Step 6: Data layer tests
- [x] Write and run tests (about 16): both forms built exactly, the visit mapping with missing coordinates, the empty plan, geocoding results for each status and the 20 s timeout, no request address in any log (spy), store keys per server and user hash, a corrupt record removed, queued writes in order, `drain` then `clearUser` at sign-out with a pending write, past weeks removed, a position-based centre never stored.
- Requirements: NFR1.9, NFR1.10, NFR1.11, NFR1.13, NFR1.14, NFR2.1; AC4.2.2, AC4.2.3.

### Step 7: Domain services (business logic) - implement
- [x] `src/domain/callPlanReads.ts`: one owner of getCallPlan with a shared in-flight read per server, user and range; week status for the read range and single-week reads outside it; server and epoch origin checked by U2's server guard (NFR7.5, NFR2.2).
- [x] `src/domain/callPlanLookup.ts`: `CallPlanLookup` (C7) with `refresh()` (never rejects, keeps the old copy on failure, skips within 1 minute of a load when called for Home focus) and `todaysVisitId(agentNumber)` (memory lookup on a copy loaded today, otherwise one shared refresh; a failed refresh returns the failure); clears on `serverChanged` and `signedOut` (NFR7.7, W7).
- [x] `src/domain/scheduler.ts`: `Scheduler` (C8) with `mode`, `week`, `add`, `remove`, `reorder` (used by move up and move down), `persist`, `clear`; remove in edit mode sends updateVisits through the gateway; `blockedByGuard` with action key `updateVisits` takes the development path (removed on the tablet, notice, no re-read); in a release build success re-reads the week through `callPlanReads` and refreshes the copy, a timeout re-reads before restoring, any other failure restores at the old position; the remove controls are disabled while it runs (NFR1.1, NFR2.3, Q5; NFR Design R-01, R-02).
- [x] Session sign-out: `planningStore.drain()` then `clearUser()` registered on `signedOut` (R-03).
- Stories: US4.1, US4.5; requirements: NFR1.1, NFR2.2, NFR2.3, NFR7.5, NFR7.7.

### Step 8: Domain services tests
- [x] Write and run tests (about 18): one read shared by two callers, an answer dropped after a server switch, an out-of-range week read once, the copy refresh skip, `todaysVisitId` from a fresh copy with no call, from yesterday's copy with one refresh, a failed refresh returning the failure, the copy cleared on sign-out; scheduler add refusal, persist per week, Edit-mode merge after a read, the development remove path (`blockedByGuard`, notice, agent back on the next read), release remove success with copy refresh, release failure restoring the position, release timeout re-reading first, a second tap during the call sending nothing.
- Requirements: NFR1.1, NFR2.3, NFR7.5, NFR7.7; AC4.5.1, AC4.5.2.

### Step 9: Map bridge and place search (integration boundary) - implement
- [x] `src/presentation/map/mapBridge.ts` and `MapView.tsx`: loads `map.html.ts` with the key in the one slot after the format check `^[A-Za-z0-9_-]{20,60}$`, base address `MAP_BASE_URL`; WebView settings from security-design (origin list narrowed to `https://maps.googleapis.com` and `https://maps.gstatic.com`, navigation refused after the first load, file access off, debugging only in development, no `onConsoleMessage`); holds messages until `mapReady`, resends the current centre, agents and scheduled numbers on every `mapReady`, sends `show` when it becomes visible, reloads on a lost WebView process; accepts only `mapReady` and `centreMoved` of the right shape and under 1 KB; "Map is not available" when the key is missing or the page fails (NFR1.6, NFR1.7, NFR1.8, NFR1.15, NFR7.2, NFR7.8; NFR Design R-04, R-06).
- [x] `src/presentation/hooks/usePlaceSearch.ts`: one geocoding call per search tap, the centre and full address on a result, the messages for no place and failure (W2).
- Stories: US4.2, US4.4; requirements: NFR1.6, NFR1.7, NFR1.8, NFR1.15, NFR7.2, NFR7.6, NFR7.8; AC4.2.2, AC4.2.3, AC4.4.2, AC4.4.3.

### Step 10: Map bridge and place search tests
- [x] Write and run tests (about 12): no page without a key or with a malformed key, messages held until ready, a second `mapReady` resending state, `show` on becoming visible, `setAgents` with only agents that have coordinates, `setScheduled` after one add, unknown, malformed and oversized messages dropped, names with a quote, a backslash, `</script>` and markup sent as data, navigation to another address refused, one place call per tap and none per keystroke.
- Requirements: NFR1.6, NFR1.7, NFR1.8, NFR7.2, NFR7.6, NFR7.8; AC4.2.2, AC4.2.3, AC4.4.2, AC4.4.3.

### Step 11: Screens and components (frontend behaviour) - implement
- [x] `src/presentation/screens/callPlan/CallPlanHomeScreen.tsx` with `WeekHero`, `DayChips`, `StepsCard`, `UpcomingCallPlansCard`: week arrows, Create, Edit, Work (Work hands to U5), "N of 5 days planned", the four screen states, Create and Edit off for an unread week (W1, Q3).
- [x] `src/presentation/screens/callPlan/SetRegionScreen.tsx` with `PlaceSearchField`, the region `MapView`, `FiltersCard`, `RadiusSlider`: centre from the position, the last fix or a place; locate and Reset; Show Results disabled without a centre and while searching (W2, W3).
- [x] `src/presentation/screens/callPlan/SearchResultsScreen.tsx` with `ResultsHeader`, `AgentFilterField`, a virtualised `AgentList` of `CallPlanAgentRow`, the kept-mounted results `MapView`, `SchedulerCard` with `ScheduledAgentList` (move up, move down, red minus), the week switcher limited to the current week and later, `DevNotice`, Refine Search and Optimize Routes (hands C8 to U5) (W4, W5, W6, Q1, Q2 of NFR Design).
- [x] `src/presentation/navigation/CallPlanStack.tsx` and `MainTabs.tsx`: the Call Plan tab becomes a stack (home, Set Region, Search Results) with back pills.
- [x] `src/presentation/components/GoalsOverlay.tsx`, `GoalsCard.tsx` gains the optional `onRingPress(period: 'week' | 'month')` prop, and `HomeScreen.tsx` passes a handler that opens the overlay; the app shell calls `CallPlanLookup.refresh()` when the Home tab gains focus (W7, W8, Q1).
- [x] Every interactive element has a `testID` and an accessibility label; scheduled state shows the check icon and the word "Scheduled"; colours only from theme tokens (C3, frontend-components).
- Stories: US4.1, US4.2, US4.3, US4.4, US4.5; requirements: NFR7.1, NFR7.3, NFR7.4, NFR2.2; AC4.1.1 to AC4.5.2.

### Step 12: Screens and components tests
- [x] Write and run tests (about 18): a week with no plan offers Create and one with a plan offers Edit and Work, a past week offers Work only, an unread week offers nothing, Upcoming Call Plans empty state, the filters' defaults and Reset, radius outside the range sending no call, Show Results opening the list with the count, the list filter with no call, Map View pins and the list keeping agents without coordinates, add refused for a scheduled agent, move up and down and remove redrawing at once, the previous week arrow off on the current week, Edit loading saved visits, the development notice, Optimize Routes enabled only with an agent, the Goals overlay states, the Home focus refresh.
- Requirements: NFR7.1, NFR7.3, NFR7.4, NFR2.2; AC4.1.1, AC4.1.2, AC4.2.1, AC4.3.1, AC4.3.2, AC4.4.1, AC4.4.2, AC4.4.3, AC4.5.1, AC4.5.2.

### Step 13: Contracts, documentation and traceability
- [x] Update `contract-summary.md` C7 (`refresh`), C8 (`mode`, async `remove`, `clear`, `savedVisitId`) and add the GoalsCard `onRingPress` prop, matching the code (Functional Design contract changes).
- [x] Write `code-summary.md` with the file list, the library version, the deviations, the native checklist for both platforms and the measurement table (3 s search, 2 s map, 0.5 s change).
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
