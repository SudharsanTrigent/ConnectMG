# Code Summary: u2-home-and-agents (U2)

Stories built: US3.1, US3.2, US3.3. The header search is built here and belongs to no story (Functional Design Q3). Steps 1 to 13 of the plan are done. Step 14 (the device check) is the conductor's stop and is not ticked.

## Files Created and Modified

### Created
- Config: `src/config/settings.ts`
- Data: `src/data/agentsSource.ts`, `locationSource.ts`, `metricsSource.ts`, `recentStore.ts`
- Domain: `src/domain/agentDirectory.ts`, `agents.ts`, `dates.ts`, `location.ts`, `metrics.ts`, `metricsProvider.ts`, `serverGuard.ts`, `statsFormat.ts`
- Hooks: `src/presentation/hooks/blockState.ts`, `useBlock.ts`, `useRepStats.ts`, `useVisitCounts.ts`, `useNearbyAgents.ts`, `useRecentAgents.ts`, `useAgentSearch.ts`, `useOpenAgent.ts`, `useReturnToView.ts`
- Components (`src/presentation/components/`): `AgentRow`, `BlockBody`, `Card`, `GoalRing`, `GoalsCard`, `HeaderSearch`, `HeroBanner`, `LocationOffNotice`, `MetricTile`, `NearbyAgentsCard`, `PerformanceMetricsCard`, `PeriodSwitch`, `RecentlyViewedCard`, `SearchResultRow`, `SearchResultsDropdown`, `tone.ts`
- Provider and screen: `src/presentation/providers/ServicesProvider.tsx`, `src/presentation/screens/HomeScreen.tsx`
- Tests: `__tests__/u2-home-and-agents/` (13 suites: `core`, `data`, `domain`, `presentation`, plus `fixtures.ts`, `helpers.ts`, `setup.ts`, `mocks/location.ts`, `presentation/harness.tsx`)

### Modified
- `src/data/gateway.ts`, `transport.ts` (abort `signal`), `mockTransport.ts` (answers for R4 to R8), `localStore.ts`
- `src/domain/session.ts` (`onSignedOut`, `epoch`)
- `src/presentation/components/AppHeader.tsx` (search button on, `HeaderSearch`; restyled in the Home screen UI changes: round Search, Theme, Server and Profile buttons, a profile menu with the name, email, Logout and "Version 2.0.6" from `APP_VERSION`), `navigation/MainTabs.tsx` (real Home), `navigation/types.ts`, `screens/PlaceholderScreen.tsx`
- Home screen UI changes (commits 885862c and ba488ce): `HeroBanner` (Figma hero artwork, icon count tiles), `MetricTile` (fixed palette per tile, icon badge, tone in words only), `PerformanceMetricsCard` (six tiles that wrap, period switch in the title row, footer with As of and View Call Plan), `GoalsCard` and `GoalRing` (goals stacked, `react-native-svg` ring with an end dot), `Card`, `PeriodSwitch`, `src/config/settings.ts` (`APP_VERSION`)
- `HomeScreen.tsx` passes `onRingPress` to the Goals card and opens U4's `GoalsOverlay` (merged from develop)
- iOS project (commit ba488ce): moved from Swift Package Manager to CocoaPods. Deleted `ios/ConnectMG.xcodeproj/.spm-injected.json` and `ios/ReactNativeSPM/` (the xcconfig and two scripts); changed `ios/Podfile`, `ios/ConnectMG.xcodeproj/project.pbxproj`, the `ConnectMG.xcscheme` scheme and `ios/ConnectMG/PrivacyInfo.xcprivacy`; added `ios/Podfile.lock` and `ios/ConnectMG.xcworkspace/contents.xcworkspacedata`. This lands with U2 and changes how every Unit builds for iOS; it has not been built on an iPad or simulator yet
- `package.json` (`check`, `check:credentials`, geolocation library), `package-lock.json`, `jest.config.js` (second setup file)
- `android/app/src/main/AndroidManifest.xml`, `ios/ConnectMG/Info.plist`
- `__tests__/u1-app-skeleton/presentation/shell.test.tsx` (Home is now real, search button is on; unused import removed)
- Contract summary `inception/contract-design/contract-summary.md` (see Contract Edits below)

## Installed Library Versions
- `react-native-geolocation-service` 5.3.1 (`package.json` `^5.3.1`, lock 5.3.1)
- `react-native-svg` 15.16.2 (`package.json` `^15.16.2`): draws the Goals rings
- `lucide-react-native` 1.96.0 (`package.json` `^1.94.0`): the icons on the hero, the metric tiles, View Call Plan and the header buttons
- `react-native` 0.88.1, `react` 19.3.0 (unchanged)

## Key Implementation Decisions
- The location library is called only from `src/data/locationSource.ts`: a 3 second normal read, then on Android a 2 second system location manager read (5 seconds in all). Permission is foreground only.
- Stale-answer check: every call carries an origin of server code and Session `epoch`. `isCurrent(origin)` in `src/domain/serverGuard.ts` drops a late answer after a server switch or a sign-out and sign-in (closes NFR Design R-06).
- `gateway.execute` checks `signal.aborted` itself and returns the ordinary `network` failure with no warning log.
- Home has four independent blocks (hero and metrics, goals, nearby, recently viewed). One failing block leaves the others working; each keeps its old value on a failed reload and has its own Retry.
- The period switch reads the already loaded report, so it makes no call. Home makes four calls on load (one report, two visit counts, one nearby search).
- Recently viewed lists are stored as `recentlyViewedAgentsTX` and `recentlyViewedAgentsFL`, last viewed agent as `lastPlaceViewedID`; no coordinate or search text is ever stored or logged.
- A search result or list row sets the last viewed agent and navigates to the Summary tab placeholder.
- Test harness: `presentation/harness.tsx` unmounts every rendered tree and answers any held call after each test, so no timer or answer runs after the environment is torn down.

## Contract Edits (`contract-summary.md`)
C1 `onSignedOut`, C2 `signal` and C6 `goals` matched the code. The code differed from the text in these places, and the summary was edited to match:
- C1: added `epoch(): number`.
- C4: added `lastFix()`.
- C5: added `loadRecent`, `addRecentlyViewed`, `setLastViewed`, `lastViewed`; `recentlyViewed()` is from memory, newest first.
- C6: `repStats()` is `Result<RepStats | null>` (null is the empty answer).

## Test Coverage Summary
- U2 tests: 13 suites, 151 tests, all passing (`npx jest --coverage=false --runInBand __tests__/u2-home-and-agents`).
- Whole project after merging develop (Units 1, 3 and 4) into this branch (`npm run check`): 55 suites, 539 tests, all passing. **Line coverage 94.36%** (floor 80%, not lowered).
- Step 12 coverage: three blocks load together, one failing block, Retry of one block, period switch with no call, ring above target, Location is off with Open settings, empty nearby, refresh keeping the old list, per-server recent list, late answers dropped on a switch, 400 ms wait, fewer than 3 characters, "Producer Not Found!", answer dropped after clear, 50 rows with "Showing 50 of N", a tap opening Summary, the header search button switched on (U1 `shell.test.tsx`).
- Lint (warnings only), format check, typecheck and map check pass in the same `npm run check` run.
- Not tested yet: pressing View Call Plan opens the Call Plan tab, and which hero image HeroBanner picks for light portrait, light landscape and dark.

## Tests Written but Not Executed
- None in Jest. Not executed anywhere yet: the real-device behavior (permission prompt, the Play-services fallback, timings, tap response), which needs an Android tablet and an iPad. See the native checklist.
- `npm run check:credentials` was not run in this stage; it needs the real `.env.development` and `.env.release` on a developer's machine.
- `aidlc engine sensor-traceability --write-upstream` was blocked for the build agent by a permission rule, so `traceability.json` was written by hand (see Deviations).

## Deviations from the Plan
- Step 13: `traceability.json` was written by hand from the plan's upstream IDs because the sensor command was denied to this agent. The conductor should run `aidlc engine sensor-traceability --stage code-generation --output-path <path> --write-upstream` and re-check the rows.
- A new suite `presentation/search.test.tsx` (6 tests) was added; the plan named the search cases under Step 12 but the first build had no tests for them.
- The U1 `shell.test.tsx` was changed (the Home placeholder and the disabled search button no longer exist).
- Contract summary edited in four places (above).
- Plan size: about 75 tests planned, 151 written.
- Goals rings: the plan's assumption was plain views. Step 11 draws them with `react-native-svg` (two circles and an end dot), as the plan allowed, and `lucide-react-native` was added for the icons. Both are recorded in the approved tech-stack and logical-components designs.
- The iOS project was moved to CocoaPods in the same branch (see Modified). It was not in the plan.
- Known issue: in `HomeScreen.tsx`, `onRefresh` sets `refreshing` on and off in the same tick, so the pull-to-refresh spinner never shows. The reload itself runs.

## Native Checklist (fill in the blanks)

### Android
- [ ] `AndroidManifest.xml` has `ACCESS_FINE_LOCATION` and `ACCESS_COARSE_LOCATION`, and no background location permission. Result: ______
- [ ] The app builds and starts on an Android tablet or emulator. Result: ______
- [ ] The location prompt appears once; after Allow, Nearby shows agents. Result: ______
- [ ] After a refusal, "Location is off" and the rationale text show, and the rest of Home still loads. Result: ______
- [ ] Play-services fallback: on a tablet or emulator image without Google Play services, the position read falls back to the system location manager. Result: ______
- [ ] Hand check on one Android tablet (device, OS): ______

### iOS
- [ ] `Info.plist` has `NSLocationWhenInUseUsageDescription` = "ConnectMG uses your location to show agents near you." and no always-on key. Result: ______
- [ ] On a Mac: `cd ios`, then `pod install` (the project now builds iOS through CocoaPods). Result: ______
- [ ] The app builds and starts on an iPad or simulator. Result: ______
- [ ] The location prompt shows the text above; after Allow, Nearby shows agents. Result: ______
- [ ] Hand check on one iPad (device, OS): ______

## Measurements for Build and Test (fill in)

| Device | OS | Build kind | Hero and metrics (ms) | Goals (ms) | Nearby (ms) | Recently viewed (ms) | Search wait (ms) | Tap to response (ms) |
|--------|----|------------|-----------------------|------------|-------------|----------------------|------------------|----------------------|
| Android tablet | | | | | | | | |
| iPad | | | | | | | | |

Targets: each Home block shows a result or an error within 5 seconds on a good connection; the search waits 400 ms; a tap responds within 1 second.
