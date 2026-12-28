# Tech Stack Decisions: u6-summary (U6)

Inputs: `functional-spec.md`, `requirements.md`, `contract-summary.md`, `technology-stack.md`. Answers Q1 to Q3 are in `nfr-requirements-questions.md`. The platform floor, networking, navigation, storage and build-time settings are decided in U1 and are not repeated.

## Platform

| ID | Decision | Rationale |
|----|----------|-----------|
| NFR5.1 | Same floor as U1: Android 10 or later and iPadOS 16 or later, React Native 0.88. | Decided in U1. |

## Libraries

| Library | Purpose | Rationale |
|---------|---------|-----------|
| No new library | The dialogs, time pickers, the notes list and the email buttons use React Native's `Modal`, `FlatList`, `Pressable` and `Linking`. | Keeps the native build unchanged while iOS is being set up. |
| `react-native-webview` (from U4) | The Physical Address map, through U4's `MapView` and map page. | Reuses U4's work and its Google key setting. |
| `lucide-react-native`, `react-native-svg` (from U2) | Card and button icons. | Same icons as Home. |
| `react-native-config` (from U1) | Reads `TEST_ACCOUNT_USERNAME` for NFR1.2. | The existing build-settings reader. |

## Alternatives Considered

- `@react-native-community/datetimepicker` for the store hours: a native picker, but it adds a native dependency and a rebuild on both platforms. Not chosen; an in-app time picker (hour, minute, AM or PM) covers the three hour groups.
- A virtualised list of every note: not chosen (Q3 B); 50 at a time with Show more.

## Process and Quality

| ID | Decision | Source |
|----|----------|--------|
| NFR3.1 | Jest tests written after the code for each layer, on mock answers only, with the network closed, at least 80% line coverage on the whole suite. The release edit path is tested against fakes. | team.md, NFR3 |
| NFR4.1 | Code follows the `src/` layout and strict TypeScript. | project.md, NFR4 |
| NFR4.2 | Lint, format and type checks pass before a change is merged (`npm run check`). | team.md, NFR4 |

## Assumptions & Open Questions

- The in-app time picker steps in 15 minutes; a stored time that is not on a 15-minute step is shown as it is and kept unless changed. [assumption]
