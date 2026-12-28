# Infrastructure Design Questions: u6-summary

This Unit adds no server, no build kind and no new library. The U1 to U5 choices hold and are not asked again: the build kinds and `.env` files, the `check` and `check:credentials` scripts, speed measurements recorded in the Build and Test results, no new monitoring service, and the hand check on one Android tablet emulator before the checkpoint. What U6 adds is one optional build setting, `TEST_ACCOUNT_USERNAME`, that the edit guard reads (NFR Design Q1, Q3).

## Q1. [Developer] Where does the `TEST_ACCOUNT_USERNAME` value come from in each build?
Why this is asked: the edit guard compares the signed-in username with this value and refuses every edit for the test account. In a release build a missing value blocks all edits ("Editing is not set up in this build"), so the release build must always get it. The value is a username, not a password, but it still must not be hard-coded.
- A. Read it from the `.env` file of each build kind like the other settings. `.env.example` lists it with an empty value and a comment. The release `.env` is filled in by the project owner. `npm run check:credentials` keeps scanning for passwords and keys only
- B. Hard-code the username in `src/config/config.ts`
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Read it from the `.env` file of each build kind like the other settings (the person's note: at release build time the value is taken from `.env.development`)

## Q2. [Developer] How is it confirmed before release that edits work for real users and are refused for the test account?
Why this is asked: no edit is ever sent in development or testing (project rule), so the release path cannot be run against a real server. The check has to be done another way.
- A. Automated tests against fake servers only: one test for a release build with a real user (edit goes to the fake gateway), one with the test account (refused), one with the setting missing (refused). The release checklist lists the setting and a note that a product owner runs one edit on a real account in the first release build
- B. Automated tests only, no release checklist entry
- C. Not yet defined
- X. Other (please specify)
[Answer]: B. Automated tests only, no release checklist entry

## Consolidated Summary Confirmation
- Looks correct
- Request changes

[Answer]: Looks correct
