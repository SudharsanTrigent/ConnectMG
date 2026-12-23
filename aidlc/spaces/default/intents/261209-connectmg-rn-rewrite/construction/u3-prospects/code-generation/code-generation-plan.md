# Code Generation Plan: u3-prospects (U3)

## Summary

- Builds: the Prospects tab (import `.xlsx` and `.csv`, several stored files with pick and delete, search, sort, paging, the Columns picker with the rank badge, and the row detail sheet with maps, phone and email), fully on the tablet with no network call
- Touches: new folders `src/data/prospects/`, `src/domain/prospects/`, `src/presentation/screens/prospects/`, `src/presentation/components/prospects/`, `src/presentation/hooks/prospects/`; small changes to `src/core/logger.ts`, `src/presentation/navigation/MainTabs.tsx`, `.eslintrc.js`, `jest.config.js`, `package.json`, possibly `metro.config.js` and `babel.config.js`; tests under `__tests__/u3-prospects/`
- Tests: about 60 Jest tests (5 to 8 per component, unit tests plus integration tests for the import job with the store and the no-network rule, and the screen), on fixture files and fakes only

Inputs: `functional-spec.md` and `frontend-components.md` (Functional Design), `performance-requirements.md`, `security-requirements.md` and `tech-stack-decisions.md` (NFR Requirements), `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md`, `monitoring-design.md` and `cicd-pipeline.md` (Infrastructure Design), `contract-summary.md` (C0, C2, C3), `unit-of-work.md` and `requirements.md` (FR5.1 to FR5.5, NFR1, NFR3 to NFR7). The Testing Contract is test-after (for each layer, write its code first, then write and run that layer's tests), 80% line coverage floor, Jest. Stories built: US5.1, US5.2 and US5.3.

## Assumptions

- All U3 source lives in folders named `prospects` (`src/**/prospects/**`), so one ESLint override glob covers every U3 file, including FilePickerPort, FileReader and ProspectStore (closes Infrastructure Design R-03).
- `exceljs` may need Node shims under Metro and Hermes (for example `buffer`, `stream`, `events`, `process`, `util`) and a Metro resolver change. Step 1 finds out on an emulator and simulator before anything is built on it; every package or config line it adds is named in the code summary. If it cannot be made to run, or parses the 1,000-row file clearly slower than 1.5 s, the build stops and asks the person, with SheetJS as the named alternative (closes Infrastructure Design R-01, NFR Design R-02).
- `react-native-blob-util` reads the `.xlsx` copy as base64; it is decoded to bytes with the project's existing `src/core/base64.ts`. The decode counts inside the read share of the import budget (closes NFR Design R-03).
- `jest.config.js`: `@react-native-documents` and `react-native-blob-util` are added to `transformIgnorePatterns`, and a U3 setup file mocks both native modules (closes Infrastructure Design R-02). The 80% line threshold stays global and unchanged (Infrastructure Design R-04).
- The phone button keeps the Functional Design rule: disabled only when the Phone field is blank or holds no digit. The 7-digit minimum in `security-design.md` is not built (closes NFR Design R-04).
- Logging: `prospects.importFailed` is added to `LogEvent` and logged with the failure kind for read, parse and header failures; a failed store write keeps U1's `store.failure` (closes NFR Design R-05).
- Storage key `prospectData_columns` is the only new key; it is kept through sign-out by U1's existing `prospectData_` prefix rule.
- Library versions are chosen at install time for React Native 0.88 and the New Architecture (`tech-stack-decisions.md`).
- No new data-model element is added beyond those the design names; this plan has no `Adds:` line.

## Steps

### Step 1: Project setup and the `exceljs` feasibility check
- [x] Install `@react-native-documents/picker`, `react-native-blob-util`, `exceljs` and `papaparse` (with `@types/papaparse`). `pod install` on macOS is recorded in the native checklist.
- [x] Feasibility check (`cicd-pipeline.md`, Infrastructure Design Q1): add only the shims and Metro or Babel lines `exceljs` needs, run the 1,000-row `.xlsx` fixture through it in a development build on an Android emulator and an iPad simulator, and record the import entry used, the added packages and the parse time in the code summary. If it fails or is clearly over 1.5 s, stop here and ask the person (SheetJS is the alternative).
- [x] `src/core/logger.ts`: add `prospects.importFailed` to `LogEvent` (security-design Logging).
- [x] `.eslintrc.js`: an `overrides` entry for `src/**/prospects/**` with `no-restricted-imports` for the gateway module, `axios` and `react-native-blob-util`'s fetch functions (only the file-system read is allowed), and `no-restricted-globals` for `fetch`, `XMLHttpRequest` and `WebSocket` (NFR6.1).
- Stories: US5.1; requirements: NFR4.1 to NFR4.6, NFR5.1, NFR5.2, NFR6.1, NFR1.1.

### Step 2: Verify the test runner and record the unit-scoped command
- [x] `jest.config.js`: add `@react-native-documents` and `react-native-blob-util` to `transformIgnorePatterns`; add `__tests__/u3-prospects/setup.ts` after the U1, U2 and U4 setup files. The 80% line threshold stays as it is.
- [x] `__tests__/u3-prospects/setup.ts`: mocks for the picker (returns a fixture path or a cancel) and `react-native-blob-util` (returns fixture base64 or text, or a failure), and fakes for `fetch`, `XMLHttpRequest` and `WebSocket` that fail any test that calls them from Prospects code.
- [x] Fixture files in `__tests__/u3-prospects/fixtures/`, invented data only: valid `.xlsx` and `.csv`, missing County, a blank header cell with no County, blank rows, no header row, number, date and text zip cells, a byte-order mark, quoted commas, and a 1,000-row file.
- [x] Confirm the command in `unit-test-instructions.md` runs.
- Requirements: NFR3.1.

### Step 3: Domain logic (data model and business rules) - implement
- [x] `src/domain/prospects/types.ts`: `Prospect` (12 text fields), `ProspectFile`, `TableView`, `HeaderMatch`, `Field` (functional-spec Data Shapes).
- [x] `src/domain/prospects/cellText.ts`: the Cell text rules for `.xlsx` cells (text, number, date, true or false, formula result, error) and `.csv` cells (functional-spec Data Shapes).
- [x] `src/domain/prospects/prospectMapper.ts`: header check, required matching (blank cells never match, exact first, then contains, one column per field), optional matching, the missing-columns message, blank-row skip (W1 steps 3 to 7).
- [x] `src/domain/prospects/tableQuery.ts`: search from 3 characters in Agency, Address, City and County; sort of Agency, City, Zip and County with the three-step cycle and stable file order; the sort kept when its column is hidden; inactive with fewer than 2 rows; page sizes 10, 25, 50, 100 and All; page count and the result count (W3, W4, W5).
- [x] `src/domain/prospects/linkBuilder.ts`: the maps link from the non-blank Address, City, State, Zip and Country, URL-encoded; the phone link with digits and a leading `+` only, disabled when blank or digit-free; the email link with one `@`, no spaces or line breaks, encoded (W7, NFR6.4).
- [x] `src/domain/prospects/rank.ts`: A, B or C (trimmed, any case) as a badge value, anything else as text (W6 step 6).
- Stories: US5.1, US5.2, US5.3; requirements: AC5.1.1, AC5.1.2, AC5.2.1, AC5.2.2, AC5.3.1, NFR6.4, NFR7.2.

### Step 4: Domain logic tests
- [x] Write and run tests (about 22): every cell kind, leading-zero text zip kept, required matching exact and partial, "Cnty" not matching, a blank header cell with no County rejected, one column not serving two fields, the missing-columns message naming each one, blank rows skipped, search under and over 3 characters and case, sort cycle and file order restored, sort kept when hidden, page count with 0, 1 and 1,000 rows, All, the result count, each link with spaces, `&`, `?`, `#`, line breaks and `javascript:` text, rank values.
- Requirements: AC5.1.1, AC5.1.2, AC5.2.1, AC5.2.2, AC5.3.1, NFR6.4.

### Step 5: Data layer (repository and data access) - implement
- [x] `src/data/prospects/filePickerPort.ts`: opens the picker for `.xlsx` and `.csv` with a local copy in the cache folder; returns the copy path and the file name, or a cancel (logical-components FilePickerPort).
- [x] `src/data/prospects/fileReader.ts`: reads the copy with `react-native-blob-util` (base64 for `.xlsx`, decoded with `src/core/base64.ts`; UTF-8 for `.csv`), then deletes the copy, also on failure; returns `Result` (C0).
- [x] `src/data/prospects/sheetParser.ts`: `.xlsx` through `exceljs` (first sheet, saved formula results), `.csv` through `papaparse` (standard quoting, byte-order mark dropped, comma delimiter), both into rows of cell text.
- [x] `src/data/prospects/prospectStore.ts`: `prospectData_files`, `prospectData_selected`, `prospectData_<name>` and `prospectData_columns` through U1's `localStore`; a write that fails leaves the list unchanged and a replaced file keeps its old rows; unreadable stored rows return a failure, not an empty file (W2 step 4, Error Handling).
- Stories: US5.1, US5.3; requirements: AC5.1.1, AC5.1.3, NFR6.3, NFR7.1.

### Step 6: Data layer tests
- [x] Write and run tests (about 14): picker cancel, the cache copy deleted on success and on failure, base64 decode, `.xlsx` and `.csv` parse with the fixtures, a byte-order mark, quoted commas, an unreadable file, store write and read per key, a failed write leaving the list as it was, a failed same-name replace keeping the old rows, unreadable stored rows returning a failure, `prospectData_columns` kept through U1's sign-out rule.
- Requirements: AC5.1.1, AC5.1.3, NFR6.3.

### Step 7: Import job and screen state (business logic) - implement
- [x] `src/presentation/hooks/prospects/useProspects.ts`: the screen state of `frontend-components.md`; the import as one async job (loading first, read, parse, map, store, select, page 1) with every failure ending in its W1 message and the loading state cleared (performance-design Import, NFR7.4); pick, delete with confirmation, the first remaining file selected after a delete; rows read once per selection with the lower-case search text precomputed; `prospects.importFailed` and `store.failure` logged with the failure kind only.
- Stories: US5.1, US5.2; requirements: AC5.1.1, AC5.1.2, AC5.1.3, NFR1.1, NFR7.1, NFR7.3, NFR7.4.

### Step 8: Import job tests
- [x] Write and run tests (about 10): a full import of each fixture, a same-name import replacing rows with no question, a second name kept beside the first, each failure message with the earlier file still on screen, delete then the next file selected, delete of the last file to the empty state, unreadable stored rows showing their message, no row text or file name in any log (spy), and an integration test that runs import, browse, search, sort and the detail links with the network fakes that fail on any call (AC5.3.2).
- Requirements: AC5.1.1, AC5.1.2, AC5.1.3, AC5.3.2, NFR1.1, NFR6.1.

### Step 9: Screen and components (frontend behaviour) - implement
- [x] `src/presentation/screens/prospects/ProspectsScreen.tsx` with `FileBar` (`FileSelector`, `BrowseFilesButton`, `DeleteFileButton`, `DeleteFileConfirm`), `ImportErrorBanner`, `TableToolbar` (`SearchField`, `ColumnsButton`), `ProspectTable` (`ProspectHeaderRow` with `SortControl`, `ProspectRow` with `RankBadge`), `TableFooter` (`PageSizeSelector`, `ResultCount`, `PageControls`), `ColumnsSheet` and `ProspectDetailSheet`, all under `src/presentation/components/prospects/` (frontend-components).
- [x] A virtualised list for All; U1 StateBlocks for loading, empty and error; colours only from theme tokens (C3).
- [x] `src/presentation/navigation/MainTabs.tsx`: the Prospects tab shows `ProspectsScreen` instead of the placeholder.
- [x] Every interactive element has a `testID` and an accessibility label.
- Stories: US5.1, US5.2, US5.3; requirements: AC5.1.3, AC5.2.1, AC5.2.2, AC5.3.1, NFR7.3.

### Step 10: Screen and components tests
- [x] Write and run tests (about 14): the empty state with Browse Files, a file imported and page 1 shown, the file selector switching files and resetting search and sort, the delete confirm naming the file, search under 3 characters showing all rows and over 3 filtering, "No prospects match your search", sort controls only on shown sortable columns, the Columns sheet with Agency locked and the choice saved, page size 10 with 30 rows giving 3 pages, the result count text, the rank badge, the detail sheet with dashes for blanks and its buttons enabled or disabled by the link rules, Open in Google Maps calling `Linking` with the built link.
- Requirements: AC5.1.3, AC5.2.1, AC5.2.2, AC5.3.1.

### Step 11: Documentation and traceability
- [x] Write `code-summary.md` with the file list, library versions, the feasibility result, any shims or config lines added for `exceljs`, the native checklist for both platforms, and the measurement table (3 s import, 0.5 s change, 1 s tab open on 1,000 rows).
- [x] Write `traceability.json` with `aidlc engine sensor-traceability --stage code-generation --output-path <path> --write-upstream` and set every row; the device timings `Deferred` until they are run.
- [x] Write `source-manifest.json` listing every source path this Unit created, modified or deleted.
- Requirements: NFR3.1, NFR4.

### Step 12: Unit device check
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
