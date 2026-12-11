# NFR Requirements Questions: u1-app-skeleton

This Unit is the app shell, sign-in, theme and server gateway. It has no stored data growth, so scalability, reliability and observability files are not produced for it (the stage produces performance, security and tech stack files for a UI Unit).

## Q1. [Product owner] How fast should the app start?

Why this is asked: the splash stays at least 2 seconds (Functional Design Q1), so the start target must say what is measured. The requirements list performance targets only as assumptions to confirm (NFR7).

- A. Login or Home is usable within 4 seconds of tapping the app icon on a mid-range tablet, when the server answers within 2 seconds (the 2-second splash included)
- B. Login or Home is usable within 6 seconds of tapping the app icon, same conditions
- C. No target; measure it and decide later
- X. Other (please specify)

[Answer]: A

## Q2. [Product owner] How fast should a tap respond?

Why this is asked: the moon button, the server button and the tab bar change the screen at once and make no server call (except the sign-in check after a server switch).

- A. A tap that needs no server call shows its result within 300 milliseconds, and scrolling stays smooth (no visible stutter)
- B. Within 1 second, no scrolling target
- C. No target; measure it and decide later
- X. Other (please specify)

[Answer]: B

## Q3. [Product owner] Which operating system versions must the app support?

Why this is asked: the requirements say the OS versions the project's React Native version supports (NFR5). The functional spec assumed Android 10 and iPadOS 16. The React Native 0.88 minimums are lower and cover more older tablets.

- A. Android 10 or later and iPadOS 16 or later
- B. The lowest versions React Native 0.88 supports (no higher floor from us)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q4. [Product owner] How should the server logins and the map key reach the build?

Why this is asked: they must not be in code or documents (NFR1). A build-time file kept out of git is the usual way, but it needs a library and a hand-over of the file between the two developers.

- A. A `.env` file for each build kind (development, release), read at build time with `react-native-config`; the files are listed in `.gitignore` and the project owner hands them over; a committed `.env.example` shows the setting names with empty values
- B. A different approach (please describe)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q5. [Architect] Which libraries should this Unit add?

Why this is asked: no navigation, storage or networking library is installed yet. The codekb proposes the set below. Later Units add maps, charts, file import and location.

- A. `@react-navigation/native` with bottom tabs and native stack (with `react-native-screens` and `react-native-gesture-handler`), `react-native-keychain` for the username and password, `@react-native-async-storage/async-storage` for the theme, server, user record and other non-secret data, the built-in `fetch` for server calls, and React context for state (no state library)
- B. Same as A but with `axios` instead of `fetch`
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct

