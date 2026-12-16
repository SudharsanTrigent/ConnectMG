# Unit Test Instructions: u2-home-and-agents (U2)
Methodology: test-after (for each layer, write its code first, then write and run that layer's tests). Strategy: Standard (5 to 8 tests per component, unit tests plus integration tests for key boundaries). Framework: Jest 29 with the React Native preset and React Test Renderer, already installed.
## Test Layout
All tests for this Unit live under `__tests__/u2-home-and-agents/`, in one folder per layer: `core`, `data`, `domain`, `presentation`. The U1 setup file keeps the network closed and mocks the keychain, AsyncStorage and the settings. A second setup file, `__tests__/u2-home-and-agents/setup.ts`, mocks the location library and the Android permission API, so no device and no position are needed. The U1 mock transport also answers R4 to R8 in this Unit's tests.
## Run This Unit's Tests
From the workspace root:
```
npx jest --coverage=false --runInBand __tests__/u2-home-and-agents
```
Runs only this Unit's tests, with the network closed and every call answered by the mock transport.
## Coverage
```
npx jest --runInBand --coverage __tests__/u2-home-and-agents
```
Expected coverage targets: the project floor is 80% line coverage. Build and Test checks it on the full test suite of the assembled project; a run limited to this Unit's tests does not judge it, and this command may exit non-zero on that threshold alone with every selected test passing. That is not a failed test. The threshold in the Jest configuration is never lowered. This command is separate from the one above for that reason.
## Other Local Checks (run before each pull request)
```
npm run check
npm run check:credentials
```
`check` runs `lint`, `format:check`, `typecheck` and `test:coverage` in order. `check:credentials` runs the credential search and needs the real `.env.development` and `.env.release` files on the developer's machine.
## Hand Checks (not Jest)
These are recorded in the code summary and the Build and Test results, on one Android tablet and one iPad:
- The app builds on both platforms (`pod install` first on a Mac), asks for location once, and reads a position.
- On an Android tablet without Google Play services, or an emulator image without them, the position read falls back to the system location manager.
- Home blocks show a result or an error within 5 seconds on a good connection; the header search waits 400 ms; taps respond within 1 second.
## Mocking and Stubbing
- The gateway uses a mock transport in the test run for every call. No test reaches a real server.
- The location library and the Android permission request are mocked in the second setup file. The mock can be told to refuse permission, to return no position, or to fail the normal read so the fallback runs.
- Timeouts, the 400 ms search wait and the 4-minute position reuse are tested with Jest fake timers.
- A logging spy checks that no coordinate, search text, agent name, agent number or credential appears in any log output. A store spy checks that no coordinate is ever written.
## Test Data
- Fixtures hold invented agents, reps and numbers (an obvious test prefix) and mock answers for R4 to R8: a normal answer, an empty answer and a failing answer for each. They never copy a real server answer.
- Each test clears the mocked stores and the held position in `beforeEach`.
## Expected Test Count
About 75 tests in total: core and gateway changes about 10, pure domain logic about 14, data layer about 18, providers about 18, presentation about 15 (some overlap), with integration tests for Agents with Session (server switch and sign-out) and for Home with the three loads.
