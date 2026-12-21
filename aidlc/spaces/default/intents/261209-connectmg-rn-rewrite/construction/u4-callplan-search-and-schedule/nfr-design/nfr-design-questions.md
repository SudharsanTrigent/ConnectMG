# NFR Design Questions: u4-callplan-search-and-schedule

This Unit is the Call Plan home, Set Region, Search Results (list and map) and the scheduler. Like U2 it is a UI Unit, so only the performance, security and logical component designs are produced. The U2 design choices still hold and are not asked again: no automatic retry (the rep taps Retry), plain-text rendering of server text, and old answers dropped after a server switch. The two questions below settle points the NFR Requirements review left open.

## Q1. [Architect] What should the map page's info window offer when the rep taps a pin?
Why this is asked: the Flutter `map.html` info window has buttons for directions in Google Maps, an SMS and an email, besides the agent details and adding the agent to a day. SMS is out of scope for this release, and every button the page keeps needs its own checked message to the app (NFR1.7).
- A. Agent name, number, address and status, and one "Add to selected day" button (or "Scheduled" when already on a day). The directions, SMS and email buttons are dropped from the copy
- B. Same as A, and keep the directions button, which opens the Google Maps app at the agent's address through the app (one more checked message)
- C. Not yet defined
- X. Other (please specify)
[Answer]: X. Other: I dont need sms those are out of scope dont do anything on click of the map pin . Read as: a pin tap does nothing; the copy has no info window and no directions, SMS or email buttons, and the page sends no pin-tapped message

## Q2. [Architect] Should the map stay loaded when the rep switches between List View and Map View?
Why this is asked: loading the map page and Google's script takes the longest part of the 2 second pin target (NFR7.2). Keeping the page loaded makes each switch back to Map View fast but keeps the map in memory while the list is shown.
- A. Load the map page the first time Map View opens and keep it loaded, hidden, while the list is shown, until the rep leaves Search Results
- B. Load the map page each time Map View opens and drop it when the list is shown
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Load the map page the first time Map View opens and keep it loaded, hidden, while the list is shown, until the rep leaves Search Results

## Consolidated Summary Confirmation
- Pin tap: does nothing; the map page copy has no info window and no directions, SMS or email buttons, and sends no pin-tapped message; agents are added from the list only, and a scheduled agent's pin turns green (Q1)
- Map loading: the map page loads the first time Map View opens and stays loaded, hidden, while the list is shown, until the rep leaves Search Results (Q2)
Does this all look correct before I generate the artifact?
- Looks correct
- Request changes

[Answer]: Looks correct
