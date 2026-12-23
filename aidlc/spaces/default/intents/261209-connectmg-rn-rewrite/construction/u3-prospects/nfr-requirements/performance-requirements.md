# Performance Requirements: u3-prospects (U3)

Upstream inputs: `functional-spec.md` of this Unit, `requirements.md` (NFR5, NFR7), `contract-summary.md`, `technology-stack.md`. Answers are in `nfr-requirements-questions.md` (Q1, Q2). The Prospects tab runs fully on the tablet, so every target below is local work: reading a file, writing the tablet store, and rendering the table.

## Targets

Measured on a mid-range Android tablet and an iPad supported by the project's React Native version (NFR5), in a release build, with the app already open.

| ID | Requirement | Target | Applies to | Source |
|----|-------------|--------|------------|--------|
| NFR7.1 | Import of a file, from the picker returning the file to the table showing page 1 | 3 seconds or less | `.xlsx` and `.csv` files up to 1,000 data rows and 12 columns | Q1 |
| NFR7.2 | A search, sort or page change, from the rep's input to the updated table | half a second (500 ms) or less | a selected file of up to 1,000 rows | Q1 |
| NFR7.3 | Opening the Prospects tab with a stored file, to the table showing page 1 | 1 second or less | a stored file of up to 1,000 rows | derived from Q1 |
| NFR7.4 | Files larger than 1,000 rows | Import, but no time target; the loading state stays shown until the import ends, and the screen stays responsive to Back and tab changes | any size | Q1, Q2, `functional-spec.md` W1 step 10 |
| NFR5.1 | The targets above hold on both platforms | Both Android tablet and iPad are measured | all of the above | NFR5 |

## Measurement

- NFR7.1 to NFR7.3 are checked by hand on a device with a 1,000-row fixture file (both `.xlsx` and `.csv`), timed from the step's start to the first frame showing the result, three runs each, the slowest run counting.
- Automated tests check that search, sort and paging are done on the rows held in memory, without rereading the tablet store, so NFR7.2 does not depend on store speed.
- A miss is reported as a defect in that Unit, not as a reason to lower the target (org rule: affirmed targets may not be weakened).

## Resource Limits

- The rows of the selected file are held in memory once. Search and sort work on that copy and on index order, not on copies of every row per keystroke.
- Only one file's rows are in memory at a time; switching files releases the previous file's rows.
- Storage follows Q2: each file's rows are one value in the tablet store, as Flutter does. A file too large for the store fails with "Could not save to this tablet." on import, or "This file's saved data could not be read. Import it again." on opening (`functional-spec.md` W2 step 4 and Error Handling). No size target is set for this.

## Assumptions & Open Questions

- "Mid-range tablet" is not a named device. The two devices used for the checks are recorded with the results. [assumption]
- The 1 second target for opening the tab (NFR7.3) is derived from the 3 second import target; it was not asked separately. [assumption]
- The size at which the tablet store refuses a value is not known; it is found by testing, not set here. [assumption]
