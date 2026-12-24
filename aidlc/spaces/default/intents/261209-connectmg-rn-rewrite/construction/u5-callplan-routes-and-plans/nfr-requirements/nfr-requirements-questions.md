# NFR Requirements Questions: u5-callplan-routes-and-plans

This Unit is Optimize Routes, Create and Update Call Plan, and the Work view. Like U2 and U4 it is a UI Unit, so the scalability, reliability and observability files are not produced. The earlier answers still hold and are not asked again: the OS floor (Android 10, iPadOS 16), the 30 second call timeout, the logging rules, the secure storage rules, the map page in `react-native-webview`, move up and move down buttons for reordering, the Google key from build-time configuration with no console restriction for now, and the planning data kept as JSON in the local store per server and user.

## Q1. [Product owner] How fast should the routes appear?
Why this is asked: Optimize Routes asks Google for one route per day with agents, one day after another (up to 5 calls), and Work asks for the same lines. The requirements give no performance targets (NFR7 is an assumption). A weak connection makes the full week slow.
- A. The selected day's route and line appear within 5 seconds of opening the screen on a good connection, and the whole week (up to 5 days) within 20 seconds. The screen is usable while days are still loading: the rep can read and tap Back to List, Create or Update at any time
- B. Same as A with 3 seconds for the selected day and 12 seconds for the whole week
- C. No target; measure it and decide later
- X. Other (please specify)
[Answer]: A. The selected day's route and line appear within 5 seconds of opening the screen on a good connection, and the whole week (up to 5 days) within 20 seconds. The screen is usable while days are still loading: the rep can read and tap Back to List, Create or Update at any time

## Q2. [Product owner] What should happen to the ticks in Work when the rep signs out?
Why this is asked: ticks are the rep's own visit marks, kept on the tablet only. The design keeps them after sign-out, as Flutter does, because they belong to the user. The reviewer noted that story AC2.5.1 says sign-out removes "user data and stored credentials" and only prospect files are named as kept, so this needs your decision. The scheduler and the search data from Unit 4 are already removed at sign-out.
- A. Keep the ticks after sign-out (as Flutter does). They are stored per server, user and week, so another rep who signs in sees only their own ticks. Finished weeks' ticks are still deleted when a new week starts
- B. Remove the ticks at sign-out, like the scheduler data. A rep who signs in again starts the current week's ticks from empty
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Keep the ticks after sign-out (as Flutter does). They are stored per server, user and week, so another rep who signs in sees only their own ticks. Finished weeks' ticks are still deleted when a new week starts

## Q3. [Developer] How should the app decode the route line that Google returns?
Why this is asked: Google sends the line as one encoded text (an overview polyline). The app must turn it into points for the map page. The tech stack notes list `@mapbox/polyline` as a candidate. The decoding itself is a short, well-known algorithm of about 20 lines.
- A. Write the small decoder inside the project, with its own tests, and add no library
- B. Add the `@mapbox/polyline` library
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Write the small decoder inside the project, with its own tests, and add no library

## Consolidated Summary Confirmation
- Looks correct
- Request changes

[Answer]: Looks correct
