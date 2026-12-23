# Tech Stack Decisions: u4-callplan-search-and-schedule (U4)

Answers: Q2 (C), Q3 (B), Q4 (Other) in `nfr-requirements-questions.md`. Upstream: `functional-spec.md` of this Unit, `requirements.md`, `contract-summary.md`, `technology-stack.md`. The platform floor, networking, navigation, storage service and build-time settings are decided in U1; the location library is decided in U2. They are not repeated.

## Platform

| ID | Decision | Rationale |
|----|----------|-----------|
| NFR5.1 | Same floor as U1: Android 10 or later and iPadOS 16 or later, React Native 0.88. | Decided in U1. |

## Libraries added by this Unit

| Library | Purpose | Rationale |
|---------|---------|-----------|
| `react-native-webview` | Shows the map page on Set Region and Search Results; U5 reuses it for the route. | Q2 C. Keeps the working Flutter map (`map.html`, Google Maps JavaScript) with its status colours and markers, and needs no native Google Maps SDK on either platform. |
| Bundled `map.html` (copied, not linked, from the Flutter assets, then adapted) | The page inside the WebView. The copy keeps the Flutter markers, colours and info windows, but takes its data from messages instead of text placeholders, and drops the Flutter debug console lines (security NFR1.6, NFR1.8, NFR1.15). Pins, colours, centre and the locate action are driven by messages from the app. | Q2 C; the Flutter source stays read-only. |

Platform setup that goes with the library: `pod install` on macOS for iOS; no extra Android permission (the map uses the network only).

Not added by this Unit:
- No drag-and-drop library (`react-native-draggable-flatlist`, `react-native-gesture-handler`, `react-native-reanimated`): reorder is move up and move down buttons only (Q3 B).
- No native map library (`react-native-maps`): not chosen (Q2).
- No geocoding SDK: the place search calls the Google Geocoding web address through `fetch` with the 20 second timeout.
- No new storage library: the scheduler, results and copy go through the existing storage service over AsyncStorage as JSON (Q4).
- No date library: weeks and day keys use the built-in `Date` helpers from U2.

## Process and quality

| ID | Decision | Source |
|----|----------|--------|
| NFR3.1 | Jest tests written after the code for each layer, using mock fixtures for R3, R5 and geocoding only, run with the network closed, at least 80% line coverage on the whole suite. The WebView is replaced by a test double that records the messages sent to it. | team.md |
| NFR4.1 | Code follows the `src/` layout (config, core, data, domain, presentation) and strict TypeScript. The map page lives under the project's assets. | project.md |
| NFR4.2 | Lint, format and type checks pass before a change is merged. | team.md |

## Alternatives considered

- `react-native-maps` with Google on both platforms: native map, faster pins, but needs the Google Maps SDK set up on iOS and a rewrite of the Flutter marker logic. Not chosen (Q2).
- `react-native-maps` with Apple Maps on iPad: no iOS SDK set-up, but the two platforms would look different. Not chosen (Q2).
- Drag-and-drop reorder: matches the Figma drag handle but adds three libraries that must support the New Architecture. Not chosen (Q3).

## Assumptions & Open Questions

- The exact `react-native-webview` version is chosen at build time and must support React Native 0.88 and the New Architecture. [assumption]
- The Figma drag handle on scheduled rows is replaced by the move up and move down buttons; the design difference is listed for the designer (US1.3). [assumption]
