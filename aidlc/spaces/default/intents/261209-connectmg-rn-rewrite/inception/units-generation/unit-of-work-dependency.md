# Unit Dependencies: ConnectMG

Upstream inputs: `components.md`, `decisions.md`, `requirements.md`, `stories.md`. This file describes what can depend on what. It does not choose a build order or a critical path; Delivery Planning does that.

## Dependency Graph

- U2 depends on U1 (the app shell, theme, write guard, session, agent search and Location).
- U3 depends on U1 (the app shell and theme).
- U4 depends on U1 (the app shell, session, write guard, agent types and search, Location, the services wiring and the server check) (Q4, Q5).
- U5 depends on U4 (the scheduler state).
- U6 depends on U2 (the Metrics component that the Summary tab's agent metrics build on, and the recently viewed store the Summary agent card updates).
- U7 depends on U6 (the Summary screen that hosts the Check In switch).

```mermaid
flowchart TD
  u1-app-skeleton
  u2-home-and-agents --> u1-app-skeleton
  u3-prospects --> u1-app-skeleton
  u4-callplan-search-and-schedule --> u1-app-skeleton
  u5-callplan-routes-and-plans --> u4-callplan-search-and-schedule
  u6-summary --> u2-home-and-agents
  u7-checkin --> u6-summary
```
<!-- Text fallback: u2, u3 and u4 depend on u1. u6 depends on u2. u5 depends on u4. u7 depends on u6. -->

## Edge Block

```yaml
units:
  - name: u1-app-skeleton
    kind: ui
    depends_on: []
  - name: u2-home-and-agents
    kind: ui
    depends_on: [u1-app-skeleton]
  - name: u3-prospects
    kind: ui
    depends_on: [u1-app-skeleton]
  - name: u4-callplan-search-and-schedule
    kind: ui
    depends_on: [u1-app-skeleton]
  - name: u5-callplan-routes-and-plans
    kind: ui
    depends_on: [u4-callplan-search-and-schedule]
  - name: u6-summary
    kind: ui
    depends_on: [u2-home-and-agents]
  - name: u7-checkin
    kind: ui
    depends_on: [u6-summary]
```

## Integration Points

| From | To | What crosses |
|------|----|--------------|
| U2, U3, U4, U5, U6, U7 | U1 | Selected server and signed-in user (Session), every server call through WriteGuard, theme tokens |
| U2, U4, U6, U7 | U1 | Agent types, agent search, agent record, per-server cache, device position, services wiring, server check |
| U6 | U2 | Metrics component and the recently viewed store |
| U2 | U4 | U4's View Call Plan button and Goals visits overlay on the Home screen, which U2 builds on as they stand |
| U5 | U4 | Scheduler state per user and week |
| U7 | U6 | The Summary screen that hosts the Check In switch |

The U2 and U4 row is shared screen files, not a dependency edge: U4 adds two Home screen changes, and U2 keeps them when it builds the rest of Home.

## Parallel Development Opportunities

Units with no edge between them can be built at the same time, each in its own copy of the project:
- After U1: U2, U3 and U4.
- After U4: U5 (and U2 or U3 if still open).
- After U2: U6, then U7.

## Assumptions & Open Questions

- Each Unit's tests must pass with its own code, the Units it depends on, and the project as it stands, using mock server responses. [assumption]
- U2 and U4 both touch `HomeScreen.tsx` and `GoalsCard.tsx`. A later change to those files by U2 keeps U4's View Call Plan button and Goals visits overlay working. [assumption]
