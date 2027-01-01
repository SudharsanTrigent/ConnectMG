# Logical Components: u6-summary (U6)

Inputs: the NFR designs in this folder (`performance-design.md`, `security-design.md`), `tech-stack-decisions.md`, `performance-requirements.md` and `security-requirements.md` from NFR Requirements, `functional-spec.md`, `frontend-components.md` and `contract-summary.md`. This is a UI Unit in one installed app: the components below are code modules, not servers. Their layer follows the `src/` layout (config, core, data, domain, presentation). U1's Gateway, Session, LocalStore and Logger, U2's formatters and tiles, and U4's `MapView` are reused as they are.

## Component Inventory

| Component | Layer | Responsibility | NFR patterns applied |
|-----------|-------|----------------|----------------------|
| Edit guard (`editVerdict`) | domain | Pure function: build kind, test account setting and signed-in username give allowed or refused with a reason | NFR1.1 to NFR1.4 |
| Agents `update` (C5, built here) | domain | Runs the edit guard, builds the form from an `AgentChange`, sends through the gateway, then forces a record read | NFR1.1 to NFR1.4, NFR1.8 |
| Agents data source additions | data | Maps `agencyCode` and each contact's `slot` (keeping list positions), builds the W5 to W10 forms | NFR1.5, NFR1.6 |
| Production source (C6 `agentProduction`) | data and domain | Reports call for `mobile_mktg_store`, mapped like U2's `RepStats` | NFR7.1, NFR2.3 |
| Summary view mapper | domain | Pure functions from `AgentRecord` to `SummaryView`: phone format, hours text, contract word, E and O date, note subject parse | NFR7.3 |
| Elevated notes store | data | Reads and writes `elevatedNotes` through U1's LocalStore | NFR1.7 |
| `useAgentSummary`, `useAgentProduction` | presentation | Block state for the record and production, the two reads together, keep old value, Retry | NFR7.1, NFR2.2, NFR2.3 |
| `useAgentEdit` | presentation | Calls `update`, shows the refusal notice, spinner and in-flight guard, closes the dialog | NFR1.1, NFR7.4 |
| Summary screen and cards | presentation | AgentCard, metrics, Codes, License, Rater, Competitors, Contacts, Physical Address | NFR7.1, NFR7.2 |
| Dialogs and Notes screen | presentation | Edit, Rater, Competitors, Edit contact dialogs; Notes with 50 at a time | NFR7.3, NFR7.4 |
| Config reader (changed) | config | Reads optional `TEST_ACCOUNT_USERNAME`; a missing value never stops the app | NFR1.2 |

## Dependencies

```mermaid
flowchart TD
  SummaryScreen --> useAgentSummary
  SummaryScreen --> useAgentProduction
  SummaryScreen --> useAgentEdit
  Dialogs --> useAgentEdit
  NotesScreen --> useAgentEdit
  useAgentSummary --> Agents
  useAgentProduction --> Metrics
  useAgentEdit --> Agents
  Agents --> EditGuard
  Agents --> AgentsSource
  Agents --> Session
  Agents --> Config
  EditGuard --> Config
  Metrics --> ProductionSource
  AgentsSource --> Gateway
  ProductionSource --> Gateway
  NotesScreen --> ElevatedStore
  ElevatedStore --> LocalStore
```
Text form: screens use the three hooks; the hooks use Agents and Metrics; Agents runs the edit guard, then its data source and the U1 Gateway; the guard reads the build kind and the test account setting from Config and the username from Session; the Notes screen keeps elevated notes through the Elevated notes store and U1's LocalStore. No cycle: Session and Config depend on none of these.

## Failure Domains and Blast Radius

| Failure | Contained by | Effect |
|---------|--------------|--------|
| The record read fails | `useAgentSummary` block state | The cards show the message with Retry and keep the old values; the production block and Notes keep working from what they hold. |
| The production read fails | `useAgentProduction` | The metrics tiles show their error with Retry; the rest of Summary is unaffected. |
| An edit is refused by the guard | `useAgentEdit` | The dialog closes, the notice shows and nothing changes. No call is made. |
| An edit call fails (release build) | `useAgentEdit` | The dialog stays open with the message and Retry; typed values are kept. |
| The elevated notes list is unreadable | Elevated notes store | Treated as empty; replaced the next time a note is elevated. |
| The map page fails to load | U4's `MapView` | The card shows the address and the no-map message; the rest of Summary is unaffected. |
| A late answer after a server switch or sign-out | U1's server and epoch check | Dropped; nothing is shown, cached or saved. |

## Shared Resources

- `TEST_ACCOUNT_USERNAME` is read only through the Config reader, by the edit guard.
- The record cache is U1's, reached only through C5; this Unit adds no storage of record data.
- The `elevatedNotes` key is the only new AsyncStorage key, reached only through the Elevated notes store.

## Contract Changes Made by This Design

These additions to `contract-summary.md` are made with the design and reviewed in the pull request. None changes an existing method name or removes a method.
- **C5 Agent Directory**: `update` is built here and returns `notAllowed` (C0) when the edit guard refuses; `AgentRecord` gains `agencyCode`, and `AgentContact` gains `slot` (Functional Design).
- **Config**: `TEST_ACCOUNT_USERNAME` is a new optional setting.

## Deferred

- The Check In switch is placed by U7 through C9.
- The production drilldown by prefix is out of scope.

## Assumptions & Open Questions

- Component names are proposals for Code Generation. [assumption]
- The contract wording for the `notAllowed` reasons is finished in Code Generation. [assumption]
