# Functional Design Questions: u4-callplan-search-and-schedule

## Q1. [Product owner] Should tapping a Goals ring on Home open the list of planned visits in this step?
Why this is asked: when we designed Home (U2, Q2) we agreed that the Goals rings are display only there, and that the overlay listing the week's or month's planned visits is added with the call plan work in this Unit. In Flutter the overlay reads the call plan for the current week or month and lists each planned agent and day.
- A. Yes. U4 adds the overlay: tapping This Week or This Month on Home opens a list of that period's planned visits (day, agent name and number), read from the call plan, with its own loading, empty and error states
- B. No. Leave the rings display only for the whole first release
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Yes. U4 adds the overlay: tapping This Week or This Month on Home opens a list of that period's planned visits (day, agent name and number), read from the call plan, with its own loading, empty and error states

## Q2. [Product owner] Which agent filters should be switched on when Set Region opens?
Why this is asked: the Figma Set Region screen shows Active and Suspended switched on, and Assigned To set to Me. The Flutter code starts with Active only (Suspended and Canceled off) and Assigned To Me. The two disagree, and a rep who searches without touching the filters gets different agents.
- A. Follow Figma: Active and Suspended on, Canceled off, Assigned To Me, radius 400, up to 200 agents. Reset returns to these values
- B. Follow Flutter: Active only, Assigned To Me, radius 400, up to 200 agents. Reset returns to these values
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Follow Figma: Active and Suspended on, Canceled off, Assigned To Me, radius 400, up to 200 agents. Reset returns to these values. Your words: on Set Region, Google Maps opens, the rep searches a location, and that latitude and longitude are passed to Set Region as the search centre

## Q3. [Product owner] Which weeks can a rep create or edit a call plan for?
Why this is asked: the week picker has previous and next arrows. In Flutter the arrows have no limit, so a rep can open a week in the past and create or edit a plan there, while the Upcoming Call Plans list shows only the current week and later. Story US4.8 already says a past week can be opened in Work but cannot be ticked.
- A. Create and Edit are offered only for the current week and later weeks. A past week with a plan offers Work only (view, no ticking); a past week without a plan shows that nothing was planned
- B. As Flutter does: Create and Edit are offered for any week, past or future
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Create and Edit are offered only for the current week and later weeks. A past week with a plan offers Work only (view, no ticking); a past week without a plan shows that nothing was planned

## Q4. [Developer] Where does the line between U4 and U5 fall for Edit on an existing plan?
Why this is asked: the Units list says U4 ends before route optimization and plan creation, and that U5 holds "the Edit path of an existing plan". In Flutter, Edit opens the same Search Results screen with the week's saved visits already loaded in the day lists. A rep can then Refine Search, add agents, remove agents, and continue to Optimize Routes. The screen is built once in this Unit, so U4 needs to know how much of the edit behavior it carries.
- A. U4 builds the Edit entry and the whole Search Results screen in both modes: in Edit mode the week's saved visits load into the day lists, Refine Search keeps them, and add, remove and reorder work. U5 builds only what comes after Search Results for an existing plan (Optimize Routes and saving the new agents)
- B. U4 builds only the Create path. U5 builds everything specific to Edit, including loading saved visits into Search Results
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. U4 builds the Edit entry and the whole Search Results screen in both modes: in Edit mode the week's saved visits load into the day lists, Refine Search keeps them, and add, remove and reorder work. U5 builds only what comes after Search Results for an existing plan (Optimize Routes and saving the new agents). Your words: use reusable refine search and list options for editing the agents list

## Q5. [Product owner] In a development build, what happens when the rep removes an agent who is already saved on the server?
Why this is asked: removing a saved agent (one that has a visit id, in Edit mode) sends the update-visits call. That call changes server data, so development and test builds block it (FR8.2). Flutter removes the agent from the screen first and then sends the call, so a blocked call would leave the screen and the server out of step until the next reload.
- A. Keep the agent in the day list and show a short notice that the change was not sent because this is a development build. The screen then always matches the server
- B. Remove the agent from the day list on the tablet and show the same notice, so the remove control can be tried. The agent comes back the next time the week reloads
- C. Not yet defined
- X. Other (please specify)
[Answer]: B. Remove the agent from the day list on the tablet and show the same notice, so the remove control can be tried. The agent comes back the next time the week reloads

## Consolidated Summary Confirmation
- Goals rings: U4 adds the overlay listing the period's planned visits (day, agent name and number) with loading, empty and error states (Q1)
- Set Region filters: Active and Suspended on, Canceled off, Assigned To Me, radius 400, up to 200 agents; Reset returns to these; the search centre comes from a place searched on Google Maps (latitude and longitude passed to Set Region) or the tablet's position (Q2)
- Weeks: Create and Edit only for the current and later weeks; a past week with a plan offers Work only, a past week without one says nothing was planned (Q3)
- Edit boundary: U4 builds the Edit entry and the whole Search Results screen in both modes with reusable Refine Search and list changes; U5 builds Optimize Routes and saving after it (Q4)
- Development build removal of a saved agent: removed on the tablet with a notice that the change was not sent; it returns on reload (Q5)
- Today's visit id: U4 keeps a copy of the rep's call plan, stored from Home; check-in reads it with no call, and uses visit type C when the agent is on today's list (Q6)
- Assumption: the search radius is in miles (Flutter comments), to be confirmed by the API owner
Does this all look correct before I generate the artifact?
- Looks correct
- Request changes

[Answer]: Looks correct

## Q6. [Developer] How should today's visit id be found when the rep checks in (the lookup U7 will use)?
Why this is asked: check-in sends visit type `C` with the visit id when the agent is on today's plan, otherwise `A`. Flutter keeps a copy of the call plan in storage, filled at sign-in and refreshed after a plan is created or an agent is removed, and the lookup reads that copy with no server call. The contract (C7) puts this lookup in U4. A stale copy would send the wrong visit type.
- A. As Flutter does: U4 keeps a copy of the rep's call plan for the selected server, refreshed when Home or Call Plan opens, after a server switch, and after a plan is created or an agent is removed. The lookup reads the copy and makes no call. If the copy is missing or failed to load, the lookup reads the plan from the server once before answering
- B. Read the plan from the server every time the lookup is asked, with no copy kept
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. As Flutter does: U4 keeps a copy of the rep's call plan, read with no server call at check-in. Your words: today's call plan list is stored on the Home screen, and at check-in the stored data is used if the agent exists in today's call plan list
