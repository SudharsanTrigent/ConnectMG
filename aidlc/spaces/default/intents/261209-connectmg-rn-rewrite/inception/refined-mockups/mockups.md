# Mockups: ConnectMG

Upstream inputs: `stories.md`, `requirements.md`, `team-practices.md`. Rough mockups were skipped, so there are no `wireframes.md` or `user-flow.md`; the approved Figma v2.0 exports are the mockups. Source tags: `[Figma]` is the Figma export under `aidlc/spaces/default/knowledge/documents/figma/` (light and dark folders with the same screens); `[Q<n>]` are answers in `refined-mockups-questions.md`; `[US..]` are stories in `stories.md`.

## Frame and Navigation

- Frame size: portrait iPad, 810 by 1236. Landscape is a later second priority. [Figma] [Q2]
- Header on every main screen: DASH wordmark (left), screen title (centre), then four round buttons: search, theme (moon), server (TX or FL), profile (initial). Child screens replace the wordmark with a back pill, for example "Call Plan" on Set Region. [Figma]
- Bottom tab bar with four tabs: Home, Prospects, Call Plan, Summary. [Figma]
- Both themes use the same layout; only the tokens change (see `design-system-mapping.md`). [Figma]

## Screens

### 1 Login [US2.1, US2.2, US2.3]
- Full-screen indigo backdrop with road and agent artwork, a DASH badge, and a white card: "Hey, Welcome", title "Login", Username field with person icon, Password field with lock icon and show-password eye, and a full-width Login button. [Figma]
- States to design: empty, typing, loading (button spinner), error (field and message), no internet. [Q3]

### 2 Home [US3.1 to US3.5]
- Hero banner (gradient): Premium Volume (large number, for example 100.2K), then two tiles: Agencies and Offices. [Figma]
- Performance Metrics card with a Monthly, YTD, ITD switch and six tiles: New Business Apps, Loss Ratio, Written Premium, Inforce Policy Count, Requotes, Penetration. Footer shows "As of <year month>" and a "View Call Plan" button. [Figma]
- Goals card with This Week and This Month progress rings (below the fold). [Figma] [Q1]
- Related Figma states: 2.1 Home Screen (extra state), 2.2 Switch District, 2.3 Logout, 2.4 Theme Change. [Figma]

### 3 Call Plan [US4.1 to US4.8]
- 3.0 Call Plan home: hero with "Planning week" (for example Nov 30 - Dec 4), previous and next week arrows, five day chips (Mon to Fri), "0 of 5 days planned" progress, Create and Edit buttons. A card "Create a call plan in 4 steps": 1 Set Region, 2 Search Results, 3 Optimize Routes, 4 Create Call Plan. An "Upcoming Call Plans" card with the empty state "No call plan created". [Figma]
- 3.1 Set Region: back pill to Call Plan, a place search field with clear, search and Reset, a map with layers and locate buttons, and a Filters card: Agents (Active, Suspended, Canceled checkboxes; Active and Suspended on by default), Assigned To (Me or Any Rep), Radius slider from 10 to 1000 (400 shown), then Reset and Show Results. [Figma] [US4.2, US4.3]
- 3.2 Search Results: back pill to Set Region, count (200), a legend (Agent, Active, Suspended, Canceled, Scheduled), a List View and Map View switch, a search field "Search by agent name or number", agent rows (plus button to add, green check when scheduled, rep name, agency name and number, address, a location pin), and below it a Call Plan card with the week switcher, day chips, the day's agents with a red minus to remove and a drag handle to reorder, and the buttons Refine Search and Optimize Routes. [Figma] [US4.4, US4.5]
- 3.2.2 Map view: the same screen with a map instead of the list. [Figma]
- 3.3 Optimize Routes: map with the route line and numbered agent pins, the Call Plan card with day chips (a badge shows the day's stop count), numbered stops, and the buttons Back to List and Create Call Plan. [Figma] [US4.6, US4.7]
- 3.4 Call Plan with selection: the plan with an agent selected. [Figma]

### 4 Prospects [US5.1 to US5.3]
- Search field "Agency or Address or City or County", a file picker (for example sample agents data.xlsx), Browse Files and Delete buttons, a Columns button with the note "Agency, Rank, City, State and County shown. Tap a row for every field.", and a table with sortable columns and a rank badge (A, B, C). [Figma]
- Row tap opens a bottom sheet: agency, contact, rank, address, city, state, county, zip, phone, email, note, a primary "Open in Google Maps" button, and round phone and email buttons. [Figma] [Q1]

### 5 Summary [US6.1 to US6.6, US7.1, US7.2]
- Agent card: avatar, agency name with a status chip (for example Cancelled), email, phone, a Check In switch, a refresh button and an Edit button, then Marketing Rep, Hours, Last Visit, Avg NB per month and Contract (a red NO). [Figma]
- Performance Metrics (Monthly, YTD, ITD) with the same six tiles as Home, an "As of" footer and a Notes button. [Figma] [Q1]
- Cards: Codes (group and code values) and E and O or License (a red "Missing!" with a chevron). [Figma] [Q1]
- Related Figma states: 5.1 and 5.2 Summary (scrolled), 5.3.1 Edit, 5.3.2 and 5.3.2.1 Notes, 5.4 Rater, 5.5 Competitors, 5.6 Edit contact. [Figma]

## Review Coverage

I read these Figma frames in detail (light mode): Login, Home, Call Plan, Set Region, Search Results list, Optimize Routes, Prospects and Summary, plus the theme token pages. The other frames (Switch District, Logout, Theme Change, Search Results map, selection, the Summary sub-screens, and all dark-mode frames) were read by file name only. [assumption]

## Items in the Figma but not in the requirements (Q1)

The person chose to build everything the Figma shows (Q1). These items have no requirement ID yet and need adding to `requirements.md`:
- Home: Goals rings for This Week and This Month, header search, Premium Volume hero with Agencies and Offices.
- Summary: Performance Metrics block, Codes card, E and O or License card, refresh button.
- Prospects: delete a file, Columns picker, phone and email buttons.
- Header: search, quick theme toggle, profile button.

## Assumptions & Open Questions

- The Figma frames I read by name only match their names. [assumption]
- The new items above need requirement IDs, stories and an hours estimate before Construction. The full scope was already about 400-555 hours against about 240-270 available. [assumption]
- The header search and the profile button have no behavior described in the requirements or the Flutter scan summary. [assumption]
