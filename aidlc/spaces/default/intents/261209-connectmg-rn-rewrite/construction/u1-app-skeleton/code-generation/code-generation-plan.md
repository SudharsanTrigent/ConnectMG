# Code Generation Plan: u1-app-skeleton (U1)

## Summary

- Builds: the app shell with four tabs, light and dark theme, the server gateway with its write guard, sign-in and server choice, and the Login, Switch District, Theme Change and Logout screens, running on mock server data.
- Touches: `App.tsx`, `package.json`, `jest.config.js`, `.gitignore`, a new `.env.example`, and new `src/config`, `src/core`, `src/data`, `src/domain`, `src/presentation` folders with tests under `__tests__/u1-app-skeleton/`.
- Tests: about 60 Jest tests (5 to 8 per component across the nine components), unit tests plus integration tests for the gateway and session boundaries, all on mock server responses.

Inputs: `functional-spec.md` and `frontend-components.md` (Functional Design), `performance-design.md`, `security-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md` and `cicd-pipeline.md` (Infrastructure Design), `contract-summary.md` (C0 to C3), `unit-of-work.md` and `requirements.md`. The Testing Contract is test-after (for each layer, write the code first, then write and run that layer's tests), 80% line coverage floor, Jest, mock server responses only. Stories built: US1.1 to US1.7, US2.1 to US2.5, US3.4 and US3.5.

## Assumptions

- Local storage keys: `user_record`, `theme_mode` and `server_code` hold the saved user record, the theme choice and the server choice. They are named by this plan because the functional-spec says the three are saved but not under which keys (W2.4, W4.3, W5.3). Added in Step 4.
- The user record holds the fields the functional-spec lists (full name, email, security tags and the checked-in agent fields). The exact field names follow the login response in `api-documentation.md` and are fixed in Step 4. No field beyond those the spec lists is added.
- Server base addresses and logins, and the map key, come only from `.env`; the plan writes names only, never values.
- Library versions are chosen at install time for React Native 0.88 compatibility. `react-native-keychain` accessibility is set to unlocked-only, this device only (security-design).

## Steps

### Step 1: Project structure and production configuration skeleton
- [x] Install runtime dependencies named in `tech-stack-decisions.md`: `@react-navigation/native`, `@react-navigation/bottom-tabs`, `@react-navigation/native-stack`, `react-native-screens`, `react-native-gesture-handler`, `react-native-keychain`, `@react-native-async-storage/async-storage`, `axios`, `react-native-config` (NFR5.1, NFR1.1, NFR1.5, NFR2.1).
- [x] Create the folders `src/config`, `src/core`, `src/data`, `src/domain`, `src/presentation` (NFR4.1).
- [x] Add `typecheck` (`tsc --noEmit`), `format:check` (`prettier --check`) and `test:coverage` (`jest --coverage`) scripts to `package.json`; keep the existing `lint` and `test` scripts (NFR4.2, NFR3.1).
- [x] Add `.env`, `.env.development` and `.env.release` to `.gitignore`; add `.env.example` with the setting names and empty values (NFR1.5).
- [x] Add the `react-native-gesture-handler` import and native linking as the library requires.
- Stories: US1.1 (app runs on tablets); requirements: NFR4.1, NFR4.2, NFR1.5.

### Step 2: Verify the existing test runner and record the unit-scoped command
- [x] Check `jest.config.js`, the preset and the existing sample test; add the 80% line-coverage threshold to the Jest configuration, never lowered (NFR3.1).
- [x] Mock the native modules (keychain, async storage, config, gesture handler) in a shared Jest setup file so tests run with no device and no network.
- [x] Confirm the command in `unit-test-instructions.md` runs.
- Requirements: NFR3.1; AC1.6.1, AC1.6.2.

### Step 3: Shared types and logger (core) - implement
- [x] `src/core/result.ts`: `Result<T>`, `Failure` kinds (`network`, `rejected`, `server`, `blocked`, `config`, plus the C0 kinds) and `ServerCode` (contract C0).
- [x] `src/core/logger.ts`: the only logging path; accepts event name, failure kind and server code; warnings and errors only in release (NFR1.8).
- Stories: US1.4 (failure kinds); requirements: NFR1.8, AC1.7.3.

### Step 4: Data model and local storage (data) - implement
- [x] `src/data/localStore.ts`: reads and writes `user_record`, `theme_mode` and `server_code` in AsyncStorage; an unreadable theme value falls back to Follow system; supports the sign-out clear that keeps `prospectData_*`, `elevatedNotes`, the checklist ticks, `app_version`, `theme_mode` and `server_code` (W3.2).
- [x] `UserRecord` type: full name, email, security tags, checked-in agent fields (names from the login response in `api-documentation.md`).
- [x] `src/data/secureStore.ts`: keychain save, read and remove for the username and password, unlocked-only, this device only (NFR1.1, NFR1.3).
- Stories: US2.3, US2.5, US3.5; requirements: NFR1.1, NFR1.3, NFR1.4, NFR6.1.

### Step 5: Data layer tests
- [x] Write and run tests for `localStore.ts` and `secureStore.ts` (about 12 tests): save and read, unreadable theme value, sign-out clear keeps the listed keys, failing save, failing clear.
- Requirements: NFR1.1, NFR1.3, NFR1.4, NFR6.1.

### Step 6: Configuration and server gateway (data) - implement
- [x] `src/config/config.ts`: reads `.env` through `react-native-config`; returns the settings or a `config` failure naming each missing setting, never its value (NFR1.5, NFR1.6). No https check (security-design, Q1 B).
- [x] `src/data/gateway.ts`: `send` and `login`; the allow-list classifier (allowed reads: login, re-login status, call plan, visit stats, location search, name search, agent access, the three reports tables; allowed writes: check-in, check-out, automatic check-out); anything unknown is a blocked write; one `axios` instance with a 30-second timeout; every transport error is caught and mapped to a typed failure, never rethrown (NFR2.1, NFR1.9, NFR1.2); development builds block other writes and answer from a mock; the test run replaces the transport with mocks for every call (NFR1.10).
- [x] `src/data/mockTransport.ts`: the mock answers for login (accepted and rejected), reads and blocked writes.
- [x] `login` strips technical prefixes from server messages ("Failed to perform POST Form request: ", "AppException: ", "INVALID - ", trailing "(Code: nnn)") (W2.5).
- Stories: US1.5, US1.6, US1.7, US2.2; requirements: NFR1.2, NFR1.5, NFR1.6, NFR1.9, NFR1.10, NFR2.1.

### Step 7: Config and gateway tests
- [x] Write and run tests (about 20): each missing setting, every allowed read and write, a blocked write, an unknown value, timeout with fake timers, network and server failures, message clean-up, no credentials in logs (spy), no real network.
- Requirements: NFR1.5, NFR1.6, NFR1.8, NFR1.9, NFR1.10, NFR2.1; AC1.5.1 to AC1.5.3, AC1.7.2.

### Step 8: Session and Theme (domain) - implement
- [x] `src/domain/session.ts`: `signIn`, `restore`, `signOut`, `switchServer`, `serverCode`, `currentUser`, `onServerChanged` (contract C1 plus the agreed `signIn` and `restore`); implements workflows W1 to W4 and the state machine; the password is never kept after the call; sign-out removes credentials last (NFR1.2, NFR1.4, NFR1.11).
- [x] `src/domain/theme.ts`: modes Light, Dark, Follow system; the moon button flips to the opposite of the scheme shown; in-memory first, save after; a failed save keeps the choice for the session (W5, NFR7.2); `ThemeTokens` from `design-system-mapping.md` (C3).
- Stories: US2.1 to US2.5, US3.4, US3.5, US1.2, US1.3.

### Step 9: Session and Theme tests
- [x] Write and run tests (about 18): start with no record, with a record accepted, rejected, network failure; sign-in success, rejected, save failure; sign-out success and failed clear; switch accepted, rejected with switch back, exactly one signal per switch with several listeners; theme default, unreadable value, moon flip from each mode, failed save.
- Requirements: NFR1.2 to NFR1.4, NFR1.11, NFR2.2, NFR7.2; AC2.1.1 to AC2.5.2, AC3.4.1 to AC3.5.1.

### Step 10: Screens and navigation (presentation) - implement
- [x] `App.tsx`: replace the sample screen with `ThemeProvider`, `SessionProvider` and the navigator; start the 2-second splash and the session check together (NFR7.1).
- [x] `src/presentation/`: `Splash`, `ConfigProblemScreen`, `LoginScreen`, `MainTabs` with `AppHeader` and four `PlaceholderScreen` tabs (the search button visible and switched off), `SwitchDistrictScreen`, `ThemeChangeScreen`, `LogoutConfirm`, and the `Skeleton`, `EmptyState`, `ErrorState` and `PartialState` blocks with the `useRemoteData` hook (W7, NFR2.3).
- [x] Add `testID` attributes to every interactive element; accessibility labels as `frontend-components.md` lists.
- [x] No screen writes a color value; colors come from the theme tokens.
- Stories: US1.1 to US1.7, US2.1 to US2.5, US3.4, US3.5.

### Step 11: Presentation tests
- [x] Write and run tests (about 15 with React Test Renderer): Login required-field errors, loading state, server error, Retry; tab bar renders four tabs; header buttons; Switch District states; Theme Change choices; Logout confirm and failure; `useRemoteData` keeps loaded data after a later failure; Configuration Problem screen names the setting.
- Requirements: NFR2.3, NFR7.2; AC1.3.1, AC1.4.1, AC1.4.2.

### Step 12: Environment and build configuration
- [x] Check that `.gitignore` lists the `.env` files and `.env.example` holds names only; confirm the two build kinds read their own `.env` file (Q1 A).
- [x] Add the pre-merge credential search command to `README` notes in `code-summary.md` (not to the project README, which is the person's file).
- Requirements: NFR1.5, NFR1.7.

### Step 13: Documentation and traceability
- [x] Write `code-summary.md`, `traceability.json` and `source-manifest.json` for this Unit.
- [x] Update C1 and C2 in `contract-summary.md` with `signIn`, `restore` and `gateway.login` in the same pull request (functional-spec, Contract Changes).
- Requirements: all NFRs and ACs assigned to U1.

## Story to Step Map

| Story | Steps |
|-------|-------|
| US1.1 App runs on tablets | 1, 10 |
| US1.2, US1.3 Theme and tokens | 8, 10 |
| US1.4 Failure display | 3, 10, 11 |
| US1.5, US1.6 Write guard and mock tests | 6, 7 |
| US1.7 Build-time configuration | 6, 12 |
| US2.1 to US2.5 Sign in, out, restore | 4, 8, 10 |
| US3.4 Server switch | 8, 10 |
| US3.5 Theme change screen | 8, 10 |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "For each layer we write its code first, then write and run that layer's tests.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: The person chose test-after in the interview (Q4). The project has no test history, and its only test has no checks in it.\n- **Ordering**: For each layer we write its code first, then write and run that layer's tests.\n- We keep an 80% line coverage floor (Q5).\n- We use Jest for tests.\n- Automated tests always use mock server responses and never reach the real servers (Q6).\n- Development builds block every call that creates or changes data (Q6)."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:5bbd93167f5b11869b6f6cd27a83cf52d0d245a9b73df122529b28ee4b472308",
  "contract_sha256": "sha256:dcbf85c7928460e117214e4ccbafa219ac5776ed1361dca68b9108a6b92d612b"
}
```
