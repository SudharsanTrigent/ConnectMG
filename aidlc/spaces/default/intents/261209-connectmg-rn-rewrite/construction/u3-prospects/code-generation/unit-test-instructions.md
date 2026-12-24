# Unit Test Instructions: u3-prospects (U3)

Methodology: test-after (for each layer, write its code first, then write and run that layer's tests). Strategy: Standard (5 to 8 tests per component, unit tests plus integration tests for key boundaries). Framework: Jest 29 with the React Native preset and React Test Renderer, already installed.

## Test Layout

All tests for this Unit live under `__tests__/u3-prospects/`, in one folder per layer: `domain`, `data`, `hooks`, `presentation`, with fixture files in `__tests__/u3-prospects/fixtures/`. The U1 setup keeps the network closed and mocks the keychain, AsyncStorage and the settings. A U3 setup file, `__tests__/u3-prospects/setup.ts`, mocks `@react-native-documents/picker` and `react-native-blob-util`, and replaces `fetch`, `XMLHttpRequest` and `WebSocket` with fakes that fail a test when Prospects code calls them.

## Run This Unit's Tests

From the workspace root:

```
npx jest --coverage=false --runInBand __tests__/u3-prospects
```

Runs only this Unit's tests, on fixture files and fakes, with no network.

## Coverage

```
npx jest --runInBand --coverage __tests__/u3-prospects
```

Expected coverage targets: the project floor is 80% line coverage, set as a global threshold in `jest.config.js`. Build and Test checks it on the full test suite of the assembled project; a run limited to this Unit's tests does not judge it, and this command may exit non-zero on that threshold alone with every selected test passing. That is not a failed test. The threshold in the Jest configuration is never lowered. This command is separate from the one above for that reason.

## Other Local Checks (run before each pull request)

```
npm run check
npm run check:credentials
```

`check` runs `lint` (now with the Prospects no-network override), `format:check`, `typecheck`, `check:map` and `test:coverage` in order.

## Hand Checks (not Jest)

Recorded in the code summary and the Build and Test results:

- The `exceljs` feasibility check on an Android emulator and an iPad simulator, before the rest of the Unit is built (Infrastructure Design Q1).
- On one Android tablet and one iPad: the app builds (`pod install` first on a Mac), the picker opens, a fixture imports, Open in Google Maps opens the app or the browser, and the phone and email buttons open their apps.
- On a release build with the 1,000-row fixture, slowest of 3 runs: import 3 s or less, a search, sort or page change 0.5 s or less, the tab opening with the stored file 1 s or less.

## Mocking and Stubbing

- The picker mock returns a fixture path, a cancel, or an error. The `react-native-blob-util` mock returns fixture contents as base64 or UTF-8 text, or a read error, and records that the cache copy was deleted.
- The tablet store uses U1's mocked AsyncStorage; a test can make one write fail or one value unreadable.
- `Linking.openURL` is mocked and records the built link.
- A logging spy checks that no file name, header or cell value appears in any log.

## Test Data

- Fixtures hold invented agencies, addresses, phone numbers and emails only, with an obvious test prefix.
- Files: valid `.xlsx` and `.csv`, missing County, a blank header cell with no County, blank rows, no header row, number, date and text zip cells, a byte-order mark, quoted commas, and a 1,000-row file.
- Each test clears the mocked store and the hook state in `beforeEach`.

## Expected Test Count

About 60 tests in total: domain logic about 22, data layer about 14, import job about 10, screen and components about 14, with integration tests for the import job with the store and for the no-network rule.
