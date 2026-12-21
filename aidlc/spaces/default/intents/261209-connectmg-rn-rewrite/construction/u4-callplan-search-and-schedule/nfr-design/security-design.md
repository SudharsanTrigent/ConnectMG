# Security Design: u4-callplan-search-and-schedule (U4)

Inputs: `security-requirements.md`, `performance-requirements.md` and `tech-stack-decisions.md` from NFR Requirements, `functional-spec.md` from Functional Design, and `contract-summary.md`. Answers Q1 and Q2 are in `nfr-design-questions.md`. The U1 gateway, write guard, logger and stores, and the U2 position rules, are reused unchanged.

## Server Calls and the Write Guard (NFR1.1, NFR1.2, NFR1.3, NFR2.3)

- The call plan data source builds two forms only: getCallPlan (read, action `getCallPlan`) and updateVisits (write, action `updateVisits`, `visits` as `[{"visit_id": <id>, "visit_status": "C"}]`). Both go through `gateway.send` with the selected server code. No createCallPlan is built in this Unit.
- The agent search uses U2's Agents `search` (R5, read).
- In development and test builds the guard answers updateVisits with `blockedByGuard` (action key `updateVisits`). The scheduler checks for exactly that failure kind to take the development path: remove on the tablet, show the notice, no re-read.
- In a release build the scheduler marks the entry `removing` and disables the remove controls; success reads the week again; any failure puts the entry back at its old position and shows the message with Retry.

## Google Key (NFR1.4, NFR1.5)

- The key is read from build-time configuration by the config module, the only reader. A missing key makes the map and place search show "Map is not available: the setting GOOGLE_MAPS_KEY is missing", naming the setting, not a value; the rest of Call Plan works.
- No console restriction now (Q5 of NFR Requirements). Release open item: an API restriction (Maps JavaScript and Geocoding) on this key, or a web-address restriction on the page base address with a second key for geocoding.

## Map Page and WebView (NFR1.6, NFR1.7, NFR1.8, NFR1.15)

- The page is `assets/map/map.html`, an adapted copy of the Flutter page: every data placeholder and the debug console lines are removed, info windows and their directions, SMS and email buttons are removed (Q1), and pins carry no click handler.
- The app loads the page as text with the base address `https://connectmg.local/map/`. The only text placed into it before loading is the key, after a check that it matches `^[A-Za-z0-9_-]{20,60}$`; otherwise the page is not loaded and the missing-setting message shows.
- WebView settings: `originWhitelist` holds the base address and the Google hosts (`https://maps.googleapis.com`, `https://maps.gstatic.com`, `https://*.googleapis.com`, `https://*.gstatic.com`); `onShouldStartLoadWithRequest` allows only the first page load at the base address and refuses every other top-level navigation; `allowFileAccess`, `allowFileAccessFromFileURLs` and `allowUniversalAccessFromFileURLs` are off; `javaScriptCanOpenWindowsAutomatically` is off; `webviewDebuggingEnabled` is on only in development builds.
- Agent data goes only through `postMessage` as one JSON string; the page reads it with `JSON.parse` and sets pin titles as text. The page has no `innerHTML` with data and no `eval`.
- The app accepts only `mapReady` and `centreMoved` (two finite numbers within latitude and longitude ranges). Any other message, a message over 1 KB, or one that fails parsing is dropped without logging its content.
- The app's `onConsoleMessage` handler is not set, so the page console does not reach the app logs.

## Stored Data (NFR1.9, NFR1.10, NFR1.11, NFR1.14)

- One planning store over U1's LocalStore writes JSON under keys built from the server code, a hash of the username, and the record kind: `callplan.<server>.<userHash>.scheduler`, `.results`, `.copy`. The raw username is not in the key.
- Each read is parsed and checked against its expected shape; a record that fails is removed and treated as empty (`missing` for the copy).
- Sign-out removes every `callplan.*` key for that user on both servers. A server switch removes nothing and only changes the keys read.
- When Call Plan home opens, scheduler weeks that ended before the current Monday are removed; the copy is rewritten on each refresh with only the current Monday to two months ahead; results keep only the last search.
- The search centre is stored with the results only when it came from the place search; a position-based centre is held in memory only.

## Logging and Data Sent Out (NFR1.12, NFR1.13, NFR1.16, NFR6.1)

- The logger is called with the call kind, the server code and the failure kind only. The geocoding address (which holds the key) is built inside the geocoding source and never passed to the logger or put into an error message.
- The typed place is the only rep input sent to Google. Agent data stays in the app and the WebView.
- Fixtures for R3, R5 and geocoding are invented; the credential search script runs before each merge, and the test suite has a check that the map page copy has no `console.` call and no placeholder text.
- No prospect data is read, stored or sent.

## Assumptions & Open Questions

- The base address `https://connectmg.local/map/` is a fixed origin for the WebView only; it is not a real site. [assumption]
- The 20 to 60 character key check matches the format of Google API keys used today. [assumption]
