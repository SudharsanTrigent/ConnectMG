# NFR Design Questions: u3-prospects

## Q1. [Developer] How should the app read the bytes of the file the rep picks?

Why this is asked: the picker returns a file location, and `exceljs` and `papaparse` need the file's contents. On Android the location is a content address the app cannot open as a plain path; on an iPad it is a file the app may only open for a short time. The NFR Requirements review left this open (R-01), and the 3 second import target depends on it.

- A. Ask the picker to keep a local copy in the app's cache folder, then read that copy with the built-in `fetch` on its file address (as an ArrayBuffer for `.xlsx`, as text for `.csv`). No new library. If Code Generation finds `fetch` cannot read the copy on one platform, it adds `react-native-blob-util` for the read only, says so in its plan, and asks for approval there
- B. Ask the picker to keep a local copy, and read it with `react-native-blob-util` (a native file library) on both platforms from the start
- X. Other (please specify)

[Answer]: B. Ask the picker to keep a local copy, and read it with `react-native-blob-util` (a native file library) on both platforms from the start

## Q2. [Developer] What should the screen do while a large file is being read?

Why this is asked: NFR7.4 asks the screen to stay responsive to Back and tab changes during an import of any size, but `exceljs` reads a whole spreadsheet in one go on the app's single JavaScript thread, so a very large file can freeze taps until it ends. The review asked for a way to meet and test this (R-02).

- A. Break the work into steps and let the screen redraw between them: read the file, then turn rows into prospects in batches of 200, then save. `.csv` is read in chunks by `papaparse`. During one `exceljs` read the screen can still pause; for files up to 1,000 rows that pause is within the 3 second target. A test checks that the loading state shows before reading starts and that batches yield between them
- B. Read in one go and show only the loading state; NFR7.4 is reworded to "the loading state shows until the import ends, and the import finishes or fails with a message, without the app closing"
- X. Other (please specify)

[Answer]: B. Read in one go and show only the loading state; NFR7.4 is reworded to "the loading state shows until the import ends, and the import finishes or fails with a message, without the app closing"

## Consolidated Summary Confirmation

- Reading the file: the picker keeps a local copy in the app's cache folder, and `react-native-blob-util` reads it on both platforms (as bytes for `.xlsx`, as UTF-8 text for `.csv`); the copy is deleted after the import. This adds a second native module, so it replaces the approved rule that the picker is the only native module (NFR5.2) (Q1)
- Large files: each file is read in one go while the loading state shows; the screen may not respond to taps until the import ends. NFR7.4 means: the loading state shows until the import ends, and the import finishes or fails with a message, without the app closing. The 3 second and half-second targets for files up to 1,000 rows stay (Q2)
- Carried from NFR Requirements: no network call for prospect data, file contents treated as untrusted text, links built only from the row's own values, no prospect value in the log, rows stored in the tablet store under the `prospectData_` keys

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
