# Unit and Story Map: ConnectMG

Upstream inputs: `components.md`, `decisions.md`, `requirements.md`, `stories.md`, `mockups.md`, `interaction-spec.md`.

## Story to Unit Map

| Story | Unit | Directory |
|-------|------|-----------|
| US1.1 | U1 | u1-app-skeleton |
| US1.2 | U1 | u1-app-skeleton |
| US1.3 | U1 | u1-app-skeleton |
| US1.4 | U1 | u1-app-skeleton |
| US1.5 | U1 | u1-app-skeleton |
| US1.6 | U1 | u1-app-skeleton |
| US1.7 | U1 | u1-app-skeleton |
| US2.1 | U1 | u1-app-skeleton |
| US2.2 | U1 | u1-app-skeleton |
| US2.3 | U1 | u1-app-skeleton |
| US2.4 | U1 | u1-app-skeleton |
| US2.5 | U1 | u1-app-skeleton |
| US3.1 | U2 | u2-home-and-agents |
| US3.2 | U2 | u2-home-and-agents |
| US3.3 | U2 | u2-home-and-agents |
| US3.4 | U1 | u1-app-skeleton |
| US3.5 | U1 | u1-app-skeleton |
| US4.1 | U4 | u4-callplan-search-and-schedule |
| US4.2 | U4 | u4-callplan-search-and-schedule |
| US4.3 | U4 | u4-callplan-search-and-schedule |
| US4.4 | U4 | u4-callplan-search-and-schedule |
| US4.5 | U4 | u4-callplan-search-and-schedule |
| US4.6 | U5 | u5-callplan-routes-and-plans |
| US4.7 | U5 | u5-callplan-routes-and-plans |
| US4.8 | U5 | u5-callplan-routes-and-plans |
| US5.1 | U3 | u3-prospects |
| US5.2 | U3 | u3-prospects |
| US5.3 | U3 | u3-prospects |
| US6.1 | U6 | u6-summary |
| US6.2 | U6 | u6-summary |
| US6.3 | U6 | u6-summary |
| US6.4 | U6 | u6-summary |
| US6.5 | U6 | u6-summary |
| US6.6 | U6 | u6-summary |
| US7.1 | U7 | u7-checkin |
| US7.2 | U7 | u7-checkin |
| US7.3 | U7 | u7-checkin |
| US7.4 | U7 | u7-checkin |
| US7.5 | U7 | u7-checkin |

Cross-cutting: US1.3 (Figma match) is built into every screen Unit's own work; its tokens and the design checks start in U1. The row names U1 because it owns the tokens and the checking approach.

## Screens, Controls and Commands From the Mockups

Each screen, control and command in `mockups.md` and `interaction-spec.md` belongs to the Unit named in `unit-of-work.md`:

| Screen, control or command | Unit |
|----------------------------|------|
| Login, Logout, Switch District, Theme Change, header buttons (search shell, theme, server, profile), bottom tabs | U1 |
| Home hero, Performance Metrics, Goals rings, nearby and recent agents, header search behavior | U2 |
| Prospects table, file picker, Browse Files, Delete, Columns, row detail sheet | U3 |
| Call Plan home, Set Region, Search Results (list and map), add, remove, reorder, the View Call Plan button and the Goals visits overlay on Home | U4 |
| Optimize Routes, Create Call Plan, Edit and Work views | U5 |
| Summary agent card, refresh, Edit, Notes, Rater, Competitors, Edit contact, Performance Metrics, Codes, E and O or License | U6 |
| Check In switch, confirmation dialogs, automatic check-out notice | U7 |

## Implementation Order Within Each Unit

- U1: tokens and Theme, WriteGuard with mock fixtures, Session and secure storage, shell and tabs, Login and Logout, server switch, then the shared foundation: Location, Agents read side (search, record, cache), the services wiring and the server check.
- U2: Metrics, the recently viewed store, Home screen and its agent lists, the header search.
- U3: file import and validation, storage, table, detail sheet.
- U4: Call Plan home, Set Region, Search Results, scheduler.
- U5: routes, Create Call Plan, Edit, Work.
- U6: Summary read, then each edit sheet (info, Notes, Rater, Competitors, Edit contact).
- U7: CheckIn state and calls, the Check In switch, the 247-second job, the automatic check-out, permission messages.

## Coverage Verification

- All 39 stories (US1.1 to US7.5) are assigned to one Unit each.
- Every Unit has rows: U1 has 14, U2 has 3, U3 has 3, U4 has 5, U5 has 3, U6 has 6, U7 has 5.
- Every screen and control in the mockups is named in a Unit's responsibilities.

## Assumptions & Open Questions

- The header search and the Goals targets are named in U2 but their behavior and data source are not defined. [assumption]
- The Story to Unit Map is unchanged by Q4 and Q5: moving the shared foundation into U1 changes which Unit owns those files, not which Unit builds each story. [assumption]
