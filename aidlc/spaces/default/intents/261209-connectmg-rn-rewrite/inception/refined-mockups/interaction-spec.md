# Interaction Spec: ConnectMG

Upstream inputs: `stories.md`, `requirements.md`, `team-practices.md`, `mockups.md`. Source tags: `[Figma]`, `[Q<n>]` (answers in `refined-mockups-questions.md`), `[US..]` (stories), `[FR..]` (requirements).

## Navigation

| Element | Behavior | Source |
|---------|----------|--------|
| Bottom tabs: Home, Prospects, Call Plan, Summary | Tap switches the tab and keeps each tab's own state | [Figma] |
| Back pill (child screens) | Returns to the previous step of the flow (Set Region to Call Plan, Search Results to Set Region, Optimize Routes to Search Results) | [Figma] |
| Server button (TX or FL) | Opens Switch District; confirming switches the server, clears agent caches and reloads the screen | [Figma] [FR1.4] [US3.4] |
| Theme (moon) button | Opens Theme Change with Light, Dark and Follow system; the choice is remembered | [Figma] [Q1] [FR1.2] [US1.2] |
| Profile button | Opens the profile with Logout (confirm before signing out) | [Figma] [US2.5] |
| Search button | Header search for agents by name or number | [Figma] [Q1] |

Orientation: portrait only for now; landscape is a later second priority. [Q2]

## Screen States (all screens)

Every screen that loads data has four visible states, designed from the design system tokens. [Q3]

| State | Treatment | Source |
|-------|-----------|--------|
| Loading | Skeleton blocks in `bg/border` on `bg/surface`, or a spinner in `brand/primary-hi` for a button | [Q3] |
| Empty | Round tinted icon (`tint/blue`), a short message such as "No call plan created", and the next action | [Figma] [Q3] |
| Error | `status/danger` icon, a plain message, and a Retry button; content already loaded stays on screen | [Q3] [US1.4] |
| Partial | Loaded parts show; the failed part shows its own error tile | [US3.2] |

## Flows

### Sign in [US2.1 to US2.4]
1. Rep enters username and password and taps Login.
2. An empty username shows a field error and sends nothing.
3. On success the rep reaches Home. On failure a plain message shows without technical prefixes.
4. At app start a saved session goes to Home after the 2-second splash; none goes to Login.

### Create a call plan [US4.1 to US4.7]
1. Call Plan home: pick a week with the arrows and a day chip, then tap Create.
2. Step 1 Set Region: type a place or use the locate button, set the filters and radius, tap Show Results.
3. Step 2 Search Results: plus button adds an agent to the selected day; an agent already scheduled shows a green check and cannot be added to another day; red minus removes; drag handle reorders. Switch between List View and Map View.
4. Step 3 Optimize Routes: the route and numbered stops appear per day; Back to List returns.
5. Step 4 Create Call Plan: sends the week. A week that already has visits shows "Call plan already exists for this week". In development builds this call is blocked and answered from a mock. [FR4.7] [FR8.2]

### Check in and check out [US7.1 to US7.5]
1. The Check In switch sits on the Summary agent card. [Figma]
2. Switching on asks "Check in at this agent?" with Check in and Cancel; switching off asks "Check out?" with Check out and Cancel. [Q4]
3. The switch is disabled with a one-line reason when the check is not allowed: the agent is not within 250 m, or the rep is already checked in at another agent (the reason names that agent). [Q4] [FR6.7]
4. A failed call keeps the switch in its previous position and shows Retry. [US7.2]
5. After check-in a background job runs every 247 seconds; after 4 consecutive misses of the agent within about 1.2 km the app checks out automatically and shows a notice that it did. [FR7] [US7.4]
6. If background location permission is refused, a message says automatic check-out is not available, and the switch still works. [US7.5]

### Prospects [US5.1 to US5.3]
1. Browse Files opens the file picker for `.xlsx` and `.csv`; a file missing a required header is rejected with a message naming the header. [FR5.2]
2. The file picker lists imported files; Delete removes the selected file after a confirmation. [Figma] [Q1]
3. Search and sort the table; the page size control offers 10, 25 and All. [FR5.3]
4. Tapping a row opens the detail sheet; "Open in Google Maps" opens a maps app; the phone and email buttons open the phone and email apps. [Figma] [Q1]

### Summary edits [US6.2 to US6.6]
1. Edit, Notes, Rater, Competitors and Edit contact each open their own sheet or screen from the Summary screen. [Figma]
2. Saving sends the call; empty note text shows an error and sends nothing. [US6.3]
3. In development builds these calls are blocked and answered from a mock, and the sheet shows a short notice that the change was not sent. [FR8.2] [assumption]

## Confirmations

- Check in and check out: confirm before sending. [Q4]
- Sign out, delete a prospect file, delete a contact: confirm and name what is affected. [US2.5] [US6.6]
- No confirmation for read-only actions and navigation.

## Responsive Behavior

- Portrait iPad and Android tablet widths only for the first release. Layouts use the Figma frame (810 wide) as the reference and scale to other tablet widths with the same card stack. [Q2] [assumption]
- Landscape layouts are a later second priority. [Q2]

## Assumptions & Open Questions

- The development-mode "not sent" notice is a proposal. [assumption]
- The behavior of the header search and the profile button is not described in the requirements. [assumption]
- Frames I read by name only (Switch District, Logout, Theme Change, Summary sub-screens, dark mode) are assumed to follow the same patterns as the frames I read. [assumption]
