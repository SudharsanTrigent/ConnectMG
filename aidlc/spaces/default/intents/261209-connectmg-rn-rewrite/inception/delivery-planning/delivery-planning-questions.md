# Delivery Planning Questions

A Bolt is one build pass over a piece of the work (one or more Units), ending in something that runs and can be checked.

## Q1. [Delivery lead] What should be built first?

Why this is asked: your team practice says to build a thin end-to-end slice first (the app shell, the theme and sign-in on mock data). That is Unit U1. The order of the other Units is still open, and the dependency graph allows more than one.

- A. U1 first as the thin slice, then value-first: Home (U2), then Call Plan (U4, U5), Summary (U6), Check-in (U7), with Prospects (U3) in parallel whenever a developer is free. Recommended, because it follows the reps' daily path
- B. U1 first, then risk-first: prove the hardest parts early (Call Plan routes U5 and the check-in job U7) before the easier screens
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. U1 first as the thin slice, then value-first

## Q2. [Delivery lead] How big should one Bolt be?

Why this is asked: the 3-week limit makes every approval step count. A smaller Bolt gives earlier checks, a larger one gives fewer stops.

- A. One Unit per Bolt, so 7 Bolts. Recommended, because each Unit already has its own acceptance criteria and an approval checkpoint
- B. Related Units bundled: U1 alone, then U2 with U3, then U4 with U5, then U6 with U7, so 4 Bolts
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. One Unit per Bolt, so 7 Bolts

## Q3. [Delivery lead] Can several Bolts be built at the same time?

Why this is asked: after U1, U2 and U3 do not depend on each other, and after U2, U4 and U6 do not. The two developers could each take one. The construction default builds one Unit at a time, each followed by a check you approve.

- A. One Bolt at a time in the construction run, with each Unit checked and approved before the next. The two developers can still review each other's pull requests. Recommended, because it keeps every approval simple
- B. Allow two Bolts at the same time where the graph permits, each in its own copy of the project
- C. Not yet defined
- X. Other (please specify)

[Answer]: B. Allow two Bolts at the same time where the graph permits, each in its own copy of the project

## Q4. [Delivery lead] What outside things could hold the work up? (select all that apply)

Why this is asked: some items come from people outside the team. For each one chosen, I record who owns it, when it is needed and a fallback.

- A. The server logins and the Google Maps key from the project owner, needed before the first real read call
- B. A named safe test agent for real check-in and check-out, needed before U7 is tried on a real server
- C. The unit of the call plan search radius, from the API owner, needed before U4
- D. The Figma frames I only read by name (Switch District, Logout, Theme Change, Summary sheets, dark mode), needed before U1 and U6
- E. The source of the Goals targets, needed before U2
- F. None of these are outstanding
- X. Other (please specify)

[Answer]: F. None of these are outstanding

## Q5. [Delivery lead] What worries you most about this build?

Why this is asked: the riskiest parts get attention early, and the answer shapes the risk notes.

- A. Fitting the work into 3 weeks
- B. The check-in job running reliably in the background on iPad and Android tablets
- C. Never sending data-changing calls to the real servers by mistake
- D. The map and route optimization
- E. Matching the Figma design in light and dark mode
- X. Other (please specify)

[Answer]: C. Never sending data-changing calls to the real servers by mistake

## Q6. [Delivery lead] Should the open items you named earlier be tracked as outside dependencies?

Why this is asked: in Q4 you said nothing outside the team is outstanding. Earlier in this workflow you said the safe test agent for real check-in is not known yet, and the radius unit, the Goals targets and some Figma frames are also not settled. Those would block U7, U4, U2 and U6.

- A. Yes, list them in the external dependency map as unresolved items, each with the Unit it blocks and a fallback, with the owner marked as not yet named
- B. No, they will be settled while the Units are built, so leave them out of the map
- C. Not yet defined
- X. Other (please specify)

[Answer]: B. No, they will be settled while the Units are built, so leave them out of the map

## Consolidated Summary Confirmation

- Order: U1 first as the thin slice, then value-first: Home (U2), Call Plan (U4, U5), Summary (U6), Check-in (U7), with Prospects (U3) whenever a developer is free (Q1)
- Bolt size: one Unit per Bolt, so 7 Bolts (Q2)
- Parallel work: allow two Bolts at once where the dependency graph permits, each in its own copy of the project. This sets Construction to stage-major with swarm execution; U1 still finishes first (Q3)
- Outside dependencies: none outstanding, so the external dependency map is empty. The open items named earlier (test agent, radius unit, Goals targets, some Figma frames) are not tracked there and are settled while the Units are built (Q4, Q6)
- Biggest worry: never sending data-changing calls to the real servers by mistake, so the write guard gets the earliest and strongest checks (Q5)
- Plan updates from the re-approved Units plan (`unit-of-work-dependency.md`): U4 now depends on U1 only, so B4 starts after B1 and can run alongside B2 and B3; U4's use of U2's Metrics and the shared Home screen files is listed as a risk; finished work merges into `develop`, as the project rules now say

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
