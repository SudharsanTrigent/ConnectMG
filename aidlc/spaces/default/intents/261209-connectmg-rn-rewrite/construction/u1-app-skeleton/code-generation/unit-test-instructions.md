# Unit Test Instructions: u1-app-skeleton (U1)

Methodology: test-after (for each layer, write its code first, then write and run that layer's tests). Strategy: Standard (5 to 8 tests per component, unit tests plus integration tests for key boundaries). Framework: Jest 29 with the React Native preset and React Test Renderer, already installed.

## Test Layout

All tests for this Unit live under `__tests__/u1-app-skeleton/`, in one folder per layer: `data`, `config`, `domain`, `presentation`. A shared setup file `__tests__/u1-app-skeleton/setup.ts` mocks the native modules (keychain, async storage, config, gesture handler) so no device and no network are needed.

## Run This Unit's Tests

From the workspace root:

```
npx jest --coverage=false --runInBand __tests__/u1-app-skeleton
```

Runs only this Unit's tests, with the network disabled by the mock transport.

## Coverage

```
npx jest --runInBand --coverage __tests__/u1-app-skeleton
```

Expected coverage targets: the project floor is 80% line coverage. Build and Test checks it on the full test suite of the assembled project; a run limited to this Unit's tests does not judge it, and this command may exit non-zero on that threshold alone with every selected test passing. That is not a failed test. The threshold in the Jest configuration is never lowered. This command is separate from the one above for that reason.

## Other Local Checks (run before each pull request)

```
npm run lint
npm run format:check
npm run typecheck
```

## Mocking and Stubbing

- The gateway uses a mock transport in the test run for every call, including the three allowed writes. No test reaches a real server.
- Native modules are mocked in the shared setup file. The keychain mock can be told to fail a save or a clear.
- Timeouts are tested with Jest fake timers and a transport that never answers.
- A logging spy checks that no password, Authorization header or server login appears in any log output.

## Test Data

- Fixtures hold fake usernames, passwords and server settings made up for the tests (never real values) and mock login answers (accepted, "Password is incorrect.", a technical-prefix message).
- Each test clears the mocked stores in `beforeEach`.

## Expected Test Count

About 60 tests in total: data layer about 12, config and gateway about 20, session and theme about 18, presentation about 15 (some overlap), with integration tests for the gateway with Session and for sign-in through the Login screen.
