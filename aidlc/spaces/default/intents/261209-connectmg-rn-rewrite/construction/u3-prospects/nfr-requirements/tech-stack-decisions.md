# Tech Stack Decisions: u3-prospects (U3)

Upstream inputs: `functional-spec.md` of this Unit, `requirements.md` (NFR3, NFR4, NFR5), `technology-stack.md` (the proposed React Native equivalents), `contract-summary.md`. Answers are in `nfr-requirements-questions.md` (Q2, Q3). The project already runs React Native 0.88.1 with strict TypeScript, Jest, React Navigation and AsyncStorage; this Unit adds three libraries.

## Decisions

| ID | Area | Decision | Why | Alternatives rejected | Source |
|----|------|----------|-----|------------------------|--------|
| NFR4.1 | File picker | `@react-native-documents/picker`, limited to `.xlsx` and `.csv` | The maintained successor of `react-native-document-picker`, works on Android and iPadOS, returns a file the app can read | `react-native-document-picker` (no longer maintained) | Q3, `technology-stack.md` |
| NFR4.2 | `.xlsx` reading | `exceljs` | MIT licence, published on the npm registry, so it installs and updates like the other packages; reads cell types, so the Cell text rules of Functional Design can be applied | SheetJS `xlsx`: smaller, but installed from its own download site, outside the npm registry | Q3 |
| NFR4.3 | `.csv` reading | `papaparse` | MIT licence, standard CSV quoting, handles a byte-order mark, small | hand-written parsing | Q3, `technology-stack.md` |
| NFR4.4 | Storage | The existing tablet store (`@react-native-async-storage/async-storage`, through U1's `localStore`), one value per file under `prospectData_<name>`, plus `prospectData_files`, `prospectData_selected` and `prospectData_columns` | Same keys as Flutter, already kept through sign-out by U1; no new storage library | rows in separate files in the app's private folder (needs a file system library) | Q2 |
| NFR4.5 | Links | React Native `Linking` for the maps link, the phone app and the email app | Built in; no library | a separate link library | `technology-stack.md` |
| NFR4.6 | Code layout | The existing `src/` layers: `data` (file reading and the prospect store), `domain` (header matching, cell text, search, sort, paging), `presentation` (ProspectsScreen, components, `useProspects`) | Project rule and NFR4 | a separate feature folder | NFR4, project rule |
| NFR3.1 | Tests | Jest with fixture files and a fake tablet store, at least 80% line coverage for this Unit's code; the parsers are run on real fixture files, not mocked | Team testing posture | mocking the parsers | NFR3 |
| NFR5.2 | Platforms | Both libraries must run under Hermes on Android and iPadOS, with no native module beyond the picker | NFR5 | | NFR5 |

## Points for Code Generation

- `exceljs` is written for Node and the browser. Under React Native it needs the file's bytes as an `ArrayBuffer` and may need small additions for missing Node modules (for example a `buffer` package). Code Generation confirms this in its plan before adding the package; if it cannot run under Hermes, the Unit stops and asks rather than switching library on its own.
- `exceljs` adds more to the app size than SheetJS would. The size is recorded in the code summary.
- On iOS, opening the Google Maps app needs the `comgooglemaps` scheme declared in `LSApplicationQueriesSchemes`; the web link in `functional-spec.md` W7 works without it and opens the browser.

## Assumptions & Open Questions

- The exact versions are chosen in Code Generation, as the latest releases that support React Native 0.88. [assumption]
