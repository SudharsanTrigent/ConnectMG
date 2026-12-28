# Functional Design Questions: u6-summary

This Unit builds the Summary tab: the agent card with refresh and Edit, the agent's Performance Metrics, the Codes and E and O or License cards, and the sheets to edit agent info and hours, Notes, Rater, Competitors and contacts (stories US6.1 to US6.6). The agent record read and the per-server cache are already built in U1, the agent production call is part of U2's Metrics, and the Check In switch is placed by U7. Every edit call is blocked in development builds. The questions below cover what the requirements, the stories and the Flutter code leave open.

Write your choice after each `[Answer]:` (a letter, or your own words after X).

## Q1. [Product owner] What should the rep see after saving an edit in a development build?
Why this is asked: in development builds every edit call (agent info, notes, rater, competitors, contacts) is blocked before it reaches the server. The stories say the call is "answered from a mock response", but the U1 gateway as built returns a "blocked" result and calls no mock. The rep needs to know whether the change was kept.
- A. Show the change on screen as if saved, with a short notice "Development build: this change was not sent to the server". The change is lost when the agent record is read again
- B. Keep the screen unchanged and show "Development build: changes are not sent to the server"
- C. Not yet defined
- X. Other (please specify)
[Answer]: X. Other: "the edit options in the summary screen are more important data. so as a part of testing dont edit any values in the summary screen and dont call any edit operation API from the screen as the part of development and testing time."

## Q2. [Product owner] How should store hours be edited?
Why this is asked: Flutter edits store hours in three groups: Monday to Friday share one open and close time, then Saturday, then Sunday. The server keeps a separate open and close time for each of the seven days, and the requirement says only the changed days are sent.
- A. Three groups as in Flutter (Mon to Fri, Sat, Sun); a Mon to Fri change sends all five weekdays
- B. Seven separate days, each with its own open and close time
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Three groups as in Flutter (Mon to Fri, Sat, Sun); a Mon to Fri change sends all five weekdays (the Figma Edit frame shows these three groups, each with a tick box, Open and Close)

## Q3. [Product owner] Should the edit sheets check the email and phone before saving?
Why this is asked: Flutter sends whatever is typed. The server stores the phone as an area code and two number parts (for example 555, 010, 0001).
- A. Check that the email looks like an email and that the phone has 10 digits (3, 3 and 4), and show a message on the field before anything is sent
- B. Send what is typed, as Flutter does
- C. Not yet defined
- X. Other (please specify)
[Answer]: B. Send what is typed, as Flutter does ("same as flutter operation")

## Q4. [Product owner] Where should Notes open?
Why this is asked: in Flutter, Notes is a full screen that lists the agent's previous notes and has the form to add one (note type, reason code, text). The Figma Summary frames show Notes as a sheet.
- A. A sheet over Summary with the previous notes listed above the add form
- B. A full screen like Flutter, with a back button to Summary
- C. Not yet defined
- X. Other (please specify)
[Answer]: B. A full screen like Flutter, with a back button to Summary (the Figma Notes frame is a full screen with a "Summary" back pill, Previous Notes above Add Notes)

## Q5. [Product owner] What should the Summary tab show when no agent has been picked yet?
Why this is asked: Summary shows the last viewed agent. A rep who signs in and taps the Summary tab first, or who has just switched server (which clears the last viewed agent), has no agent to show.
- A. An empty state "Pick an agent from Home or the search" with a button that opens the header search
- B. An empty state with the message only
- C. Not yet defined
- X. Other (please specify)
[Answer]: X. Other: "No agents near by"

## Q6. [Product owner] What should the agent Performance Metrics block include?
Why this is asked: Flutter shows the agent's production for Monthly, YTD and ITD, and a tap on a tile opens a drilldown by prefix. The requirements put the drilldown by prefix out of scope.
- A. The six tiles with the Monthly, YTD and ITD switch, the same as Home, with no drilldown
- B. The six tiles for Monthly only
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. The six tiles with the Monthly, YTD and ITD switch, the same as Home, with no drilldown (as the Figma Summary frame shows, with As of and the Notes button below the tiles)

## Q7. [Product owner] What should happen when the rep closes an edit sheet with unsaved changes?
Why this is asked: each edit sheet (agent info and hours, Notes, Rater, Competitors, contact) can be closed by tapping Cancel or outside it. Flutter closes it and drops the changes.
- A. Ask "Discard your changes?" with Discard and Keep editing
- B. Close and drop the changes, as Flutter does
- C. Not yet defined
- X. Other (please specify)
[Answer]: B. Close and drop the changes, as Flutter does ("Leave as it is until the user tap update button nothing is needed to save")

## Q8. [Product owner] How should the edit controls behave in development and test builds?
Why this is asked: your answer to Q1 says no edit call may leave the Summary screens during development and testing. The Figma frames show Edit, the Rater, Competitors and contact pencils, the contact add, the Notes Add form and each sheet's Update button. The release build still needs them to work.
- A. Show every edit control and sheet as in Figma so the screens can be checked, but in development and test builds Update sends nothing: the sheet closes, the values on screen stay as they were, and a notice says "Development build: changes are not sent to the server"
- B. Show the edit controls, but in development and test builds the Update button is disabled with the note "Editing is off in development builds"
- C. Hide every edit control in development and test builds
- X. Other (please specify)
[Answer]: X. Other: "The edit and other operations should work with the release build. Make sure you never call this edit for testing. in case the real user want to edit he / she can able to do that"

## Consolidated Summary Confirmation
- Development and test builds: no edit value is changed and no edit call (agent info and hours, notes, rater, competitors, contacts) leaves the app from the Summary screens; the controls are shown as in Figma, an Update sends nothing and the values on screen stay as they were, and automated tests use mock answers only (Q1, Q8)
- Release build: Edit, Notes, Rater, Competitors and Edit contact all work for the real rep, sending only the changed fields (Q8)
- Store hours: three groups, Mon-Fri, Sat and Sun, each with a tick box and open and close times; a Mon-Fri change sends all five weekdays (Q2)
- Email and phone: sent as typed, as Flutter does, with no extra check (Q3)
- Notes: a full screen with a "Summary" back button, Previous Notes above Add Notes (Q4)
- No agent picked: Summary shows the empty state "No agents near by" (Q5)
- Performance Metrics: six tiles with Monthly, YTD and ITD as on Home, no drilldown, As of and the Notes button below (Q6)
- Closing a dialog: nothing is saved until Update is tapped; Cancel or closing drops the changes (Q7)
- Layout follows the Figma Summary frames: agent card with Check In, refresh and Edit, Performance Metrics, Codes, E and O or License, Rater, Competitors, Contacts and a Physical Address map, with centred Edit, Rater, Competitors and Edit contact dialogs

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
