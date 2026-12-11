# Architecture Decisions: ConnectMG

Upstream inputs: `requirements.md`, `stories.md`, `architecture.md`, `component-inventory.md`, `team-practices.md`. Components are in `components.md`.

## ADR-001: Divide the code by feature inside the existing layers

- **Context**: The project has the layers config, core, data, domain and presentation, and a rule says to keep them. Flutter puts a feature's logic in very large view models (Summary is 3,686 lines). Two developers work for at most 3 weeks.
- **Decision**: Use feature building blocks inside the layers: Session, Theme, Location, WriteGuard, Agents, CallPlan, CheckIn, Prospects and Metrics (answer Q1).
- **Consequences**: Each feature has its own data and can be built and tested on its own, so the two developers can work in parallel. Shared data (the agent record) has one owner. Negative: more files and interfaces than one block per screen, and the hours estimate is not reduced.
- **Alternatives Rejected**: One building block per screen. It splits shared data across screens and repeats server logic, and it would recreate the large view models.

## ADR-002: Every server call passes through one Write Guard

- **Context**: Almost every server call is a form POST, so a read cannot be told from a write by the HTTP method. The project rules allow only check-in, check-out and the automatic check-out to reach the real servers in development and testing.
- **Decision**: One separate WriteGuard building block classifies each call by its action or table value, blocks other writes in development and test builds with a mock answer, and applies timeouts (answer Q2).
- **Consequences**: One place to enforce and to test the safety rule, and no feature can bypass it by mistake. Negative: every call must go through it, and the allowed list must be kept current as features are added.
- **Alternatives Rejected**: Checks inside each repository. The rule would be spread over many places and could be missed in a new call.

## ADR-003: A separate Check-in building block owns the job and the automatic check-out

- **Context**: In Flutter the Summary view model holds the checked-in state and the 247-second job, and the location service calls back into it. The automatic check-out sends a write call and must be testable and switchable.
- **Decision**: A CheckIn building block owns the checked-in state, the recurring job, the 4-miss rule and the automatic check-out. Summary only reads its state and asks it to check in or out (answer Q3).
- **Consequences**: The job and the automatic check-out can be tested with a fake clock and mock responses, and can be switched off in one place. Negative: the background job depends on platform limits (Android notification, iOS may run it less often), which this block must handle.
- **Alternatives Rejected**: The Agents block owning the state, as the Summary screen does in Flutter. It repeats the coupling that makes the automatic check-out hard to test.

## ADR-004: One in-memory agent cache per server

- **Context**: The agent record is read by Summary, check-in and the nearby lists. Flutter keeps it in memory per agent and server and drops it on a server switch or after an edit.
- **Decision**: The Agents block keeps one in-memory cache per server, cleared on a server switch and refreshed after each edit (answer Q4).
- **Consequences**: Fewer server calls and a faster Summary. Negative: stale data is possible until the next refresh, so the Summary has a refresh button.
- **Alternatives Rejected**: No cache. Every screen would read the agent record again, which adds calls and load time on a weak connection.

## ADR-005: Location is a shared building block

- **Context**: Agents (nearby list), CallPlan (search centre) and CheckIn (the job) all need the tablet's position and permission state. The background permission rules differ between Android and iOS.
- **Decision**: A Location building block owns the position and permission state, and the other blocks call it. It has no dependency on any other component. This was my design choice, not a question put to the person.
- **Consequences**: One place for permission wording and platform differences, and a simple fake for tests. Negative: one more block to build.
- **Alternatives Rejected**: Each block reading the device position itself. Permission handling would be repeated three times.

## ADR-006: The Write Guard does not depend on Session

- **Context**: Session sends the login call through the guard, and the guard needs the selected server. If the guard asked Session for it, the two would depend on each other.
- **Decision**: Callers pass the selected server and its logins to the guard with each call, so the guard depends on no other component and the dependency graph stays acyclic.
- **Consequences**: No dependency cycle between Session and WriteGuard. Negative: each caller must pass the server, so the call helpers must be kept small and shared.
- **Alternatives Rejected**: A deliberate cycle between Session and WriteGuard. It would make both harder to test on their own.

## Assumptions & Open Questions

- ADR-005 and ADR-006 are my design choices, listed here for the person to accept or change at the gate. [assumption]
- The Goals targets, header search and profile button have no component owner yet. [assumption]
