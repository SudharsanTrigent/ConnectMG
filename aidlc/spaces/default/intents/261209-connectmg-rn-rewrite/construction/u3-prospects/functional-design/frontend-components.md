# Frontend Components: u3-prospects (U3)

Upstream inputs: `unit-of-work.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`, and `functional-spec.md` in this folder. Answers Q1 to Q8 are in `functional-design-questions.md`. Layout follows the Prospects Figma frame (810 by 1236, portrait) and the theme tokens of C3; no screen writes a color value directly.

## Component Hierarchy

```
ProspectsScreen                      (replaces U1's Prospects placeholder in MainTabs)
+-- FileBar
|   +-- FileSelector                 (selected file name, list of stored files)
|   +-- BrowseFilesButton
|   +-- DeleteFileButton             (opens DeleteFileConfirm)
+-- ImportErrorBanner                (shown after a failed import)
+-- TableToolbar
|   +-- SearchField                  ("Agency or Address or City or County")
|   +-- ColumnsButton                (opens ColumnsSheet)
+-- ProspectTable
|   +-- ProspectHeaderRow            (shown columns, SortControl on Agency, City, Zip, County)
|   +-- ProspectRow                  (one per row on the page, tap opens ProspectDetailSheet)
|       +-- RankBadge                (A, B or C as a badge, other values as text)
+-- TableFooter
|   +-- PageSizeSelector             (10, 25, 50, 100, All)
|   +-- ResultCount                  ("Showing N results out of T")
|   +-- PageControls                 (only with more than one page)
+-- StateBlocks from U1              (loading, empty, error)
ColumnsSheet                         (12 check boxes, Agency locked on)
ProspectDetailSheet                  (12 fields, Open in Google Maps, phone, email)
DeleteFileConfirm                    (Delete and Cancel)
```

## State Owner

One hook, `useProspects`, owns the screen state and is the only caller of the prospect store. The components get values and callbacks from it and hold no prospect data of their own.

| State | Kept | Reset when |
|-------|------|------------|
| files, selectedFile | tablet store (`prospectData_files`, `prospectData_selected`) | never; changed by import, pick and delete |
| rows of the selected file | memory, read from `prospectData_<name>` | another file is selected or imported |
| searchText, sort, pageSize, page | memory | another file is selected or imported |
| shownColumns | tablet store (`prospectData_columns`) | never; changed only in ColumnsSheet |
| importing, importError | memory | the next import starts |

Derived on each render, in this order: rows, then sort, then search, then the page slice. Sorting before searching keeps the sort when the search changes (`functional-spec.md` W3 step 4).

## Components

**FileSelector**
- Props: `files: string[]`, `selected: string | null`, `onSelect(name)`.
- Shows the selected name; tapping opens the list of stored files in import order. Hidden when no file is stored.

**BrowseFilesButton**
- Props: `onPress`, `busy`.
- Disabled while an import runs. Opens the picker for `.xlsx` and `.csv` (W1).

**DeleteFileButton and DeleteFileConfirm**
- Shown only when a file is selected. The confirm names the file: "Delete <name> from this tablet? Its prospects are removed." (W2).

**ImportErrorBanner**
- Props: `message`, `onDismiss`.
- Shows the import failure (W1 steps 2, 3 and 5), for example the missing column names, and the unreadable stored file message (W2 step 4). Dismissed by the rep or by the next import.

**SearchField**
- Props: `value`, `onChange`.
- The placeholder is "Agency or Address or City or County". A clear button shows once text is typed. Filtering starts at 3 characters (W3).

**ColumnsButton and ColumnsSheet**
- Props: `shown: Field[]`, `onChange(shown)`.
- One check box per field in this order: Agency, Contact, Rank, Address, City, State, County, Zip, Country, Phone, Email, Note. Agency is checked and locked. A change applies at once and is saved (W6).

**ProspectHeaderRow and SortControl**
- Props: `columns: Field[]`, `sort`, `onSort(column)`.
- A SortControl shows only on Agency, City, Zip and County when shown. It shows none, up or down, and each tap moves to the next direction (W4).

**ProspectRow**
- Props: `prospect`, `columns`, `onPress`.
- Shows the shown fields, up to 3 lines each. Tapping the row opens the detail sheet.
- The Rank cell uses `RankBadge`.

**RankBadge**
- Props: `rank: string`.
- A value of `A`, `B` or `C` (trimmed, ignoring case) shows as a small round badge with the upper-case letter, colored from the theme tokens. Any other value shows as plain text; a blank value shows nothing (`functional-spec.md` W6 step 6).

**TableFooter**
- `PageSizeSelector` props: `value`, `onChange`. `ResultCount` props: `shown` (rows on the current page), `total` (rows after search), `all`. `PageControls` props: `page`, `pages`, `onPage` (W5).

**ProspectDetailSheet**
- Props: `prospect`, `onClose`.
- Lists all 12 fields with a dash for blank ones. Open in Google Maps is disabled when Address, City, State, Zip and Country are all blank. The phone and email buttons are disabled when their field is blank (W7).

## Interaction Flows

| Rep action | Result | Spec |
|------------|--------|------|
| Browse Files, pick a valid file | Loading, then the file is selected and the table shows page 1 | W1 |
| Browse Files, pick a file missing County | Banner: "Missing required column: County ..."; the previous file stays | W1, AC5.1.2 |
| Browse Files, cancel | Nothing changes | W1 step 1 |
| Import a file named like a stored one | Its rows are replaced, no question | W1 step 8, Q1 |
| Pick another file | That file shows, search and sort cleared, page size 10 | W2 |
| Delete, confirm | The file is gone; the first remaining file shows, or the empty state | W2 |
| Type 1 or 2 characters | All rows still show | W3 |
| Type 3 or more characters | Matching rows show, page 1; none shows "No prospects match your search" | W3, AC5.2.2 |
| Tap Agency sort three times | Ascending, descending, file order | W4 |
| Hide the sorted column | Order stays; the control comes back when the column is shown again | W4, Q8 |
| Choose page size 10 with 30 rows | 10 rows, 3 pages, page controls | W5, AC5.2.1 |
| Tap a row, then Open in Google Maps | The Google Maps app or the browser opens the address | W7, AC5.3.1 |

## Form Validation

This Unit has no form. The only input checks are the import checks in `functional-spec.md` W1 (file type, header row, required columns).

## Integration Points

- U1: the Prospects tab in `MainTabs`, the theme tokens (C3), the StateBlocks, and the tablet store. No other Unit is used.
- Device apps: the file picker, the maps app or browser, the phone app and the email app, each opened by the system.
- No server: nothing in this Unit calls the server gateway (C2). [AC5.3.2]

## Test Notes

- Automated tests use small fixture files (one valid `.xlsx`, one valid `.csv`, one missing County, one missing County with a blank header cell, one with blank rows, one with no header, one `.xlsx` with number, date and text zip cells) and a fake tablet store.
- The no-server rule is tested by asserting that the gateway is never called during import, browse and detail flows. [AC5.3.2]

## Assumptions & Open Questions

- The empty and error states use U1's StateBlocks rather than new components. [assumption]
- The dash for a blank field in the detail sheet is a proposal. [assumption]
