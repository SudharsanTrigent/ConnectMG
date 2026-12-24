# Tech Stack Decisions: u5-callplan-routes-and-plans (U5)

Answers: Q3 (A) in `nfr-requirements-questions.md`. Upstream: `functional-spec.md` of this Unit, `requirements.md`, `contract-summary.md`, `technology-stack.md`. The platform floor, networking, navigation, storage service and build-time settings are decided in U1; the location library in U2; the map page, `react-native-webview` and the reorder buttons in U4. They are not repeated.

## Platform

| ID | Decision | Rationale |
|----|----------|-----------|
| NFR5.1 | Same floor as U1: Android 10 or later and iPadOS 16 or later, React Native 0.88. | Decided in U1. |

## Libraries added by this Unit

None.

- Route line decoding: a small decoder written inside the project (`src/core` or `src/domain`, next to the route code), with its own Jest tests that cover a known encoded line, an empty line, and malformed text (Q3 A). The `@mapbox/polyline` library is not added.
- Google directions call: `fetch` with the 20 second timeout and an `AbortController`, as U4 does for geocoding. No Google SDK.
- Route drawing: the U4 map page in `react-native-webview` gets two new messages (the route line and the tick colour). No new native map library.
- Ticks and the week's reads: the existing storage service over AsyncStorage and the existing gateway. No new storage or date library; weeks and day keys use the built-in `Date` helpers from U2.
- Distance between two positions (the 100 km rule): a short straight-line (haversine) function in the project, with Jest tests. No geometry library.

## Process and quality

| ID | Decision | Source |
|----|----------|--------|
| NFR3.1 | Jest tests written after the code for each layer, using mock fixtures for the directions answer and for the week reads only, run with the network closed, at least 80% line coverage on the whole suite. The WebView is replaced by a test double that records the messages sent to it. The write guard is replaced by a release-mode double for the release paths of Create and Update. | team.md |
| NFR3.2 | The route logic has Jest tests for each rule in `functional-spec.md` W3: one agent, two agents, three or more agents, an origin inside and outside 100 km, agents without a valid position, a Google status error, a timeout, a missing key, and a `waypoint_order` of the wrong length. | team.md, AC4.6.1 to AC4.6.3 |
| NFR4.1 | Code follows the `src/` layout (config, core, data, domain, presentation) and strict TypeScript. The route planner is in `domain`, the Google call and the tick store are in `data`, and the two screens are in `presentation`. | project.md |
| NFR4.2 | Lint, format and type checks pass before a change is merged. | team.md |

## Alternatives considered

- Adding `@mapbox/polyline`: a maintained library, but it adds a dependency that must support the New Architecture for about 20 lines of logic. Not chosen (Q3).
- Running the five route calls in parallel: shorter for the week, but a higher request rate against the Google quota and a more complex order of results. Not chosen; Flutter runs them one after another.

## Assumptions & Open Questions

- The decoder follows Google's published encoded polyline format (5 decimal places). [assumption]
- The Figma frames show a numbered route; the pin numbers and the line colour use the Theme tokens (`brandPrimary` for the line, status colours for pins). [assumption]
