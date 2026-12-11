# Business Overview

Sources: `reference/flutter-windows/Amwins Dash App/lib/` (Flutter source of truth), the React Native project at the repo root. Details of the scan are in `inception/reverse-engineering/developer-scan.md`.

## Business Domain

DASH (Digital Agent Sales Helper) is a field-sales tool for insurance marketing representatives ("reps") of an auto-insurance wholesaler that runs two regional back-end systems called OSIS: a Texas server (`TX`) and a Florida server (`FL`). A rep owns a book of independent insurance agencies ("agents", identified by an agent number). The rep visits those agencies, logs the visits, keeps notes and contact data current, and tracks production statistics for each agency.

The Flutter app is a Windows desktop port of an older Titanium/Alloy mobile app (many comments say "Equivalent to Alloy.Globals..."). The current intent is to rewrite it as a React Native TypeScript app (ConnectMG) for Android tablets and iPads, in light and dark mode, against the same unchanged back end.

## Users

- **Marketing rep (the only role in code)**: logs in with an OSIS username and password. Security tags returned at login are stored but not used to hide features in the code read.

## Key Functionality (five in-scope screens)

1. **Login**: username and password, form validation (the login screen requires a non-empty username; a password rule with a 6-character minimum exists in `Validators` but its use in the password field widget was not read), server error text shown in a snackbar after cleanup of the technical prefix. Splash screen waits 2 s then routes to Login or Home depending on whether saved user data exists.
2. **Home**: rep statistics for the previous month (agency count, office count, written premium, policies in force, new business, requote counts, incurred loss and earned premium for loss ratio, month/year/inception views, colors by percentage change), weekly and monthly completed-visit counts, the list of agents near the rep's GPS position (250 m search, 8 agents) and recently viewed agents (kept separately for TX and FL), and the TX/FL "OSIS Server" switch. A map modal shows nearby agents.
3. **Call Plan**: week picker (Monday to Friday), shows which weeks have a plan, and offers Create, Edit or Work.
   - **Build / set region**: choose the search centre (current GPS or a typed place geocoded by Google), filters (status Active, Suspended, Cancelled; "assigned to me"; radius 10 to 1000; up to 200 agents), then search.
   - **Result list and map views**: add agents to a weekday (an agent can be scheduled only once in the week), reorder within a day, remove, and filter the list by name or number.
   - **Optimize routes**: one Google Directions route per weekday with waypoint reordering, then create the call plan.
   - **Work**: view the saved week, tick agents as visited (current and future weeks only), see routes and send an SMS or email for an agent.
4. **Prospects**: upload a spreadsheet (`.xlsx` or `.csv`) of prospect agencies, keep several files, search, sort, page (10, 25, ... or All), and open an address in Google Maps. All of this is local to the device.
5. **Summary** (agent detail): contact and address data, store hours, status and suspension, contract status, licenses (E and O), last visit, production metrics with drilldown by prefix, marketing advice notes (last 6 months), notes, rater, competitors, contacts (up to 5), edit agent info (email, phone, premium volume, hours), check-in and check-out, SMS and email actions, and a link to the agent's statistics web page.

## Business Rules and Validations (from code)

- Server selection: `TX` by default; `FL` selectable; the choice decides the base URL and the Basic credentials used for every call, scopes the "recently viewed" list, and clears agent caches on switch.
- A call plan for a week cannot be created if the server already holds visits for that week ("Call plan already exists for this week"); at least one agent is needed ("Please add at least one agent").
- An agent can be added to only one day of the week in the scheduler.
- Removing an agent in edit mode sends a visit status update to cancelled (`C`) for that visit only when it has a visit id; agents added locally are just dropped.
- Check-in is allowed only when the rep is not already checked in elsewhere and the viewed agent appears in the 250 m nearby list; visit type is `C` (planned, with visit id) when the agent is in today's saved plan, otherwise `A`.
- Auto check-out: when the rep is checked in and the agent no longer appears in the 1200 m list for more than 3 consecutive status checks, check-out is sent.
- Mobile number for SMS must be 10 digits (non-digits stripped); SMS goes to `+1<number>`. Email must match a basic address pattern; a sender email is stored per rep.
- Contacts: five slots; deleting a contact sends empty strings for that slot.
- Premium volume is sent as digits left-padded with zeros to 12 characters; hours are sent as HHMM times 10000 text and only for changed days; phone is sent as all three parts if any changed.
- Competitors: `0` is sent when none is selected.
- Rater options: ITC, AmWINS Rater, Quick Quote, FSC, Quomation, one more option, Accu-Auto, CCI, EZLYNX, PL Rater, Other, None.
- Note types: TELEPHONE CONTACT, EMAIL CONTACT, PERSONAL CONTACT (CSR), PERSONAL CONTACT (AGT); reason codes A New Appointment/Train, B New Appointment/Follow-up, C Low Volume, E Underwriting Request, F Claims Request, G Loss Ratio, H Agent Request, I Marketing Call, J Other. The note text must not be empty.
- Prospect upload: header row required with Agency, Address, City, State, County (case-insensitive, partial match allowed); optional contact, rank, zip, country, phone, email, note columns; blank rows skipped.
- Report date is always the previous month; a username special case (`aarmstrong` or `davids` shown as `jerrym` for stats) exists.

## Flow From Call Plan to Prospects to Summary

Call Plan, Prospects and Summary are three tabs of one main layout (Home is the first tab). Call Plan chooses agents and days; selecting an agent anywhere stores `lastPlaceViewedID` (`<agentNumber>:XXXXXX`) and the Summary tab loads that agent. Prospects are separate, uploaded data; the prospects view model and repository make no server call, and no code was found that passes prospects into the call plan (they are searchable, sortable and linkable to Google Maps; the prospects screen itself was only skimmed). See `architecture.md` Interaction Diagrams.

## Data Safety Constraint for This Project

The person requires that no data is ever sent to the Texas or Florida servers during development and testing, no call plans are created with the test account, and only login and reading calls are allowed. The WRITE calls are listed in `api-documentation.md` (W1 to W10, plus the Clickatell SMS call).

## UI Reference

Figma exports under `aidlc/spaces/default/knowledge/documents/figma/{light,dark}/` (names only were read): 1 Login, 2 Home (2.1 Home Screen, 2.2 Switch District, 2.3 Logout, 2.4 Theme Change), 3 Call Plan (3.1.1 and 3.1.2 Set Region, 3.2 list view, 3.2.2 map view, 3.3 Optimize Routes, 3.4 selection), 4 Prospects, 5 Summary (5.1, 5.2, 5.3.1 Edit, 5.3.2 and 5.3.2.1 Notes, 5.4 Rater, 5.5 Competitors, 5.6 Edit contact). The Flutter app has no dark theme.
