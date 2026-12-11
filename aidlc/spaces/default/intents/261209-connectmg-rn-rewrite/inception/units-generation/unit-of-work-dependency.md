# Unit Dependencies: ConnectMG

Upstream inputs: `components.md`, `decisions.md`, `requirements.md`, `stories.md`. This file describes what can depend on what. It does not choose a build order or a critical path; Delivery Planning does that.

## Dependency Graph

- U2 depends on U1 (the app shell, theme, write guard and session).
- U3 depends on U1 (the app shell and theme).
- U4 depends on U2 (agent search and location).
- U5 depends on U4 (the scheduler state).
- U6 depends on U2 (the agent record).
- U7 depends on U6 (the Summary screen that hosts the Check In switch).

```mermaid
flowchart TD
  u1-app-skeleton
  u2-home-and-agents --> u1-app-skeleton
  u3-prospects --> u1-app-skeleton
  u4-callplan-search-and-schedule --> u2-home-and-agents
  u5-callplan-routes-and-plans --> u4-callplan-search-and-schedule
  u6-summary --> u2-home-and-agents
  u7-checkin --> u6-summary
```
<!-- Text fallback: u2 and u3 depend on u1. u4 and u6 depend on u2. u5 depends on u4. u7 depends on u6. -->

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
    depends_on: [u2-home-and-agents]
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
| U2, U4, U5, U6, U7 | U1 | Selected server and signed-in user (Session), every server call through WriteGuard, theme tokens |
| U4, U6, U7 | U2 | Agent search, agent record, per-server cache, device position |
| U5 | U4 | Scheduler state per user and week |
| U7 | U6 | The Summary screen that hosts the Check In switch |

## Parallel Development Opportunities

Units with no edge between them can be built at the same time, each in its own copy of the project:
- After U1: U2 and U3.
- After U2: U4 and U6 (and U3 if still open).
- U5 and U7 each wait for their one dependency (U4 and U6).

## Assumptions & Open Questions

- Each Unit's tests must pass with its own code, the Units it depends on, and the project as it stands, using mock server responses. [assumption]
