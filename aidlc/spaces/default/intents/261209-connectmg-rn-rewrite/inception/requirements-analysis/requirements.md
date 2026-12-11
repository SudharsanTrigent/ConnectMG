# Requirements: ConnectMG (DASH rewrite in React Native)

Upstream inputs: `intent-statement.md`, `scope-document.md`, `business-overview.md`, `architecture.md`, `code-structure.md`, `api-documentation.md` (code knowledge base) and `team-practices.md`. Source tags: `[Q<n>]` are answers in `requirements-analysis-questions.md`; `[desc]` is the request description; `[RE]` is the code knowledge base from the Flutter scan; `[practices]` is `team-practices.md`.

## Intent Analysis

- Goal: give insurance marketing reps the DASH (Digital Agent Sales Helper) workflow on Android tablets and iPads, with light and dark mode, in one maintainable React Native and TypeScript codebase, against the unchanged Texas and Florida back ends. Sources: `intent-statement.md`, [desc].
- Type: migration (a rewrite of an existing app) with a new UI from the Figma v2.0 exports. Complexity: standard to complex, because of the map, route optimization, background location job and server-write safety rules. Source: `scope-document.md`, [RE].
- The Flutter code is the source of truth for logic and API flow, over the older API document. Source: [desc].
- The first release has the five screens: login, home, call plan, prospects, summary. Source: `scope-document.md`.

## Functional Requirements

### FR1 Platform and app shell

- **FR1** The app runs on Android tablets and iPads in light and dark mode against the Texas and Florida servers. [desc] `scope-document.md`
- **FR1.1** The app installs and runs on Android tablets and iPads, on the OS versions the project's React Native version supports. [desc] `constraint-register.md`
  - Given a supported Android tablet or iPad, when the app is installed and opened, then the splash screen shows and then the login or home screen appears.
- **FR1.2** The app has Light, Dark and Follow system themes. The rep's choice is saved on the tablet and applies on the next start. [Q6]
  - Given the rep picks Dark, when the app is closed and reopened, then it opens in Dark.
- **FR1.3** Every screen follows the Figma v2.0 exports for the light and dark themes. [desc] [RE]
- **FR1.4** The rep can switch between the Texas (`TX`) and Florida (`FL`) servers. The choice is saved, defaults to `TX`, selects the server base address and its credentials for every call, and clears the agent caches on switch. [desc] [RE]
  - Given the rep switches to `FL`, when the home data reloads, then every call goes to the Florida server and the "recently viewed" list shown is the Florida list.
- **FR1.5** A failed server call or lost connection shows a clear message with a Retry button, keeps what is already on screen, and keeps the already-loaded call plan readable. Loading, empty and error states are shown separately. [Q8] [RE]

### FR2 Login

- **FR2** The rep can sign in and sign out. [desc] [RE]
- **FR2.1** The login screen takes a username and password and rejects an empty username. [RE]
  - Given an empty username, when the rep taps Sign in, then an error names the field and no call is sent.
- **FR2.2** Sign-in sends the username and password to the selected server's login call. A successful response (with a full name and email) is saved as the signed-in user record. [RE]
- **FR2.3** A failed sign-in shows the server's message with technical prefixes removed (for example "Password is incorrect."). [RE]
- **FR2.4** The username and password are stored in the device's secure keychain or keystore so the rep signs in once. Passwords are never stored in plain text, in code, in logs, or in documents. [Q1] [practices]
- **FR2.5** At start-up, a saved user record sends the rep to Home and none sends the rep to Login after a 2-second splash. [RE]
- **FR2.6** Sign-out clears the user data and the stored credentials from the tablet, and keeps the prospect files. [RE]

### FR3 Home

- **FR3** Home shows the rep's overview and nearby agents. [desc] [RE]
- **FR3.1** Home shows the rep's statistics for the previous month, read from the reports call. [RE]
- **FR3.2** Home shows the number of completed visits for the current week and the current month. [RE]
- **FR3.3** Home lists agents near the tablet's position (a 250 m search, 8 agents) and the recently viewed agents for the selected server. [RE]
- **FR3.4** Home has the Switch District control (the TX and FL server switch in FR1.4). [desc] [RE]
- **FR3.5** Home has Theme Change (FR1.2) and Logout (FR2.6). [desc]

### FR4 Call plan

- **FR4** The rep can plan, optimize and work a week of agent visits. [desc] `scope-document.md`
- **FR4.1** A week picker (Monday to Friday) shows which weeks already have a call plan and offers Create, Edit or Work. [RE]
- **FR4.2** Set Region: the rep picks the search centre from the tablet's GPS or a typed place (geocoded through Google). [desc] [RE]
- **FR4.3** The rep filters agents by status (Active, Suspended, Cancelled), "assigned to me", a radius of 10 to 1000, and up to 200 agents, then searches. [RE]
- **FR4.4** Search results show in a list view and a map view, and the rep can filter the list by name or number. [desc] [RE]
- **FR4.5** The rep adds agents to weekdays. An agent can be scheduled on only one day of the week. The rep can reorder and remove agents within a day. [RE]
  - Given an agent is already on Tuesday, when the rep adds the same agent to Thursday, then the app refuses and says the agent is already scheduled.
- **FR4.6** Optimize Routes builds a driving route per weekday through the Google directions call with waypoint reordering. A route needs at least 2 waypoints to reorder, a day with one agent is trivial, and an origin more than 100 km from the agents' centre is dropped. [desc] [RE]
- **FR4.7** Create Call Plan sends the week's visits to the server, and refuses when the week already has visits or has no agent. This call changes server data and is blocked in development and test builds (FR8). [RE] [Q9]
- **FR4.8** Work view shows the saved week, lets the rep tick agents as visited for the current and future weeks, and shows the route overlay. Ticks are stored on the tablet only. [RE]

### FR5 Prospects

- **FR5** The rep can import and browse prospect agencies stored on the tablet. [desc] [Q5]
- **FR5.1** The rep imports `.xlsx` and `.csv` files, keeps several files, and picks which one to view. [Q5]
- **FR5.2** An imported file needs a header row with Agency, Address, City, State and County (case-insensitive, partial match allowed). Optional columns are contact, rank, zip, country, phone, email and note. Blank rows are skipped. A file missing a required header is rejected with a message naming the missing header. [RE] [Q5]
- **FR5.3** The rep can search, sort and page (10, 25, and so on, or All) the imported rows. [Q5] [RE]
- **FR5.4** The rep can open a prospect's address in a maps app. [RE]
- **FR5.5** Prospect data stays on the tablet and no server call is made for it. [Q5] [RE]

### FR6 Summary

- **FR6** The Summary screen shows one agent and lets the rep update it. [desc] `scope-document.md`
- **FR6.1** Summary shows the agent's contact and address data, store hours, status and suspension, contract status, licenses, last visit, marketing advice notes and contacts, read from the agent record call. [RE]
- **FR6.2** Edit agent info (email, phone, premium volume, store hours) sends only the changed fields, with premium volume as digits left-padded with zeros to 12 characters and hours as text for changed days only. This call changes server data and is blocked in development and test builds (FR8). [desc] [RE]
- **FR6.3** Notes: the rep picks a note type and reason code and enters note text, which must not be empty. The notes feature is built in this phase, and its call is blocked in development builds (FR8). [Q3] [Q9] [RE]
- **FR6.4** Rater: the rep sets the agent's comparative rater from the Flutter option list (including None and Other). The call changes server data and is blocked in development and test builds (FR8). [desc] [RE]
- **FR6.5** Competitors: the rep picks any number of competitors, and `0` is sent when none is picked. The call changes server data and is blocked in development and test builds (FR8). [desc] [RE]
- **FR6.6** Edit contact: the rep adds, edits or deletes up to 5 contact slots (name, title, email). Deleting a slot sends empty values for it. The calls change server data and are blocked in development and test builds (FR8). [desc] [RE]
- **FR6.7** Check-in: allowed only when the rep is not already checked in elsewhere and the agent appears in the 250 m nearby list. The visit type is `C` (with a visit id) when the agent is on today's saved plan, otherwise `A`. [Q2] [RE]
  - Given the rep is not checked in and the agent is within 250 m, when the rep taps Check in, then the check-in call is sent with the current date and time.
  - Given the rep is already checked in at another agent, when the rep taps Check in, then the app refuses and names the agent already checked in.
- **FR6.8** Check-out: the rep can check out of the current agent. [Q2] [RE]

### FR7 Location job and automatic check-out

- **FR7** After a check-in, the app checks the rep's location on a recurring background job and checks the rep out automatically when no agent remains nearby. [Q4] [Q10]
- **FR7.1** After check-in, a background recurring job runs every 247 seconds. Each run makes the location search call. [Q4] [Q10]
- **FR7.2** When the checked-in agent is missing from the search results (the 1200 m list, about 1.2 km) on 4 consecutive runs, the app sends an automatic check-out. A run that finds the agent resets the count. [Q4] [Q10] [RE]
  - Given the rep is checked in, when 4 consecutive runs do not find the agent within about 1.2 km, then the app checks the rep out.
  - Given the agent is found on the third run, when the next run finds the agent too, then the count is 0 and no check-out is sent.
- **FR7.3** The job stops when the rep checks out (manually or automatically) or signs out. [RE]
- **FR7.4** The app asks for the location permission it needs for a background job, and when it is refused the app tells the rep that automatic check-out is not available and keeps manual check-out. [Q4] [Q10]

### FR8 Server write safety

- **FR8** No data-changing call reaches the Texas or Florida servers during development and testing, except the calls named in FR8.2. [Q9] [practices]
- **FR8.1** Every server call is classified read or write by its `action` or `Table` value, not by its HTTP method, because almost every call is a form POST. [RE]
- **FR8.2** In development and test builds the only write calls allowed on the real servers are check-in, check-out and the automatic check-out (Texas and Florida). Notes are not allowed. Every other write call (create call plan, update visits, agent info, rater, competitors, contacts, notes) is blocked and answered from mock responses. [Q9]
- **FR8.3** Automated tests always use mock server responses and never reach the real servers. [practices] [Q3]
- **FR8.4** The server logins and the Google Maps key come from build-time configuration supplied by the project owner. No developer keeps copies and none are written in code, logs or documents. [Q7] [practices]

## Non-Functional Requirements

- **NFR1** Security: credentials are held only in the device's secure storage; no secret appears in source, logs or documents; request headers and bodies containing credentials are never logged. [Q1] [Q7] [practices]
- **NFR2** Reliability: every server call has a timeout and a visible failure state with Retry; a failed check-in or check-out never leaves the screen showing a wrong checked-in state. [Q8] [RE]
- **NFR3** Testability: tests are written after the code for each layer, with at least 80% line coverage, using Jest and mock server responses. [practices]
- **NFR4** Maintainability: code follows the `src/` layout (config, core, data, domain, presentation), strict TypeScript, and passes lint, format and type checks before a change is merged. [practices] [desc]
- **NFR5** Compatibility: the app supports Android tablets and iPads on the OS versions the project's React Native version supports. [desc] `constraint-register.md`
- **NFR6** Privacy: prospect files and saved credentials stay on the tablet; prospect data is never sent to a server. [Q5]
- **NFR7** Performance targets are assumptions to confirm, listed under Assumptions & Open Questions. [assumption]

## Constraints

- Backend unchanged; Texas and Florida servers; Flutter code is the source of truth. [desc]
- The Flutter source under `reference/flutter-windows/Amwins Dash App` is read-only. [desc] [practices]
- The delivery limit is at most 3 weeks of development with 2 developers (about 240-270 hours), against a rough estimate of 400-555 hours for the full scope. `scope-document.md`
- Passwords and API keys are never stored in code or in AI-DLC documents. [desc]
- iOS and Android restrict background work: the 247-second job needs background location permission, Android shows a visible notification while it runs, and iOS may run it less often than every 247 seconds or pause it when the app is closed. [Q4] [RE]

## Out of Scope

- Anything beyond login, home, call plan, prospects and summary, apart from check-in and check-out. `intent-statement.md` [Q2]
- SMS to agents, email drafts and the production drilldown by prefix (only check-in and check-out are added). [Q2]
- Backend or API changes. [desc]
- Phone-size layouts. [desc]

## Assumptions & Open Questions

- Performance targets are not given. Proposed: sign-in to Home within 3 seconds, and search results within 5 seconds, on a good connection. [assumption]
- The layout follows the orientation of the Figma frames. [assumption]
- Home statistics (previous month) and visit counts stay on the Home screen as in Flutter, since the Figma Home screen is the reference. [assumption]
- The exact test agent for check-in and check-out on the real servers is not known yet. The agents allocated to the test account's districts load, and the data is reverted through the Web App. [Q9] [assumption]
- The unit of the call plan search radius (10 to 1000) is not stated in the code and needs the API owner. [RE] [assumption]
- The Figma exports cover loading, empty and error states for each screen. [assumption]
- The permanent project rule "NEVER send data to the Texas or Florida servers during development or testing" conflicts with FR8.2. It needs updating through the learnings step. [Q9] [assumption]
