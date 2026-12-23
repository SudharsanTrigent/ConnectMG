# Security Design: u3-prospects (U3)

Upstream inputs: `security-requirements.md`, `tech-stack-decisions.md` (NFR Requirements of this Unit), `functional-spec.md` of this Unit, `contract-summary.md` (C0, C2). Answers are in `nfr-design-questions.md`. Components are named as in `logical-components.md`. Prospects has no sign-in or roles of its own; the design keeps data on the tablet, treats file contents as untrusted text, and builds links safely.

## No Network for Prospect Data (NFR6.1, NFR6.2)

- No module in this Unit imports the server gateway (C2), `fetch`, or Session. An ESLint `no-restricted-imports` rule for the Prospects folders blocks the gateway, and `no-restricted-globals` blocks `fetch`.
- `react-native-blob-util` is used only to read the local copy; its network functions are not called. A test fails if any of its fetch functions is called during an import.
- An automated test runs import, browse, search, sort and the detail sheet with a gateway fake and a `fetch` fake that both fail the test when called (AC5.3.2).
- The only data that leaves the app goes through `Linking` to the maps app or browser, the phone app and the email app, and only when the rep taps those buttons.

## Keeping Data on the Tablet (NFR6.3)

- Rows, the file list, the selection and the Columns choice live only in the tablet store under `prospectData_` keys, which U1's sign-out keeps. A test confirms `prospectData_columns` is kept through sign-out.
- The cache-folder copy of a picked file is deleted after each import, on success and on failure, so the original file is not kept outside the store.

## Untrusted File Contents

- SheetParser reads only cell values. `exceljs` is used with formulas read as their saved result; no formula is calculated, and no macro or external link in the file is followed.
- Every cell value becomes plain text and is only ever shown as text. No value is used as markup, a path, or code.
- The file name is used only as the display name and inside the `prospectData_<name>` key, as Flutter does.

## Safe Links (NFR6.4)

LinkBuilder builds each link from the row's values and refuses unsafe ones:

| Link | Built as | Button disabled when |
|------|----------|----------------------|
| Maps | `https://www.google.com/maps/search/?api=1&query=` plus the non-blank Address, City, State, Zip and Country, joined by `, ` and encoded with `encodeURIComponent` | all five are blank |
| Phone | `tel:` plus the Phone value with everything except digits removed, and one leading `+` kept when the value starts with it | fewer than 7 digits remain |
| Email | `mailto:` plus the Email value encoded with `encodeURIComponent` | the value has no `@`, more than one `@`, or any space, line break or control character |

- The phone rule keeps no `*`, `#`, `,` or `;`. This replaces the wider character list in `security-requirements.md` (NFR6.4) and settles the review point about dial codes and the `#` sign.
- Unit tests cover values holding spaces, `&`, `?`, `#`, line breaks and `javascript:` text for each link.

## Logging (NFR1.1, NFR1.2)

- U1's logger takes only a fixed event name, a failure kind and a server code. This Unit adds one event to `LogEvent`, `prospects.importFailed`, logged with the failure kind only (`invalid`, `notAllowed`), never the file name, the file type, a header or a cell value. The file type mentioned in `security-requirements.md` NFR1.1 is dropped, because the logger has no field for it.
- The change to `src/core/logger.ts` is one added event name, reviewed by the other developer in the pull request.
- No secret is used or stored by this Unit; the existing credential search script and lint run on its files.

## Assumptions & Open Questions

- The 7-digit minimum for the phone link is a proposal to avoid opening the dialler with a fragment. [assumption]
