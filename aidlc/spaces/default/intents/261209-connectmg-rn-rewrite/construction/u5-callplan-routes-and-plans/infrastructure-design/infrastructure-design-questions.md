# Infrastructure Design Questions: u5-callplan-routes-and-plans

This Unit adds no server, no build kind and no new library. The U1, U2 and U4 choices hold and are not asked again: the build kinds and `.env` files, the `check` and `check:credentials` scripts, `GOOGLE_MAPS_KEY` from the `.env` files (U4 Q1), the map page packaged as `map.html.ts` (U4 Q2), speed measurements recorded in the Build and Test results, no new monitoring, and the hand check on one Android tablet and one iPad before the checkpoint. What U5 adds is the use of the Google Directions service with the same key.

## Q1. [Developer] How should the Google Directions service be made available to the app?
Why this is asked: Optimize Routes and the Work route line call Google Directions with the one `GOOGLE_MAPS_KEY` the map and place search already use. A Google key only works for the services turned on for its Google Cloud project. If Directions is not turned on, every day fails with `REQUEST_DENIED` and the rep sees only "Not optimized".
- A. Use the same `GOOGLE_MAPS_KEY`. The project owner turns on the Directions API in the same Google Cloud project before the first test build of this Unit, and the release checklist entry for the key restriction (Maps JavaScript, Geocoding and Directions) includes it
- B. Use a second key, `GOOGLE_DIRECTIONS_KEY`, in the `.env` files, supplied by the project owner, so the map key and the directions key can be restricted on their own
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Use the same `GOOGLE_MAPS_KEY`. The project owner turns on the Directions API in the same Google Cloud project before the first test build of this Unit, and the release checklist entry for the key restriction (Maps JavaScript, Geocoding and Directions) includes it

## Consolidated Summary Confirmation
- Looks correct
- Request changes

[Answer]: Looks correct
