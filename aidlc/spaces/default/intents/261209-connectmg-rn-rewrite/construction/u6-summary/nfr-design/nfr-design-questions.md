# NFR Design Questions: u6-summary

This Unit is the Summary tab and its edits. NFR Requirements set the rule that no edit is sent in a development or test build, or by the test account in any build, and that real reps can edit in a release build. Its review left two open points on that rule (R-01 and R-02): what happens when the test account setting is missing, and where the check lives. The questions below settle them.

Write your choice after each `[Answer]:` (a letter, or your own words after X).

## Q1. [Security] What should a release build do when the test account setting is missing?
Why this is asked: the test account's username comes from the build setting `TEST_ACCOUNT_USERNAME`. If a release build is made without it, the app cannot tell the test account from a real rep, so the test account could send a real edit.
- A. Block every edit for everyone in that build and show "Editing is not set up in this build"; reading still works
- B. Stop at start with the missing-setting screen, as for the server logins, so the build cannot be used at all
- C. Allow edits (the earlier wording)
- X. Other (please specify)
[Answer]: A. Block every edit for everyone in that build and show "Editing is not set up in this build"; reading still works

## Q2. [Developer] Where should the edit check live?
Why this is asked: the edits come from five places (Edit, Notes, Rater, Competitors, Edit contact with its Delete). A check written in each screen can be missed when a screen is added later.
- A. One edit guard inside the agent directory's `update` (C5), so every edit from any screen passes it; the screens also show the notice, and the U1 gateway keeps its own block in development and test builds
- B. A check in each screen's save step only
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. One edit guard inside the agent directory's `update` (C5), so every edit from any screen passes it; the screens also show the notice, and the U1 gateway keeps its own block in development and test builds

## Q3. [Security] How should the signed-in username be matched with the test account?
Why this is asked: the username is kept as it was typed at sign-in, so spaces or a different case could slip past an exact match. The Texas and Florida servers may use the same or different test account names.
- A. Trim spaces and ignore case; one setting covers both servers
- B. Trim spaces and ignore case; one setting per server (`TX_TEST_ACCOUNT_USERNAME`, `FL_TEST_ACCOUNT_USERNAME`)
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Trim spaces and ignore case; one setting covers both servers

## Consolidated Summary Confirmation
- Missing test account setting: a release build without `TEST_ACCOUNT_USERNAME` blocks every edit for everyone and shows "Editing is not set up in this build"; reading still works (Q1)
- Where the check lives: one edit guard inside the agent directory's `update`, so every edit from any screen passes it; the screens also show the notice, and the U1 gateway keeps its own block in development and test builds (Q2)
- Matching: the signed-in username is trimmed and compared without case with the one test account setting, which covers both servers (Q3)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
