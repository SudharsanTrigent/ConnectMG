# Code Quality Assessment

Ratings use good, fair or poor. Flutter ratings come from the deeply read parts (core, data, domain, view models); screens and widgets were skimmed and are not rated.

## Test Coverage

- RN: `__tests__/App.test.tsx` renders `App` and asserts nothing. It will break when `NewAppScreen` is removed. No coverage settings. Rating: poor.
- Flutter: no `test/` folder; `flutter_test` is declared but unused. Rating: poor.
- The project memory (`org.md`) sets an 80 percent line-coverage floor for feature work and test-after as the default methodology unless the team affirms another; neither is met today because nothing is built.

## Linting and Formatting

- RN: ESLint (`@react-native`) and Prettier configured; `npm run lint` and `npm test` scripts exist. Rating: good as a base.
- Flutter: `flutter_lints ^6.0.0` through `analysis_options.yaml`. Many `print` calls remain despite the logger helper (`core/utils/logger.dart` exists). Rating: fair.

## CI/CD

None found at the repo root (no pipeline files). Rating: poor.

## Documentation

- RN `README.md` is the template (97 lines). Flutter source has frequent doc comments that explain intent and the older Titanium behaviour. No architecture or API document exists for the OSIS protocol; `api-documentation.md` is the first.
- Rating: fair.

## Quick Assessment (Flutter, deeply read parts)

| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | descriptive names; Titanium-era names kept (`jsonOSISCallPlanWorkData`, `userAboutMe`) |
| Function size | poor | `SummaryViewModel` is 3,686 lines; `updateUserCheckInStatus` about 120 lines; `updateAgentData` takes over 20 optional parameters |
| Error handling | fair | exceptions mapped to failures; many `catch` blocks only print; no retry or timeout on OSIS calls |
| Test presence | poor | none |
| Duplication | poor | `Either` defined in 7 files; four near-identical `_mondayFor` helpers in view models; the "extract agent number before the colon" block pasted a dozen or more times in `summary_view_model.dart` alone; four copies of the SMS send method in screens; duplicated hour parsing |
| Dead code | fair | `ApiClient`, `EnvironmentConfig`, `/auth/*` and `/user/*` constants, `SmsRemoteDataSource`, `LogoutUseCase`, `_loadAgentsFromStorage` stub in optimise routes, commented-out code |

## Security Findings

1. **Hard-coded secrets in tracked source** (the `reference/` folder is tracked in git, so they are in history): per-server Basic auth username and password in `lib/core/constants/api_endpoints.dart` ([redacted]); Clickatell Bearer token and sender number in `lib/core/services/sms_service.dart` ([redacted]); Google Maps API key repeated in at least six screen files ([redacted]). Recommend rotation and moving to build-time config or a secrets service. Do not copy into the RN project.
2. **Password stored in clear text** in local storage (`password`) and re-sent on every status poll.
3. **Sensitive logging**: `ApiEndpoints.basicAuth` prints the Authorization header; `NetworkService` and each data source print URLs, headers and bodies (including the login password and agent personal data).
4. **Unattended writes**: the 247-second timer can trigger check-out (W4) with no user action; summary load also polls. This matters directly for the rule that no write may reach the servers during development and testing.
5. **Write calls hidden behind POST**: any naive "block POST" guard would also block login and reads; guard by action name.
6. SMS goes through a client-held bearer token, so anyone with the app binary can send SMS from the company sender number.
7. RN native: release build signed with the debug keystore; `debug.keystore` committed (standard template); no location permission strings yet.

## Technical Debt

| Item | Location | Note |
|---|---|---|
| Titanium-era state in preferences | `core/services/*`, view models | many string keys with JSON blobs; no schema or versioning beyond `app_version` wipe |
| Hard-coded special cases | `home_view_model.dart` (username to `jerrym`), default place id `999999:...` | |
| TODO color thresholds | `home_view_model.dart` | "Replace with actual value" for weekly 10 and 7, monthly 40 and 30 and stat colors |
| Two call plan weeks | `DateHelper` | Sunday week for Home stats, Monday to Friday for call plans |
| Type safety | models | `as String?` casts on untyped JSON; numeric fields sometimes strings |
| Layer leaks | see `dependencies.md` | core depends on presentation, constants depend on service locator |
| RN | `ios/Podfile` | the file as read looks incomplete around the target block; check before building |
| RN | `package.json` | `typescript ^6.0.3` and `react 19.3.0` are newer than most library peer ranges; check library compatibility when adding packages |

## Risks Specific to the Port

- Behaviour that is easy to lose: the 100 km origin rule in route building, the "only one day per agent" rule, the Monday-to-Friday week keys, the `MM/dd/yyyy` day keys in call plan responses, hours as HHMM times 10000, the 12-digit premium volume, `0` for no competitors, check-in `HHMMSSSS` time and the `C` or `A` visit type.
- Background location every 247 seconds cannot run the same way on iOS and Android tablets; the geofence-based auto check-out has no safe equivalent without background modes, and it is a WRITE, so it should be left out until the person decides.
- Map interaction (marker colors, add-to-plan from a marker popup, route polylines) is JavaScript in `map.html` and needs a re-design for `react-native-maps` or a WebView bridge.
