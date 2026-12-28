# Performance Design: u6-summary (U6)

Inputs: `performance-requirements.md`, `security-requirements.md` and `tech-stack-decisions.md` from NFR Requirements, `functional-spec.md` and `frontend-components.md` from Functional Design, and `contract-summary.md`. This is a UI Unit with one record read, one production read and release-only edits, so scalability, reliability and observability designs are not produced. The U1 timeout and failure rules hold and are not repeated.

## Summary Load (NFR7.1, NFR2.1 to NFR2.3)

| Decision | Design |
|----------|--------|
| Two reads start together | On open, `useAgentSummary` starts `record(agentNumber)` and `useAgentProduction` starts `agentProduction(agentNumber, period)` in the same tick. Neither waits for the other. |
| Cached agent | The record comes from C5's per-server cache when the agent is held, with no call; the screen shows it at once. Production is held in the screen's state per agent and period, so reopening the same agent and period makes no call. The refresh button and pull-to-refresh pass `forceRefresh` and reload both. |
| Call budget | Opening Summary sends at most 2 calls (record, production). Switching Monthly, YTD or ITD loads that period's production once, then holds it. Edits add one forced record read after a successful release-build edit. |
| Block isolation | Each block keeps its own state (`status`, `value`, `message`), so a failing production read never hides the record and the other way round. A failed reload keeps the old value and shows the message with Retry. |
| Server switch | Summary empties on the switch (the last viewed agent is cleared) and any answer still on the way is dropped by the server and epoch check. |

## Agent Metrics (NFR7.2)

| Decision | Design |
|----------|--------|
| Period switch | The three periods are not loaded together: the reports call for `mobile_mktg_store` carries all three series, so one answer fills Monthly, YTD and ITD, as on Home. The switch only picks which one is shown, in the same tick, with no call. |
| Pure formatters | The number format, change percent and tone words are U2's pure functions, reused. They run once when the answer arrives. |

## Notes (NFR7.3)

| Decision | Design |
|----------|--------|
| 50 at a time (Q3 B) | The notes arrive with the record. The Notes screen sorts them newest first once, keeps the sorted list in memory, and draws the first 50. "Show more" adds the next 50. The title shows the full count. |
| Parse once | The subject parse (interaction icon and reason text) runs for the rows drawn, when they are drawn, and the result is held per note, so Show more does not parse the first 50 again. |
| Plain list | 50 to a few hundred rows in a `FlatList` with a stable key per note; no windowing library is needed. |

## Dialogs (NFR7.4)

| Decision | Design |
|----------|--------|
| Open from the held record | Each dialog is filled from the record already in memory and opens without a call. Store hours are shown from the record's text values and converted only when Update builds the change. |
| In-flight guard | Update and Save show a spinner and ignore taps while a call is in flight, so one tap sends one call. |

## Map (assumption)

- The Physical Address map is U4's `MapView`. It mounts when the card scrolls into view, not when Summary opens, so the map page does not delay the first two reads. [assumption]

## Assumptions & Open Questions

- The 5 second target and the 50-row page are starting values, tuned after the first measurement. [assumption]
- Release-build edit timing is not measured in development or testing, because no edit is sent then. [assumption]
