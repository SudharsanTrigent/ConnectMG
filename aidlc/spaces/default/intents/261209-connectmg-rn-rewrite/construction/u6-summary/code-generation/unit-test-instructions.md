# Unit Test Instructions: u6-summary (U6)

## Test Framework Setup

- Runner: Jest 29 with the `@react-native/jest-preset`, configured in `jest.config.js` at the workspace root. No new dependency is added.
- Shared setup: the U1, U2, U3 and U4 setup files listed in `jest.config.js` keep the network closed, mock AsyncStorage, the keychain, `react-native-config` and the WebView. This Unit's tests reuse them and add no global setup file.
- Test files live in `__tests__/u6-summary/` (subfolders `data`, `domain`, `presentation`), with invented fixtures in `__tests__/u6-summary/fixtures.ts`.

## How to Run This Unit's Tests

Run from the workspace root.

Runner check, before the first test file exists:

```bash
npx jest __tests__/u6-summary --passWithNoTests
```

This Unit's tests:

```bash
npx jest __tests__/u6-summary
```

This Unit's tests with a coverage report for its own source files (no threshold is judged here):

```bash
npx jest __tests__/u6-summary --coverage --coverageThreshold='{}' --collectCoverageFrom='src/domain/editGuard.ts' --collectCoverageFrom='src/domain/summaryView.ts' --collectCoverageFrom='src/domain/agentChange.ts' --collectCoverageFrom='src/data/elevatedNotesStore.ts' --collectCoverageFrom='src/presentation/hooks/useAgent*.ts' --collectCoverageFrom='src/presentation/screens/summary/**' --collectCoverageFrom='src/presentation/components/summary/**'
```

## Expected Coverage Targets

- The project floor is 80% line coverage on the whole suite (`coverageThreshold.global.lines` in `jest.config.js`, team Testing Posture). Build and Test checks it with `npm run test:coverage` on the full suite. A Unit-scoped run does not judge it, and the threshold is never changed.
- Aim for at least 80% line coverage on this Unit's new files in the coverage command above.
- Standard strategy: 5 to 8 tests per component, unit tests plus integration tests at the key boundaries (C5 `update` with the gateway, the hooks with the services, the screens with fake services).

## Mocking and Stubbing

- Never reach a real server. Use a fake gateway (`{ send: jest.fn() }`) that records the `ServerCall` and returns a fixture answer, as the U2 and U3 tests do.
- The edit guard takes the build kind, the test account setting and the signed-in user as inputs. Release-path tests pass `'release'` with a fake gateway or a fake `update`; they never build or run a release app.
- The real gateway is used only in the test build kind, to prove it refuses `agentUpdate` (`blockedByGuard`).
- Screens are rendered inside the U2 test harness with a `ServicesProvider` override holding fake agents and metrics services.
- AsyncStorage is the shared mock; the elevated notes tests reset it per test.
- `MapView` uses the U4 WebView mock.

## Test Data

- Fixtures hold invented agents, contacts, notes, competitors and usernames only. The test account username in tests is an invented name such as `test.rep`.
- Fixtures: a full agent record with 5 contact slots (one empty), an agent with 344 notes, a production answer, an empty production answer (`{"success": []}`), an edit success answer and a malformed body.
- `npm run check:credentials` must find nothing in the new files.
