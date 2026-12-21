# Bolt Plan: ConnectMG

A Bolt is one build pass over a piece of the work (here, one Unit of Work), ending in something that runs and can be checked. A walking skeleton is the smallest version that runs the whole way through, built first to prove the pieces connect. Upstream inputs: `requirements.md`, `stories.md`, `mockups.md`, `components.md`, `unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `contract-summary.md`, `team-practices.md`. Answers Q1 to Q6 are in `delivery-planning-questions.md`.

## Sequence

Order is value-first after the walking skeleton (Q1). One Unit per Bolt, so 7 Bolts (Q2). Where the dependency graph allows it, two Bolts are built at the same time, each in its own copy of the project (Q3). The order respects the edges in `unit-of-work-dependency.md`.

| Bolt | Unit | Starts after | Can run alongside | Walking skeleton |
|------|------|--------------|-------------------|------------------|
| B1 | U1 u1-app-skeleton | none | none | Yes |
| B2 | U2 u2-home-and-agents | B1 | B3, B4 | No |
| B3 | U3 u3-prospects | B1 | B2, B4, B6 | No |
| B4 | U4 u4-callplan-search-and-schedule | B1 | B2, B3, B6 | No |
| B5 | U5 u5-callplan-routes-and-plans | B4 | B6, B7 | No |
| B6 | U6 u6-summary | B2 | B3, B4, B5 | No |
| B7 | U7 u7-checkin | B6 and, per C7 in `contract-summary.md`, B4 | B5 | No |

B4 starts after B1 because `unit-of-work-dependency.md` now has U4 depending on U1 only. B4 is already built; it still uses U2's Metrics code and shares the Home screen files with B2, as it stands in the project (see `risk-and-sequencing-rationale.md`).

B7 also needs B4 for today's call plan lookup, an edge that `unit-of-work-dependency.md` does not list. This plan treats B7 as starting after B4 as well as B6, which is the safe order and costs nothing here since B4 precedes B6 in value order. Deviation from topological order: none.

## Bolt Definitions

### B1 Walking skeleton (U1)
- **Units**: U1.
- **Walking skeleton**: yes. It proves the app shell, navigation, theme, write guard with mock answers, and sign-in all connect, on mock server data.
- **Definition of Done**: the app starts on an Android tablet and an iPad, a rep signs in against mock data and reaches a placeholder Home, can switch theme (light, dark, follow system) and server (TX, FL), and signs out; write calls other than check-in and check-out are blocked in a development build; the 14 stories of U1 meet their acceptance criteria that U1 can verify alone; tests pass with at least 80% line coverage and the verification command passes.
- **Confidence hypothesis**: "The shell, theme and write guard work together, so every later Unit can build on them without reworking the base."
- **Expected demo**: sign in, switch theme and server, sign out, and show a blocked write answered by a mock.

### B2 Home and agents (U2)
- **Definition of Done**: Home shows the hero, Performance Metrics, Goals, nearby and recently viewed agents from mock responses, using U1's agent search, record and per-server cache; the 3 stories of U2 pass (US3.1, US3.2, US3.3); U4's View Call Plan button and Goals visits overlay on Home still work, and U4's tests stay green.
- **Confidence hypothesis**: "The Metrics contract and the Home screen hold, so Summary can build on Metrics and U4's Home changes keep working."
- **Expected demo**: Home with metrics and agent lists, then a server switch that clears the lists.

### B3 Prospects (U3)
- **Definition of Done**: import `.xlsx` and `.csv`, validation of required headers, several files, search, sort, paging, the row detail sheet, and the three stories US5.1 to US5.3 pass; no server call is made.
- **Confidence hypothesis**: "Local file import works on both tablet platforms."
- **Expected demo**: import a sample file, search, sort, open a row.

### B4 Call plan search and schedule (U4)
- **Definition of Done**: week picker, Set Region, filters, search results in list and map views, and the one-day-per-week scheduler work; stories US4.1 to US4.5 pass.
- **Confidence hypothesis**: "The Google place and map pieces work on both platforms and the scheduler rules hold."
- **Expected demo**: set a region, search, add agents to weekdays.

### B5 Call plan routes and plans (U5)
- **Definition of Done**: Optimize Routes, Create Call Plan (blocked and mocked in development), Edit and Work views; stories US4.6 to US4.8 pass.
- **Confidence hypothesis**: "Route optimization and the call plan write path match the Flutter behavior."
- **Expected demo**: optimize a day's route, create a plan against a mock.

### B6 Summary (U6)
- **Definition of Done**: Summary agent card, metrics, codes and license cards, and the edit sheets (info, notes, rater, competitors, contacts) all build their requests exactly as Flutter does and are blocked and mocked in development; stories US6.1 to US6.6 pass.
- **Confidence hypothesis**: "Every edit request matches the Flutter request exactly, so the field test can send them safely."
- **Expected demo**: open an agent and show each sheet's request on the mock.

### B7 Check-in (U7)
- **Definition of Done**: Check In switch with confirmation dialogs, check-in and check-out calls, the 247-second job, the 4-miss automatic check-out and the permission messages; stories US7.1 to US7.5 pass with a fake clock and mock responses.
- **Confidence hypothesis**: "The recurring job and automatic check-out behave as Flutter's on both platforms, within platform limits."
- **Expected demo**: check in on a mock, step the clock, show the automatic check-out after 4 misses.

## Construction Settings

- New workflows start with checkpoints enabled and unit-major iteration with serial execution. The choice in Q3 to run two Bolts at the same time needs stage-major iteration and swarm execution. These are set with the engine's setters once this plan is approved. B1 still finishes fully first because of the walking skeleton.

## Assumptions & Open Questions

- The U7 to U4 edge is treated as present for ordering. [assumption]
- Hour estimates per Bolt are not set here; the full scope is still about 400-555 hours against about 240-270 available. [assumption]
