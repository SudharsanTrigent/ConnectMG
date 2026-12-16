# NFR Requirements Questions: u2-home-and-agents
This Unit is the Home screen, the agent directory and the header search, all reading from the servers, plus the tablet's location. It stores only small lists on the tablet, so the scalability, reliability and observability files are not produced for it (the stage produces performance, security and tech stack files for a UI Unit). The U1 answers for the OS floor (Android 10, iPadOS 16), the logging rules and the 30 second call timeout also hold here and are not asked again.
## Q1. [Product owner] How fast should Home show its numbers?
Why this is asked: Home starts three server loads at once (statistics, visit counts, nearby agents). The requirements list performance targets only as assumptions to confirm (NFR7). The assumed target is a result within 5 seconds on a good connection.
- A. Each Home block shows its result, or its error with Retry, within 5 seconds of Home opening on a good connection. The blocks load at the same time, so none waits for another
- B. Same as A with 3 seconds
- C. No target; measure it and decide later
- X. Other (please specify)
[Answer]: A. Each Home block shows its result, or its error with Retry, within 5 seconds of Home opening on a good connection. The blocks load at the same time, so none waits for another
## Q2. [Product owner] How fast should the header search respond, and how often may it call the server?
Why this is asked: the Flutter search sends a call after every typed character once there are 3 characters. That works but sends many calls while a rep types a name.
- A. Wait 400 milliseconds after the last keystroke before sending, show results within 5 seconds of that, and drop any answer that is no longer current
- B. Send a call on every keystroke after 3 characters, as Flutter does, and show results within 5 seconds, dropping any answer that is no longer current
- C. No target; measure it and decide later
- X. Other (please specify)
[Answer]: A. Wait 400 milliseconds after the last keystroke before sending, show results within 5 seconds of that, and drop any answer that is no longer current
## Q3. [Architect] Which library should read the tablet's position and ask for location permission?
Why this is asked: no location library is installed yet. Flutter uses one package for both the position and the permission. This Unit needs only the foreground position; the background job for check-in is decided in U7.
- A. `react-native-geolocation-service` for the position, with React Native's own permission request on Android and the standard `Info.plist` text on iOS
- B. `@react-native-community/geolocation` for the position, with the same permission handling
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. `react-native-geolocation-service` for the position, with React Native's own permission request on Android and the standard `Info.plist` text on iOS
## Q4. [Product owner] How should the tablet's position be kept?
Why this is asked: the position is personal data about where the rep is. Flutter saves the latitude, longitude and update time on the device (`user_latitude`, `user_longitude`, `location_last_update`) and the rep's position goes to the server in each nearby search.
- A. Keep the position in memory only: never written to storage, never logged, and cleared at sign-out. It is sent only inside the nearby and check-out searches
- B. Save the latest position on the tablet as Flutter does, and clear it at sign-out
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Keep the position in memory only: never written to storage, never logged, and cleared at sign-out. It is sent only inside the nearby and check-out searches
## Q5. [Product owner] Does the recently viewed list need to be encrypted on the tablet?
Why this is asked: the list holds up to 19 agents per server: agent name, number, city, state and status. These are business records, not the rep's credentials. The credentials stay in the secure keychain.
- A. Store it in the ordinary local store (AsyncStorage) as the other non-secret data, cleared at sign-out
- B. Store it in the secure keychain with the credentials
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Store it in the ordinary local store (AsyncStorage) as the other non-secret data, cleared at sign-out
## Q6. [Product owner] What should the location permission message say?
Why this is asked: iPadOS and Android show the rep a message when the app asks for location. The text is part of the app. It must be short and say what the location is used for.
- A. "ConnectMG uses your location to show agents near you."
- B. Another wording (please describe)
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. "ConnectMG uses your location to show agents near you."
## Consolidated Summary Confirmation
- Home speed: each Home block shows its result, or its error with Retry, within 5 seconds on a good connection, and the blocks load at the same time (Q1)
- Header search: waits 400 milliseconds after the last keystroke, shows results within 5 seconds of that, and drops any answer that is no longer current (Q2)
- Location library: `react-native-geolocation-service`, with React Native's own permission request on Android and the standard `Info.plist` text on iOS (Q3)
- Position: kept in memory only; never written to storage, never logged, and cleared at sign-out; sent only inside the nearby and check-out searches (Q4)
- Recently viewed list: stored in the ordinary local store (AsyncStorage) and cleared at sign-out (Q5)
- Permission message: "ConnectMG uses your location to show agents near you." (Q6)
Does this all look correct before I generate the artifact?
- Looks correct
- Request changes

[Answer]: Looks correct

## Requested Changes Feedback
Q4 keep the position in memory only: never write it to storage, never log it, clear it at sign-out
[Answer]: Q4 keep the position in memory only: never write it to storage, never log it, clear it at sign-out
