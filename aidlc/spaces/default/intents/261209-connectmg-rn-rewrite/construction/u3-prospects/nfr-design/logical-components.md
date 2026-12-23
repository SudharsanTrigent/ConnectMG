# Logical Components: u3-prospects (U3)

Upstream inputs: `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md` (NFR Requirements of this Unit), `functional-spec.md` of this Unit, `contract-summary.md`. Answers are in `nfr-design-questions.md` (Q1, Q2). Everything runs inside the one app on the tablet; there is no service, server or shared resource outside the app.

## Component Inventory

| Component | Layer (`src/`) | Responsibility | Talks to | Failure domain |
|-----------|----------------|----------------|----------|----------------|
| FilePickerPort | `data` | Opens the system picker for `.xlsx` and `.csv`, asks it to keep a local copy in the app's cache folder, returns the copy's path and the original file name | `@react-native-documents/picker` | The picker: a cancel or an error ends the import with no change |
| FileReader | `data` | Reads the local copy with `react-native-blob-util`: bytes for `.xlsx`, UTF-8 text for `.csv`; deletes the copy afterwards, also on failure | `react-native-blob-util` | The device file system: a failed read ends the import with "This file could not be read" |
| SheetParser | `domain` | Turns `.xlsx` bytes (through `exceljs`) or `.csv` text (through `papaparse`) into rows of cell text, using the Cell text rules of `functional-spec.md` | `exceljs`, `papaparse` | A parse error ends the import with the W1 step 2 message |
| ProspectMapper | `domain` | Header check, required and optional column matching, blank-row skip, building Prospect values (W1 steps 3 to 7) | none | Pure logic; errors are returned as values |
| ProspectStore | `data` | Reads and writes `prospectData_files`, `prospectData_selected`, `prospectData_<name>` and `prospectData_columns` through U1's `localStore` | U1 `localStore` (AsyncStorage) | The tablet store: a failed write or read returns a failure, never a partial list |
| TableQuery | `domain` | Search, sort and page over the rows in memory (W3 to W5) | none | Pure logic |
| LinkBuilder | `domain` | Builds the maps, phone and email links from a row's values and checks them (NFR6.4) | none | Pure logic; an unsafe value disables its button |
| useProspects | `presentation` | The screen state of `frontend-components.md`; runs an import as one async job, keeps the loading state on until it ends | all of the above, U1 theme and StateBlocks | The screen: shows messages, keeps the previous file on any failure |

## Native Modules (amends NFR5.2)

This Unit adds two native modules: `@react-native-documents/picker` and `react-native-blob-util`. The approved rule in `tech-stack-decisions.md` that the picker is the only native module (NFR5.2) is replaced by this pair, as chosen in Q1. Both must build for Android and iPadOS with the New Architecture on; Code Generation names their versions in its plan.

## Isolation

- No component in this Unit imports the server gateway (C2), Session, or any other Unit's code apart from U1's `localStore`, theme tokens and StateBlocks. A lint rule or a test enforces the gateway part (`security-design.md`).
- The pure components (SheetParser mapping step, ProspectMapper, TableQuery, LinkBuilder) take plain values and return values or failures (C0), so they are tested without a device.
- Only FilePickerPort and FileReader touch native code; both sit behind small interfaces, so tests replace them with fakes.

## Blast Radius

| Failure | Affected | Not affected |
|---------|----------|--------------|
| Picker or file read fails | The current import | Stored files, the file on screen, other tabs |
| A spreadsheet cannot be parsed | The current import | As above |
| A store write fails | The current import (the file is not added, or a replaced file keeps its old rows) | Other stored files |
| A stored file cannot be read | That file's table (message shown) | Other files, other tabs |
| A long `exceljs` read | Taps on the screen until the import ends (Q2) | Stored data; the app does not close |

## Assumptions & Open Questions

- The cache-folder copy is removed after each import. A copy left by an app crash is removed by the system's cache clean-up. [assumption]
