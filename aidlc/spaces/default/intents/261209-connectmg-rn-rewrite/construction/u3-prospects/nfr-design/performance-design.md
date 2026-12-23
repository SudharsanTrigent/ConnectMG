# Performance Design: u3-prospects (U3)

Upstream inputs: `performance-requirements.md`, `tech-stack-decisions.md` (NFR Requirements of this Unit), `functional-spec.md` of this Unit, `contract-summary.md`. Answers are in `nfr-design-questions.md` (Q1, Q2). Components are named as in `logical-components.md`.

## Import (NFR7.1, NFR7.4)

The import is one async job run by `useProspects`:

1. Set the loading state and let the screen draw it before any work starts.
2. FilePickerPort: open the picker with a local copy kept in the cache folder.
3. FileReader: read the copy with `react-native-blob-util` (bytes for `.xlsx`, UTF-8 text for `.csv`), then delete the copy.
4. SheetParser: parse the whole file in one go (`exceljs` for `.xlsx`, `papaparse` for `.csv`), as chosen in Q2.
5. ProspectMapper: check the header and build the Prospect list in one pass over the rows.
6. ProspectStore: write the file's rows as one JSON value, then the file list and the selected name.
7. Clear the loading state and show page 1.

- Budget for a 1,000-row, 12-column file within the 3 second target (NFR7.1): picker copy and read up to 0.5 s, parse up to 1.5 s, mapping up to 0.3 s, store write up to 0.5 s, first render up to 0.2 s. A step over its share is reported with the measurements of `performance-requirements.md`.
- NFR7.4, as reworded in Q2: the loading state shows from step 1 until step 7, and the job ends in either the table or a message. Every step is wrapped so any thrown error becomes the W1 failure message and the loading state clears; nothing is left running.
- During step 4 the screen may not respond to taps for a large file. This is accepted (Q2).

## Opening the Tab (NFR7.3)

- Read `prospectData_files`, `prospectData_selected` and `prospectData_columns` together, then the selected file's rows. Rows are read once per file selection and kept in memory.
- The table draws only the current page (at most 100 rows, or all rows with All). With All, the table uses a virtualised list, so only rows on screen are drawn.

## Search, Sort and Paging (NFR7.2)

- TableQuery works on the rows in memory and never reads the tablet store.
- Each row's lower-case Agency, Address, City and County text is computed once when the file is loaded, so a search does not lower-case every field per keystroke.
- Sorting keeps an index order per sort state (W4) and is computed once per tap; a search filters that order. Paging slices the result.
- The visible page and the result count are derived values, recomputed only when the rows, the search text (at 3 or more characters), the sort, the page size or the page change.

## Memory (Resource Limits)

- One file's rows plus the lower-case search text and one index order are held at a time. Switching files drops the previous file's arrays.
- The parsed spreadsheet object from `exceljs` is released after step 5; only the Prospect list is kept.

## Platforms (NFR5.1)

- The same code path runs on Android and iPadOS. The device measurements of `performance-requirements.md` are taken on one device of each.

## Assumptions & Open Questions

- The step budget above is an estimate to guide Code Generation, not a separate requirement. [assumption]
