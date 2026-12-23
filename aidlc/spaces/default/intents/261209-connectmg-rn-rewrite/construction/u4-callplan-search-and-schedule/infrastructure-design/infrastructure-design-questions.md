# Infrastructure Design Questions: u4-callplan-search-and-schedule

This Unit adds no server and no build kind. The U1 and U2 choices hold and are not asked again: the build kinds and `.env` files, the `check` and `check:credentials` scripts, speed measurements recorded in the Build and Test results, no new monitoring (plain messages with Retry, on-device logs of call kind and server code only), and the hand check on one Android tablet and one iPad before the checkpoint. What U4 adds is the Google Maps key setting, the WebView library and the map page file.

## Q1. [Developer] How should the Google Maps key reach the app?
Why this is asked: the map page and the place search need the Google key (NFR1.4). U1's build-time settings come from `.env` files per build kind, kept out of git, with only `.env.example` committed. The key must never be in code or documents.
- A. Add `GOOGLE_MAPS_KEY` to the `.env` files of each build kind, supplied by the project owner; `.env.example` holds the name with an empty value; the credential search script also looks for the key's value. A build without it shows "Map is not available" on the maps and the place search, and the rest of Call Plan works
- B. Same as A, but a build without the key stops at start-up with the missing-setting message, as the server logins do
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Add `GOOGLE_MAPS_KEY` to the `.env` files of each build kind, supplied by the project owner; `.env.example` holds the name with an empty value; the credential search script also looks for the key's value. A build without it shows "Map is not available" on the maps and the place search, and the rest of Call Plan works

## Q2. [Developer] How should the map page file be packaged into the app?
Why this is asked: the WebView loads the adapted `map.html` as text with a fixed base address (security-design). The file can be shipped as text inside the JavaScript bundle, or as a native asset in the Android and iOS projects.
- A. Keep `src/presentation/assets/map/map.html` as the editable file and generate a TypeScript module from it (`map.html.ts`, a script run by `npm run build:map` and checked by `check`), so it ships inside the JavaScript bundle and needs no native project change
- B. Ship it as a native asset: copy it into the Android assets folder and the iOS app bundle, and load it from the file on each platform
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Keep `src/presentation/assets/map/map.html` as the editable file and generate a TypeScript module from it (`map.html.ts`, a script run by `npm run build:map` and checked by `check`), so it ships inside the JavaScript bundle and needs no native project change

## Consolidated Summary Confirmation
- Google key: `GOOGLE_MAPS_KEY` in the `.env` files of each build kind, supplied by the project owner; `.env.example` holds the name only; the credential search also looks for its value; a build without it shows "Map is not available" on the maps and the place search, and the rest of Call Plan works (Q1)
- Map page: `src/presentation/assets/map/map.html` is the editable file; `npm run build:map` generates `map.html.ts`, checked by `check`, so it ships in the JavaScript bundle with no native project change (Q2)
Does this all look correct before I generate the artifact?
- Looks correct
- Request changes

[Answer]: Looks correct
