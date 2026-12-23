# Performance Design: u5-callplan-routes-and-plans (U5)

Inputs: `performance-requirements.md`, `security-requirements.md` and `tech-stack-decisions.md` from NFR Requirements, `functional-spec.md` of this Unit (workflows W1 to W7), `contract-summary.md`. Answers: Q1 (B), Q2 (A), Q3 (A) in `nfr-design-questions.md`. The U1, U2 and U4 designs still hold and are not repeated: the 30 second gateway timeout, the shared in-flight getCallPlan read, the map page that stays loaded while the screen is open, and one message per pin list.

## Requirements Narrowed by This Design

Q1 B (open on Monday, ask Monday to Friday) changes how some targets are measured. Each change is listed here and in `traceability.json`.

| Requirement | As written | As designed | Why |
|-------------|-----------|-------------|-----|
| NFR7.1 | The selected day's route within 5 seconds of opening | Monday's route within 5 seconds of opening Optimize Routes; on Work, Monday's line within 5 seconds of the week read finishing. The week read is timed on its own under U4's read rules | Q1 B: Monday is always selected first. The Work line cannot start before the week is known |
| NFR7.3 | Every button responds at all times | Every button responds within half a second while routes load. While a create or update call runs, every button, Back to List included, is disabled until the call ends (at most the 30 second gateway timeout) | W4 step 1 and NFR1.3: a send is single-flight and the screen must not change under it |

NFR7.2 is kept as written: a day the rep taps while it is still waiting, and a day the rep retries, is asked next.

## Route Request Queue (NFR7.1, NFR7.2, NFR2.1)

- Optimize Routes and Work always open on **Monday** as the selected day, as Flutter does (Q1 B). `functional-spec.md` W2 step 3 and W6 step 3 already ask Monday to Friday in order.
- One route queue per open screen holds the days still to ask, Monday to Friday. Only one Google request runs at a time.
- When the rep taps a day that is still waiting, or taps Retry on a failed day, that day moves to the **front** of the queue and is asked as soon as the running request ends (NFR7.2). The running request is not cancelled.
- Each request has a **20 second** limit, as Flutter does (Q2 A), set by an `AbortController` timer. A week whose five days all time out takes 100 seconds in the worst case. While a day waits, its chip shows a loading mark (a spinner icon with the text "Loading"). A timed-out day becomes `failed` with Retry, and the queue moves on at once.
- The 20 second week target holds when the days answer normally (about 2 seconds each). A day that fails or times out is outside the target and is shown as failed, never as a hang.
- Route results are kept per **week and day** (`weekStart` plus `MON` to `FRI`), with the day's `stopsKey`. A result is applied only to the week and day it was asked for.

```
queue = days with stops, Monday to Friday
on tap or Retry of a waiting or failed day: move it to the front
while queue not empty and screen open:
  day = queue.shift()
  if result for (week, day) is optimized with the same stopsKey: continue
  token = (week, server code, epoch)
  result = await routeForDay(day.stops, origin, timeout 20 s)
  if token no longer current: drop result
  else apply result to (week, day)
```

## Work Week Change (NFR2.3, NFR7.5)

- Moving to another week in Work aborts the running Google request, empties the queue, and drops the old week's route results and selection. The new week is read, and its queue is built from the new read.
- A week read or route answer for an earlier week that arrives late is dropped by the token check above.

## Work Inside the App (NFR7.1, NFR7.4, NFR7.6)

- The polyline decoder runs once per route answer and the result is kept in memory for that week and day; switching days does not decode again.
- Applying the `waypoint_order`, the 100 km check and building the request are plain functions with no waiting; together with the decode they stay within the 0.5 second app share.
- A tick writes to the in-memory set first and updates the row, the "N of M visited" line and the pin colour in the same render. The tablet write follows through the storage service's write queue, so the screen never waits for storage (NFR7.4).
- Selection changes only local state and sends one small `selectPin` message; no call (NFR7.6).

## Map Page Messages (NFR7.7, Q3 A)

The U4 map page is reused (Q3 A). It gains three message kinds from the app, plus the selection pair that W7 needs:

| Message | Direction | When | Content |
|---------|-----------|------|---------|
| `routeLine` | app to page | A day's route is applied, or the selected day changes | The decoded points of the selected day, or an empty list to clear |
| `numberedPins` | app to page | The selected day's stops or order change | One entry per stop with a valid position: the stop number, the agent number, the status colour key |
| `tickColour` | app to page | A visit is ticked or unticked in Work | One visit's agent number and ticked true or false |
| `selectPin` | app to page | A row is selected or cleared | One agent number, or none to clear; the page highlights and centres that pin |
| `pinTapped` | page to app | The rep taps a numbered pin, on Optimize Routes and Work only | One agent number; the app selects that row |

- On opening, the screen sends one `numberedPins` and, when the route is known, one `routeLine`. A tick sends only `tickColour` for that one visit; a selection sends only `selectPin` (NFR7.7).
- Messages sent before the page reports ready are held and sent once it is ready, as U4's map bridge already does.
- On Set Region and Search Results the page keeps U4's rule: a pin tap does nothing and sends nothing. `pinTapped` is turned on only when the page is in route mode, which the app sets when it loads the page for Optimize Routes or Work.
- The page stays loaded while Optimize Routes or Work is open and is dropped when the screen closes.

## Call Counts (NFR7.5)

| Action | Calls |
|--------|-------|
| Open Optimize Routes | One Google request per day with stops; none for a day already `optimized` with the same stops |
| Create Call Plan | One getCallPlan for the week (the check), then one createCallPlan |
| Update Call Plan | One createCallPlan, no read |
| Open Work or move to a week | One getCallPlan for that week, then one Google request per day with visits |
| Tick, select, switch day | None |

The Create check uses its own fresh read and not U4's call plan copy, so a week planned on another tablet since the copy was loaded is still refused.

## Late Answers and Cancelling (NFR2.3)

- Every request records the week, the server code and the session `epoch()` (C1) when it starts. A result is applied only when all three are unchanged and the screen is still open; otherwise it is dropped.
- The screens listen to Session `onServerChanged` and `onSignedOut` (C1). Either event aborts the running Google request, empties the queue, and returns the rep to Call Plan home. These are U1 signals, used as U4 uses them.

## Sending Create or Update (NFR7.3, NFR1.3)

- The plan service is one module-level instance for the app, not a per-screen object. It owns the `sending` flag, so a second create cannot start from a reopened screen, from Search Results, or from Optimize Routes while one runs.
- While a create or update call runs, every button on the screen is disabled, including Back to List, and the Android back button and the iPad back gesture are blocked on that screen. The rep therefore cannot edit the scheduler while it is being sent, and the success path never clears edits made after the tap.
- The call ends within the 30 second gateway timeout; then the buttons come back. A create call is never aborted once sent, because it has a side effect.
- A reply that arrives after a server switch or a sign-out is dropped: nothing is cleared, and the plan service logs only the fixed text "send result dropped".

## Assumptions & Open Questions

- The 2 second Google answer time is a planning figure; the targets are measured and recorded with the tablets and network used. [assumption]
- The map page's first load in a session can exceed 5 seconds; it is measured and recorded separately, as in U4. [assumption]
