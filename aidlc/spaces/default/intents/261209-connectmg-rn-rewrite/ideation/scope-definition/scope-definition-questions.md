# Scope Definition Questions

## Q1. [Product owner] Which parts of the five screens are must-have for the first release?

Why this is asked: you said the first version covers login, home, call plan, prospects and summary and nothing more. Inside them, some features may be able to follow later if time runs short, and the backlog needs a priority for each.

- A. Everything listed is must-have: call plan (set region, search by list and map, optimize routes) and summary (edit, notes, rater, competitors, edit contact) included
- B. Everything is must-have except route optimization, which could follow later
- C. Everything is must-have except the rater and competitors parts of the summary, which could follow later
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. Everything listed is must-have: call plan (set region, search by list and map, optimize routes) and summary (edit, notes, rater, competitors, edit contact) included

## Q2. [Product owner] In what order should the work be built?

Why this is asked: the order decides what reps can try first and when the riskiest parts, such as the map and route optimization, are proven.

- A. Value-first: follow the reps' daily path (login, home, call plan, prospects, summary)
- B. Risk-first: prove the hardest parts first (map search and route optimization), then the rest
- C. Dependency-first: build login and shared foundations first, then the screens that depend on them
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. Value-first: follow the reps' daily path (login, home, call plan, prospects, summary)

## Q3. [Product owner] Do any of the five areas depend on another?

Why this is asked: dependencies decide which areas can be built in parallel and which must wait.

- A. Everything needs login first, and the call plan results lead into prospects and summary
- B. Everything needs login first, and the other areas are independent of each other
- C. Not sure; check the Flutter code in a later stage and decide then
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. Everything needs login first, and the call plan results lead into prospects and summary

## Q4. [Product owner] Are light and dark mode, and both Texas and Florida servers, all required in the first release?

Why this is asked: the description supports both modes and both servers. If one could follow later, the backlog can reflect that.

- A. All four are required in the first release: light mode, dark mode, Texas and Florida
- B. Dark mode could follow later; Texas and Florida are both required
- C. Florida could follow later; light and dark mode are both required
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. All four are required in the first release: light mode, dark mode, Texas and Florida

## Q5. [Product owner] Which smallest working slice should be shown to reps first?

Why this is asked: the first working slice proves the foundation (sign-in, server selection, one real screen) before the rest is built.

- A. Login and home on both servers
- B. Login, home and call plan
- C. All five screens at once
- D. Not yet defined
- X. Other (please specify)

[Answer]: C. All five screens at once

## Q6. [Product owner] Are there hard deadlines tied to any specific capability?

Why this is asked: a deadline on one capability changes its priority. Earlier you said the overall timeline is not yet defined.

- A. No capability has its own deadline
- B. Yes, some do (please name the capability and date)
- C. Not yet defined
- X. Other (please specify)

[Answer]: X. Other (please specify) - Currently we have decided to complete the workflow and developement within a week of work 45 working hours. Later that planning for testing and distribution (field testing)

## Q7. [Product owner] Five screens, light and dark mode and two servers in at most 3 weeks with 2 developers: how should this be resolved?

Why this is asked: in Q6 you gave a 45-hour limit, and later said the most the team has done is 3 weeks of development with 2 developers (about 240-270 hours). A rough estimate for the full scope is 400-555 hours. Every part of the five screens is must-have (Q1), both modes and both servers are required (Q4), and all five screens come at once (Q5). So the full scope fits only if AI-assisted coding cuts the effort by about 40-50%, or if something gives.

- A. Keep the full scope. Treat the 3 weeks with 2 developers as the limit, and accept the schedule risk
- B. Keep everything must-have and build in the value-first order, but allow the last parts (route optimization, rater and competitors, prospects) to slip into a follow-up if time runs out
- C. Move some features out of the first release now (please say which)
- D. Keep the full scope and use the Minimal test strategy (fewest tests) to save time, with the same slip allowance as option B
- E. Not yet defined
- X. Other (please specify)

[Answer]: A. Keep the full scope. Treat the 3 weeks with 2 developers as the limit, and accept the schedule risk

## Consolidated Summary Confirmation

- Must-have: every listed part of the five screens, including route optimization, rater, competitors and edit contact (Q1)
- Build order: value-first, following the reps' daily path (login, home, call plan, prospects, summary) (Q2)
- Dependencies: everything needs login first, and call plan results lead into prospects and summary (Q3)
- First release: light mode, dark mode, Texas and Florida are all required (Q4)
- First working slice shown to reps: all five screens at once (Q5)
- Deadlines: an earlier figure of one week and 45 working hours for the workflow and development, with testing and field distribution planned later (Q6); this was then replaced by the limit in Q7
- Limit: at most 3 weeks of development with 2 developers; the full scope is kept and the schedule risk is accepted, against a rough estimate of 400-555 hours versus about 240-270 available (Q7)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
