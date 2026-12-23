# NFR Requirements Questions: u4-callplan-search-and-schedule

This Unit is the Call Plan home, Set Region, Search Results (list and map) and the scheduler, reading from the servers and from Google, and keeping the week's plan on the tablet. Like U2 it is a UI Unit, so the scalability, reliability and observability files are not produced. The U1 and U2 answers for the OS floor (Android 10, iPadOS 16), the 30 second call timeout, the logging rules, the location library and its permission text, and the in-memory-only tablet position also hold here and are not asked again.

## Q1. [Product owner] How fast should the agent search and the map be?
Why this is asked: Show Results asks for up to 200 agents, and the Map View then draws one pin per agent. The requirements give performance targets only as assumptions (NFR7), with a proposed 5 seconds for search results on a good connection.
- A. Search Results opens within 5 seconds of Show Results on a good connection, and switching to Map View shows all pins (up to 200) within 2 seconds. Adding, removing or reordering an agent shows on screen within half a second
- B. Same as A with 3 seconds for the search
- C. No target; measure it and decide later
- X. Other (please specify)
[Answer]: B. Same as A with 3 seconds for the search. Your words: Faster way

## Q2. [Architect] Which library should draw the maps on Set Region and Search Results?
Why this is asked: no map library is installed yet. Flutter shows Google Maps inside a web page (`map.html`). Set Region and the Map View need a map with pins in status colors and a locate button; U5 later draws the route line on the same kind of map.
- A. `react-native-maps` with the Google provider on both Android and iPad, so both platforms show the same Google map
- B. `react-native-maps` with Google on Android and Apple Maps on iPad (no Google Maps SDK on iOS)
- C. `react-native-webview` reusing the Flutter `map.html` page
- X. Other (please specify)
[Answer]: C. `react-native-webview` reusing the Flutter `map.html` page

## Consolidated Summary Confirmation
- Speed: Search Results opens within 3 seconds of Show Results on a good connection; Map View shows all pins (up to 200) within 2 seconds; add, remove or reorder shows within half a second (Q1)
- Map: `react-native-webview` showing a copy of the Flutter `map.html` page (Google Maps JavaScript) on Set Region and Search Results; the Flutter file itself is not changed (Q2)
- Reorder: move up and move down buttons only, no drag library (Q3)
- Storage: scheduler, search results and call plan copy kept as JSON in the ordinary local store behind a storage service (AsyncStorage), per server and user, removed at sign-out (Q4)
- Google key: one Maps key, used for the map page and the place search, from build-time configuration and never in code or documents; no restriction in the Google console for now, decided before release (Q5)
Does this all look correct before I generate the artifact?
- Looks correct
- Request changes

[Answer]: Looks correct

## Q3. [Architect] How should the rep reorder agents within a day?
Why this is asked: the Figma Search Results shows a drag handle on each scheduled agent. Drag-and-drop needs extra libraries (`react-native-draggable-flatlist`, which needs `react-native-gesture-handler` and `react-native-reanimated`). The design also gives move up and move down actions for accessibility.
- A. Drag-and-drop with `react-native-draggable-flatlist` and its two companion libraries, plus the move up and move down actions
- B. Move up and move down actions only, with no drag library
- C. Not yet defined
- X. Other (please specify)
[Answer]: B. Move up and move down actions only, with no drag library. Your words: move by buttons only

## Q4. [Product owner] How should the week's scheduler, the search results and the call plan copy be kept on the tablet?
Why this is asked: the scheduler (agents placed on each day), the last search results and the call plan copy used at check-in hold agent names, numbers, addresses and the agents' map positions. They are business records, not the rep's credentials, and Flutter keeps them in ordinary local storage. The rep's own position is not part of them.
- A. Keep them in the ordinary local store (AsyncStorage), per server and user, and remove them at sign-out
- B. Keep them in memory only, so a closed app starts the week's planning again
- C. Not yet defined
- X. Other (please specify)
[Answer]: X. Other: Anywhere on an service related storage will be gret some session storage in form of json will be better. Read as: kept as JSON in the ordinary local store behind a storage service (AsyncStorage), per server and user, and removed at sign-out

## Q5. [Product owner] Who restricts the Google key, and to what?
Why this is asked: the place search (geocoding) and the maps call Google from the tablet, so the Google key is built into the app and can be read from an installed app. The key comes from build-time configuration and is never in the code or documents, but Google only limits its misuse when the key is restricted in the Google Cloud console.
- A. The project owner restricts the key to the app's Android package and iOS bundle id, and to the Geocoding, Directions and Maps SDK APIs only, before the first test build that uses it
- B. No restriction for now; decide before release
- C. Not yet defined
- X. Other (please specify)
[Answer]: B. No restriction for now; decide before release. Your words: No google keys are used except for the maps keep the same no restrocts.
