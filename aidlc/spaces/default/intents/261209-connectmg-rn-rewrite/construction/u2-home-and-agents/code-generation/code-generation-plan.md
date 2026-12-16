# Code Generation Plan: u2-home-and-agents (U2)
## Summary

- Builds: the Home screen (hero, Performance Metrics, Goals, nearby and recently viewed agents), the header search, and the Metrics, Agents and Location providers behind them, for both Android and iOS
- Touches: `src/config`, `src/core`, `src/data`, `src/domain`, `src/presentation` (new files plus small changes to the U1 gateway, Session, `AppHeader` and `MainTabs`), `package.json`, `jest.config.js`, `android/app/src/main/AndroidManifest.xml`, `ios/ConnectMG/Info.plist`, and tests under `__tests__/u2-home-and-agents/`
- Tests: about 75 Jest tests (5 to 8 per component, unit tests plus integration tests for the gateway, Session and Home boundaries), all on mock server responses and a mocked location library

Inputs: `functional-spec.md` and `frontend-components.md` (Functional Design), `performance-requirements.md`, `security-requirements.md` and `tech-stack-decisions.md` (NFR Requirements), `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md`, `monitoring-design.md` and `cicd-pipeline.md` (Infrastructure Design), `contract-summary.md` (C0 to C6), `unit-of-work.md` and `requirements.md`. The Testing Contract is test-after (for each layer, write the code first, then write and run that layer's tests), 80% line coverage floor, Jest, mock server responses only. Stories built: US3.1, US3.2 and US3.3. The header search is built here but belongs to no story (Functional Design Q3).
## Assumptions
- Storage keys for the two recently viewed lists are `recentlyViewedAgentsTX` and `recentlyViewedAgentsFL`, and the last viewed agent is `lastPlaceViewedID`, taken from the Flutter names in `api-documentation.md`. The functional-spec says the lists are per server and stored but not under which keys (W5). Added in Step 7.
- The stale-answer check carries a `sessionEpoch` as well as the server code. Session raises the epoch each time it publishes `signedOut`, and a late answer is dropped when either the server code or the epoch no longer matches. This closes the open finding R-06 of NFR Design (a Home load that outlives a sign-out and sign-in as another rep on the same server). Added in Steps 3 and 9.
- Library versions are chosen at install time for React Native 0.88 and the New Architecture. If `react-native-geolocation-service` does not build, the fallback is `@react-native-community/geolocation` (tech-stack-decisions); the Location source hides the choice from the rest of the code.
- The Android rationale text after a refused permission is "ConnectMG uses your location to show agents near you." (security-design assumption).
- The Goals rings are drawn with plain views (no new drawing library) unless Step 11 finds a ring cannot be drawn that way; then the choice goes in the code summary as a deviation.
- The nine mock answers (normal, empty, failing for R4, R5, R6, R7 and R8, with R6 and R7 sharing one agent set) use invented names and numbers only (NFR1.11).
- Setting names added to `src/config/settings.ts` (not secrets): `GOAL_WEEK_TARGET` 30, `GOAL_MONTH_TARGET` 130, `SEARCH_ROW_LIMIT` 50, `SEARCH_WAIT_MS` 400, `SEARCH_MIN_CHARS` 3, `SEARCH_MAX_CHARS` 60, `POSITION_READ_MS` 3000, `POSITION_FALLBACK_MS` 2000, `POSITION_REUSE_MS` 240000, `RECENT_LIMIT` 19, `NEARBY_COUNT` 8, `NEARBY_RADIUS` 0.155343, `CHECKOUT_COUNT` 50, `CHECKOUT_RADIUS` 0.7456454. They are named by this plan because the functional-spec and NFR designs give the values but not the names.
## Steps
### Step 1: Project setup, native configuration and scripts
- [x] Install `react-native-geolocation-service` (NFR5.1, tech-stack-decisions).
- [x] `android/app/src/main/AndroidManifest.xml`: add the fine and coarse location permissions and no background permission (NFR1.3).
- [x] `ios/ConnectMG/Info.plist`: fill the existing `NSLocationWhenInUseUsageDescription` with "ConnectMG uses your location to show agents near you." (NFR1.3). No always-on key (U7's).
- [x] `package.json`: add `check` (runs `lint`, `format:check`, `typecheck`, `test:coverage` in order, stopping at the first failure) and `check:credentials` (runs `node scripts/credential-search.js`) (NFR4.2, NFR1.11).
- [x] Create `src/config/settings.ts` with the non-secret settings listed under Assumptions.
- [x] Record the iOS step `pod install` (macOS only) and the hand check on one Android tablet and one iPad in the native checklist of `code-summary.md` (Infrastructure Design Q1 A).
- Stories: US3.3 (location); requirements: NFR1.3, NFR4.2, NFR1.11.
### Step 2: Verify the test runner and record the unit-scoped command
- [x] Check `jest.config.js` and the existing U1 setup file; add a second setup file `__tests__/u2-home-and-agents/setup.ts` that mocks `react-native-geolocation-service` and Android permissions, and list it after the U1 setup in `setupFilesAfterEnv`. The 80% line threshold stays as it is, never lowered (NFR3.1).
- [x] Confirm the command in `unit-test-instructions.md` runs.
- Requirements: NFR3.1.
### Step 3: Gateway abort, Session `signedOut` signal and server guard (core and data) - implement
- [x] `src/data/transport.ts`: `TransportRequest` gains an optional `signal`; `httpTransport` passes it to axios (NFR7.3).
- [x] `src/data/gateway.ts`: `ServerCall` gains an optional `signal`; `execute` checks `signal.aborted` itself (the current `withTimeout` turns every rejection into a timeout), returns the ordinary `network` failure and does not write the warning log line for an abort (R-01 of NFR Design). All other U1 behavior stays.
- [x] `src/domain/session.ts`: add `onSignedOut(listener)` and publish it once after a successful sign-out; add `epoch()` that the signal raises; U1's behavior is otherwise unchanged (NFR1.1, NFR1.8).
- [x] `src/domain/serverGuard.ts`: one helper `isCurrent(origin)` where `origin` holds the server code and epoch a call started under; true only when both still match Session (NFR1.8, NFR7.3). It lives in `domain` because it reads Session.
- Requirements: NFR1.8, NFR7.3, NFR2.1.
### Step 4: Gateway, Session and guard tests
- [x] Add and run tests (about 10): an aborted call returns `network` with no warning log, a real network failure still logs, an abort after the answer is harmless, `onSignedOut` fires once per sign-out and not on a failed one, the epoch rises, the guard drops a server mismatch and an epoch mismatch.
- Requirements: NFR1.8, NFR7.3, NFR2.1; AC3.3.2.
### Step 5: Pure domain logic - implement
- [x] `src/domain/statsFormat.ts`: the K, M, B display, percent change with its 0.00001 guards and plus or minus 999 limits, loss ratio, and the tone rules for the four series and for loss ratio (functional-spec W2 steps 5 and 7).
- [x] `src/domain/dates.ts`: previous-month `YYYYMM` (with the January roll-over), start of week (Sunday), start of month and today as `YYYYMMDD`, and the "As of <year> <month>" text (W2 step 8, W3 step 1).
- [x] `src/domain/agents.ts`: the types `AgentSummary`, `RecentAgent` and `AgentRecord`, the `AgentFailure` helpers, and the digit-only agent number test (above 99999) (W5, W6).
- [x] `src/domain/metrics.ts`: the types `RepStats`, `PeriodMetrics`, `Tone`, `VisitCounts` and `Goal` (W2, W3).
- Stories: US3.1, US3.2; requirements: NFR7.4.
### Step 6: Pure domain logic tests
- [x] Write and run tests (about 14): K, M, B boundaries, negatives and below 0.0001, percent change and loss ratio edge cases from the Flutter code, each tone threshold, the January roll-over, week and month starts, the "As of" text, the number-search test.
- Requirements: NFR7.4; AC3.1.1, AC3.1.2.
### Step 7: Data layer (data) - implement
- [x] `src/data/agentsSource.ts`: builds the R5 form (`location` as `<lat>::<lng>`, `num_agents`, `radius`) in one function, the R6 form (`multi_field_search_value`, `agt_name::city`, `agent_status::agt_name`, 250), and the R7 form (`agentAccess`); maps answers to `AgentSummary` and `AgentRecord`; a date text of 00000000 or 99999999 becomes null; a missing field becomes empty (NFR1.2, NFR1.7).
- [x] `src/data/metricsSource.ts`: builds the R8 form (`Report=Marketing`, `mobile_mktg_rep`, `RptDate`, `State`, lower-case `Rep`) and the two R4 forms; maps the answers; `{"success": []}` is the empty answer; a visits value that is not a whole number is an unreadable answer (W2 steps 1 to 4, W3 steps 1 and 2).
- [x] `src/data/recentStore.ts`: reads and writes `recentlyViewedAgentsTX` and `recentlyViewedAgentsFL` and `lastPlaceViewedID` through the U1 LocalStore; an unreadable list is empty; `add` puts the agent first, removes a repeat and keeps at most 19; `clear` removes the keys on sign-out (NFR1.9, W5).
- [x] `src/data/locationSource.ts`: the only caller of the location library and the Android and iOS permission APIs; a 3 second normal read, then a 2 second system location manager read on Android, 5 seconds in total; the permission request is foreground only (NFR1.3, Q5 of NFR Design).
- [x] Mock fixtures `__tests__/u2-home-and-agents/fixtures.ts` and mock answers for R4 to R8 added to the mock transport (normal, empty, failing) with invented data (NFR1.11, W9).
- Stories: US3.1, US3.2, US3.3; requirements: NFR1.2, NFR1.3, NFR1.7, NFR1.9, NFR1.11.
### Step 8: Data layer tests
- [x] Write and run tests (about 18): every form built exactly as the functional-spec says, the `location` value only in R5 forms, answer mapping with missing fields and no-date values, empty reports answer, unreadable visit count, recent list add, repeat, limit 19, unreadable list, per-server keys, clear at sign-out, no coordinate or search text in any store write or log (spy), the permission and read paths with the Android fallback.
- Requirements: NFR1.1, NFR1.2, NFR1.6, NFR1.7, NFR1.9; AC3.1.2, AC3.3.1, AC3.3.3.
### Step 9: Providers (domain) - implement
- [x] `src/domain/location.ts`: `LocationProvider` (C4) with `currentPosition()` always fresh, `permission()`, `requestPermission(false)`, `clear()` when Session publishes `signedOut`; the position is held in memory only (NFR1.1).
- [x] `src/domain/agentDirectory.ts`: `AgentDirectory` (C5) with `nearby`, `withinCheckOutRange`, `search`, `searchByNameOrNumber(text, options?)` (60-character cap, trim, abort signal), `record(agentNumber, forceRefresh?)` with the per-server cache, `recentlyViewed()` returning `RecentAgent[]` and `addRecentlyViewed`; clears the cache and last viewed agent on `serverChanged` and everything held on `signedOut`; every call carries its origin and is checked by the server guard (NFR1.5, NFR1.8, NFR1.10). `update` is not built (U6).
- [x] `src/domain/metricsProvider.ts`: `MetricsProvider` (C6) with `repStats()` (one call, three periods), `visitCounts()` (two results side by side, never rejects) and `goals()` (fixed targets, no call); `agentProduction` is not built (U6) (NFR2.3).
- Stories: US3.1, US3.2, US3.3; requirements: NFR1.1, NFR1.5, NFR1.8, NFR1.10, NFR2.3.
### Step 10: Provider tests
- [x] Write and run tests (about 18): C4 permission paths and `clear`; Agents nearby, check-out range, name and number search with the cap and abort, record cache and `forceRefresh`, late answers dropped on a server switch and on a sign-out, recent list add and per-server isolation; Metrics one reports call for three periods, two visit calls where one fails and the other succeeds, goals values, the call count.
- Requirements: NFR1.1, NFR1.5, NFR1.8, NFR1.10, NFR2.3, NFR7.3; AC3.1.1, AC3.1.2, AC3.2.1, AC3.2.2, AC3.3.1, AC3.3.2.
### Step 11: Hooks, components and screens (presentation) - implement
- [x] `src/presentation/hooks/useRepStats.ts`, `useVisitCounts.ts`, `useNearbyAgents.ts`, `useRecentAgents.ts`: one block state each (`status`, `value`, `message`), start together, reload on every return into view, pull-to-refresh, Retry and a server switch, never start a second load while that block is loading except on a server switch, keep the old value on a failed reload, no automatic retry (NFR7.1, NFR2.2, Q1 and Q6 of NFR Design).
- [x] `src/presentation/hooks/useAgentSearch.ts`: 400 ms wait, at least 3 trimmed characters, 60-character cap, abort on a new search, a cleared field, fewer than 3 characters and a server switch, latest-answer check, 50-row limit with the "Showing 50 of N" line (NFR7.2, NFR7.3).
- [x] Components under `src/presentation/components/`: `HeroBanner`, `PerformanceMetricsCard` with `PeriodSwitch` and `MetricTile`, `GoalsCard` with `GoalRing`, `NearbyAgentsCard` with `LocationOffNotice`, `RecentlyViewedCard`, `AgentRow`, `HeaderSearch` with `SearchResultsDropdown` and `SearchResultRow`, each with `testID` values for automation and accessibility labels (frontend-components).
- [x] `src/presentation/screens/HomeScreen.tsx` replaces the Home placeholder in `MainTabs.tsx`; `AppHeader.tsx` switches the search button on and shows `HeaderSearch`; an agent tap sets the last viewed agent and opens the Summary tab placeholder (W5 step 4); View Call Plan switches to the Call Plan tab.
- [x] The Home hooks and the header search use the existing U1 shared state blocks and theme tokens only; no colour value is written in a component (C3).
- Stories: US3.1, US3.2, US3.3; requirements: NFR7.1, NFR7.2, NFR7.4, NFR2.2.
### Step 12: Presentation tests
- [x] Write and run tests (about 15): Home loads three blocks together, a failing block leaves the others, the period switch makes no gateway call, a ring shows the real count above its target, the location-off card with Open settings, the refresh keeping an old list, recently viewed per server, search waits 400 ms, ignores fewer than 3 characters, shows "Producer Not Found!", drops an answer after the field is cleared, shows at most 50 rows with the "Showing 50 of N" line, a tap opens the Summary tab, the header search is no longer disabled.
- Requirements: NFR7.1, NFR7.2, NFR7.3, NFR7.4, NFR2.2; AC3.1.2, AC3.2.2, AC3.3.3.
### Step 13: Contracts, documentation and traceability
- [x] Confirm `contract-summary.md` (C1 `onSignedOut`, C2 `signal`, C4 `clear`, C5 `recentlyViewed` and `options.signal`, C6) matches the code; edit only if the build differs, and say so in the code summary.
- [x] Write `code-summary.md` with the file list, the library versions, the deviations, the native checklist for both platforms and the hand-check results to fill in on one Android tablet and one iPad (Infrastructure Design Q1 A), and the measurement table for the Build and Test results (Q2 A).
- [x] Write `traceability.json` with `aidlc engine sensor-traceability --stage code-generation --output-path <path> --write-upstream` and set every coverage row; manual device checks are `Deferred` with the owner until they are run.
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
