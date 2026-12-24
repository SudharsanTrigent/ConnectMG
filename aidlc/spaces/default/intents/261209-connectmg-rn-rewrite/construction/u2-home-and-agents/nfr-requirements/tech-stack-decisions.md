# Tech Stack Decisions: u2-home-and-agents (U2)
Answers: Q3 (A) in `nfr-requirements-questions.md`. The platform floor, networking, navigation, storage and build-time settings are decided in U1 and are not repeated.
## Platform
| ID | Decision | Rationale |
|----|----------|-----------|
| NFR5.1 | Same floor as U1: Android 10 or later and iPadOS 16 or later, React Native 0.88. | Decided in U1 (Q3 A). |
## Libraries added by this Unit
| Library | Purpose | Rationale |
|---------|---------|-----------|
| `react-native-geolocation-service` | Reads the tablet's foreground position for the nearby search and its refresh. | Q3 A. Maintained React Native location package for both platforms; the foreground position is all this Unit needs. |
| React Native `PermissionsAndroid` (built in) | Android foreground location permission request. | No extra dependency. |
| React Native `Linking.openSettings` (built in) | The "Open settings" action when location is off. | No extra dependency. |
| `react-native-svg` | Draws the Goals progress rings (circle, arc and end dot). | Chosen in Code Generation for the Home screen UI, as the open question below allowed. Supports both platforms and the New Architecture. |
| `lucide-react-native` | The icons on the hero banner, the metric tiles, the View Call Plan button and the header buttons. | Chosen with the Home screen UI. Draws through `react-native-svg`, so it adds no other native code. |
Platform setup that goes with the library:
- Android: the fine and coarse location permissions in the manifest. The background location permission is not added here; U7 adds it.
- iOS: `NSLocationWhenInUseUsageDescription` in `Info.plist` with the text "ConnectMG uses your location to show agents near you." (Q6 A). `pod install` is needed, so the iOS step runs on macOS. The always-on iOS permission text is U7's.
Not added by this Unit: a state library, a debounce library (the 400 ms wait is a small timer in the search hook), a date library (the date helpers use the built-in `Date`), and any chart library (the Goals rings are drawn with `react-native-svg` shapes).
## Process and quality
| ID | Decision | Source |
|----|----------|--------|
| NFR3.1 | Jest tests written after the code for each layer, using the mock fixtures for R4 to R8 only, run with the network closed, at least 80% line coverage on the whole suite. Position and permission are replaced by a mock of the location library. | team.md, W9 |
| NFR4.1 | Code follows the `src/` layout (config, core, data, domain, presentation) and strict TypeScript. | project.md |
| NFR4.2 | Lint, format and type checks pass before a change is merged. | team.md |
## Alternatives considered
- `@react-native-community/geolocation`: similar and has fewer extra options; not chosen (Q3).
- A debounce library such as lodash: not needed for one timer.
- Reading the position through a device-level service in the background: out of scope here, belongs to U7.
## Assumptions & Open Questions
- Exact library versions are chosen when the Unit is built and must work with React Native 0.88 and the New Architecture. If `react-native-geolocation-service` does not support them, the fallback is `@react-native-community/geolocation`. [assumption]
- The Goals rings are drawn with `react-native-svg`, decided with the Home screen UI. [assumption]
