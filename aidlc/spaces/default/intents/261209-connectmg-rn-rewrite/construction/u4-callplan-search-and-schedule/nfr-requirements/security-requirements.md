# Security Requirements: u4-callplan-search-and-schedule (U4)

Answers: Q2 (C), Q4 (Other, read as JSON in the ordinary local store), Q5 (B) in `nfr-requirements-questions.md`. Upstream: `functional-spec.md` of this Unit, `requirements.md`, `contract-summary.md`. Project rules apply: no passwords or keys in code or AI-DLC documents; no data-changing call reaches a real server beyond check-in, check-out and the automatic check-out. The U1 rules (credentials in the keychain only, the write guard, no credential or header in a log) and the U2 rules (the tablet's position in memory only, foreground permission text) still hold and are not repeated.

## Server writes

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.1 | updateVisits (removing a saved agent) is the only write this Unit can send. It goes only through `gateway.send` with its action key `updateVisits`, so the write guard blocks it in development and test builds and returns `blockedByGuard`. | Jest test that the call is classed as a write and blocked in a development build; test that a blocked call shows the development notice and sends no re-read. | FR8.2, W5 step 4 |
| NFR1.2 | No create call (createCallPlan) exists in this Unit; plan creation is U5's and goes through the same guard. | Review of the Unit's calls in the pull request. | Unit boundaries, W5 step 8 |
| NFR1.3 | Every other call (getCallPlan R3, location search R5) is a read in the guard's allow-list, sent only with the selected server code. | Jest test that each call's key is classed as a read. | Functional Design Scope and Boundaries |

## Google key and the map page

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.4 | One Google Maps key is used, for the map page and the place search. It comes only from build-time configuration and is never in source, AI-DLC documents, fixtures or logs. A build without it stops the map and place search with a message naming the missing setting, not its value. | The credential search script (`scripts/credential-search.js`) before each merge; Jest test of the missing-setting message. | Q5 B, FR8.4, NFR1 |
| NFR1.5 | The key is not restricted in the Google console for now (Q5). The release decision is recorded as an open item with the facts that shape it: a key used by Maps JavaScript inside the WebView can be restricted by web address (the page's base address, NFR1.7), while the geocoding web call from the app can be restricted only by API, not by app id or web address. One key can therefore carry an API restriction (Maps JavaScript and Geocoding only); a web-address restriction needs a second key for geocoding. Android package and iOS bundle id restrictions do not apply, since no native Google SDK is used. | Open item tracked to release. | Q5 B, Q2 C |
| NFR1.6 | The map page is a copy of the Flutter `map.html` inside the React Native project; the Flutter source is not changed. The copy keeps the Flutter map behaviour (markers, status colours, info windows) but replaces every data placeholder (`AGENTS_DATA_PLACEHOLDER`, `SCHEDULED_AGENT_NUMBERS_PLACEHOLDER`, `USER_NAME_PLACEHOLDER`, `USER_LOCATION_PLACEHOLDER`, `LAT_PLACEHOLDER` and the others) with data received by message (NFR1.8). The only text put into the page before it loads is the Google key, which is checked against the key format (letters, digits, `_` and `-` only) and refused otherwise; the key is never written into the page file. | Review in the pull request; Jest test that the page text built by the app contains no agent data and that a key with other characters is refused; credential search script. | Q2 C, project rule on the Flutter source |
| NFR1.7 | The page is loaded from the bundled text with a fixed base address. File access and file-URL access are off. The WebView may load only that base address and Google's map hosts (`maps.googleapis.com`, `maps.gstatic.com`, `*.googleapis.com`, `*.gstatic.com`) for scripts, tiles and images; any other navigation, including a tap on a link in an info window, is refused and opens nothing. The page can send the app only the defined messages (map ready, pin tapped with an agent number, centre moved). Each message is checked against its expected shape and an unknown or malformed message is ignored. | Jest test of the navigation filter and of the message handler with malformed and unknown messages; review of the WebView settings. | Q2 C |
| NFR1.8 | All agent data reaches the page only as one JSON message after the page reports it is ready: the app sends a JSON string, the page reads it with `JSON.parse` and builds markers and info windows with text nodes, never by inserting markup or building script text. A name holding quotes, `</script>`, or markup is shown as plain text and cannot run. | Jest test of the message builder with names holding a quote, `</script>` and markup; review that the page has no `innerHTML` with agent data and no `eval`. | Q2 C, W4 step 3 |

## Data stored on the tablet

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.9 | The scheduler, the last search results and the call plan copy are kept as JSON in the ordinary local store (AsyncStorage) behind the storage service, per server and user, and removed at sign-out. They hold agent business data only: no credential, no Google key, and not the rep's own position. A server switch does not delete the other server's records; it only changes which server's records are read and shown. | Jest test of each stored shape, of the sign-out clear, and that a switch shows only the selected server's records. | Q4 Other, W5 step 5, W7 |
| NFR1.14 | Stored weeks do not pile up: when Call Plan home opens, scheduler weeks that ended before the current Monday are removed, and the call plan copy holds only the current Monday to two months ahead. Search results keep only the last search. | Jest test with stored past weeks that they are removed on open. | Q4 Other, W5 step 5, W7 step 1 |
| NFR1.10 | A stored record that cannot be read as the expected JSON is ignored and removed, and the screen starts that part empty (for the copy, it is treated as `missing` and refreshed). | Jest test with corrupt stored values. | W7 step 4 |
| NFR1.11 | The search centre is held with the search results only for Refine Search. When it is the tablet's own position it is not stored; only a centre found by the place search is stored. | Jest test that a position-based centre is not written. | U2 NFR1.1, W2 |
| NFR1.12 | Mock fixtures for R3, R5 and geocoding contain invented agents, reps, addresses and coordinates only. | Review in the pull request; credential search script. | U2 NFR1.11 |

## Logging

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.13 | No agent name, number, address, coordinate, typed place, request address, or the Google key is written to a log. The geocoding request address holds the key, so it is never logged. Logs may carry the call kind, the server code and the failure kind. | Jest test with a logging spy over a search, a place lookup and a remove. | NFR1 |
| NFR1.15 | The map page copy has no `console.log`, `console.error` or other console output that carries a position, a name, an agent or the key: the Flutter debug lines are removed, and the page logs only fixed text such as "map ready". The app does not forward the WebView's console to its own logs, and WebView debugging is off in release builds. | A check in the test suite that reads the page copy and fails on any console call with a variable; review of the WebView settings. | Q2 C, NFR1 |

## Data sent to Google

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.16 | The text the rep types in the place search is sent to Google Geocoding, as in Flutter. Nothing else from the rep or the agents is sent to Google: the map page receives agent data by message and draws it in the tablet, and the agent data is not sent in any Google request. | Review of the Google calls; Jest test of the geocoding request built from a typed place. | W2 step 3, NFR6 |

## Release-build remove

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR2.3 | In a release build, a failed updateVisits puts the agent back where it was with the failure message and Retry; a success reads the week again. The remove control is disabled while the call runs, so one tap sends one call. | Jest tests of both release paths with a release-mode guard double, and of a second tap during the call. | W5 step 4 |

## Privacy

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR6.1 | No prospect data is read, stored or sent by this Unit. | Review of the Unit's calls. | NFR6 |

## Threat considerations

- A lost or shared tablet: the stored planning data holds business names and addresses only and is removed at sign-out; credentials stay in the keychain. [assumption]
- The Google key can be read from an installed app because the map and place search run on the tablet. Without a console restriction it could be used by others against the project's Google quota until it is restricted (NFR1.5). [assumption]
- A hostile or odd server answer (very long names, markup, missing coordinates): shown as text, passed to the map as data, and an agent without coordinates gets no pin. [assumption]

## Assumptions & Open Questions

- The Google key restriction (NFR1.5) is open until release.
- Certificate pinning is not required for this Unit, as in U2. [assumption]
