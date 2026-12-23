# Security Requirements: u3-prospects (U3)

Upstream inputs: `functional-spec.md` of this Unit, `requirements.md` (NFR1, NFR6), `contract-summary.md` (C2), and the project rules in `project.md`. Answers are in `nfr-requirements-questions.md`. Prospects has no sign-in, no server call and no role model of its own: it runs inside the signed-in app shell built by U1. The risks are data leaving the tablet, untrusted file contents, and links built from those contents.

## Requirements

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR6.1 | No prospect data is sent anywhere. Nothing in this Unit calls the server gateway (C2), the Google services, or any other network address. | An automated test runs import, browse, sort, search and the detail sheet with a gateway and a network fake that fail the test when called. | NFR6, FR5.5, AC5.3.2 |
| NFR6.2 | The only data that leaves the app is what the rep asks for in the detail sheet: the address text in the Google Maps link, the phone number to the phone app, the email address to the email app. Each goes to the system, not to a server of this app. | Review of the link code; the tests in NFR6.4. | NFR6, `functional-spec.md` W7 |
| NFR6.3 | Prospect data stays on the tablet through sign-out, as U1's store rule already keeps every `prospectData_` key. It is removed only by Delete or by uninstalling the app. | Existing U1 test of the kept keys, plus one test that the Columns key `prospectData_columns` is kept. | NFR6, `functional-spec.md` Data Shapes |
| NFR6.4 | Links use only the row's own values, each made safe for its link: the maps query is URL-encoded; the phone link keeps only digits, `+`, and the characters `*#,;` before it is handed to the phone app; the email link is used only when the value has one `@` and no spaces or line breaks, and is URL-encoded. A value that fails these checks leaves its button disabled. | Unit tests with values holding spaces, `&`, `?`, `#`, line breaks and `javascript:` text. | NFR6, phase rule: validate input at system boundaries |
| NFR1.1 | Prospect values are never written to the app's log. Import failures log only the failure kind and the file type, never the file name, a header text or a cell value. | Test that the logger receives no row or file name text during an import that fails and one that succeeds. | NFR1, U1 logger rule |
| NFR1.2 | No secret is needed or stored by this Unit. | Lint check for literal keys and the existing credential search script. | NFR1, project rule on secrets |

## Untrusted File Contents

An imported file comes from outside the app and is treated as untrusted data:

- Cell values are only ever shown as text. They are never run, evaluated, turned into markup, or used as a file path or a storage key other than as the file's own name.
- A spreadsheet formula is never calculated; only the result saved in the file is read (`functional-spec.md` Cell text).
- The file name is used as the store key `prospectData_<name>` exactly as Flutter does. Because the name is chosen by the rep and only read back by this Unit, it carries no path meaning in the store. [assumption]
- A file that is not a valid `.xlsx` or `.csv` fails with the plain message of W1 step 2 and stores nothing.

## Threat Notes

| Threat | Effect | Handling |
|--------|--------|----------|
| A prospect value holding a link to another site or a script | The rep is sent to a page they did not mean to open | Values are text only; links are built by this Unit's rules (NFR6.4), never taken as-is from a cell |
| A crafted spreadsheet built to exhaust memory | The app is slow or closes | Out of scope for a single-rep tablet app with files the rep picks; NFR7.4 keeps the screen responsive, and a failed read shows a message |
| Prospect data seen by the next user of the tablet | Another person sees the rep's prospects | Accepted, as Flutter keeps prospect data through sign-out (NFR6.3); the tablet is the rep's own device. [assumption] |

## Assumptions & Open Questions

- Keeping prospect data through sign-out, as Flutter does, is accepted for this release. [assumption]
- A file name holding characters such as `/` is stored under its name unchanged; the tablet store treats the key as text. [assumption]
