# Code Summary: u3-prospects (U3)

## What Was Built

The Prospects tab, fully on the tablet with no network call: import of `.xlsx` and `.csv` files through the system picker, several stored files with pick and delete (with a confirmation), search from 3 characters, sort of Agency, City, Zip and County, paging (10, 25, 50, 100, All), the Columns picker with the rank badge, and the row detail sheet with Open in Google Maps, phone and email. Stories US5.1, US5.2 and US5.3 are built. The Prospects tab in `MainTabs` shows `ProspectsScreen` instead of the placeholder.

## Libraries

| Package | Version installed | `package.json` line |
|---------|-------------------|---------------------|
| `@react-native-documents/picker` | 12.1.0 | `^12.1.0` (dependencies) |
| `react-native-blob-util` | 1.2.0 | `^1.2.0` (dependencies) |
| `exceljs` | 4.4.0 | `^4.4.0` (dependencies) |
| `papaparse` | 5.7.2 | `^5.7.2` (dependencies) |
| `@types/papaparse` | 5.5.3 | `^5.5.3` (devDependencies) |

`npm install` also rewrote `package-lock.json` (868 lines added, 97 removed; npm reported 87 packages added and 13 removed while resolving the new tree).

## `exceljs` Feasibility Result

- **Import entry used**: `import ExcelJS from 'exceljs'`. Metro resolves it through the package's `browser` field to the self-contained bundle `exceljs/dist/exceljs.min.js` (it carries its own `Buffer`, `stream` and `events` shims), so no shim package was needed.
- **Shims and config lines added for `exceljs`**: none in `metro.config.js` or `babel.config.js`. One line in `jest.config.js`: `moduleNameMapper` entry `'^exceljs$'` pointing to `node_modules/exceljs/dist/exceljs.min.js`, so Jest loads the same file Metro bundles. Without it Jest took the Node build, which needs an ES-module copy of `uuid` that Jest cannot parse.
- **What was run**: no Android emulator or iPad simulator run (a development build needs `pod install`, which changes the iOS project files, and a native build; not done from this shell). Instead: (1) a Metro bundle of a scratch entry that requires `exceljs`, for Android (`--dev false`) and iOS (`--dev true`), both succeeded, and the bundle shows the browser bundle was used; (2) `hermesc` compiled that bundle to bytecode without errors (it warned only about globals such as `ActiveXObject` and `MessageChannel` in branches that are not taken); (3) a full-app Metro bundle for Android (`--dev true --entry-file index.js`) succeeded with all five new packages; (4) a Jest test (`__tests__/u3-prospects/data/exceljsFeasibility.test.ts`, and the parse test in `sheetParser.test.ts`) parses the 1,000-row `.xlsx` file in about 70 ms under Node, against the 1.5 s budget. Scratch bundles were deleted.
- **Not run**: the file was not parsed under Hermes on a device. Hermes is slower than Node, so the real parse time is still owed by the person at the device check (Android emulator and iPad simulator, then one tablet and one iPad).

## Files

Paths are in `source-manifest.json`.

- Domain (`src/domain/prospects/`): `types.ts`, `cellText.ts`, `prospectMapper.ts`, `tableQuery.ts`, `linkBuilder.ts`, `rank.ts`.
- Data (`src/data/prospects/`): `filePickerPort.ts`, `fileReader.ts`, `sheetParser.ts`, `prospectStore.ts`.
- Presentation: `hooks/prospects/useProspects.ts`; `screens/prospects/ProspectsScreen.tsx`; components in `components/prospects/` (`FileBar` with the selector, Browse Files, Delete and the delete confirm; `ImportErrorBanner`; `TableToolbar` with the search field and Columns button; `ProspectTable` with the header row, sort controls and rows; `RankBadge`; `TableFooter` with the page size, result count and page controls; `ColumnsSheet`; `ProspectDetailSheet`).
- Tests: 12 suites, 104 tests under `__tests__/u3-prospects/` (`domain`, `data`, `hooks`, `presentation`, `fixtures`, `mocks`, `setup.ts`). The fixtures are built in code (`fixtures/build.ts`): valid `.xlsx` and `.csv`, missing County, a blank header cell with no County, blank rows, no header row, number, date, text, flag, formula and error cells, a byte-order mark, quoted commas, and a 1,000-row file.

Modified: `package.json`, `package-lock.json`, `jest.config.js` (U3 setup file, `@react-native-documents` in `transformIgnorePatterns`, the `exceljs` mapper; the 80% threshold is unchanged), `.eslintrc.js` (override for `src/**/prospects/**`), `src/core/logger.ts` (event `prospects.importFailed`), `src/core/base64.ts` (added `fromBase64`, see Deviations), `src/presentation/navigation/MainTabs.tsx`.

## Results

- Unit tests: `npx jest --coverage=false --runInBand __tests__/u3-prospects`: 12 suites, 104 tests passed.
- Whole project: `npm run check` passes: lint 0 errors (74 warnings, all existing `no-bitwise` and `no-void` kinds), `format:check`, `typecheck`, `check:map`, and `test:coverage` with 55 suites and 539 tests passed. Global line coverage 94.41%, above the 80% floor, whose threshold in `jest.config.js` was not touched.
- `npm run check:credentials` exits 2 here with "No values found in .env, .env.development or .env.release" (the real files are not on this machine). It was not run to a finish; it needs the person's machine.
- Lint override checked: a scratch file importing `axios` and the gateway and using `fetch`, `XMLHttpRequest` and `WebSocket` under `src/domain/prospects/` produced five errors; the file was deleted.

## Native Checklist (not done here)

- iOS (macOS): `cd ios && pod install` for the picker and `react-native-blob-util`; build for an iPad simulator. The picker needs no Info.plist entry for the import mode.
- Android: autolinking picks up both libraries on the next Gradle sync; build for a tablet emulator. No manifest permission is needed for the picker or the cache-folder copy.
- On both: check that the picker opens, a `.xlsx` and a `.csv` import, Open in Google Maps opens the Maps app or the browser, and the phone and email buttons open their apps.

## Measurement Table (owed at the device check, release build, 1,000-row file, slowest of 3 runs)

| Target | Limit | Result |
|--------|-------|--------|
| NFR7.1 import, picker back to page 1 | 3 s | not measured yet |
| NFR7.2 search, sort or page change | 0.5 s | not measured yet |
| NFR7.3 open the tab with the stored file | 1 s | not measured yet |

Under Node, the parse of 1,000 rows takes about 70 ms; the whole import on the device is what counts.

## Deviations From the Plan

- `src/core/base64.ts` had only an encoder. `fromBase64` was added (arithmetic only, so no new lint warning) because the plan has the reader decode with that file.
- `react-native-blob-util` was not added to `transformIgnorePatterns`: the existing `react-native([-a-z]*)?` pattern already matches it. Only `@react-native-documents` was added.
- The `.csv` parser refuses a file only for an unterminated quote (papaparse `MissingQuotes`), since that swallows the rows after it. Other papaparse warnings are ignored.
- Rows are stored as arrays of 12 texts in field order (smaller than 12 repeated keys); the keys are the ones in the plan.
- The phone link keeps the Functional Design rule (disabled only for blank or digit-free values); the 7-digit minimum is not built, as the plan says. Phone and email buttons that cannot open show their own short messages, parallel to the maps one.
- The Prospects ESLint override uses the glob `src/**/prospects/**/*.{ts,tsx}`, and also bans any `.fetch` and `ReactNativeBlobUtil.config` call.
- Two extra tests beyond the plan: the `MainTabs` tab test and the feasibility test.
- `traceability.json` was written by hand: `aidlc engine sensor-traceability` was denied to this agent (permission rule), so its upstream list is taken from the Functional Design AC rows and the NFR rows the plan names. Run the sensor to confirm it.
- The plan file's checkboxes for Steps 1 to 11 were ticked once; one tick was made with a shell `sed` before this was noticed.

## Open Points For The Person

- Run the `exceljs` check and the timings on the Android emulator, the iPad simulator, then a tablet and an iPad (Step 12, `/aidlc-unit-device-check`).
- `check:credentials` needs the real `.env` files.
