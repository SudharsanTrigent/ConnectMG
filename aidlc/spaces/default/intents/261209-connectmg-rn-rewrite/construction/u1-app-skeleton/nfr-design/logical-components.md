# Logical Components: u1-app-skeleton (U1)

Inputs: the NFR designs in this folder (`performance-design.md`, `security-design.md`), `tech-stack-decisions.md`, `performance-requirements.md` and `security-requirements.md` from NFR Requirements, the functional-spec (`functional-spec.md`) and `contract-summary.md`. This is a UI Unit in one installed app: the components below are code modules, not servers. Their layer follows the `src/` layout (config, core, data, domain, presentation).

## Component Inventory

| Component | Layer | Responsibility | NFR patterns applied |
|-----------|-------|----------------|----------------------|
| Config | config | Reads the build-time `.env` settings; reports missing ones by name | NFR1.5, NFR1.6 |
| Logger | core | The only way to write a log line; fixed field list; warnings and errors only in release | NFR1.8 |
| Gateway (with WriteGuard) | data | The only caller of the servers; allow-list; 30-second timeout; typed failures; `login` takes the password | NFR1.2, NFR1.9, NFR1.10, NFR2.1 |
| SecureStore | data | Keychain access for the username and password (unlocked-only, this device only) | NFR1.1, NFR1.3, NFR1.4 |
| LocalStore | data | AsyncStorage access for the user record, theme and server choice | NFR6.1 |
| Session | domain | Sign-in, restore, sign-out, server choice, `serverChanged` signal | NFR1.3, NFR1.4, NFR1.11, NFR2.2 |
| Theme | domain | Theme mode and color tokens; in-memory state, saved after the change | NFR7.2 |
| useRemoteData | presentation | Loading, empty, error and partial states; keeps loaded data on later failure | NFR2.3 |
| Shell and screens | presentation | Splash, tabs, header buttons, Login, Switch District, Theme Change, Logout | NFR7.1, NFR7.2 |

## Dependencies

```mermaid
flowchart TD
  Screens --> Session
  Screens --> Theme
  Screens --> useRemoteData
  Session --> Gateway
  Session --> SecureStore
  Session --> LocalStore
  Theme --> LocalStore
  Gateway --> Config
  Gateway --> Logger
  Session --> Logger
```

Text form: screens use Session, Theme and `useRemoteData`; Session uses Gateway, SecureStore, LocalStore and Logger; Theme uses LocalStore; Gateway uses Config and Logger.

## Failure Domains and Blast Radius

| Failure | Contained by | Effect |
|---------|--------------|--------|
| Server unreachable or slow | Gateway timeout and typed failures | The affected screen shows its error state with Retry and keeps loaded data. Theme, tabs and sign-in state keep working. |
| A missing build setting | Config failure at start | The app stops on the Configuration Problem screen. Nothing else starts. |
| Keychain save fails | Session sign-in | The rep is not signed in; Login shows a message; nothing is kept. |
| AsyncStorage read or write fails | LocalStore | A theme read falls back to Follow system; a failed save keeps the choice for the session; a failed clear leaves a usable sign-in. |
| A blocked write call in development | WriteGuard | Answered by a mock with `blockedByGuard`; no real server is reached. |

## Shared Resources

- The keychain and AsyncStorage are shared device resources, each reached through one component only (SecureStore, LocalStore).
- The `serverChanged` signal is shared with later Units, which clear their own per-server data.

## Deferred

- The check-in failure state (NFR2, second half) belongs to U7 (see `security-design.md`).

## Assumptions & Open Questions

- Later Units add their own components (location, agents, call plan, check-in); this inventory covers U1 only. [assumption]
