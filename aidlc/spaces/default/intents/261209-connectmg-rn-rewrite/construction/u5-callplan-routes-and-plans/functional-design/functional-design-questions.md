# Functional Design Questions: u5-callplan-routes-and-plans

Unit 5 finishes and works a call plan: Optimize Routes, Create Call Plan, the Edit path of an existing plan, and the Work view (stories US4.6, US4.7 and US4.8). Unit 4 already built Search Results, the scheduler and the two hand-over points for this Unit (the Optimize Routes button and the Work button). The Flutter code is the source of truth, so each question below names what Flutter does and asks only where the stories, the Figma frames or a development build leave a gap.

## Q1. [Product owner] What does the button under the scheduler do when the rep is editing a plan that already exists?
Why this is asked: in Flutter, when a week already has a plan, the button on Search Results reads "Update Call Plan" instead of "Optimize Routes". It sends the whole week to the server at once (saved agents by visit id, new agents by agent number) and goes back to Call Plan home, with no route step. In Create mode the button opens Optimize Routes. Unit 4 placed an "Optimize Routes" button in both modes and left this choice open.
- A. As Flutter does: in Edit mode the button reads "Update Call Plan" and saves the week straight away, with no Optimize Routes step. Create mode keeps "Optimize Routes", then "Create Call Plan"
- B. Edit mode also goes through Optimize Routes first, and the button on that screen reads "Update Call Plan" in Edit mode and "Create Call Plan" in Create mode
- C. Edit mode shows both buttons: "Optimize Routes" and "Update Call Plan", so the rep chooses whether to optimize first
- D. Not yet defined
- X. Other (please specify)
[Answer]: C. Edit mode shows both buttons: "Optimize Routes" and "Update Call Plan", so the rep chooses whether to optimize first

## Q2. [Product owner] What should the rep see when a route cannot be built for one day?
Why this is asked: Optimize Routes asks Google for one route per day. A day can fail because there is no connection, Google answers with an error, the call takes longer than 20 seconds, or none of that day's agents has a valid position. In Flutter an error message shows, that day keeps the order the rep arranged, and the rep can still create the plan. A rep with a weak connection could therefore create a plan that was never optimized without noticing.
- A. As Flutter does, with a clear mark: the failed day shows its error message with a Retry button and keeps the rep's own order, and Create Call Plan stays available. The day chip shows that the day is not optimized
- B. Block Create Call Plan until every day that has agents has an optimized route (or the rep removes the day's agents). A failed day shows its error and Retry
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. As Flutter does, with a clear mark: the failed day shows its error message with a Retry button and keeps the rep's own order, and Create Call Plan stays available. The day chip shows that the day is not optimized

## Q3. [Product owner] In a development build, what happens on screen when Create Call Plan (or Update Call Plan) is tapped?
Why this is asked: creating or updating a plan changes server data, so development and test builds block it and answer with a mock (FR4.7, FR8.2). The rep still needs to see the screen react. The two possible results differ in what the scheduler and Call Plan home show afterwards, because nothing is saved on the server and Call Plan home reads the week from the server.
- A. Show a notice "This plan was not sent to the server because this is a development build." The scheduler and the optimized order are kept, so the rep can go back and try again. Call Plan home still shows the week as it is on the server
- B. Treat the mock answer as a success: show a success message with the same notice, clear the scheduler and go back to Call Plan home. The week still shows as not planned there, because the server has nothing for it
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Show a notice "This plan was not sent to the server because this is a development build." The scheduler and the optimized order are kept, so the rep can go back and try again. Call Plan home still shows the week as it is on the server

## Q4. [Product owner] Should the route line on the Work view follow the order the rep saved, or Google's best order?
Why this is asked: the Work view lists the week's saved agents in the order they were saved and draws a route line on the map. In Flutter the line is drawn from a fresh Google request that is allowed to reorder the stops, so the line can visit the agents in a different order than the list and the numbers show. Story US4.8 only says the Work view shows the saved week with a route overlay.
- A. The line follows the saved order of the list, stop by stop, so the numbers on the map match the list. Google is asked only for the road path between the stops in that order
- B. As Flutter does: Google may reorder the stops for the line, and the list keeps the saved order
- C. Not yet defined
- X. Other (please specify)
[Answer]: B. As Flutter does: Google may reorder the stops for the line, and the list keeps the saved order

## Q5. [Product owner] What happens to a week's ticks after that week is over?
Why this is asked: in Work, a rep ticks an agent as visited, and the tick is kept on the tablet only. A past week cannot be ticked (US4.8). In Flutter, a past week opens with every box unticked, and when a new week starts the old weeks' ticks are deleted from the tablet. The rep then cannot look back at what was visited.
- A. As Flutter does: a past week opens read-only with no ticks shown, and a finished week's ticks are deleted when the next week starts
- B. Keep the ticks: a past week opens read-only and shows the ticks the rep made, and they stay on the tablet until the rep signs out or removes the app data
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. As Flutter does: a past week opens read-only with no ticks shown, and a finished week's ticks are deleted when the next week starts

## Q6. [Developer] When should Optimize Routes ask Google for a route?
Why this is asked: a week has up to 5 days, and each day is one Google call (a read, allowed in every build). Flutter asks for all days with agents as soon as Optimize Routes opens, and asks again for a day when it is selected and has no route yet. Asking only for the selected day uses fewer Google calls, but a day the rep has not looked at is created in the order the rep arranged.
- A. As Flutter does: when Optimize Routes opens, ask for every day that has agents, one after the other, and apply each result's order to that day. A day is asked again only when its agents change or the rep taps Retry
- B. Ask only for the day the rep selects, the first time it is selected, and create every other day in the rep's own order
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. As Flutter does: when Optimize Routes opens, ask for every day that has agents, one after the other, and apply each result's order to that day. A day is asked again only when its agents change or the rep taps Retry

## Consolidated Summary Confirmation
- Looks correct
- Request changes

[Answer]: Looks correct
