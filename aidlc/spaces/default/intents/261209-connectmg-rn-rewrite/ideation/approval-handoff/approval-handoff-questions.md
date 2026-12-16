# Approval & Handoff Questions

## Q1. [Product owner] Do all stakeholders agree on the intent and the scope?

Why this is asked: this is the go-ahead for leaving Ideation. The intent is a DASH rewrite in React Native for reps on tablets, and the scope is login, home, call plan, prospects and summary in light and dark mode on both servers, within at most 3 weeks with 2 developers.

- A. Yes, the product owner and the team agree on the intent and the scope as written
- B. Mostly, but some points are still open (please say which)
- C. No, the scope needs to change before we go on
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. Yes, the product owner and the team agree on the intent and the scope as written

## Q2. [Product owner] How should the risk of testing on a production account be handled?

Why this is asked: the feasibility review found that the marketing test account is on production, so edits during testing would change real prospect records.

- A. Test with write actions switched off, or only on records the team created for testing
- B. Ask for a non-production environment and test accounts before any write testing
- C. Accept the risk and test normally, with care
- D. Not yet defined
- X. Other (please specify)

[Answer]: X. Other (please specify) - We have very limited access to the live data. So, no need of creating any call plans with the test account or test login. Need aware of calling APIs without sending any data to FL and Tx Servers at anycost

## Q3. [Product owner] Is there a commitment of people and time?

Why this is asked: the plan depends on 2 developers for up to 3 weeks (about 240-270 hours), and the rough estimate for the full scope is 400-555 hours.

- A. Yes, 2 developers are committed for up to 3 weeks
- B. Partly: the 2 developers are available, but the time may be shared with other work
- C. Not yet confirmed
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. Yes, 2 developers are committed for up to 3 weeks

## Q4. [Design] Does the approved Figma v2.0 design reflect the shared vision?

Why this is asked: rough mockups were skipped because the Figma design already covers every screen in light and dark mode. This confirms that design is the one to build.

- A. Yes, the Figma v2.0 design is final and is the design to build
- B. Mostly final, but some screens may still change (please say which)
- C. No, significant design changes are expected
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. Yes, the Figma v2.0 design is final and is the design to build

## Q5. [Product owner] What is the go or no-go decision?

Why this is asked: this decides whether the work moves from Ideation into Inception (requirements, stories, design and units).

- A. Go: proceed to Inception with the scope as written
- B. Go, with conditions (please say which)
- C. No-go: stop or rework Ideation first
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. Go: proceed to Inception with the scope as written

## Q6. [Developer] Which calls to the Texas and Florida servers are allowed during development and testing?

Why this is asked: in Q2 you said the team has very limited access to live data, that no call plans should be created with the test account, and that no data may be sent to the Texas or Florida servers at any cost. Login and searching also send something (credentials, a location and radius), so we need the exact line.

- A. No call at all to the real servers during development and testing: everything runs against mock data and recorded responses
- B. Reading calls are allowed (for example login, search and list data), but never calls that create, update or delete anything
- C. Login and reading calls are allowed with the test account, but calls that create or change call plans, notes, contacts or prospects are never made
- D. Not yet defined
- X. Other (please specify)

[Answer]: C. Login and reading calls are allowed with the test account, but calls that create or change call plans, notes, contacts or prospects are never made

## Consolidated Summary Confirmation

- Agreement: the product owner and the team agree on the intent and the scope as written (Q1)
- Production-data risk: live data access is very limited, no call plans are created with the test account, and no data may be sent to the Texas or Florida servers at any cost (Q2)
- Allowed calls: login and reading calls are allowed with the test account, but calls that create or change call plans, notes, contacts or prospects are never made (Q6)
- Commitment: 2 developers are committed for up to 3 weeks (Q3)
- Design: the Figma v2.0 design is final and is the design to build (Q4)
- Decision: go, proceed to Inception with the scope as written (Q5)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
