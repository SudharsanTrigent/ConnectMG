# NFR Requirements Questions: u6-summary

This Unit is the Summary tab: one agent record read, one agent production read, the Notes screen and the edit dialogs. The edits change real agent data, so in development and test builds no edit call leaves the app (Functional Design Q1 and Q8). The U1 rules (30 second call timeout, credentials in the keychain only, no credential in a log) and the U2 Home targets are not asked again. Only what Functional Design left open is asked below.

Write your choice after each `[Answer]:` (a letter, or your own words after X).

## Q1. [Product owner] How quickly should Summary show the agent?
Why this is asked: Summary makes two reads at once, the agent record and the agent's production figures. Home uses 5 seconds per block on a good connection. The record is cached per server, so opening the same agent again needs no call.
- A. Each block (agent record, production) shows its result, or its error with Retry, within 5 seconds on a good connection, the same as Home; a cached agent shows at once
- B. 3 seconds per block on a good connection
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Each block (agent record, production) shows its result, or its error with Retry, within 5 seconds on a good connection, the same as Home; a cached agent shows at once

## Q2. [Security] Should a release build also stop edits when the test account is signed in?
Why this is asked: you asked that edits are never called during testing, and that a real rep can edit. Development and test builds already send no edit. A release build installed for field testing with the shared test account could still send a real edit.
- A. Yes. In any build, when the signed-in user is the test account (its username comes from the build settings, never from code), the edit dialogs send nothing and show the development notice. Real reps on a release build can edit
- B. No. Release builds always allow edits; testers are told not to edit on a release build
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Yes. In any build, when the signed-in user is the test account (its username comes from the build settings, never from code), the edit dialogs send nothing and show the development notice. Real reps on a release build can edit

## Q3. [Developer] How should a long list of previous notes be shown?
Why this is asked: the Figma Notes frame shows "Previous Notes (344)". An agent can have hundreds of notes, and drawing them all at once is slow on a tablet.
- A. Show every note in a scrolling list that draws only the rows on screen, newest first, with the full count in the title
- B. Show the newest 50 with a "Show more" button that adds 50 at a time
- C. Not yet defined
- X. Other (please specify)
[Answer]: B. Show the newest 50 with a "Show more" button that adds 50 at a time

## Consolidated Summary Confirmation
- Summary speed: each block (agent record, production) shows its result, or its error with Retry, within 5 seconds on a good connection; a cached agent shows at once (Q1)
- Test account: in any build, when the signed-in user is the test account named in the build settings, the edit dialogs send nothing and show the development notice; real reps on a release build can edit (Q2)
- Previous notes: the newest 50 are shown, with a "Show more" button that adds 50 at a time (Q3)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
