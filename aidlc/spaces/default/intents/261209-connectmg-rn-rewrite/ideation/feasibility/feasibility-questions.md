# Feasibility Questions

## Q1. [Developer] Which systems must the app connect to besides the DASH backend?

Why this is asked: the description says the backend is unchanged and runs on Texas and Florida servers. Any other service (for example maps for the call plan) adds integration risk.

- A. Only the existing DASH backend (Texas and Florida servers)
- B. The DASH backend plus a map or routing service (please name it)
- C. The DASH backend plus other third-party services (please name them)
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. Only the existing DASH backend (Texas and Florida servers)

## Q2. [Developer] What is the team's experience with React Native and TypeScript?

Why this is asked: this decides how much risk and learning time the rewrite carries.

- A. The team is experienced in React Native and TypeScript
- B. The team knows Flutter well but is new to React Native
- C. A mix: some are experienced, some are new
- D. Not yet defined
- X. Other (please specify)

[Answer]: C. A mix: some are experienced, some are new

## Q3. [Compliance] Does the app handle data that a regulation or company policy protects?

Why this is asked: reps work with prospect and contact details, and the description says passwords and API keys must never be stored in code or documents. We need to know whether any regulation adds constraints.

- A. It handles prospect and contact details, and company policy applies but no specific regulation is named
- B. A specific regulation applies (please name it)
- C. No protected data beyond reps' login credentials
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. It handles prospect and contact details, and company policy applies but no specific regulation is named

## Q4. [Product owner] What are the timeline and budget constraints?

Why this is asked: a fixed date changes how much of the plan can be done and how it should be ordered.

- A. There is a fixed deadline (please give the date)
- B. There is a target date, but it can move
- C. There is no deadline
- D. Not yet defined
- X. Other (please specify)

[Answer]: D. Not yet defined

## Q5. [Operations] How will the app reach reps' tablets?

Why this is asked: the distribution route decides signing, review and release constraints for Android and iPad builds.

- A. Through company device management (MDM) or private distribution
- B. Through the public Apple App Store and Google Play
- C. Through test channels such as TestFlight and Google Play internal testing
- D. Not yet defined
- X. Other (please specify)

[Answer]: D. Not yet defined

## Q6. [Developer] Can developers reach the Texas and Florida servers safely for testing?

Why this is asked: the backend is unchanged, so the rewrite depends on a test environment and test accounts. Without them, login and call plan cannot be checked.

- A. Yes. Non-production servers and test accounts exist for both Texas and Florida
- B. Only production servers exist, so tests would run against live data
- C. Access exists for one server only (please say which)
- D. Not yet defined
- X. Other (please specify)

[Answer]: X. Other (please specify) - As a developer, we are using some test hard coded locations (Lat and Long) for the development purposes. Since, the API also accepts the radius values. As a Marketing Account, we have both Texas and Florida access.

## Q7. [Developer] Which tablet models and operating system versions must be supported?

Why this is asked: the description names Android tablets and iPads. A minimum OS version limits which libraries we can use.

- A. The two latest major versions of Android and iPadOS
- B. Specific minimum versions and models (please list them)
- C. Whatever the React Native version in this project supports
- D. Not yet defined
- X. Other (please specify)

[Answer]: C. Whatever the React Native version in this project supports

## Q8. [Developer] Does the marketing account you test with work against live production data?

Why this is asked: in Q6 you said the team tests with hard-coded test locations (latitude and longitude, plus a radius) and a marketing account with Texas and Florida access. If that account reads and writes live prospect data, edits made during development or testing would change real records.

- A. The account is on a non-production (test) server, so edits do not affect real records
- B. The account is on production, but edits are limited to test records the team created
- C. The account is on production, and edits during testing would change real prospect records
- D. Not yet known
- X. Other (please specify)

[Answer]: C. The account is on production, and edits during testing would change real prospect records

## Consolidated Summary Confirmation

- Integrations: only the existing DASH backend (Texas and Florida servers) (Q1)
- Team skills: a mix of people experienced and new to React Native and TypeScript (Q2)
- Data and compliance: prospect and contact details are handled, company policy applies, no specific regulation is named (Q3)
- Timeline and budget: not yet defined (Q4)
- Distribution to tablets: not yet defined (Q5)
- Test access: developers use hard-coded test locations (latitude, longitude and a radius the API accepts), and a marketing account has both Texas and Florida access (Q6)
- That account is on production, so edits during testing would change real prospect records (Q8)
- Devices: whatever the React Native version in this project supports (Q7)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
