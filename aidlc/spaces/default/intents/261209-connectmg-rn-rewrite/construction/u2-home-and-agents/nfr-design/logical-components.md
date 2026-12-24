# Logical Components: u2-home-and-agents (U2)
Inputs: the NFR designs in this folder (`performance-design.md`, `security-design.md`), `tech-stack-decisions.md`, `performance-requirements.md` and `security-requirements.md` from NFR Requirements, the functional-spec (`functional-spec.md`) and `contract-summary.md`. This is a UI Unit in one installed app: the components below are code modules, not servers. Their layer follows the `src/` layout (config, core, data, domain, presentation). U1 components (Gateway, SecureStore, LocalStore, Session, Theme, Logger, `useRemoteData`) are reused as they are, except the one gateway change noted below.
## Component Inventory
| Component | Layer | Responsibility | NFR patterns applied |
|-----------|-------|----------------|----------------------|
| Location provider (C4) | domain | Foreground permission, fresh position read with Android fallback, in-memory position, `clear()` when it hears `signedOut` | NFR1.1, NFR1.3, NFR1.4, NFR7.1 |
| Location source | data | The only caller of the location library and the permission API | NFR1.1, NFR1.3 |
| Agents (C5) | domain | Nearby, check-out range, search by name or number, record with per-server cache, recently viewed lists | NFR1.5, NFR1.8, NFR1.9, NFR1.10, NFR7.3 |
| Agents data source | data | Builds the R5, R6 and R7 forms (the only builder of the `location` value), maps answers to `AgentSummary` and `AgentRecord` | NFR1.2, NFR1.5, NFR1.7 |
| Recent store | data | Reads and writes the two recently viewed lists in AsyncStorage | NFR1.9, NFR6.1 |
| Metrics (C6) | domain | Reports call, two visit stats calls, goals from fixed targets | NFR1.5, NFR2.3, NFR7.1 |
| Metrics data source | data | Builds the R4 and R8 forms and maps answers to `RepStats` and visit counts | NFR1.5 |
| Stats formatters | domain | Pure functions: K, M, B display, percent change, loss ratio, tone thresholds | NFR7.4 |
| Server guard helper | domain | One helper that compares an answer's server code with the selected server (read from Session) and drops mismatches | NFR1.8, NFR7.3 |
| `useRepStats`, `useVisitCounts`, `useNearbyAgents`, `useRecentAgents` | presentation | Block state per Home block, reload rules, keep old value | NFR2.2, NFR7.1 |
| `useAgentSearch` | presentation | 400 ms wait, 3-character start, 60-character cap, abort, latest-answer check, 50-row limit | NFR7.2, NFR7.3, NFR1.6 |
| Home screen and cards | presentation | Hero, metrics, goals, nearby, recently viewed; icons from `lucide-react-native` and rings drawn with `react-native-svg` | NFR7.1, NFR7.4 |
| Header search | presentation | The field and the dropdown from U1's header | NFR7.2, NFR1.7 |
| Gateway (changed) | data | `ServerCall` gains an optional `signal`; an aborted call returns the ordinary `network` failure with no warning log; all other U1 behavior is kept | NFR2.1, NFR7.2 |
## Dependencies
```mermaid
flowchart TD
  HomeScreen --> useRepStats
  HomeScreen --> useVisitCounts
  HomeScreen --> useNearbyAgents
  HomeScreen --> useRecentAgents
  HeaderSearch --> useAgentSearch
  useRepStats --> Metrics
  useVisitCounts --> Metrics
  useNearbyAgents --> Agents
  useNearbyAgents --> Location
  useRecentAgents --> Agents
  useAgentSearch --> Agents
  Metrics --> MetricsSource
  Metrics --> StatsFormatters
  Agents --> AgentsSource
  Agents --> RecentStore
  Agents --> ServerGuard
  Metrics --> ServerGuard
  Location --> LocationSource
  AgentsSource --> Gateway
  MetricsSource --> Gateway
  RecentStore --> LocalStore
  Agents --> Session
  Metrics --> Session
  Location --> Session
  RecentStore --> Session
  useNearbyAgents --> Session
  useRepStats --> Session
  useVisitCounts --> Session
  useAgentSearch --> Session
```
Text form: screens use hooks; hooks use Metrics, Agents and Location; Metrics and Agents use their data sources and the server guard helper; the data sources use the U1 Gateway; Recent store uses U1 LocalStore; Location uses its source. Agents, Metrics, Location, the Recent store and the hooks depend on Session only to read the selected server and to listen to the `serverChanged` and `signedOut` signals. Session depends on none of them, so there is no cycle. The server guard helper lives in `domain` because it reads Session.
## Failure Domains and Blast Radius
| Failure | Contained by | Effect |
|---------|--------------|--------|
| Reports call fails | `useRepStats` block state | Hero and metrics show the old values with the message and Retry. Goals, nearby and recently viewed keep working. |
| One visit count call fails | `useVisitCounts` | The other count shows; the failed one keeps its old value or shows Retry. |
| Nearby search or position fails | `useNearbyAgents` | The nearby card shows its error or "Location is off". The rest of Home loads. |
| Search call fails or is aborted | `useAgentSearch` | No dropdown and a message (or nothing when aborted). The typed text stays. Home is unaffected. |
| Recently viewed storage unreadable | Recent store | Treated as an empty list; replaced on the next add. |
| Location library missing a permission or Play services | Location source | "Location is off" with Open settings; the Android fallback is tried once first. |
| Server switch during a call | Server guard helper and abort signal | The old call is aborted or its answer dropped; nothing from the old server is shown or saved. |
## Shared Resources
- The keychain and AsyncStorage are reached only through U1's SecureStore and LocalStore. The Recent store is the only new user of LocalStore.
- The location library and permission API are reached only through the Location source.
- The `serverChanged` signal from Session is shared; Agents, Metrics and the hooks listen to it.
## Contract Changes Made by This Design
These additions to `contract-summary.md` are made with the design and reviewed in the pull request. None changes an existing method name or removes a method.
- **C1 Session** gains a `signedOut` signal, published once at the end of a successful sign-out, next to `serverChanged`.
- **C2 Gateway** `ServerCall` gains an optional `signal`. An aborted call returns the ordinary `network` failure with no warning log. No failure kind is added to C0.
- **C4 Location** gains `clear()`, which drops the held position. It is called only by the Location provider itself when it hears `signedOut`.
- **C5 Agent Directory** `searchByNameOrNumber` gains an optional second argument `options?: { signal?: AbortSignal }`.

## Deferred
- The recurring location job, background permission and check-in belong to U7.
- The planned-visits overlay behind a Goals ring belongs to U4.
- The call that updates an agent belongs to U6.
## Assumptions & Open Questions
- Component names are proposals for Code Generation. [assumption]
- Session gains a `signedOut` signal that U1's `signOut` publishes at the end of a successful sign-out; this is a small change to U1's `signOut`, made in Code Generation. [assumption]
