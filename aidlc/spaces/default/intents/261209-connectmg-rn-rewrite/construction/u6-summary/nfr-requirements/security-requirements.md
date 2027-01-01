# Security Requirements: u6-summary (U6)

Answers: Q2 (A) in `nfr-requirements-questions.md`, and Functional Design Q1 and Q8 (the Edit Safety Rule in `functional-spec.md`). Project rules apply: no passwords or keys in code or AI-DLC documents; during development and testing no data-changing call reaches a real server beyond check-in, check-out and the automatic check-out. The U1 rules (credentials in the keychain only, the write guard, no credential or Authorization header in a log) still hold and are not repeated.

## Edit Safety

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.1 | In a development or test build (`buildKind()` is `development` or `test`), no Summary screen calls C5 `update`. The save step checks the build kind before the call; the U1 gateway's block of W5 to W10 stays as a second safeguard. Update and Save show "Development build: changes are not sent to the server." and leave every value as it was. | Jest test for each dialog and the Notes Save in a development and a test build that `update` and the gateway receive no call. | FD Q1, Q8; S4 to S8 |
| NFR1.2 | In any build, including a release build, when the signed-in username equals the test account username from the build settings (`TEST_ACCOUNT_USERNAME`, compared without case), no Summary screen calls `update`, and the same notice shows. The username is never written in code, tests use an invented name, and a missing setting means no account is treated as the test account. | Jest test with the setting present and the matching user signed in on a release build kind: no `update` call. Test with the setting missing: release edits proceed against the fake. | Q2 A |
| NFR1.3 | In a release build signed in as a real rep, the edits work and send only the changed fields through `gateway.send` with the selected server code. | Jest test with a release build kind and a fake gateway that records the form fields and sends nothing. | FD Q8; S4 to S8 |
| NFR1.4 | No automated test and no development or test build sends an edit to the Texas or Florida servers. Tests reach the release path only through fakes; the network stays closed in the test setup. | Test setup closes the network (U1); the credential search runs before each merge. | Project rules, FR8.2, FR8.3 |

## Data Handling

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.5 | Nothing from the agent record, a note, a contact or an edit value is written to a log. Logs carry the call kind and the server code only. | Jest test with a logging spy over a record read, an edit and a note save. | U1 logger rules |
| NFR1.6 | Server text (names, notes, contacts, competitor names) is shown as plain text. No server value is run as code or used as a link target, except a contact email passed to the email app as a `mailto:` address and the agent address passed to the map. | Code review point; Jest render test with markup-like names. | S8 step 1, S9 |
| NFR1.7 | The elevated notes list (`elevatedNotes`) holds the agent number and the note text on the tablet only, in AsyncStorage, never in the keychain and never sent. | Jest test of the stored shape. | S5 step 6 |
| NFR1.8 | An answer for a server or a sign-in that is no longer current is never shown or cached (U1's check by server code and sign-in epoch). | Jest tests after a server switch and after a sign-out and sign-in. | Edit Robustness |
| NFR1.9 | Mock fixtures for the record, production and edit answers use invented agents, reps, contacts and notes only. | Review in the pull request; the credential search script runs before each merge. | U1 NFR1.11 |

## Privacy

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR6.1 | No prospect data is read, stored or sent by this Unit. | Review of the Unit's calls. | NFR6 |

## Threat Considerations

- A tester signs in to a release build with the test account and taps Update: NFR1.2 sends nothing.
- A development build is pointed at a real server: NFR1.1 sends nothing; the gateway would also block.
- A lost tablet: the record and notes are in memory only; the elevated notes list holds agent numbers and note text. [assumption]

## Assumptions & Open Questions

- The test account username is added to `.env.example` as `TEST_ACCOUNT_USERNAME=` with no value, and to each build's settings file by the project owner. [assumption]
- Certificate pinning is not required for this Unit. [assumption]
