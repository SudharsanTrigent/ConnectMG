# Unit Test Instructions: u4-callplan-search-and-schedule (U4)

Methodology: test-after (for each layer, write its code first, then write and run that layer's tests). Strategy: Standard (5 to 8 tests per component, unit tests plus integration tests for key boundaries). Framework: Jest 29 with the React Native preset and React Test Renderer, already installed.

## Test Layout

All tests for this Unit live under `__tests__/u4-callplan-search-and-schedule/`, in one folder per layer: `domain`, `data`, `services`, `map`, `presentation`. The U1 setup keeps the network closed and mocks the keychain, AsyncStorage and the settings; the U2 setup mocks the location library. A third setup file, `__tests__/u4-callplan-search-and-schedule/setup.ts`, replaces `react-native-webview` with a test double that records the messages sent to it and can send `mapReady` and `centreMoved`. `fetch` for Google Geocoding is replaced by fixtures in each test that needs it.

## Run This Unit's Tests

From the workspace root:

```
npx jest --coverage=false --runInBand __tests__/u4-callplan-search-and-schedule
```

Runs only this Unit's tests, with the network closed and every server and Google call answered by mocks.

## Coverage

```
npx jest --runInBand --coverage __tests__/u4-callplan-search-and-schedule
```

Expected coverage targets: the project floor is 80% line coverage. Build and Test checks it on the full test suite of the assembled project; a run limited to this Unit's tests does not judge it, and this command may exit non-zero on that threshold alone with every selected test passing. That is not a failed test. The threshold in the Jest configuration is never lowered. This command is separate from the one above for that reason.

## Other Local Checks (run before each pull request)

```
npm run build:map
npm run check
npm run check:credentials
```

`check` runs `lint`, `format:check`, `typecheck`, `check:map` and `test:coverage` in order. `check:credentials` needs the real `.env` files on the developer's machine; it prints "no key value to search" when none holds `GOOGLE_MAPS_KEY`.

## Hand Checks (not Jest)

Recorded in the code summary and the Build and Test results, on one Android tablet and one iPad:

- The app builds on both platforms (`pod install` first on a Mac) and the Call Plan tab opens.
- With `GOOGLE_MAPS_KEY` set, Set Region and Map View show the Google map with pins; tapping a pin does nothing.
- Without `GOOGLE_MAPS_KEY`, the maps show "Map is not available" and List View and the scheduler still work.
- Search Results opens within 3 seconds, Map View pins show within 2 seconds, and a scheduler change shows within half a second.

## Mocking and Stubbing

- The gateway uses the mock transport for every call. No test reaches a real server.
- The write guard is tested in two modes: a development-mode double returns `blockedByGuard` for updateVisits, and a release-mode double returns success, failure, or holds the call for the timeout test.
- The WebView double lets a test send `mapReady` (again, to test the resend) and read every message the app sent.
- Timeouts (20 s geocoding, 30 s gateway), the 1 minute Home refresh skip and "loaded today" are tested with Jest fake timers and a fixed system time.
- A logging spy checks that no agent name, number, address, coordinate, typed place, request address or key appears in any log. A store spy checks that no rep position is written.

## Test Data

- Fixtures hold invented agents, reps, addresses and coordinates only (an obvious test prefix), including agents without coordinates and names with a quote, a backslash, `</script>` and markup.
- getCallPlan answers: a range with three weeks of visits, one week, the empty plan `[]`, and a failure. Geocoding answers: `OK`, `ZERO_RESULTS` and `REQUEST_DENIED`.
- Each test clears the mocked stores, the planning store queue and the call plan copy in `beforeEach`.

## Expected Test Count

About 80 tests in total: pure domain logic about 16, data layer about 16, domain services about 18, map bridge and place search about 12, screens about 18, with integration tests for the scheduler with the guard, the planning store with Session sign-out, and the Search Results screen with the map double.
