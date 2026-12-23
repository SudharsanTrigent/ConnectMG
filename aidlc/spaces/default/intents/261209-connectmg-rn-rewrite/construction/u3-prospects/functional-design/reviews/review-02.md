## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-23T07:23:59Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u3-prospects/functional-design/functional-spec.md > W1 step 4 (required column matching) | The spec copies Flutter's partial match ("a header that contains the name or is contained in it"). In `prospect_upload_repository_impl.dart` this is `requiredCol.contains(normalizedHeaders[i])`, which is true for an empty header cell and for any short fragment such as "a" or "st". A spreadsheet that has a blank header cell (common with trailing empty columns) and no County column would "find" County in the blank cell and import instead of being rejected, so AC5.1.2 is not reliably met. The spec also does not say that one column cannot satisfy two required fields, or which column wins when several partially match. | State that blank header cells never match. Set a rule for the "contained in it" direction (for example a minimum length, or drop that direction). State that each column serves one field and that the first matching column in file order wins. Add a test case for a blank header cell with a missing County column. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u3-prospects/functional-design/functional-spec.md > Data Shapes, Prospect ("A number or date cell is kept as its text") | "Its text" is not defined. Flutter uses the cell value's `toString()`. In a JavaScript spreadsheet reader the choices differ: a zip typed as a number loses a leading zero (02134 becomes 2134), a decimal can show as 10001.0, and a date can show as a serial number or a formatted string. These values feed the Zip sort (compared as text), the maps link (W7) and the detail sheet. A developer must guess, and two developers will choose differently. | Define the text form for numeric and date cells. For example, use the formatted text shown in the spreadsheet cell, or the integer form for whole numbers, and say how a CSV number is kept. Add a fixture with a zip that has a leading zero. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u3-prospects/functional-design/frontend-components.md > ProspectRow (and Component Hierarchy) | The Prospects mockup (`mockups.md` section 4) shows "a rank badge (A, B, C)" in the table. No component, prop or rule builds it. ProspectRow only "shows the shown fields", and the spec does not say how Rank renders as a badge, which values get which badge, or what a blank or other value (for example "D" or "1") looks like. Flutter has no badge, so the source of truth does not cover it. | Add a RankBadge to the hierarchy. Define the values it recognizes, the theme tokens each uses, and the rendering for blank or unknown ranks. State whether the detail sheet shows the badge or plain text. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u3-prospects/functional-design/functional-spec.md > W2 step 4 and Error Handling, with Q6 (no row limit) | Prospect rows are kept as one string per file in the tablet store (`src/data/localStore.ts`, a key-value store). With no limit (Q6), a large file can write but later fail to read. W2 step 4 then shows an empty file with no message, which looks like silent data loss. The import failure message covers only a failed write. A same-name replace whose write fails is also not described (is the old file kept?). | Show a message when stored rows cannot be read, instead of a silent empty file. State that a failed same-name replace leaves the old rows. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u3-prospects/functional-design/functional-spec.md > W5 step 4 | "Showing N results out of T" does not define N. In Flutter, N is the number of rows on the current page and T is the total after search. The spec leaves a developer to guess. | Define N as the number of rows on the current page and T as the rows after search. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u3-prospects/functional-design/functional-spec.md > W7 step 2 and 3 | The link is called a "Google Maps search link" with no format. Flutter uses `https://www.google.com/maps/search/?api=1&query=<encoded address>`, opened externally. Opening the Google Maps app when installed, and the browser otherwise, depends on the link format and, on iPad, on declared URL schemes. The spec claims the behavior without naming the mechanism. | Record the URL format, say the address is URL-encoded, and say how the app-or-browser choice is made on each platform. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u3-prospects/functional-design/functional-spec.md > W1 step 10 and State Transitions | A file that imports with zero data rows shows "the empty table state", but no message is given. "No prospects yet" is used for no file, and "No prospects match your search" for a search. Flutter shows a separate text for an empty file. Flutter also hides the sort controls when the file has fewer than 2 rows, and the spec says nothing about that. | Give the empty-file message. State whether sort controls show for a file of 0 or 1 rows. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u3-prospects/functional-design/traceability.json > upstream_ids | FR5.1 to FR5.5 and NFR6 are cited in the spec (US5.3 also names NFR6), but the traceability file lists only the AC IDs. NFR6 is not cited in the functional spec's Scope or Rules Summary (P11 cites FR5.5 only). | Cite NFR6 next to P11 and the no-server boundary. | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u3-prospects/functional-design/functional-spec.md > Data Shapes, Cell text | The `.csv` rule says "the cell exactly as written" but does not say how quoted cells, embedded commas or line breaks, a leading byte-order mark, or a semicolon delimiter are read. A BOM would make the first header `\ufeffagency`, which fails the exact match and only matches through the partial rule. | Add one line: CSV follows standard quoting, a leading BOM is dropped, the delimiter is a comma. Add a BOM fixture. | New |
| R-10 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u3-prospects/functional-design/functional-spec.md > W6 step 6 | Rank badge colors are only "from the theme tokens (C3)" and no token names are given for A, B and C. Code Generation must guess the mapping. | Name the token for each of A, B and C, or record that the mapping is fixed in Code Generation against the Figma. | New |

> R-01 Reviewer note: W1 step 4 now says a blank header cell never matches, exact matches come first, one column serves one field, and the blank-header-no-County fixture is listed in Test Notes.

> R-02 Reviewer note: The Cell text section defines text, number, date, boolean, formula and error cells, and CSV cells are kept as written. A text-zip fixture is listed.

> R-03 Reviewer note: RankBadge is in the hierarchy, in the components list and in W6 step 6 (A, B, C, other text, blank nothing, plain text in the detail sheet). Rule P12 is added.

> R-04 Reviewer note: W2 step 4 gives a message for unreadable stored rows. Error Handling says a failed same-name replace keeps the earlier rows.

> R-05 Reviewer note: W5 step 4 defines N as the rows on the current page and T as the rows after search.

> R-06 Reviewer note: W7 steps 2 and 3 give the URL format with URL-encoding and the system external-link hand-off, plus the failure message.

> R-07 Reviewer note: W2 step 5 gives the empty-file message. W4 step 7 says sort controls are inactive with fewer than 2 rows.

> R-08 Reviewer note: NFR6 is cited in Scope and Boundaries and in rule P11.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage functional-design | Not run: the shell blocked it with a permission rule (deny shell matching "aidlc engine *"). | Could not run. I checked traceability.json by hand: all 7 upstream ACs (AC5.1.1 to AC5.3.2) have an OK row with a target, and each target file exists. For the person to weigh. |

Checked against Flutter: the header keyword check, the blank-row skip, the 10 default page size and the "All" size, and the sort cycle (ascending, descending, none, other sorts cleared) match. The search fields and the 3-character threshold differ from Flutter, which also searches State, Country and Zip; Q3 records that choice.

### Summary

All eight prior findings are fixed in the revised spec. No Critical or Major issues remain. Two Minor gaps are left (CSV parsing details and the badge token names), and the traceability sensor could not run here.
