# Performance Design: u4-callplan-search-and-schedule (U4)

Inputs: `performance-requirements.md`, `security-requirements.md` and `tech-stack-decisions.md` from NFR Requirements, `functional-spec.md` from Functional Design, and `contract-summary.md`. Answers Q1 and Q2 are in `nfr-design-questions.md`. The U1 gateway (30 second timeout) and U2 choices (no automatic retry, old answers dropped after a server switch) are reused.

## Agent Search and Results (NFR7.1, NFR7.4)

- One location search call per Show Results; the button is disabled while it runs, so a double tap sends one call.
- The answer is parsed once into `AgentSummary[]`, rows with no agent number are dropped and duplicates by number are merged, then the list is saved as the last SearchResults JSON in one storage write. Parsing, saving and the first screen render run in the same task after the answer, with no other call waited on, inside the 1 second app budget.
- The results list is a virtualised list (FlatList) with a fixed row height, so 200 rows draw only what is on screen.
- The name or number filter runs in memory on the parsed list on each keystroke (lower-cased contains match, as Flutter does), with no call and no storage write.

## Map Page (NFR7.2, NFR7.8; Q1, Q2)

- The WebView is created the first time Map View opens and kept mounted, hidden, while the list is shown, until the rep leaves Search Results (Q2). Set Region has its own map instance with the same page.
- After the page sends `mapReady`, the app sends one `setAgents` message holding every agent with valid coordinates and the scheduled agent numbers. Pins are built in one pass and the map is fitted to them.
- When an agent is scheduled or removed, the app sends one `setScheduled` message with the full set of scheduled agent numbers (at most a few dozen), and the page recolours only those pins.
- A pin tap does nothing: the page creates no info window and sends no message for it (Q1).
- Messages sent before `mapReady` are held and sent once, in order, after it; only the latest `setAgents` is kept.

```typescript
type AppToPage =
  | { type: 'setCentre'; lat: number; lng: number; zoom: number }
  | { type: 'setAgents'; agents: { n: string; lat: number; lng: number; s: 'A' | 'S' | 'C' }[]; scheduled: string[] }
  | { type: 'setScheduled'; scheduled: string[] };
type PageToApp = { type: 'mapReady' } | { type: 'centreMoved'; lat: number; lng: number };
```

## Scheduler (NFR7.3)

- Add, remove (no saved visit) and move up or down change the in-memory scheduler first and redraw at once; the JSON write to storage follows without blocking the screen.
- Writes to one scheduler key are queued so two quick changes cannot overwrite each other with an older copy; the last write holds the latest state.

## Call Plan Reads (NFR7.5, NFR7.7, NFR2.1, NFR2.2)

- One read service owns getCallPlan. Two requests for the same server, user and date range while one is in flight share that one call.
- Call Plan home sends one read for the current Monday to two months ahead and keeps the week markers. A week outside the range is read once per visit to it.
- The call plan copy keeps `loadedAt`. A Home focus refresh is skipped when the copy was loaded less than 1 minute before; `todaysVisitId` answers from a copy loaded today with no call (a memory lookup, well inside 100 milliseconds) and otherwise waits on one shared refresh.
- A failed read leaves what is on screen in place and shows the error with Retry. No automatic retry.

## Place Search (NFR7.6, NFR2.1)

- One geocoding call per search tap or keyboard search key, through `fetch` with an abort timer of 20 seconds. Typing sends nothing.

## Performance Budget

| Step | Budget |
|------|--------|
| Server answer to the agent search | 1.5 s (measurement condition) |
| Parse, dedupe, save and first render of up to 200 rows | 1 s |
| Map page ready to all pins drawn, page already loaded | 2 s |
| Scheduler change to screen | 0.5 s |
| `todaysVisitId` from a fresh copy | 100 ms |

## Assumptions & Open Questions

- The first load of Google's map script in a session can exceed 2 seconds; it is measured and recorded, as the requirements say. [assumption]
