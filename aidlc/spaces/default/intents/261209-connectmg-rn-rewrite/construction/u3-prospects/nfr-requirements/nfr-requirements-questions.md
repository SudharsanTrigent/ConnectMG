# NFR Requirements Questions: u3-prospects

## Q1. [Product owner] How fast should import and the table be?

Why this is asked: the requirements give no performance target for Prospects (NFR7 lists targets as assumptions), and Functional Design set no row limit (Q6). Without a target, a slow import of a large spreadsheet cannot be called a defect.

- A. Targets for files up to 5,000 rows on a mid-range tablet: import finishes within 5 seconds, and a search, sort or page change shows within half a second. Larger files still import, with a progress indicator, but have no target
- B. Targets for files up to 1,000 rows: import within 3 seconds, search, sort or page change within half a second
- C. No performance targets for Prospects
- X. Other (please specify)

[Answer]: B. Targets for files up to 1,000 rows: import within 3 seconds, search, sort or page change within half a second

## Q2. [Developer] Where should the imported rows be kept on the tablet?

Why this is asked: the app's tablet store (AsyncStorage) keeps each file's rows as one value, as Flutter does with its key-value store. On Android, a very large value can fail to save or to read back, and with no row limit a large spreadsheet can reach that size. U1 already keeps every `prospectData_` key through sign-out.

- A. Keep the file list, the selected file and the Columns choice in the tablet store, and write each file's rows to its own file in the app's private folder on the tablet. Sign-out keeps those files. This removes the size limit of one stored value
- B. Keep everything in the tablet store, as Flutter does, and rely on the "could not be saved" and "could not be read" messages from Functional Design for very large files
- X. Other (please specify)

[Answer]: B. Keep everything in the tablet store, as Flutter does, and rely on the "could not be saved" and "could not be read" messages from Functional Design for very large files

## Q3. [Developer] Which libraries should read the files?

Why this is asked: no file picker or spreadsheet library is installed yet. The choice affects app size, licence and how a large file is read.

- A. `@react-native-documents/picker` for the file picker, SheetJS (`xlsx`, Apache 2.0 licence, installed from the SheetJS download site because it is no longer published on the npm registry) for `.xlsx`, and `papaparse` (MIT) for `.csv`
- B. `@react-native-documents/picker`, `exceljs` (MIT, on the npm registry, larger) for `.xlsx`, and `papaparse` for `.csv`
- X. Other (please specify)

[Answer]: B. `@react-native-documents/picker`, `exceljs` (MIT, on the npm registry, larger) for `.xlsx`, and `papaparse` for `.csv`

## Consolidated Summary Confirmation

- Performance: for files up to 1,000 rows, import finishes within 3 seconds and a search, sort or page change shows within half a second; larger files import with no target (Q1)
- Storage: everything stays in the tablet store under the `prospectData_` keys, as Flutter does; a file too large to save or read shows the Functional Design messages (Q2)
- Libraries: `@react-native-documents/picker` for picking files, `exceljs` for `.xlsx` and `papaparse` for `.csv` (Q3)
- Security and privacy (from the requirements, no question needed): no server call for prospect data (NFR6), file contents treated as untrusted input, and phone, email and maps links built only from the row's own values

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
