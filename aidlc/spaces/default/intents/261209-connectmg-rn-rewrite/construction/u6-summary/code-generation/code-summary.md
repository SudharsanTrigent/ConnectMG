# Code Summary: u6-summary (U6)

The Summary screen, the Notes screen, the four edit dialogs, the edit guard, C5 `update` and C6 `agentProduction` are built. The build ran in two parts after the first developer run stalled; the second run checked and corrected the first run's files.

## Files Created

- Domain and data: `src/domain/editGuard.ts`, `src/domain/summaryView.ts`, `src/domain/agentChange.ts`, `src/data/elevatedNotesStore.ts`
- Hooks: `src/presentation/hooks/useKeyedBlock.ts`, `useAgentSummary.ts`, `useAgentProduction.ts`, `useAgentEdit.ts`, `useElevatedNotes.ts`
- Screens and navigation: `src/presentation/screens/summary/SummaryScreen.tsx`, `SummaryDialogs.tsx`, `NotesScreen.tsx`, `src/presentation/navigation/SummaryStack.tsx`
- Components (`src/presentation/components/summary/`): AgentCard, AgentMetricsCard, CodesCard, LicenseCard, RaterCard, CompetitorsCard, ContactsCard, PhysicalAddressCard, DevBuildNotice, RoundButton, DialogFrame, CheckRow, ChoiceField, TimeField, EditAgentDialog, RaterDialog, CompetitorsDialog, EditContactDialog, PreviousNotesList, AddNotesForm
- Tests (`__tests__/u6-summary/`): fixtures.ts; data: agentsSource, metricsSource, elevatedNotesStore; domain: agentTypes, editGuard, agentUpdate, summaryView, agentChange, agentProduction; presentation: summaryScreen, dialogs, notesScreen

## Files Modified

- `src/config/config.ts` (optional `TEST_ACCOUNT_USERNAME`), `.env.example`, `.eslintrc.js` (presentation may not import the gateway)
- `src/domain/agents.ts`, `src/domain/metrics.ts`, `src/data/agentsSource.ts`, `src/data/metricsSource.ts`, `src/domain/agentDirectory.ts`, `src/domain/metricsProvider.ts`
- `src/presentation/navigation/MainTabs.tsx` and `types.ts` (Summary tab now hosts `SummaryStack`)
- `src/presentation/components/MetricTile.tsx` (optional `onInfo`), `PerformanceMetricsCard.tsx` (exports `TILES`)
- `__tests__/u1-app-skeleton/presentation/shell.test.tsx`: one assertion now looks for `summary-screen` in place of the removed Summary placeholder
- `src/data/gateway.ts` is unchanged. `PlaceholderScreen.tsx` is no longer used by the Summary tab and is left in place.

## Key Implementation Decisions

- Edit Safety Rule in two layers: `useAgentEdit` calls nothing in a development or test build and shows "Development build: changes are not sent to the server."; C5 `update` runs `editVerdict` (release build, setting present, user is not the test account after trim and case-fold, fails closed) before any form is built. The gateway still blocks `agentUpdate` in non-release builds; a test proves it.
- Release-path tests use a fake gateway or a fake `update`; no test reaches a server.
- The add-contact control is an "Add contact" pill at the end of the Contacts list; it opens the lowest free slot, and at 5 slots the limit message replaces it.
- Notes opens as a `Notes` route in the new Summary stack, with its own header and "Summary" back pill.
- A retried note save first reads the record with `forceRefresh`; when the newest note already matches, nothing is sent.
- The map mounts when the address card comes within 200 points of view.
- Hours and note pickers are in-place lists (half-hour steps); no library was added.

## Contract Additions (for the pull request review)

- C5 `update` returns `notAllowed` with a reason when the edit guard refuses.
- `AgentRecord.agencyCode` (Group on the Codes card) and `AgentContact.slot` (1 to 5).
- Config: `AppConfig.testAccountUsername`, from the optional setting `TEST_ACCOUNT_USERNAME`.
- C6 `agentProduction(agentNumber)`.
- `TabParamList.Summary` params are optional; new `SummaryStackParamList`.
- `MetricTile` gains optional `onInfo`; `PerformanceMetricsCard` exports `TILES`.

## Test Coverage

- `npx jest __tests__/u6-summary`: 12 suites, 90 tests, all pass.
- Full suite `npx jest`: 83 suites, 744 tests, all pass.
- Unit coverage command: 82.24% lines over the collected files (the `useAgent*.ts` glob also picks up U2's `useAgentSearch.ts`). The 80% whole-suite floor is checked by Build and Test; no threshold was changed.
- `npm run typecheck` clean; `npm run lint` 0 errors (75 warnings, none in this Unit's files).
- `npm run format:check` fails on one file this Unit did not touch: `__tests__/u4-callplan-search-and-schedule/data/callPlanSource.test.ts`.
- `npm run check:credentials` exits 1; every hit is in `.kiro/aidlc-common/protocols/`, an AI-DLC developer-scan document or `vendor/bundle/`, none in `src/` or `__tests__/`.

## Tests Written but Not Executed

- None. No CI pipeline exists, so the CI execution before merge is not done here; the team runs `npm run check` locally.

## Change Requested by the Person (Step 16, 2026-12-27)

- Summary shows real server data before any agent is opened. This replaces functional-spec S1 step 2 (empty state with no call).
- With no route agent and no last viewed agent (or a failed read of it), `useAgentSummary` uses the Flutter default agent 999999 (`DEFAULT_SUMMARY_AGENT` in `src/config/settings.ts`) and saves it as last viewed. After a server switch it falls back to 999999 on the new server.
- Only the R7 agent record and R8 production reads are sent. The edit path is unchanged and still blocked in development and test builds.
- An agent number that cannot be read shows the record failure with Retry; the empty state is no longer reached from Summary.
- Files: `src/config/settings.ts`, `src/presentation/hooks/useAgentSummary.ts`, `src/presentation/navigation/MainTabs.tsx` (comment only), `__tests__/u6-summary/presentation/summaryScreen.test.tsx`.
- Results after the change: `npx jest __tests__/u6-summary` 92 passed; `npx jest` 748 passed in 83 suites; lint 0 errors; typecheck clean.

## Change Requested by the Person (Step 17, 2026-12-27)

- Summary follows the Figma layout. `SummaryScreen` picks the layout from `useWindowDimensions`: portrait is one column (agent card, Performance Metrics, Codes beside E&O/ License, Rater beside Competitors, Contacts, Physical Address); landscape is three columns (left Codes, E&O/ License, Physical Address; wider centre agent card and Performance Metrics; right Rater, Competitors, Contacts). Cards are white rounded panels on the grey page with 16-point gaps.
- New `src/presentation/components/summary/SummaryCard.tsx` gives the cards their icon tile, title and divider.
- Agent card: email and phone on one row; the Check In row keeps the empty slot for U7 with Refresh and Edit on the right; facts are plain icon, label and value on two lines.
- `MetricTile` gains an optional `layout="summary"` (two columns, info icon top right, large value bottom left, icon bottom right). Home keeps the default tile and looks the same. The Notes button has a pencil icon.
- Hours text follows Flutter `loadStoreHours` and `_formatTime`: 12-hour with no AM or PM (a stored 23:00 shows as 11:00), every open group on one line, cut with "..." on the card. The full list behind the info icon and the Edit dialog's AM/PM times are unchanged.
- Layout and styling only: no data rule, server call or edit path changed. All colours come from the theme tokens.
- Left out: the map layers button, because U4's `MapView` has no map-type command; it needs a change to U4's map. Also different from Figma: a short address line stays above the map (S9), the Suspended chip keeps its amber tint for contrast, `MapView`'s own corner radius still shows, and contact emails keep their stored case.
- Results: `npx jest __tests__/u6-summary` 99 passed; `npx jest` 755 passed in 84 suites; lint 0 errors; typecheck clean. New test file `__tests__/u6-summary/presentation/summaryLayout.test.tsx`; summaryView and dialogs tests updated for the hours form.

## Change Requested by the Person (Step 18, 2026-12-27)

- The agent card's Check In slot shows the "Check In" label and an off switch, as in Figma `5. Summary.png`, light and dark.
- The switch is a placeholder: drawn with theme tokens (`iconPrimary` outline and knob on the left, `tintNeutral` track), no press handler, no call, and no check-in code imported. Screen readers hear "Check In, not available yet", disabled, off (testIDs `check-in-switch` and `check-in-label`).
- U7 replaces it by passing its working switch through the existing `checkIn` prop of `AgentCard`; the slot keeps testID `check-in-slot`.
- Files: `src/presentation/components/summary/CheckInPlaceholder.tsx` (new), `src/presentation/components/summary/AgentCard.tsx` (slot default); tests in `__tests__/u6-summary/presentation/checkInPlaceholder.test.tsx` (new, 6 tests) and `summaryLayout.test.tsx` (the empty-slot check now checks for the switch).
- Results: `npx jest __tests__/u6-summary` 105 passed; `npx jest` 761 passed in 85 suites; lint 0 errors; typecheck clean.

## Deviations from the Plan

- The reason table has nine reasons (A, B, C, E, F, G, H, I, J), as functional-spec S5 lists; the plan said ten.
- The Physical Address card has a Centre button but no Layers button: U4's map page has no map-type message.
- The Hours and tile info icons show inline text, not pop-ups.
- The U1 shell test assertion was updated because the placeholder it checked is gone.
- During the build the developer reformatted `src/presentation/assets/map/map.html` by mistake and restored that one file with git; it is unchanged.

## Change Requested by the Person (Step 19)
- Performance Metrics always shows all six tiles. When the server has no statistics for the agent (`{"success": []}`), every tile reads 0 (Loss Ratio and Penetration read 0%) on Monthly, YTD and ITD; the "No statistics for last month" text no longer shows on Summary. `zeroPeriodMetrics()` in `src/domain/statsFormat.ts`, used by `AgentMetricsCard`.
- Tile values follow the Flutter `summary_view_model._processAgentProductionData` logic. `parseAgentProduction` adds every row of `success` (the first version read only row 0), each total starting at 0.00001.
  - Counts (New Business Apps, Requotes, Inforce Policy Count): truncated; above 1000 shown as value/1000 with one decimal and no K (as Flutter). Inforce uses the monthly PIF for all three periods.
  - Written Premium: Monthly and YTD K/M with one decimal; ITD M with two decimals, whole K from 10K, one-decimal K from 1K.
  - Loss Ratio: truncated incurred/earned percent, clamped to 999, 0 when there is no incurred loss. Colour: under 60 green, 61 to 69 orange, 70 up red.
  - Penetration: monthly new business over the agent record's `premiumVolume` (AGENT_PREM_VOLUME), whole percent, same for all periods; "?" when the volume is missing or 0.
  - Tile tones use the Flutter thresholds (10/0/-10 for New Business and Requotes; 5/0/-5 for Written Premium and Inforce).
- Contract additions for the pull request review: `AgentProduction.newBusinessMonthlyRaw`; `AgentMetricsCard` prop `premiumVolume` (passed from `SummaryScreen`).
- Files: `src/data/metricsSource.ts`, `src/domain/metrics.ts`, `src/domain/statsFormat.ts`, `src/presentation/components/summary/AgentMetricsCard.tsx`, `src/presentation/screens/summary/SummaryScreen.tsx`; tests `__tests__/u6-summary/data/agentProductionLogic.test.ts` (new) and `metricsSource.test.ts` (values now asserted by display text because of the 0.00001 seed).
- Not changed: Home screen rep statistics still use the earlier logic.
