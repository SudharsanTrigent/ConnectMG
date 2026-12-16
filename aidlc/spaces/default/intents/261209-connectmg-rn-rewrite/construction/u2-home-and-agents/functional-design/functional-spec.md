# Functional Spec: u2-home-and-agents (U2)

Upstream inputs: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`. Answers Q1 to Q6 are in `functional-design-questions.md`. This Unit builds Home, the agent directory (search, record, cache, recently viewed), Metrics and Location. It implements the stories US3.1, US3.2 and US3.3, and switches on the header search that U1 left off.

This is a UI Unit, so this file is self-contained: it specifies the workflows, the data shapes and the state transitions. The screen layout is in `frontend-components.md`. Formulas and thresholds below are taken from the Flutter code (`home_view_model.dart`, `date_helper.dart`, `custom_header.dart`), which is the source of truth for logic.

## Scope and Boundaries

- Builds: the Home screen, the Metrics provider (C6), the Agent Directory (C5) for reads, the Location provider (C4), the recently viewed list, the header search, and the mock fixtures for these reads.
- Does not build: edits of an agent (the `update` method of C5 and `AgentChange` belong to U6), check-in, the 247-second job, the call plan overlay behind a Goals ring (U4), and the Summary screen (U6).
- Reads only. Every call here is a read in the allow-list of the write guard (R4, R5, R6, R7, R8), so each one may reach the real server in a development build. Automated tests use mock responses only.
- `agentProduction` of C6 (the per-agent production block on Summary) is U6's. It is not built here.

## Contract Changes Made by This Unit

This design completes the types the contract summary left open. No change to an existing method name.

- **C5**: `AgentSummary` is unchanged. `record` returns an `AgentRecord`, completed below. `recentlyViewed()` gains a companion `addRecentlyViewed(agent)` that U6 calls when Summary loads an agent (Q4). `update` is declared but built by U6.
- **C6**: `RepStats`, `Goal` and `VisitCounts` are completed below. `goals()` returns the two Goals rings with their fixed targets (Q1). `agentProduction` is built by U6.
- **C4**: unchanged.

## Data Shapes

All types are plain data. Money and counts are numbers; text is kept as the server sent it unless a rule below says otherwise.

**AgentSummary** (C5, unchanged): `agentNumber`, `name`, `address`, `city`, `state`, `zip`, `status` ('A', 'S' or 'C'), `latitude`, `longitude`, `visitId?`. Mapped from a location search or name search row: `agent_number`, `agent_name1` (joined with `agent_name2` when present), `agent_address1` (with `agent_address2`), `agent_city`, `agent_state`, `agent_zip1` (with `agent_zip2`), `agent_current_status`, `lat`, `long`, `visit_id`. A missing coordinate is `null`, never 0.

**RecentAgent** (stored): `agentNumber`, `name`, `city`, `status`, `viewedAt`. This is the data the Home recently viewed card needs.

**AgentRecord** (C5 `record`): the agent access (R7) answer mapped to camel case, grouped as follows. Only the fields U6 shows are mapped; unmapped fields are dropped.
- Identity: `agentNumber`, `name`, `status`, `statusCode`, `suspensionCode`, `suspensionReason`, `suspensionDate`, `agentId`.
- Contact: `email`, `phone` (area code and number parts joined), `fax`.
- Address: `address1`, `address2`, `city`, `state`, `zip`, `county`, `latitude`, `longitude`.
- Marketing: `marketingRep`, `marketingRepFullName`, `marketingRepEmail`, `marketingGrade`, `underwritingGrade`, `premiumVolume`, `comparativeRater`, `notifyMethod`.
- Contract and licence: `contractDate`, `contractVersion` ('000' means no agreement on file, '001' means on file), `eAndO`, `eAndOLimit`.
- Hours: seven days of open and close text (`sunOpen`, `sunClose` through `satOpen`, `satClose`) and `checkInEnabled`.
- Visits: `totalCheckIns`, `totalCheckInsByCurrentRep`, `lastVisitDate`, `lastVisitByRepDate`.
- Lists: `contacts` (name, title, email), `notes` (subject, lines, date, create user), `marketingAdviceNotes`, `competitors` (company, state, id, assigned when the server says `YES`), `officers`, `recentPolicies`.
- A date text of `00000000` or `99999999` means "no date" and is mapped to `null`.

**RepStats** (C6 `repStats`): `reportMonth` ('YYYYMM'), `agencyCount`, `officeCount`, `premiumVolume` (the YTD written premium), and for each period `monthly`, `ytd`, `itd` a `PeriodMetrics` of six tiles: `newBusinessApps`, `lossRatio`, `writtenPremium`, `inforcePolicyCount`, `requotes`, `penetration`. A tile is `{ value, display, tone }` where `tone` is 'green', 'yellow', 'orange', 'red' or 'none'.

**VisitCounts**: `{ week, month }`, each a whole number or `null` when never loaded.

**Goal**: `{ id: 'week' | 'month', title, badge, current, target, tone }`. Titles and badges are "Visits this Week" with badge "This Week", and "Visits this Month" with badge "This Month".

**LocationFix**: `{ latitude, longitude, updatedAt }`. **PermissionState** is as C4.

## Workflow W1: Home Load

1. Home opens after sign-in, after a server switch, and on a pull-to-refresh or Retry of a block. [AC3.1.1] [AC3.2.1] [AC3.3.1]
2. Home starts three independent loads at once: Metrics (W2), Visit counts (W3) and Nearby agents (W4), and it shows the Recently viewed list from storage (W5) at once with no call.
3. Each block has its own state: loading, loaded, empty, or error with Retry. One block failing never hides or blocks another block. [AC3.2.2] [AC3.3.3]
4. The header search (W6), the Switch District, Theme and Logout controls from U1 are available while the blocks load.
5. A block keeps its last loaded value on screen while it reloads or when a reload fails, and the failed block shows the failure message with Retry beside the old value. The first load has no old value, so it shows the loading or error state alone.
6. When the server changes (the `serverChanged` signal), every block drops what it holds, shows loading, and loads again from the new server. Nothing from the old server stays visible, except that the Recently viewed list switches to the new server's own list. [AC3.4.1 as built by U1; AC3.3.2]
7. A load that was started for the old server and returns after a switch is discarded: each load carries the server code it started on and is ignored when that no longer matches the selected server.

## Workflow W2: Rep Statistics (hero and Performance Metrics)

1. Metrics sends the reports call (R8): `Report=Marketing`, `Table=mobile_mktg_rep`, `RptDate` = the previous calendar month as `YYYYMM` (in January, December of the year before), `State` = the selected server code (TX or FL), `Rep` = the signed-in username in lower case. [AC3.1.1]
2. The answer `{"success": []}` (an empty list) is the empty state: the hero shows its empty state and the tiles show the empty state, not zeros and not an error. [AC3.1.2]
3. Any other readable answer is mapped to `RepStats` by the rules below. An unreadable answer is a `server` failure with the message "The server answer could not be read."; a `network` failure is shown with Retry. In both cases the old values stay on screen.
4. Hero: `agencyCount` and `officeCount` come from the answer's agency and office counts (text, shown as sent; "0" when missing). `premiumVolume` is the year-to-date written premium, shown with the K, M, B format below.
5. **Number format (display)**: a value that is not a number or whose size is below 0.0001 shows "0". From 1,000 up it shows one decimal and a K, from 1,000,000 an M, from 1,000,000,000 a B (for example 100.2K). Below 1,000 it shows a whole number. A negative value keeps its minus sign.
6. **Monthly, YTD and ITD tiles** (Q6): the three periods are mapped from the same answer and held together, so switching the period changes the tiles with no new call.
   - New Business Apps: the NBC series for the period (month to date, year to date, inception to date).
   - Written Premium: the WP series for the period.
   - Requotes: the RQC series for the period.
   - Inforce Policy Count: the PIF month-to-date value in all three periods (the answer has no other PIF series).
   - Loss Ratio: incurred loss (IL series) divided by earned premium (EP series) for the period, times 100, rounded to a whole number, shown as a percentage; 0 when earned premium is 0 or below 0.0001, or when incurred loss is within 0.0001 of 0.00001; limited to between -999 and 999.
   - Penetration: the answer has no penetration value, so the tile shows "0" with no tone, as Flutter does. See the open question below.
7. **Tone of a tile** (the colour cue): for New Business Apps, Written Premium, Requotes and Inforce Policy Count, the percentage change is the series' delta (`_DELTA_D`) divided by its value, times 100, rounded and limited to between -999 and 999. It is 0 when the value is below 0.0001 in size, or when both the delta and the value are within 0.0001 of 0.00001. Tone: 5 or more is green, 0 to under 5 is yellow, -5 to under 0 is orange, under -5 is red. For Loss Ratio the tone is green at 50 or less, yellow up to 70, orange up to 90, and red above 90. Penetration has tone 'none'. The thresholds are the Flutter values, which are marked in Flutter as placeholders to be confirmed. [assumption]
8. **"As of" footer**: "As of <year> <month name short>" for the report month, for example "As of 2026 Nov".
9. The Monthly, YTD and ITD switch starts on Monthly each time Home loads. It is local state.

## Workflow W3: Visit Counts and Goals

1. Metrics sends two visit stats calls (R4) at once: path `/callPlan/`, `action=visitStats`, `username`, `start_date`, `end_date`, both dates as `YYYYMMDD`. The week call runs from the start of the current week (Sunday) to today. The month call runs from the first day of the current month to today. [AC3.2.1]
2. `visits_completed` is a number or text. Text is read as a whole number. A value that is not a whole number is treated as an unreadable answer (a `server` failure) for that call.
3. The two calls succeed or fail on their own. When one fails, the other count still shows and the failed one keeps its previous value, or shows its error state with Retry when it has none. [AC3.2.2]
4. Goals: the Goals card shows two rings, "Visits this Week" against a target of 30 and "Visits this Month" against a target of 130 (Q1). The two targets are named values in the app settings file, so they can be changed in one place. The ring fills to `current / target`, capped at full, and the number shown is the real count even when it is above the target.
5. The week ring is green and the month ring uses the brand colour, as in Flutter. The count thresholds of Flutter (week 10, 7 and 4; month 40, 30 and 20) are computed in Flutter but never shown, so they are not ported.
6. The rings are display only in this Unit: a tap does nothing yet (Q2). U4 adds the planned-visits overlay.

## Workflow W4: Nearby Agents and Location

1. Home asks Location for foreground permission the first time it loads (Q5). C4 `requestPermission(false)` is used; background permission is U7's.
2. With permission granted, Location reads the tablet's position (`LocationFix`). The nearby search (R5, C5 `nearby`) sends `location` as `<latitude>::<longitude>`, `num_agents` 8 and `radius` 0.155343 (about 250 m). It sends no `mkt_rep` and no status filter. [AC3.3.1]
3. The answer's agents map to `AgentSummary` rows, nearest first as the server returns them, at most 8.
4. An answer with no agents is the empty state: "No agents within 250 m."
5. **Location off**: when the permission is denied, or the position cannot be read, the nearby card says "Location is off" with an "Open settings" action that opens the tablet's settings for the app, and the rest of Home loads normally. [AC3.3.3]
6. **Refresh** (the refresh button on the nearby card): Location reads a new position, then the nearby search runs again. When the position cannot be read, the old list stays and a short message says "Unable to refresh agents: location is unavailable. Turn on location and try again." A failed search keeps the old list and shows the failure message with Retry.
7. A position older than 4 minutes is read again when Home loads; a newer one is reused. [assumption]
8. Tapping a row follows W5 step 4.
9. `withinCheckOutRange(position)` (C5) is also built here for U7. It sends the same call with `num_agents` 50 and `radius` 0.7456454 (about 1.2 km). Home does not use it.

## Workflow W5: Recently Viewed

1. Recently viewed is kept per server: one list for TX and one for FL, stored on the tablet (Q4). [AC3.3.2]
2. `addRecentlyViewed(agent)` puts the agent at the top and removes any earlier entry for the same agent number, keeps the newest 19, and saves the list for the selected server. U6 calls it when Summary loads an agent. Home itself never adds. [AC3.3.2]
3. Home shows the selected server's list from storage at once, newest first. An empty list shows "No agents viewed yet." A stored list that cannot be read is treated as empty and replaced the next time an agent is added.
4. **Tapping an agent** (from the nearby card, the recently viewed card or a search result): Session-wide "last viewed agent" is set to that agent's number, and the app opens the Summary tab. Until U6 is built, the Summary tab is the placeholder and shows the agent's name and number. [AC3.3.1]
5. Sign-out clears both lists (U1 W3). A server switch does not clear them (each server keeps its own), but it clears the last viewed agent and the in-memory agent record cache (W7). [AC3.4.2 as built by U1]

## Workflow W6: Header Search

1. The header search from U1 is switched on in this Unit. The field hint is "Producer # or Name". A close button clears the field and the results.
2. Nothing is sent until the text, trimmed, is at least 3 characters. Below 3 characters the result dropdown is hidden.
3. A trimmed text that is a whole number above 99999 is an agent number search: Agents sends agent access (R7) with `agent_number` and returns that one agent as a result row. Any other text is a name search (R6): `multi_field_search_value` the text, `multi_field_search_fields=agt_name::city`, `multi_field_search_sort_order=agent_status::agt_name`, `num_agents=250`.
4. While a search runs the dropdown shows a loading row. Only the most recent search text may show results: an answer for an older text is discarded.
5. No match shows the message "Producer Not Found!" and no dropdown. A failure shows the failure message and no dropdown. The typed text stays in the field.
6. Each result row shows the name, the agent number, the city and state, and a status chip (Active, Suspended, Cancelled). A tap closes the dropdown and follows W5 step 4. A row with no agent number is not tappable and a message says "Error: Agent number is missing".
7. Results are not saved anywhere and are cleared when the field is cleared, when a result is tapped, and on a server switch.

## Workflow W7: Agent Record and Cache

1. `record(agentNumber, forceRefresh?)` sends agent access (R7) and returns an `AgentRecord`. [C5]
2. Agents keeps one in-memory cache per server, keyed by agent number. A cached record is returned without a call unless `forceRefresh` is true. U6 passes `forceRefresh` after each edit.
3. A failed call returns the failure and leaves any cached record as it was.
4. On the `serverChanged` signal the whole cache is cleared, and so is the last viewed agent. [AC3.4.2 as built by U1]
5. The cache is not saved to disk and is gone when the app closes.

## Workflow W8: Failure Display

Home uses the shared building blocks from U1 (loading, empty, error with Retry). The failure message comes from the failure kind: `network` "No connection. Check the network and try again.", `server` the server's own plain message, and `config` the missing setting name. Nothing about a call, a header or a login is ever put on screen or in a log. [FR1.5]

## Workflow W9: Mock Fixtures and Test

1. This Unit adds mock answers for R4, R5, R6, R7 and R8 to the shared fixtures: a normal answer, an empty answer, and a failing answer for each.
2. Every automated test of this Unit runs on these mocks. The network is closed in the test setup, so no real server is reached.
3. The fixtures contain no real agent, rep or credential data; names, numbers and addresses are invented.

## State Machine: Home Block

Each Home block (hero and metrics, visit counts, nearby agents) follows this lifecycle, kept by the block on its own.

| From | Event | To |
|------|-------|----|
| idle | Home opens, server switch, Retry | loading |
| loading | readable answer with content | loaded |
| loading | readable answer with no content | empty |
| loading | failure and no earlier value | error |
| loading | failure and an earlier value | loaded (earlier value, with the failure message) |
| loaded, empty, error | pull-to-refresh, Retry, refresh button | loading |
| any | server switch | loading (old value dropped, old answers discarded) |
| nearby only | permission denied or position unreadable | locationOff |
| locationOff | permission granted (back from settings), refresh | loading |

## Rules Summary

- Reads only; no call here changes data. Every call key is in the write guard's allow-list.
- Each block stands alone; one failure never hides another block (AC3.2.2, AC3.3.3).
- A reload that fails keeps the old value on screen.
- Answers for a server that is no longer selected are discarded.
- Recently viewed is per server, newest first, at most 19, added only by U6.
- Header search starts at 3 characters; a number above 99999 is an agent number search; only the latest search shows results.
- Statistics use the previous calendar month; the empty answer is the empty state, not zero.
- Tone thresholds and formulas are Flutter's; Penetration shows 0 with no tone.
- Goals targets are 30 and 130 in the settings file; the rings are display only here.

## Assumptions & Open Questions

- The Flutter thresholds for tones and for visit counts are marked in Flutter as values to be replaced. They are used as they are until the business gives real ones. [assumption]
- Penetration has no value in the server answer, so the tile shows 0. The Figma shows a penetration tile; where the number should come from is not known. [assumption]
- Flutter runs the reports call as the user "jerrym" when the signed-in user is one of two named developer accounts (a test shortcut from the old Titanium app). This is not ported. [assumption]
- The unit of the search radius (0.155343 for about 250 m and 0.7456454 for about 1.2 km, against 10 to 1000 for the call plan search) is the same open question as in the contract summary; the two small values are copied from Flutter. [assumption]
- A position newer than 4 minutes is reused (W4 step 7); this matches the 247-second job interval of Flutter but is not stated in Flutter for Home. [assumption]
- Flutter stores recently viewed agents as `agentNumber:XXXXXX` strings. The new app stores plain agent numbers, which is fine because the old stored lists are not migrated. [assumption]
- The server's exact field names for the reports answer follow the Flutter `RepStatsDataEntity` model and are confirmed when the mock fixtures are written in Code Generation. [assumption]
