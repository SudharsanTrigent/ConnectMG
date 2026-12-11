# User Stories: ConnectMG (DASH rewrite in React Native)

Upstream inputs: `requirements.md`, `business-overview.md`, `component-inventory.md`, `team-practices.md`. Every story is for persona P1 Marketing Rep (see `personas.md`). All stories are Must Have (answer Q4). Each story is sized for 1 to 3 days (answer Q3). Requirement IDs come from `requirements.md`.

INVEST: each story is independent enough to build and check on its own except where a dependency is named, is negotiable in detail, delivers value to the rep or protects live data, is small, and has testable Given, When, Then criteria.

## Group 1: App Shell and Server Safety

### US1.1 Run on tablets (FR1.1, NFR5) - Must Have
As a Marketing Rep, I want the app to run on my Android tablet or iPad, so that I can work in the field.
- AC1.1.1 Given a supported Android tablet, when I install and open the app, then the splash screen shows and then the login or home screen appears.
- AC1.1.2 Given a supported iPad, when I install and open the app, then the splash screen shows and then the login or home screen appears.
- Depends on: none.

### US1.2 Choose a theme (FR1.2) - Must Have
As a Marketing Rep, I want to choose Light, Dark or Follow system, so that the app is comfortable in any light.
- AC1.2.1 Given I pick Dark, when I close and reopen the app, then it opens in Dark.
- AC1.2.2 Given I pick Follow system and the tablet switches to dark, when the app is open, then it switches to Dark without a restart.
- Depends on: US1.1.

### US1.3 Match the Figma design (FR1.3) - Must Have
As a Marketing Rep, I want every screen to look like the approved design, so that the app is clear and familiar.
- AC1.3.1 Given a built screen, when it is compared with its Figma v2.0 frame in light mode, then each difference is listed and accepted by the designer.
- AC1.3.2 Given a built screen, when it is compared with its Figma v2.0 frame in dark mode, then each difference is listed and accepted by the designer.
- Depends on: US1.2.

### US1.4 Recover from failures (FR1.5, NFR2) - Must Have
As a Marketing Rep, I want a clear message and a Retry button when a call fails, so that a weak connection does not stop my work.
- AC1.4.1 Given the tablet has no internet, when a screen loads, then a message says what happened and a Retry button appears, and loaded content stays on screen.
- AC1.4.2 Given the call plan is already loaded, when the connection drops, then I can still read the loaded call plan.
- AC1.4.3 Given a server call has no answer, when the timeout passes, then the call ends and the failure message shows instead of waiting forever.
- Depends on: US1.1.

### US1.5 Block data-changing calls in development (FR8, FR8.1, FR8.2) - Must Have
As a Marketing Rep, I want development and test builds to block every call that changes server data except check-in and check-out, so that real agent data is never altered by testing.
- AC1.5.1 Given a development build, when any call that creates, updates or deletes data other than check-in and check-out is attempted (create call plan, update visits, agent info, rater, competitors, contacts, notes), then it is blocked and a mock response is returned.
- AC1.5.2 Given a development build, when check-in, check-out or the automatic check-out is sent, then it reaches the selected real server.
- AC1.5.3 Given a call is a form POST, when the guard classifies it, then it uses the call's action or table value and not the HTTP method.
- Depends on: US1.1.

### US1.6 Test against mock servers (FR8.3, NFR3) - Must Have
As a Marketing Rep, I want automated tests to use mock server responses, so that tests never touch real servers.
- AC1.6.1 Given the automated test suite, when it runs with the network disabled, then every test still passes.
- AC1.6.2 Given the automated test suite, when it finishes, then line coverage is at least 80%.
- Depends on: US1.5.

### US1.7 Keep secrets out of code (FR8.4, NFR1) - Must Have
As a Marketing Rep, I want server logins and the Google Maps key supplied at build time, so that no secret sits in the code or documents.
- AC1.7.1 Given the source code and documents, when they are searched for the server logins or the Google Maps key, then none is found.
- AC1.7.2 Given a build made without the build-time configuration, when it starts, then it stops with a message naming the missing setting and not its value.
- AC1.7.3 Given the app runs, when requests and responses are logged, then credentials and the Authorization header never appear in the logs.
- Depends on: US1.1.

## Group 2: Login

### US2.1 Sign in (FR2.1, FR2.2) - Must Have
As a Marketing Rep, I want to sign in with my username and password, so that I can reach my agents.
- AC2.1.1 Given an empty username, when I tap Sign in, then an error names the username field and no call is sent.
- AC2.1.2 Given a valid username and password, when I tap Sign in, then the selected server's login call is sent and I reach Home.
- Depends on: US1.1, US1.7.

### US2.2 See readable sign-in errors (FR2.3) - Must Have
As a Marketing Rep, I want a plain error when sign-in fails, so that I know what to fix.
- AC2.2.1 Given a wrong password, when the server answers with a technical prefix, then I see only the plain message, for example "Password is incorrect."
- AC2.2.2 Given the server cannot be reached, when I tap Sign in, then the failure message and Retry from US1.4 show.
- Depends on: US2.1.

### US2.3 Stay signed in securely (FR2.4, NFR1) - Must Have
As a Marketing Rep, I want to sign in once, so that I do not retype my password every day.
- AC2.3.1 Given I signed in, when I close and reopen the app, then I reach Home without typing my password.
- AC2.3.2 Given I signed in, when the device storage is inspected, then the password exists only in the secure keychain or keystore and not in plain text.
- AC2.3.3 Given the saved credentials are rejected by the server, when the app starts, then I am taken to Login with a message that I must sign in again.
- Depends on: US2.1.

### US2.4 Start at the right screen (FR2.5) - Must Have
As a Marketing Rep, I want the app to open on Home or Login, so that I do not repeat steps.
- AC2.4.1 Given a saved user record, when the app starts, then after the 2-second splash I reach Home.
- AC2.4.2 Given no saved user record, when the app starts, then after the 2-second splash I reach Login.
- Depends on: US2.3.

### US2.5 Sign out (FR2.6) - Must Have
As a Marketing Rep, I want to sign out, so that nobody else can use my session.
- AC2.5.1 Given I tap Logout, when I confirm, then my user data and stored credentials are removed and I reach Login.
- AC2.5.2 Given I have imported prospect files, when I sign out, then the prospect files are still on the tablet.
- Depends on: US2.3.

## Group 3: Home

### US3.1 See last month's statistics (FR3.1) - Must Have
As a Marketing Rep, I want to see my statistics for the previous month, so that I know how my book is doing.
- AC3.1.1 Given I am signed in, when Home loads, then my previous-month figures from the reports call are shown.
- AC3.1.2 Given the reports call returns no rows, when Home loads, then an empty state is shown and not a zero or an error.
- Depends on: US2.4.

### US3.2 See my visit counts (FR3.2) - Must Have
As a Marketing Rep, I want to see completed visits this week and this month, so that I can track my pace.
- AC3.2.1 Given I am signed in, when Home loads, then the weekly and monthly completed-visit counts are shown.
- AC3.2.2 Given one count call fails, when Home loads, then the other count still shows and the failed one keeps its previous value.
- Depends on: US2.4.

### US3.3 See nearby and recent agents (FR3.3) - Must Have
As a Marketing Rep, I want to see agents near me and agents I viewed recently, so that I can jump to them quickly.
- AC3.3.1 Given the tablet's position is known, when Home loads, then up to 8 agents within the 250 m search are listed.
- AC3.3.2 Given I view an agent on Texas, when I switch to Florida, then the recently viewed list shows only Florida agents.
- AC3.3.3 Given location permission is refused, when Home loads, then the nearby list shows a message that location is off and the rest of Home works.
- Depends on: US2.4.

### US3.4 Switch district (FR1.4, FR3.4) - Must Have
As a Marketing Rep, I want to switch between the Texas and Florida servers, so that I can work either district.
- AC3.4.1 Given I switch to Florida, when Home reloads, then every call goes to the Florida server.
- AC3.4.2 Given I switch servers, when the switch completes, then the cached agent records and the last viewed agent are cleared.
- AC3.4.3 Given I close and reopen the app, when it starts, then the last chosen server is still selected, with Texas as the default on first use.
- Depends on: US2.4.

### US3.5 Reach theme and logout from Home (FR3.5) - Must Have
As a Marketing Rep, I want Theme Change and Logout on Home, so that I can find them easily.
- AC3.5.1 Given I am on Home, when I open the Theme Change screen, then I can pick Light, Dark or Follow system.
- AC3.5.2 Given I am on Home, when I open Logout, then I am asked to confirm before I am signed out.
- Depends on: US1.2, US2.5.

## Group 4: Call Plan

### US4.1 Pick a week (FR4.1) - Must Have
As a Marketing Rep, I want to pick a week (Monday to Friday) and see whether it has a call plan, so that I know whether to create, edit or work it.
- AC4.1.1 Given a week has no call plan, when I pick it, then Create is offered.
- AC4.1.2 Given a week has a call plan, when I pick it, then Edit and Work are offered.
- Depends on: US2.4.

### US4.2 Set the search region (FR4.2) - Must Have
As a Marketing Rep, I want to set the search centre from my GPS or a typed place, so that I find agents in the right area.
- AC4.2.1 Given I choose my current location, when I confirm, then the search centre is the tablet's position.
- AC4.2.2 Given I type a place, when the place is looked up, then the search centre is the first result and its full address is shown.
- AC4.2.3 Given the typed place has no result, when I confirm, then a message says so and I stay on the region screen.
- Depends on: US4.1.

### US4.3 Filter and search agents (FR4.3) - Must Have
As a Marketing Rep, I want to filter agents by status, assignment and radius, so that I see only the agents I want.
- AC4.3.1 Given I choose status, "assigned to me" and a radius of 10 to 1000, when I search, then only matching agents are returned, up to 200.
- AC4.3.2 Given I enter a radius outside 10 to 1000, when I search, then a message names the allowed range and no call is sent.
- Depends on: US4.2.

### US4.4 See results in a list and on a map (FR4.4) - Must Have
As a Marketing Rep, I want search results as a list and on a map, so that I can choose by name or by place.
- AC4.4.1 Given results exist, when I open the list view, then I can filter the list by agent name or number.
- AC4.4.2 Given results exist, when I open the map view, then each agent with a position shows as a pin.
- AC4.4.3 Given an agent has no valid coordinates, when I open the map view, then that agent has no pin and still shows in the list.
- Depends on: US4.3.

### US4.5 Schedule agents on weekdays (FR4.5) - Must Have
As a Marketing Rep, I want to place agents on weekdays and reorder them, so that my week is planned.
- AC4.5.1 Given an agent is on Tuesday, when I add the same agent to Thursday, then the app refuses and says the agent is already scheduled.
- AC4.5.2 Given agents are on a day, when I reorder or remove one, then the day shows the new order.
- Depends on: US4.4.

### US4.6 Optimize the route (FR4.6) - Must Have
As a Marketing Rep, I want the best driving order for each day, so that I drive less.
- AC4.6.1 Given a day has at least 2 agents with positions, when I optimize, then the agents are reordered by the route service's waypoint order.
- AC4.6.2 Given a day has one agent, when I optimize, then the route is that one agent and no reorder is done.
- AC4.6.3 Given my saved position is more than 100 km from the agents' centre, when I optimize, then the first agent is used as the origin.
- Depends on: US4.5.

### US4.7 Create the call plan (FR4.7) - Must Have
As a Marketing Rep, I want to save my week as a call plan, so that it is on the server.
- AC4.7.1 Given a week has no visits on the server and I added at least one agent, when I create the plan, then the week's visits are sent in one call.
- AC4.7.2 Given the week already has visits, when I create the plan, then a message says "Call plan already exists for this week" and nothing is sent.
- AC4.7.3 Given a development build, when I create the plan, then the call is blocked and answered from a mock response (see US1.5).
- Depends on: US4.6, US1.5.

### US4.8 Work the week (FR4.8) - Must Have
As a Marketing Rep, I want to tick agents as visited, so that I see my progress.
- AC4.8.1 Given the week is current or future, when I tick an agent, then the tick is saved on the tablet only.
- AC4.8.2 Given the week is in the past, when I open Work, then ticking is not available.
- Depends on: US4.7.

## Group 5: Prospects

### US5.1 Import prospects (FR5.1, FR5.2) - Must Have
As a Marketing Rep, I want to import a spreadsheet of prospect agencies, so that I can browse them on my tablet.
- AC5.1.1 Given a `.xlsx` or `.csv` file with the header row Agency, Address, City, State and County, when I import it, then its rows are saved on the tablet and blank rows are skipped.
- AC5.1.2 Given a file lacks the County header, when I import it, then it is rejected with a message naming County.
- AC5.1.3 Given I import a second file, when the import finishes, then both files are kept and I can pick which to view.
- Depends on: US2.4.

### US5.2 Search, sort and page prospects (FR5.3) - Must Have
As a Marketing Rep, I want to search, sort and page prospects, so that I find a prospect fast.
- AC5.2.1 Given a file has more rows than the page size, when I choose a page size of 10, then 10 rows show and I can move to the next page.
- AC5.2.2 Given I type a search word, when the list updates, then only matching rows show, and an empty result shows an empty state.
- Depends on: US5.1.

### US5.3 Open an address and keep data local (FR5.4, FR5.5, NFR6) - Must Have
As a Marketing Rep, I want to open a prospect's address in a maps app, and I want prospect data to stay on my tablet.
- AC5.3.1 Given a prospect has an address, when I tap it, then a maps app opens at that address.
- AC5.3.2 Given I import and browse prospects, when network traffic is observed, then no call to the Texas or Florida servers is made for prospect data.
- Depends on: US5.1.

## Group 6: Summary

### US6.1 View an agent (FR6.1) - Must Have
As a Marketing Rep, I want to see an agent's details, so that I am prepared for the visit.
- AC6.1.1 Given I select an agent, when Summary opens, then contact, address, store hours, status, suspension and last visit show.
- AC6.1.2 Given the agent record call fails, when Summary opens, then the failure message with Retry from US1.4 shows.
- Depends on: US3.3.

### US6.2 Edit agent info (FR6.2) - Must Have
As a Marketing Rep, I want to edit an agent's email, phone, premium volume and store hours, so that the record is current.
- AC6.2.1 Given I change only the email, when I save, then only the email field is sent.
- AC6.2.2 Given I enter a premium volume, when I save, then it is sent as digits left-padded with zeros to 12 characters.
- AC6.2.3 Given a development build, when I save, then the call is blocked and answered from a mock response (see US1.5).
- Depends on: US6.1, US1.5.

### US6.3 Add a note (FR6.3) - Must Have
As a Marketing Rep, I want to add a note with a type and reason code, so that the visit is recorded.
- AC6.3.1 Given the note text is empty, when I save, then an error says the note must not be empty and nothing is sent.
- AC6.3.2 Given I choose a note type and reason code and enter text, when I save, then the note call is sent with the subject and text.
- AC6.3.3 Given a development build, when I save, then the call is blocked and answered from a mock response, since notes are never sent to the real servers.
- Depends on: US6.1, US1.5.

### US6.4 Set the rater (FR6.4) - Must Have
As a Marketing Rep, I want to set an agent's comparative rater, so that the record shows what the agent uses.
- AC6.4.1 Given the rater list, when I open it, then the options include None and Other.
- AC6.4.2 Given a development build, when I save a rater, then the call is blocked and answered from a mock response (see US1.5).
- Depends on: US6.1, US1.5.

### US6.5 Set competitors (FR6.5) - Must Have
As a Marketing Rep, I want to pick the competitors an agent uses, so that I know the competition.
- AC6.5.1 Given I pick no competitor, when I save, then `0` is sent.
- AC6.5.2 Given I pick several competitors, when I save, then their ids are sent as one comma-separated list.
- AC6.5.3 Given a development build, when I save, then the call is blocked and answered from a mock response (see US1.5).
- Depends on: US6.1, US1.5.

### US6.6 Edit contacts (FR6.6) - Must Have
As a Marketing Rep, I want to add, edit and delete an agent's contacts, so that I can reach the right person.
- AC6.6.1 Given an agent has 5 contacts, when I try to add one, then the app says the limit of 5 is reached.
- AC6.6.2 Given I delete a contact, when I confirm, then empty values are sent for that slot.
- AC6.6.3 Given a development build, when I save a contact change, then the call is blocked and answered from a mock response (see US1.5).
- Depends on: US6.1, US1.5.

## Group 7: Check-in, Check-out and Location Job

### US7.1 Check in (FR6.7) - Must Have
As a Marketing Rep, I want to check in at an agent, so that my visit is recorded.
- AC7.1.1 Given I am not checked in and the agent is within 250 m, when I tap Check in, then the check-in call is sent with the current date and time.
- AC7.1.2 Given I am already checked in at another agent, when I tap Check in, then the app refuses and names that agent.
- AC7.1.3 Given the agent is on today's saved plan, when I check in, then the visit type is `C` with the visit id, otherwise `A`.
- Depends on: US6.1, US3.3.

### US7.2 Check out (FR6.8) - Must Have
As a Marketing Rep, I want to check out of an agent, so that my visit ends.
- AC7.2.1 Given I am checked in, when I tap Check out, then the check-out call is sent and the screen shows I am checked out.
- AC7.2.2 Given the check-out call fails, when it ends, then the screen still shows I am checked in and offers Retry.
- Depends on: US7.1.

### US7.3 Run the location job (FR7.1) - Must Have
As a Marketing Rep, I want my location checked on a schedule after check-in, so that the app knows when I leave.
- AC7.3.1 Given I checked in, when 247 seconds pass, then a location search call runs in the background.
- AC7.3.2 Given I check out or sign out, when the job is running, then it stops.
- Depends on: US7.1.

### US7.4 Check out automatically (FR7.2, FR7.3) - Must Have
As a Marketing Rep, I want an automatic check-out when I have left the area, so that my visit does not stay open.
- AC7.4.1 Given I am checked in, when 4 consecutive runs do not find the agent within about 1.2 km, then the app checks me out.
- AC7.4.2 Given 3 runs missed the agent, when the next run finds it, then the count resets and no check-out is sent.
- AC7.4.3 Given the automatic check-out is sent, when it succeeds, then the job stops and the screen shows I am checked out.
- Depends on: US7.3.

### US7.5 Grant location permission (FR7.4) - Must Have
As a Marketing Rep, I want to be told what location permission is needed, so that the automatic check-out can work.
- AC7.5.1 Given I check in without background location permission, when the app asks, then it explains why and asks for the permission.
- AC7.5.2 Given I refuse the permission, when I check in, then the app says automatic check-out is not available and manual check-out still works.
- Depends on: US7.1.

## Assumptions & Open Questions

- The exact test agent for real-server check-in and check-out is not known yet. [assumption]
- The radius unit for the call plan search is not stated in the Flutter code. [assumption]
- iOS may run the 247-second job less often or pause it when the app is closed, so AC7.3.1 and AC7.4.1 may need adjusting once the design stage settles how the job runs. [assumption]
