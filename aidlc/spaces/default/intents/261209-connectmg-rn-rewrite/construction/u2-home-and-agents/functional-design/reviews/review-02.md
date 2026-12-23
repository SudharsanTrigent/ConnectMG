## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-23T11:39:17Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/functional-design/frontend-components.md > HeaderSearch and SearchResultsDropdown | The design says the dropdown shows "up to 250 SearchResultRows". The code caps the drawn rows at 50 (SEARCH_ROW_LIMIT in src/config/settings.ts, applied in useAgentSearch.ts) and adds a line "Showing 50 of N. Type more to narrow the search." The design never mentions the cap or the line, so a developer building from it would draw 250 rows. | State that the call asks for 250 agents but the dropdown draws the first 50 (a named value in the settings file) with the "Showing 50 of N" line, and update the matching lines in functional-spec.md W6. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/functional-design/functional-spec.md > W3 step 6 and Rules Summary (last line) | W3 step 6 says a tap on a ring "does nothing yet". HomeScreen.tsx already passes onRingPress and opens GoalsOverlay, and frontend-components.md (GoalsCard) says the goals become buttons when the prop is passed. The two files disagree on what Home does today, and GoalsOverlay is absent from the component hierarchy. | Reword W3 step 6 and the Rules Summary to say the rings are display only unless onRingPress is passed, name Home as the place that passes it to open the planned visits, and add GoalsOverlay (owned by U4) to the hierarchy as a consumer of that prop. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/functional-design/frontend-components.md > HeroBanner and PerformanceMetricsCard Props | Listed props do not match the code. The design gives HeroBanner `premiumVolume`, `agencyCount`, `officeCount`, `state` and PerformanceMetricsCard `metrics`, `reportMonth`, `state`. The code takes only `state` (BlockState of RepStats) and `onRetry` on both, plus `onViewCallPlan` on the card. | Replace the prop lists with the real ones: `state`, `onRetry` (and `onViewCallPlan` for the card). | New |
| R-04 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/functional-design/frontend-components.md > PerformanceMetricsCard footer | The design puts "As of" on the left and the View Call Plan button on the right. In PerformanceMetricsCard.tsx the As-of text is centred in a half-width cell (flex 1, alignItems center) and the button takes the other half (flex 1). | Describe the footer as two equal halves, As-of text centred in the first and the button filling the second. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u2-home-and-agents/functional-design/functional-spec.md > W1 steps 1 and 3 | W1 lists only open, server switch, pull-to-refresh and Retry as load triggers. HomeScreen.tsx also reloads every block each time Home returns into view (useReturnToView, with a block already loading not restarted) and shows a session retry message with Retry at the top (state.retryMessage, session.restore). Neither behaviour is specified. | Add the reload-on-return rule and the session retry banner to W1, or state they belong to another Unit's design. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| none listed in the stage definition for this pass | Not run | Checks were made by reading the six named components, HomeScreen.tsx and settings.ts against the two design files. |

### Summary

The revision matches the code on the points the person named: stacked goals with the optional onRingPress, the HeroBanner artwork and count tiles, the MetricTile palettes and icons with tone in words only, the AppHeader layout and "Version 2.0.6" taken from APP_VERSION, and the 30 and 130 targets. The remaining gaps are a search row cap the design never states and a few prop, footer and reload details that differ from the code. None blocks a developer from building the unit.
