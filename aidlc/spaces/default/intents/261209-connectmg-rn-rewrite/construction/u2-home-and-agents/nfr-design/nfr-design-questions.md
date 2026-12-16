# NFR Design Questions: u2-home-and-agents
This Unit is the Home screen, the agent directory, the header search and the tablet's location. It stores only small lists on the tablet, so the scalability, reliability and observability designs are not produced (the stage produces performance, security and logical component files for a UI Unit). The questions below settle points the NFR Requirements review and the Functional Design left open.
## Q1. [Architect] When should Home reload its numbers after the first load?
Why this is asked: the rep moves between the four tabs. If Home reloads every time it comes back into view, it sends up to 4 calls each time and flickers. If it never reloads, the visit counts and nearby list go stale. Home always reloads on pull-to-refresh, Retry and a server switch (Functional Design W1).
- A. Reload when Home comes back into view only if its data is more than 5 minutes old, plus the always-reload cases above. The nearby list also reloads when the rep taps its refresh button
- B. Reload every time Home comes back into view
- C. Reload only in the always-reload cases
- D. Not yet defined
- X. Other (please specify)
[Answer]: B. Reload every time Home comes back into view
## Q2. [Architect] How should the app stop an old header search from using the network and the screen?
Why this is asked: Functional Design says an answer that is no longer current is dropped. The U1 gateway has no way to cancel a call that is already sent. A search by name can ask for up to 250 agents.
- A. Drop old answers at the screen as designed, and also add the ability to cancel a call to the gateway (an abort signal), used by the search so a new search or a cleared field stops the old call. The cancel is a small change to the U1 gateway
- B. Drop old answers at the screen only; leave the gateway as it is and let the old call finish
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Drop old answers at the screen as designed, and also add the ability to cancel a call to the gateway (an abort signal), used by the search so a new search or a cleared field stops the old call. The cancel is a small change to the U1 gateway
## Q3. [Architect] How should a long list of search results be shown?
Why this is asked: a name search can return up to 250 agents. Flutter shows all of them in a dropdown. A very long dropdown on a tablet is slow to draw and hard to use.
- A. Show all returned agents in a scrolling list that draws only the rows on screen (virtualised), with a maximum dropdown height. No cut-off
- B. Show the first 50 agents and a line "Showing 50 of N. Type more to narrow the search."
- C. Not yet defined
- X. Other (please specify)
[Answer]: B. Show the first 50 agents and a line "Showing 50 of N. Type more to narrow the search."
## Q4. [Architect] Should the header search limit what the rep can type?
Why this is asked: the typed text goes into a server call. The server expects a name, a city or an agent number. Very long or odd text can slow the call or produce confusing answers.
- A. Trim the text and cap it at 60 characters; send it as plain form text, never built into a path or a query string
- B. No limit beyond the 3-character start
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Trim the text and cap it at 60 characters; send it as plain form text, never built into a path or a query string
## Q5. [Architect] How should the app read the position on an Android tablet without Google Play services?
Why this is asked: the chosen location library uses Google Play services on Android by default. Some work tablets do not have them. R-01 of the NFR Requirements review raised this.
- A. Use the library's normal mode, and when the position cannot be read because Play services are missing, fall back to the Android system location manager (the library's `forceLocationManager` option) before showing "Location is off"
- B. Always use the Android system location manager, never Play services
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Use the library's normal mode, and when the position cannot be read because Play services are missing, fall back to the Android system location manager (the library's `forceLocationManager` option) before showing "Location is off"
## Q6. [Architect] Should a failed read be tried again automatically?
Why this is asked: Functional Design shows the failure with a Retry button and keeps the old value. The U1 design adds no automatic retry. A tablet in a car or an office may lose the connection for a moment.
- A. No automatic retry. The rep taps Retry, as in U1 and the requirements (FR1.5)
- B. One automatic retry after 2 seconds for reads that failed with `network` only, then show the failure with Retry
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. No automatic retry. The rep taps Retry, as in U1 and the requirements (FR1.5)
## Consolidated Summary Confirmation
- Home reload: every time Home comes back into view, plus pull-to-refresh, Retry and a server switch (Q1)
- Old searches: old answers are dropped at the screen, and the U1 gateway gains an abort signal that the search uses so a new search or a cleared field stops the old call (Q2)
- Search results: the first 50 agents are shown with the line "Showing 50 of N. Type more to narrow the search." (Q3)
- Search input: trimmed, capped at 60 characters, sent as plain form text and never built into a path or query string (Q4)
- Android position: the library's normal mode, with a fall back to the Android system location manager when Play services are missing, before showing "Location is off" (Q5)
- Retries: none automatic; the rep taps Retry (Q6)
Does this all look correct before I generate the artifact?
- Looks correct
- Request changes

[Answer]: Looks correct
