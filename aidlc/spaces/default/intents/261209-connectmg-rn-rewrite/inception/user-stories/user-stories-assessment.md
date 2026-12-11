# User Stories Assessment: ConnectMG

Upstream input: `requirements.md` (Requirements Analysis), `business-overview.md`, `component-inventory.md`, `team-practices.md`.

## Decision

**Execute.** User stories are written for this project.

## Rationale

- The work is user-facing: five screens (login, home, call plan, prospects, summary) used on tablets by field reps. Source: `requirements.md`.
- The business logic is complex: server selection, a 247-second location job with an automatic check-out, route optimization, and strict rules about which calls may reach the real servers. Source: `requirements.md` FR4, FR7, FR8.
- Each screen is a separate vertical slice that can be built and checked on its own, which suits 2 developers and 3 weeks. Source: `team-practices.md`.

## Factors Considered

| Factor | Finding |
|--------|---------|
| Project type | Migration (rewrite of an existing Flutter app) with a new UI |
| User-facing scope | Five screens in light and dark mode on Android tablets and iPads |
| Personas | One: the marketing rep (answer Q1) |
| Complexity signals | Background job, maps, route optimization, write-call guard |
| Cross-team work | None named |

## Where Stories Add the Most Value

- The server write safety rules (US1.5) and the check-in and automatic check-out flow (US7.1 to US7.5), where a wrong behavior touches live data.
- The call plan flow (US4.1 to US4.8), the largest area at about 110-150 estimated hours.

## Approach

Stories are grouped by screen and workflow, sized at 1 to 3 days, ranked all Must Have, with Given, When, Then acceptance criteria (answers Q2, Q3, Q4 in `user-stories-questions.md`).

## Assumptions & Open Questions

- The 1 to 3 day sizing assumes the Flutter logic is ported as read. Whether the full set fits the 3-week limit is not confirmed. [assumption]
