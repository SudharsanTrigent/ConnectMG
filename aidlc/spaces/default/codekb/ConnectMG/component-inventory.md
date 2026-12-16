# Component Inventory

Components are named once here; `reverse-engineering-timestamp.md` repeats the names that were analyzed deeply. "Port target" gives the proposed place in the RN `src/` skeleton and the equivalent library.

## Flutter DASH Components

### Flutter Core Services

Files: `lib/core/services/*`. Responsibilities and dependencies:
- `NetworkService`: HTTP `get`, `post` (JSON body), `postForm` (form body) with status handling; depends on `http`.
- `ServerStateService`: reads and writes `server_state` (`TX` or `FL`); depends on `StorageService`.
- `StorageService`: wrapper over `SharedPreferences` (string, bool, int, string list, remove, `clearAllKeysExcept`, `checkAndMigrateVersion`, scheduler key helper, mobile number and email helpers).
- `UserDataService`: parses `user_data` (full name, email, mobile, check-in fields, security tags, initials).
- `LocationService`: permission checks, current and last-known position, saved position, 247-second timer, nearby (8 agents) and check-out (50 agents) searches, callback to refresh Home; depends on `geolocator`, `SearchAgentsUseCase`, `SummaryViewModel`.
- `GoogleMapsDirectionsService`: Directions request with waypoint optimisation, Haversine origin rule, distance and duration totals; depends on `http`.
- `SmsService`: builds the visit SMS and posts it to Clickatell (WRITE); depends on `NetworkService`, `StorageService`.
- `EmailService`: mailto draft with Outlook, Chrome and web compose fallbacks, template defaults, address validation; depends on `url_launcher`, `UserDataService`.
- `AgentAccessService`: in-memory cache and change stream for the agent record, invalidated by server change.
- `AgentSearchService` and `agent_search_data.dart`: saves the last closest agents.
- `CallPlanHelperService`: finds today's visit id for an agent in the cached call plan (`000` when none; accepts three day-key formats).
- `CallPlanWorkCheckListService`: weekly checklist date and visited array persistence.
- `NavigationService`, `dependency_injection.dart` (service locator registrations).
- Port target: `src/core/services/` and `src/data/dataSources/`; `@react-native-community/geolocation` or `react-native-geolocation-service`, `Linking`, a `fetch` wrapper.

### Flutter Core Constants and Utilities

Files: `lib/core/constants/{api_endpoints,app_strings,app_colors,app_dimensions,app_assets,email_templates}.dart`, `lib/core/utils/{date_helper,validators,helpers,logger}.dart`, `lib/core/errors/{exceptions,failures}.dart`, `lib/core/themes/*`, `lib/config/*`.
- `ApiEndpoints`: base URLs, paths, Basic auth builder (contains the hard-coded credentials, [redacted]), server-aware URL getters.
- `DateHelper`: Sunday-based week, Monday and Friday of week, month start, `YYYYMMDD` and `YYYYMM` formats.
- `Validators`: email regex, password minimum 6, required field.
- `EmailTemplates`: four templates with merge tokens.
- Themes: light only (no dark theme exists).
- Port target: `src/config/`, `src/core/constants/`, `src/core/utils/`, `src/core/errors/`, `src/core/theme/` (add dark theme from Figma).

### Flutter Data Sources

Files: `lib/data/data_sources/remote/*` and `local/*`.
- Remote: `AuthRemoteDataSource` (login R1; logout unused), `CallPlanRemoteDataSource` (R3, W1, W2), `CheckInRemoteDataSource` (W3, W4, R2), `AgentSearchRemoteDataSource` in two copies (name search R6, agent access R7, W5 to W10; and location search R5), `CallPlanBuildRemoteDataSource` (R5 with filters), `VisitStatsRemoteDataSource` (R4), `RepStatsRemoteDataSource`, `AgentProductionRemoteDataSource`, `AgentProductionDrilldownRemoteDataSource` (R8), `SmsRemoteDataSource` (placeholder token, not used by `SmsService`), `ApiClient` (unused).
- Local: `AuthLocalDataSource` (user data, username keys, token, password), `AgentSearchLocalDataSource`, `AgentAccessLocalDataSource` (adapter over `AgentAccessService`), `shared_prefs_helper`.
- Depends on `NetworkService`, `ApiEndpoints`, `StorageService`.
- Port target: `src/data/dataSources/remote/` with a typed client and a write guard; `src/data/dataSources/local/` over AsyncStorage and secure storage.

### Flutter Repositories and Models

Files: `lib/data/repositories/*_impl.dart`, `lib/data/models/*`.
- Repositories map exceptions to failures and models to entities: auth (also saves local login data, starts checklist and call plan cache), agent search, agent rep search, call plan, call plan build, agent update (rater, email, phone, premium volume, competitors, contacts 1 to 5, delete contact, info and hours), rep stats, visit stats, agent production and drilldown, prospect upload (file pick, xlsx and csv parse, header validation).
- Models: login, user, call plan response and visit, agent map (`AgentMapModel`, 40+ fields, `streetCityZipLine`), agent access response (80+ fields, officers, contacts, notes, competitors), competitor, contact, officer, note, search request (`lat::lng`), SMS request and response, rep stats, visit stats, production and drilldown responses.
- Port target: `src/data/repositories/`, `src/data/models/` as TypeScript interfaces plus mappers.

### Flutter Domain Layer

Files: `lib/domain/entities/*`, `lib/domain/repositories/*`, `lib/domain/usecases/*`.
- 15 use cases (login, logout, check auth status, search agents, search agents by name, verify agent number, get call plan, create call plan, update call plan visits, search call plan build, get visit stats, get rep stats, get agent production, get agent production drilldown, pick and parse prospects), each a thin call into a repository.
- Entities: user, agent, agent rep, agent search result, agent access, call plan and visit, prospect (agency, contact, rank, address, city, state, county, zip, country, phone, email, note), rep stats, visit stats, production.
- Port target: `src/domain/{entities,repositories,useCases}/`.

### Flutter View Models

Files: `lib/presentation/view_models/*` (14 files). Responsibilities:
- `LoginViewModel`: login, error clean-up.
- `HomeViewModel`: visit stats, rep stats and color rules, nearby and recently viewed agents, server switch refresh.
- `CallPlanScreenViewModel`: week offset, weeks that have plans, create or edit or work flags.
- `CallPlanBuildViewModel`: region search (geocode), filters, status parameter, search and save results.
- `CallPlanTableViewModel`: scheduler by day, add or remove or reorder, persistence per user and week, create (W1) or cancel visit (W2), edit-mode load, map zoom helper.
- `OptimiseRoutesViewModel`: per-day routes, optimized order, create call plan (W1).
- `CallPlanWorkViewModel`: week load, checked agents per week, visited array, routes.
- `ProspectsViewModel`: file list, per-file storage, search, sort (agency, city, zip, county), paging.
- `SummaryViewModel` (3,686 lines): agent data loaders, production processing, check-in and check-out, edits (W6 to W10), recently viewed save.
- `NotesViewModel`: notes list, interaction types, reason codes, elevate flag, save (W5).
- `AgentSearchViewModel`: name and number search. `ProfileViewModel`: mobile number, email, local logout. `BaseViewModel`.
- Port target: `src/presentation/viewModels/` or hooks with a store (for example Zustand or React Query plus context).

### Flutter Screens and Widgets

Files: `lib/presentation/screens/*`, `widgets/*`, `routes/*`, `models/*`. Not read line by line (see scope).
- Screens: splash, login (with form, button, password field), main layout with tab switcher, home, prospects, call plan (with tab container), build, table view, work, optimise routes, summary, notes.
- Widgets: header and navigation, profile and server cards, map widget (WebView plus JS bridge) and map modal, agent info card, agent list, existing call plans panel, KPI and stat cards, performance metrics and drilldown chart, modals (agent edit, contact edit, rater and competitors, email draft, mobile number, user email, EO license, check-in error), segments, date range pill.
- Routes: `splash`, `login`, `home`, `prospects`, `summary`, `callPlan`, `notes`, plus call plan sub-routes `callPlanBuild`, `callPlanTableView`, `callPlanWork` seen in `call_plan_screen.dart` (the `RouteNames` file and the optimise route name were not read).
- Port target: `src/presentation/screens/`, `components/`, `navigation/`; maps with `react-native-maps` or `react-native-webview`; modals with RN `Modal` or a bottom sheet.

## React Native Components

### ConnectMG React Native Shell

Files: `App.tsx`, `index.js`, `app.json`, `package.json`, `tsconfig.json`, `.eslintrc.js`, `.prettierrc.js`, `jest.config.js`, `babel.config.js`, `metro.config.js`, `__tests__/App.test.tsx`.
- `App` (default export): `SafeAreaProvider` with a status bar that follows the system color scheme, renders `AppContent`, which shows the stock `NewAppScreen`. To be replaced.
- Registered as `ConnectMG` through `AppRegistry` in `index.js`.
- Only runtime library beyond React Native: `react-native-safe-area-context`.

### ConnectMG src Skeleton

Folders under `src/` with `.gitkeep` only: `config`, `core/{constants,utils,theme,errors,services}`, `data/{dataSources/{local,remote},repositories,models}`, `domain/{repositories,useCases,entities}`, `presentation/{viewModels,navigation,screens,components,hooks}`. No code to analyze; it fixes the layering the port should follow.

### ConnectMG Native Projects

Files read: `android/app/src/main/AndroidManifest.xml` (INTERNET only), `android/app/build.gradle` (applicationId `com.connectmg`, Hermes, release signed with the debug config), `android/gradle.properties` (New Architecture, Hermes, edge-to-edge), `ios/ConnectMG/Info.plist` (empty location usage text, portrait on iPhone, all orientations on iPad, New Architecture), `ios/Podfile`. Other native files were listed only. Needed additions for the port: location permissions on both platforms, Google Maps key wiring, document picker setup, `LSApplicationQueriesSchemes` for `mailto` and map links, and tablet-first layout.
