# Unit Test Instructions: u5-callplan-routes-and-plans (U5)

Methodology: test-after (for each layer, write its code first, then write and run that layer's tests). Strategy: Standard (5 to 8 tests per component, unit tests plus integration tests for key boundaries). Framework: Jest 29 with the React Native preset and React Test Renderer, already installed.

## Test Layout

All tests for this Unit live under `__tests__/u5-callplan-routes-and-plans/`, in one folder per layer: `logic`, `data`, `services`, `map`, `presentation`. The U1 setup keeps the network closed and mocks the keychain, AsyncStorage and the settings; the U2 setup mocks the location library; the U4 setup replaces `react-native-webview` with a test double that records the messages sent to it and can send messages back. `fetch` for Google Directions is replaced by fixtures from `__tests__/u5-callplan-routes-and-plans/fixtures.ts` in each test that needs it.

## Run This Unit's Tests

From the workspace root:

```
npx jest --coverage=false --runInBand __tests__/u5-callplan-routes-and-plans
```

Runs only this Unit's tests, with the network closed and every server and Google call answered by mocks.

## Coverage

```
npx jest --runInBand --coverage __tests__/u5-callplan-routes-and-plans
```

Expected coverage targets: the project floor is 80% line coverage. Build and Test checks it on the full test suite of the assembled project; a run limited to this Unit's tests does not judge it, and this command may exit non-zero on that threshold alone with every selected test passing. That is not a failed test. The threshold in the Jest configuration is never lowered. This command is separate from the one above for that reason.

## Other Local Checks (run before each pull request)

```
npm run build:map
npm run check
npm run check:credentials
```

`check` runs `lint`, `format:check`, `typecheck`, `check:map` and `test:coverage` in order. `check:credentials` needs the real `.env` files on the developer's machine.

## Hand Checks (not Jest)

Recorded in the code summary and the Build and Test results, on one Android tablet and one iPad, with the Directions API turned on for the key's Google Cloud project:

- Optimize Routes opens on Monday and shows the numbered route and line; Monday's route appears within 5 seconds and the whole week within 20 seconds on a good connection.
- Without `GOOGLE_MAPS_KEY`, every day shows the missing-setting message and Create Call Plan still works.
- In a development build, Create Call Plan and Update Call Plan show the development notice and the scheduler stays as it was.
- Work shows the saved week with the route line; ticking updates the row and the pin within half a second; a past week shows no tick boxes.
- Tapping a row highlights its pin, and tapping a numbered pin selects its row.

## Mocking and Stubbing

- The gateway uses the mock transport for every call. No test reaches a real server.
- The write guard is tested in two modes: a development-mode double returns `blockedByGuard` for createCallPlan, and a release-mode double returns success, a `server` failure, or holds the call for the timeout test.
- `fetch` for Google Directions is a Jest mock returning the fixtures; the never-answering fixture is used with Jest fake timers for the 20 s timeout.
- The WebView double lets a test send `mapReady` (again, to test the resend) and `pinTapped`, and read every message the app sent.
- Session `epoch()`, `onServerChanged` and `onSignedOut` come from the U1 session test double, so a test can switch the server or sign out while a request runs.
- A logging spy checks that no agent name, number, visit id, coordinate, line text, request address or key appears in any log. A store spy checks that no route result or rep position is written.

## Test Data

- Fixtures hold invented agents, addresses, coordinates and visit ids only (an obvious test prefix such as `TEST-0001`), including agents without coordinates and names with a quote, `</script>` and markup.
- Directions answers: `OK` with a known encoded line and `waypoint_order`, `OK` with a wrong-length and a repeated `waypoint_order`, `OK` with missing leg totals, `ZERO_RESULTS`, `REQUEST_DENIED`, `OVER_QUERY_LIMIT`, a malformed body.
- getCallPlan answers: a week for Work (current, future and past), a week that already has visits, an empty week, and a failure.
- Each test clears the mocked stores, the tick store queue, the route queue and the plan service's `sending` flag in `beforeEach`.

## Expected Test Count

About 75 tests in total: pure route and plan logic about 18, data layer about 15, domain services about 16, map page route mode about 10, screens about 16, with integration tests for the plan service with the write guard, the tick store with sign-out, and the Optimize Routes and Work screens with the map double.
