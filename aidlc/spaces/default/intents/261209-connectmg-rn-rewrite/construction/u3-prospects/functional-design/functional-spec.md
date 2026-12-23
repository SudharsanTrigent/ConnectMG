# Functional Spec: u3-prospects (U3)

Upstream inputs: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`. Answers Q1 to Q8 are in `functional-design-questions.md`. This Unit builds the Prospects tab: importing prospect spreadsheets, keeping several files on the tablet, browsing one file with search, sort, paging and a column picker, and the row detail sheet. It implements the stories US5.1, US5.2 and US5.3 from `stories.md` (FR5.1 to FR5.5 in `requirements.md`).

This is a UI Unit, so this file is self-contained: it specifies the workflows, data shapes and state transitions. The screen layout is in `frontend-components.md`. Logic follows the Flutter code (`prospect_upload_repository_impl.dart`, `prospects_view_model.dart`, `prospects_screen.dart`), which is the source of truth, except where an answer in `functional-design-questions.md` says otherwise.

## Scope and Boundaries

- Builds: the Prospects tab screen (replacing U1's placeholder), file import (W1), the file list with select and delete (W2), the table with search (W3), sort (W4), paging (W5) and the Columns picker (W6), and the row detail sheet with Open in Google Maps, phone and email (W7).
- Uses from U1 only: the app shell and tab, the theme tokens (C3), the loading, empty and error building blocks, and the tablet store (`localStore`), which already keeps every `prospectData_` key through sign-out. U3 uses no other Unit.
- Server calls: none. Prospect data never leaves the tablet, and this Unit sends nothing through the server gateway (C2), not even a read (FR5.5, NFR6). [AC5.3.2]
- Does not build: anything that links a prospect to an agent record or a call plan.

## Data Shapes

**Prospect**: 12 text fields, each an empty string when the file has no such column or the cell is blank: `agency`, `contact`, `rank`, `address`, `city`, `state`, `county`, `zip`, `country`, `phone`, `email`, `note`. Spaces at either end of a value are kept as read; only the blank-row and header checks trim.

**Cell text** (how a cell becomes a field value):
- `.csv`: the cell exactly as written in the file, so `02134` stays `02134`.
- `.xlsx` text cell: its text, so a zip stored as text keeps its leading zero.
- `.xlsx` number cell: the number in plain decimal form, with no thousands separator, no exponent and no trailing `.0` for a whole number (`2134`, `12.5`). A leading zero that exists only through the cell's number format is not kept.
- `.xlsx` date cell: the date as `YYYY-MM-DD`; with a time, `YYYY-MM-DD HH:MM`.
- `.xlsx` true or false cell: `TRUE` or `FALSE`. A formula cell uses its saved result by the same rules. An error cell is blank.

**ProspectFile**: `{ name, prospects: Prospect[] }`. `name` is the file name as the picker gives it, extension included (for example `agents.xlsx`). The name is the file's identity on the tablet. [Q1]

**Stored keys** (the same keys Flutter uses, so they survive sign-out under U1's rule):
- `prospectData_files`: the list of file names, in import order.
- `prospectData_selected`: the name of the file being viewed.
- `prospectData_<name>`: the file's prospects.
- `prospectData_columns`: the Columns choice (W6). [Q5]

**TableView** (memory only, reset when another file is selected or imported): `{ searchText, sort: { column: 'agency' | 'city' | 'zip' | 'county', direction: 'asc' | 'desc' } | null, pageSize: 10 | 25 | 50 | 100 | 'all', page }`. Defaults: no search, no sort, page size 10, page 1.

**HeaderMatch**: for each of the 12 fields, the index of its column in the header row, or none.

## Workflow W1: Import a File [US5.1]

1. **Browse Files** opens the system file picker limited to `.xlsx` and `.csv` files. Closing the picker without choosing a file does nothing: no message, and the current file stays on screen.
2. The file is read. An `.xlsx` file uses its first sheet; a `.csv` file is read as UTF-8 text. A file that cannot be read, or has another extension, fails with a plain message ("This file could not be read" or "Only .xlsx and .csv files can be imported") and nothing is stored.
3. The first row must look like a header: at least one cell, trimmed and in lower case, contains `agency`, `contact`, `address`, `phone` or `email`. Otherwise the import fails with "This file's columns don't match the required format. The first row must name the columns." and nothing is stored.
4. The required columns are matched in the header, ignoring case and spaces at either end: Agency, Address, City, State and County. [FR5.2]
   - A blank header cell never matches anything.
   - First, each required name takes the first column whose header equals it exactly.
   - Then each required name still unmatched takes the first remaining column whose header contains the name, or is contained in it (for example "Agency Name" matches Agency, "Cnty" does not match County).
   - One column serves at most one required field: a column already taken is skipped.
   - This differs from Flutter on purpose: Flutter's "contained in it" test is true for a blank header cell, so a file with a blank header cell and no County column would import there. Here it is rejected, as AC5.1.2 requires.
5. A missing required column fails the import with a message naming every missing column, for example "Missing required column: County. Required columns are Agency, Address, City, State and County." Nothing is stored. [AC5.1.2]
6. The optional columns are matched by any of these names, exactly or contained in a non-blank header: contact (`contact`, `contact name`, `contact person`), rank (`rank`, `ranking`, `priority`), zip (`zip`, `zip code`, `postal code`, `postcode`), country (`country`), phone (`phone`, `phone number`, `telephone`), email (`email`, `e-mail`, `email address`), note (`note`, `notes`, `comment`, `comments`). The first matching column not already used by a required field wins; an optional field with no match stays blank for every row.
7. Every row after the header becomes a Prospect, except a row with no cell that has text after trimming, which is skipped. [AC5.1.1] There is no row limit. [Q6]
8. The file is stored under its name:
   - a new name is added to the end of `prospectData_files`; [AC5.1.3]
   - a name already on the tablet has its stored rows replaced silently, with no question, and keeps its place in the list. [Q1]
9. The imported file becomes the selected file, and the table resets to the TableView defaults.
10. While the file is read, the screen shows the loading state; a failure shows the error message above the table and keeps the file that was on screen before.

## Workflow W2: Pick and Delete Files [US5.1]

1. On opening the tab, the screen reads `prospectData_files` and `prospectData_selected`. If no file is selected but files exist, the first file is selected. If the selected name is not in the list, nothing is selected.
2. The file selector lists every stored file by name. Picking one makes it the selected file, saves `prospectData_selected`, and resets the TableView. [AC5.1.3]
3. **Delete** asks first: "Delete <name> from this tablet? Its prospects are removed." with Delete and Cancel. Delete removes the file's rows and its name. The first remaining file is then selected; with none left, the screen shows the empty state with Browse Files.
4. Stored rows that cannot be read show the message "This file's saved data could not be read. Import it again." with the file still selectable and deletable; nothing else fails. Flutter shows an empty table here with no message.
5. A file whose import found no data rows shows the table's empty state "This file has no prospects".
6. With no file at all, the screen shows the empty state "No prospects yet" with Browse Files.

## Workflow W3: Search [US5.2]

1. Search starts when the trimmed text has 3 or more characters. With fewer, every row of the file shows. [Q3]
2. A row matches when Agency, Address, City or County contains the text anywhere, ignoring case. [Q3]
3. Each change of the search text goes back to page 1.
4. Search applies on top of the current sort.
5. No matching row shows the empty state "No prospects match your search", with the search text still in the field. [AC5.2.2]

## Workflow W4: Sort [US5.2]

1. Only Agency, City, Zip and County can be sorted, one column at a time. [Q4]
2. A tap on a column's sort control cycles: ascending, descending, then file order. Tapping another column starts it at ascending and clears the previous column's sort.
3. Values are compared as lower-case text. Equal values keep their file order.
4. Each sort change goes back to page 1.
5. The sort control appears only on a sortable column that is shown. A sort stays in place when its column is hidden through Columns; the rows stay in that order, and showing the column again shows its sort control in its current direction. [Q8]
6. The TableView resets the sort when another file is selected or imported.
7. With fewer than 2 rows in the file, the sort controls are shown but inactive, since there is nothing to reorder; Flutter likewise ignores a sort tap on an empty file.

## Workflow W5: Paging [US5.2]

1. The page size control offers 10, 25, 50, 100 and All, starting at 10. [Q2] [AC5.2.1]
2. Changing the page size goes back to page 1.
3. The page count is the number of rows after search, divided by the page size and rounded up, and is at least 1. All shows every row on one page.
4. The footer shows "Showing N results out of T", where N is the number of rows on the current page and T the number of rows after search, or, with All, "Showing all T results". Page controls show only when there is more than one page.
5. Moving to a page outside 1 to the page count stays on the nearest valid page.

## Workflow W6: Columns [new from the Figma]

1. **Columns** opens a list of all 12 fields with a check box each: Agency, Contact, Rank, Address, City, State, County, Zip, Country, Phone, Email and Note. [Q5]
2. Agency is always on and its check box cannot be cleared.
3. The default choice, before the rep changes anything, is Agency, Rank, City, State and County, as the Figma shows.
4. The choice is saved on the tablet under `prospectData_columns` and used for every file, also after the app is closed or the rep signs out. [Q5]
5. Changing the shown columns keeps the search, the sort (W4 step 5), the page size and the page.
6. **Rank badge**: in the table, a Rank value of `A`, `B` or `C` (trimmed, ignoring case) shows as a small badge with that letter, as the Figma table shows; any other value shows as plain text, and a blank Rank shows nothing. The badge colors come from the theme tokens (C3). The detail sheet shows Rank as plain text. This is new from the Figma; Flutter shows Rank as text.

## Workflow W7: Row Detail Sheet [US5.3]

1. Tapping a row opens a sheet with all 12 fields of that prospect; blank fields show a dash.
2. **Open in Google Maps** builds a Google Maps search link from the non-blank fields among Address, City, State, Zip and Country, trimmed, in that order, joined by `, `: `https://www.google.com/maps/search/?api=1&query=<the joined text, URL-encoded>`. This is Flutter's link format with City and Zip added. [Q7] [AC5.3.1]
3. The link is handed to the system as an external link, as Flutter does: the system opens it in the Google Maps app when that app is installed and registered for these links, otherwise in the browser. When the system cannot open it, the sheet shows "Couldn't open maps on this tablet."
4. The button is disabled when every one of those five fields is blank. [Q7]
5. The phone button opens the phone app with the Phone value, and the email button opens the email app with the Email value. Each button is disabled when its field is blank.
6. Closing the sheet returns to the table with the search, sort, page size and page unchanged.

## State Transitions

The Prospects screen has these states:

| State | Shown when | Moves to |
|-------|-----------|----------|
| Empty | No file is stored | Importing (Browse Files) |
| Importing | A chosen file is being read | Viewing (success), the previous state with an error message (failure) |
| Viewing | A file is selected and its rows are read | Importing, Viewing another file (pick), Empty (last file deleted), Viewing the next file (delete) |
| No results | Viewing with a search that matches no row | Viewing (search text changed or cleared) |

```mermaid
stateDiagram-v2
  [*] --> Empty
  Empty --> Importing: Browse Files
  Viewing --> Importing: Browse Files
  Importing --> Viewing: file stored
  Importing --> Empty: failed and no file stored
  Importing --> Viewing: failed and a file was shown
  Viewing --> Viewing: pick another file
  Viewing --> Empty: delete last file
  Viewing --> NoResults: search matches nothing
  NoResults --> Viewing: search changed
```
<!-- Text fallback: Empty goes to Importing on Browse Files. Importing goes to Viewing when the file is stored, or back to the previous state on failure. Viewing can import again, pick another file, delete (to Empty when it was the last), or show No results for a search with no match. -->

## Rules Summary

| Rule | Statement | Source |
|------|-----------|--------|
| P1 | Only `.xlsx` and `.csv` files import | FR5.1 |
| P2 | Agency, Address, City, State and County are required headers, matched ignoring case and allowing a partial match; a missing one is named in the message | FR5.2, AC5.1.2 |
| P3 | Blank rows are skipped | FR5.2, AC5.1.1 |
| P4 | A file with the name of a stored file replaces its rows silently | Q1 |
| P5 | Search starts at 3 characters, in Agency, Address, City and County, ignoring case | Q3 |
| P6 | Sort only Agency, City, Zip and County; ascending, descending, file order | Q4, Q8 |
| P7 | Page sizes 10, 25, 50, 100 and All, starting at 10 | Q2, AC5.2.1 |
| P8 | The Columns choice is saved and used for every file; Agency stays on | Q5 |
| P9 | No row limit | Q6 |
| P10 | The maps link uses the non-blank Address, City, State, Zip and Country | Q7, AC5.3.1 |
| P11 | No server call for prospect data | FR5.5, NFR6, AC5.3.2 |
| P12 | Rank A, B or C shows as a badge; any other value as plain text | Figma (`mockups.md`) |

## Error Handling

- Every failure in this Unit is local: a file that cannot be read, a format problem, or the tablet store refusing a write. Each one shows a plain message and keeps what was on screen before.
- A store write that fails during import is reported as "Could not save to this tablet." and the file is not added to the list, so the list never names a file with no rows. A same-name replace whose write fails keeps the file's earlier rows, and the earlier rows stay on screen.
- Nothing in this Unit throws across a boundary; reads and writes return a value or a failure (C0).

## Assumptions & Open Questions

- Same-name replace (Q1) means a second download of the same spreadsheet replaces the first one's rows. AC5.1.3 holds for files with different names. [assumption]
- The default shown columns (Agency, Rank, City, State and County) come from the Figma note quoted in Q5. [assumption]
- A file with no rows after the header imports as an empty file and shows the empty table state, as Flutter does. [assumption]
- The message wording follows the Flutter meaning in plain words; the exact text can be set in Code Generation. [assumption]
