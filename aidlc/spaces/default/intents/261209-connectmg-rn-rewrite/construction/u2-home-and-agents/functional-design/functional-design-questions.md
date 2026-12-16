# Functional Design Questions: u2-home-and-agents
## Q1. [Product owner] What should the two Goals rings count against?
Why this is asked: the Home Goals card shows "Visits this Week" and "Visits this Month" as rings. The visit counts come from the visitStats call. The Flutter code does not read a target from the server: it fixes the targets in the screen at 30 visits a week and 130 visits a month. The contract notes that the source of the targets is not known.
- A. Keep the Flutter targets: 30 a week and 130 a month, fixed in the app settings file so they are easy to change later
- B. Show the counts only, with no ring and no target, until the real targets are known
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Keep the Flutter targets: 30 a week and 130 a month, fixed in the app settings file so they are easy to change later
## Q2. [Product owner] What should tapping a Goals ring do in this step?
Why this is asked: in Flutter, tapping a ring opens a small overlay listing the week's or month's planned visits, read from the call plan. The call plan reads belong to U4 (Call Plan search and schedule), which is built later.
- A. The rings are display only in this step. The tap overlay is added with the call plan work in U4
- B. Build the overlay now with its own call plan read in U2
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. The rings are display only in this step. The tap overlay is added with the call plan work in U4
## Q3. [Product owner] How should the header search work?
Why this is asked: U1 placed the search button in the header but switched it off. The Flutter header search starts after 3 characters, searches agents by name and city (and by agent number when digits are typed), shows the matches in a dropdown, and a tap saves the agent as the last viewed one and opens the Summary screen. The Summary screen is built in U6, so until then the tap has nowhere real to go.
- A. As Flutter does: search after 3 characters by name, city or agent number, show a dropdown, and on a tap save the agent as last viewed and open the Summary tab (the placeholder until U6)
- B. Search and dropdown only. A tap on a result shows the agent's name and number and does nothing else until U6
- C. Leave the header search switched off in this step
- D. Not yet defined
- X. Other (please specify)
[Answer]: A. As Flutter does: search after 3 characters by name, city or agent number, show a dropdown, and on a tap save the agent as last viewed and open the Summary tab (the placeholder until U6)
## Q4. [Product owner] When does an agent count as "recently viewed", and how many are kept?
Why this is asked: Flutter adds an agent to the recently viewed list when the Summary screen loads that agent (not when it is tapped on Home), keeps the newest 19 per server (TX and FL kept apart), and puts a repeat view at the top. Summary is built in U6, so U2 builds the list and the way to add to it, and U6 calls it.
- A. As Flutter does: U2 keeps the list per server with a limit of 19, newest first, and exposes an "add" call that U6 uses when Summary loads an agent. Home shows the list from storage
- B. Same as A, and also add the agent when it is tapped from Home or from the header search
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. As Flutter does: U2 keeps the list per server with a limit of 19, newest first, and exposes an "add" call that U6 uses when Summary loads an agent. Home shows the list from storage
## Q5. [Product owner] How should the nearby list react to location trouble and refreshes?
Why this is asked: the nearby list needs the tablet's position. Story US3.3 requires a message when permission is refused and requires the rest of Home to keep working. Flutter also has a refresh button for the nearby list and keeps the old list when a refresh fails.
- A. Ask for foreground location permission when Home first loads. If it is refused or the position is not available, the nearby card says location is off with an "Open settings" action, and the rest of Home still loads. A refresh button re-reads the position and the nearby search, and a failed refresh keeps the old list with a short error message
- B. Same as A, with no "Open settings" action
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Ask for foreground location permission when Home first loads. If it is refused or the position is not available, the nearby card says location is off with an "Open settings" action, and the rest of Home still loads. A refresh button re-reads the position and the nearby search, and a failed refresh keeps the old list with a short error message
## Q6. [Product owner] Which numbers fill the Home hero and the Performance Metrics card?
Why this is asked: the hero shows Premium Volume, Agencies and Offices. The Performance Metrics card has a Monthly, YTD and ITD switch and six tiles (New Business Apps, Loss Ratio, Written Premium, Inforce Policy Count, Requotes, Penetration). All come from one reports call (`mobile_mktg_rep`) for the previous month. Flutter derives some tiles from the raw series (for example the change values and the zero-division guard of 0.00001).
- A. Read the field names and the calculations from the Flutter code exactly, so the new app shows the same numbers as DASH. An empty answer (`{"success": []}`) shows the empty state, and the switch between Monthly, YTD and ITD changes the tiles without a new call
- B. Same as A, but ask the server again each time the switch changes
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Read the field names and the calculations from the Flutter code exactly, so the new app shows the same numbers as DASH. An empty answer (`{"success": []}`) shows the empty state, and the switch between Monthly, YTD and ITD changes the tiles without a new call
## Consolidated Summary Confirmation
- Goals rings: targets of 30 visits a week and 130 a month, kept in the app settings file (Q1)
- Goals tap: display only in this step; the planned-visits overlay is added with U4 (Q2)
- Header search: starts after 3 characters, searches by name, city or agent number, shows a dropdown, and a tap saves the agent as last viewed and opens the Summary tab placeholder (Q3)
- Recently viewed: kept per server, newest 19, newest first; U2 exposes an add call that U6 uses when Summary loads an agent (Q4)
- Location: foreground permission asked on first Home load; when refused or unavailable the nearby card says location is off with an Open settings action and the rest of Home loads; a refresh button re-reads position and search, and a failed refresh keeps the old list (Q5)
- Hero and metrics: field names and calculations read from the Flutter code; empty answer shows the empty state; Monthly, YTD and ITD switch changes tiles without a new call (Q6)
Does this all look correct before I generate the artifact?
- Looks correct
- Request changes

[Answer]: Looks correct
