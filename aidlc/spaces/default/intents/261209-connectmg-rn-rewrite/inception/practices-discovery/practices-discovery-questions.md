# Practices Discovery Questions

## Q1. [Release engineer] Which branch should finished work merge into?

Why this is asked: git shows two branches, `main` and `develop`, at the same commit, and no merge history, so the evidence cannot tell which one the team uses.

- A. `main`
- B. `develop`
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. `main`

## Q2. [Release engineer] How should changes be reviewed and merged?

Why this is asked: with 2 developers of mixed React Native experience and a 3-week limit, review costs time but catches mistakes early.

- A. Each change goes through a pull request that the other developer reviews, merged as a single squashed commit
- B. Each change goes through a pull request that the other developer reviews, merged with a normal merge commit
- C. The two developers work together and commit straight to the branch, with no pull requests
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. Each change goes through a pull request that the other developer reviews, merged as a single squashed commit

## Q3. [Developer] Build a thin end-to-end slice first?

Why this is asked: a walking skeleton is a minimal version that runs the whole way through, built first to prove the pieces connect before the real features go in. Here that would be the app shell, the light and dark theme, and the login screen, using mock server data, since no data may be sent to the Texas or Florida servers.

- A. Yes, build a thin slice first and check it before building the other screens
- B. No, build the screens in the value-first order directly
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Yes, build a thin slice first and check it before building the other screens

## Q4. [Quality engineer] In what order should code and tests be written?

Why this is asked: the project uses Jest for tests, and its only test has no checks in it. The order decides how tests are planned.

- A. Write the code for a layer first, then write and run its tests (test-after)
- B. Write the tests for a layer first, then the code that passes them (test-driven)
- C. Write behavior scenarios first, then the code and unit tests (behavior-driven)
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. Write the code for a layer first, then write and run its tests (test-after)

## Q5. [Quality engineer] How much of the code must tests cover?

Why this is asked: by default a feature of this size requires tests to cover at least 80% of lines. With a 3-week limit and about 400-555 hours of estimated work against about 240-270 available, that floor may be hard to keep.

- A. Keep the 80% line coverage floor
- B. Use a lower floor (please give the number)
- C. No percentage floor; tests must cover the business rules, API handling and each screen's main flow
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. Keep the 80% line coverage floor

## Q6. [Quality engineer] How should automated tests avoid calling the real servers?

Why this is asked: you said no data may be sent to the Texas or Florida servers at any cost during development and testing, and the Flutter app has a timer that can send a check-out on its own.

- A. Tests always use mock server responses, and development builds block every call that creates or changes data
- B. Tests always use mock server responses, with no extra guard in development builds
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Tests always use mock server responses, and development builds block every call that creates or changes data

## Q7. [Release engineer] Is any build or release automation wanted now?

Why this is asked: there is no automation today: no pipeline, no fastlane, no environments. Field testing and distribution are planned for later.

- A. None for now; add it when field testing and distribution are planned
- B. A pipeline that runs lint, type check and tests on every change
- C. A pipeline for checks now, and tablet builds for testers later
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. None for now; add it when field testing and distribution are planned

## Q8. [Developer] How strict should code style checks be?

Why this is asked: Prettier and ESLint are already set up in the project. TypeScript strictness is inherited from the template and not confirmed.

- A. Strict TypeScript, plus lint, format and type checks that must pass before a change is merged
- B. Keep the current Prettier and ESLint setup only
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Strict TypeScript, plus lint, format and type checks that must pass before a change is merged

## Consolidated Summary Confirmation

- Branch and review: finished work merges into `main`; each change goes through a pull request reviewed by the other developer, merged as a single squashed commit (Q1, Q2)
- Thin first slice: build a thin end-to-end slice first and check it before the other screens (Q3)
- Tests: write code for a layer first, then its tests (test-after), and keep the 80% line coverage floor (Q4, Q5)
- Server safety: tests always use mock server responses, and development builds block every call that creates or changes data (Q6)
- Deployment: no build or release automation for now; it is added when field testing and distribution are planned (Q7)
- Code style: strict TypeScript, with lint, format and type checks that must pass before a change is merged (Q8)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
