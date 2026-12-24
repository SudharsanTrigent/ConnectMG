# Frontend Components: u2-home-and-agents (U2)

Upstream inputs: `unit-of-work.md`, `stories.md`, `requirements.md`, `components.md`, `mockups.md`, `interaction-spec.md`, `design-system-mapping.md`, `functional-spec.md`. Answers Q1 to Q6 are in `functional-design-questions.md`. Portrait iPad size (810 by 1236) is the reference frame; landscape is a later priority. Colours come from the theme tokens (contract C3); no component writes a colour value.

## Component Hierarchy

```
HomeScreen (replaces the Home placeholder in MainTabs)
  HeroBanner
    PremiumVolume
    CountTile (Agencies)
    CountTile (Offices)
  PerformanceMetricsCard
    PeriodSwitch (Monthly, YTD, ITD)
    MetricTile x 6
    AsOfFooter
    ViewCallPlanButton
  GoalsCard (the two goals stacked)
    GoalRing (Visits this Week)
    GoalRing (Visits this Month)
  NearbyAgentsCard
    RefreshButton
    AgentRow x up to 8
    LocationOffNotice
  RecentlyViewedCard
    AgentRow x up to 19
AppHeader (from U1, restyled by this Unit)
  SearchButton, ThemeButton, ServerButton, ProfileButton
  ProfileMenu (name, email, Logout, app version)
  HeaderSearch (switched on by this Unit)
    SearchResultsDropdown
      SearchResultRow
Hooks and view models
  useRemoteData (from U1), useRepStats, useVisitCounts, useNearbyAgents, useRecentAgents, useAgentSearch
Providers (domain and data, no screens)
  Metrics (C6), AgentDirectory (C5), LocationProvider (C4)
```

## Components

### HomeScreen
- Props: none (a tab screen). Reads the selected server from Session.
- State: one state per block (functional-spec State Machine), the selected period, nothing else.
- Layout, from the Figma frame: hero banner on top, then the Performance Metrics card beside the Goals card, then the Nearby and Recently viewed cards below the fold. Pull-to-refresh reloads all blocks.
- The Performance Metrics card and the Goals card share one row that wraps. The metrics card grows twice as fast as the Goals card (grow 2 from a 480-point base, against grow 1 from a 240-point base), so on a narrow screen the Goals card moves under the metrics card.
- Reloads all blocks on a server switch (W1 step 6).

### HeroBanner
- Props: `premiumVolume` (display text), `agencyCount`, `officeCount`, `state` (loading, loaded, empty, error).
- The banner is drawn on the Figma hero artwork (gradient, soft circles and wave lines) from `assets/images`: the light portrait or light landscape image by the screen's shape, and the dark image in dark mode. The brand colour shows while the image loads.
- On the left, an icon and the label "Premium Volume" sit above Premium Volume as a large number (for example 100.2K). On the right are two count tiles, Agencies and Offices, each with its own icon, the number and the label, on a light see-through panel. The row wraps on a narrow screen.
- Each count tile is read out as "<label>: <value>".
- States: loading uses skeleton blocks; empty shows "No statistics for last month"; error shows the failure message with Retry and keeps the old numbers. When old numbers are kept, they show with a note that the statistics failed and a Retry.

### PerformanceMetricsCard
- Props: `metrics` (the three `PeriodMetrics`), `reportMonth`, `state`, `onRetry`, `onViewCallPlan`.
- State: the selected period (Monthly, YTD, ITD), starting on Monthly.
- The period switch sits in the card's title row, on the right.
- Six tiles in a grid that wraps, each at least 220 points wide: New Business Apps, Loss Ratio, Written Premium, Inforce Policy Count, Requotes, Penetration.
- The footer shows "As of <year> <month>" on the left and the View Call Plan button, with a list icon, on the right. The button opens the Call Plan tab.
- Switching the period never sends a call.

### MetricTile
- Props: `label`, `display`, `tone`, `palette`, `icon`.
- Each tile has its own tint and text colour from the theme: New Business Apps sky, Loss Ratio mint, Written Premium violet, Inforce Policy Count teal, Requotes amber, Penetration rose. The label is at the top left, the tile's icon in a round badge at the top right, and the value large below in the tile's text colour.
- The tile draws no tone dot or bar. The tone is announced in words only ("good", "fair", "watch", "poor"), as part of the tile's label "<label>: <value>, <tone word>".

### GoalsCard and GoalRing
- Props per ring: `title`, `badge`, `current`, `target`, `tone`, `state`.
- The card shows the two goals stacked, week first, each on its own tinted panel: green for the week and purple for the month.
- Each panel has the badge at the top, then a 96-point progress ring filled to `current / target`, capped at full, with a dot at the end of the arc. The number inside is the real count. Below the ring are the goal's title and "<current>/<target>". The week ring is green and the month ring uses the brand colour.
- Each goal is read out as "<title>: <current> of <target>".
- A goal is not tappable in this Unit (Q2). The card takes an optional `onRingPress(period)`; when U4 passes it, each goal becomes a button labelled "<title>, planned visits" that opens that period's planned visits. Without it the goals are display only.
- A failed count shows its own Retry and keeps the old number.
- Targets come from the app settings file (30 and 130).

### NearbyAgentsCard
- Props: `agents` (up to 8 `AgentSummary`), `state`, `onRefresh`, `onRetry`, `onOpenAgent`, `locationState`.
- Shows each agent as an `AgentRow`: name, agent number, city and state, a status chip, and an arrow. A tap opens the agent (functional-spec W5 step 4).
- The refresh button re-reads the position and the nearby search; it shows a spinner while it runs.
- States: loading (skeleton rows), empty ("No agents within 250 m."), error (message with Retry, old list kept), and `LocationOffNotice`.

### LocationOffNotice
- Shown when permission is refused or the position is unreadable. Says "Location is off" and offers "Open settings", which opens the tablet's settings for the app. The rest of Home is unaffected. When the rep returns from settings the card reloads.

### RecentlyViewedCard
- Props: `agents` (up to 19 `RecentAgent`), `serverCode`.
- Shows the selected server's list, newest first, as `AgentRow`s. Empty state: "No agents viewed yet." It reads storage, so it never shows a loading state or an error.

### AgentRow
- Props: `agentNumber`, `name`, `city`, `state`, `status`, `onPress`.
- A row at least 44 points high. Status chip text spells out Active, Suspended or Cancelled and does not rely on colour alone.

### AppHeader (restyled)
- The bar starts below the tablet's status bar. On the left is the ConnectMGA wordmark, or a back pill "‹ <label>" when a screen asks for one. The screen title is centred on the screen, whatever the widths of the left and right parts.
- On the right are four round 44-point buttons: Search, Theme (moon), Server (an icon above the server code, for example TX), and Profile (the user's initial).
- Profile opens a menu under the bar: the initial in a ring, the full name in capitals and the email, then Logout, then a footer "Version 2.0.6". The version comes from `APP_VERSION` in the app settings file, the same as the Flutter app (`app_strings.dart`). Choosing Logout closes the menu and opens the logout confirmation.

### HeaderSearch and SearchResultsDropdown
- The header's Search button opens and closes the search under the bar. It is a field with a search icon, the hint "Producer # or Name", and a clear button.
- State: the text, the results, loading, and the text of the latest search.
- Nothing runs below 3 characters. The dropdown floats under the field and shows a loading row, then up to 250 `SearchResultRow`s in a scrolling list, or nothing when there is no match (a message "Producer Not Found!" shows instead).
- A tap on a result closes the dropdown, clears nothing in the field, and opens the agent (W5 step 4).
- Accessibility: the field label is "Search producers by number or name"; the dropdown is announced as a list with its count; each row's label is "<name>, number <agent number>, <city>, <status>".

### SearchResultRow
- Props: `agent` (`AgentSummary`), `onPress`. Shows the name, the agent number, the city and state, and the status chip.

## Form Validation

| Field | Rule | Message |
|-------|------|---------|
| Header search | Nothing is sent below 3 characters after trimming | None; the dropdown stays hidden |
| Header search | A whole number above 99999 is an agent number search; anything else is a name search | None |
| Header search result | A row without an agent number cannot be opened | "Error: Agent number is missing" |

## Server and Session Integration Points

- Every call goes through `gateway.send` (contract C2) with the selected server code. Reads are in the guard's allow-list: R4 (`visitStats`), R5 (`locationSearch`), R6 (`nameSearch`), R7 (`agentAccess`) and R8 (`mobile_mktg_rep`).
- Home and the header search listen to the `serverChanged` signal (contract C1) to reload and to clear results.
- The recently viewed lists and the last viewed agent are saved in the local store from U1, per server for the lists.
- Location uses the tablet's position through the C4 `LocationProvider`; the platform library for position and permission is chosen in NFR Requirements.
- U6 uses `addRecentlyViewed`, `record(agentNumber, forceRefresh)` and the last viewed agent from this Unit.

## Accessibility

- Every tile, ring and row has a text label. A metric's tone is given in words only; an agent's status is spelled out in words as well as colour.
- Touch targets are at least 44 points. The ring's number is large text and scales with the tablet's text size setting.
- Light and dark themes use the same layout; only tokens change.

## Assumptions & Open Questions

- The component names, the card order below the fold and the tone words are proposals for Code Generation; the Figma Home frame is the layout reference. [assumption]
- The Figma frames for the Home loading, empty and error states were read by name only. [assumption]
- The View Call Plan button switches to the Call Plan tab, which U4 has now built. [assumption]
