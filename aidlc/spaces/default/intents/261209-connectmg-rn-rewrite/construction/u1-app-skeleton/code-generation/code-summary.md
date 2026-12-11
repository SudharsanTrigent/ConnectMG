# Code Summary: u1-app-skeleton (U1)

Built from the approved `code-generation-plan.md` (13 steps, all ticked) and the unit-test instructions in `unit-test-instructions.md`. Test-after: each layer was written, then its tests.

## Files Created and Modified

| Area | Files |
|------|-------|
| Project setup (modified) | `package.json`, `package-lock.json` (nine runtime libraries from the plan, plus the `typecheck`, `format:check` and `test:coverage` scripts), `.gitignore` (the `.env` files), `jest.config.js`, `index.js` (gesture-handler import), `App.tsx` (replaced the sample screen), `android/app/build.gradle` (react-native-config, `.env.development` for debug, `.env.release` for release) |
| Settings (created) | `.env.example` (setting names, empty values), `src/config/config.ts` |
| core | `src/core/result.ts`, `types.ts`, `logger.ts`, `base64.ts` |
| data | `src/data/userRecord.ts`, `localStore.ts`, `secureStore.ts`, `transport.ts`, `mockTransport.ts`, `gateway.ts` |
| domain | `src/domain/session.ts`, `theme.ts` |
| presentation | providers (`ThemeProvider`, `SessionProvider`, `useThemedStyles`), hooks (`useRemoteData`, `useStartCheck`), components (`AppHeader`, `StateBlocks`), screens (`Splash`, `ConfigProblemScreen`, `LoginScreen`, `PlaceholderScreen`, `SwitchDistrictScreen`, `ThemeChangeScreen`, `LogoutConfirm`), navigation (`MainTabs`, `RootNavigator`, `types`) |
| Tests (created) | `__tests__/u1-app-skeleton/`: `setup.ts`, `fixtures.ts`, `mocks/`, and tests under `core`, `config`, `data`, `domain`, `presentation` |
| Contract (modified) | `contract-summary.md`: C1 gains `signIn` and `restore`, C2 gains `gateway.login`, C0 gains the `rejected`, `blocked` and `config` failure kinds |

Installed versions: async-storage ^3.1.1, react-navigation native ^7.5.3, bottom-tabs ^7.22.1, native-stack ^7.21.2, axios ^1.22.0, react-native-config ^1.7.2, gesture-handler ^3.5.1, keychain ^11.0.0, screens ^4.31.0.

## Key Implementation Decisions

- Setting names are `TX_BASE_URL`, `TX_API_LOGIN`, `TX_API_SECRET`, `FL_BASE_URL`, `FL_API_LOGIN`, `FL_API_SECRET` and `GOOGLE_MAPS_KEY`. All seven are required in every build kind, so a build with no `.env` stops on the Configuration Problem screen.
- The gateway uses one `axios` instance with a 30-second timeout and maps every transport error to a typed failure, so the original error object never reaches a log or screen.
- A blocked write returns the `blockedByGuard` failure directly instead of calling a mock for an answer that would be discarded.
- `currentUser().username` comes from the keychain at restore, or from the sign-in argument, and is held in memory, not stored in the user record.
- `format:check` runs `prettier --check --end-of-line auto` on `src`, `__tests__`, `App.tsx`, `index.js` and `jest.config.js`, because the working tree uses CRLF and Prettier 2.8.8 defaults to LF. No formatting rule was relaxed.

## Test Coverage Summary

| Run | Result |
|-----|--------|
| `npx jest --coverage=false --runInBand __tests__/u1-app-skeleton` | 13 suites, 156 tests, all passing |
| `npx jest --runInBand --coverage __tests__/u1-app-skeleton` | 156 passing, 97.26% lines (`App.tsx` shows 0% in this scoped run) |
| `npm run test:coverage` (whole suite) | 14 suites, 157 tests passing, 97.42% lines, 80% threshold met |
| `npm run lint`, `npm run format:check`, `npm run typecheck` | all pass |

The test count is above the planned 60 because `it.each` expands the allow-list and setting-name cases. These figures are the developer's reported results; the review re-runs the unit command.

## Tests Written but Not Executed, or Not Covered by Jest

- The 4-second start target (NFR7.1) and the tap response (NFR7.2) are manual checks on a release build and one tablet of each kind, against a local mock server; they were not run here. Jest proves the 2-second minimum splash and that the moon button flips the theme in the same tick.
- The comparison of the Light and Dark Login, Home placeholder and Theme Change screens with the Figma frames (AC1.3.1) is a manual check by the designer.
- Nothing was run on a device or tablet, and no server was contacted.

## Deviations from the Plan and Open Gaps

- **iOS is not wired.** Pod install and the iOS build-kind wiring for react-native-config need macOS. Only Android reads the two `.env` files by build kind. This leaves AC1.1.2 (iPad) and the iOS side of NFR1.5 unverified.
- **Setting names and mock mode.** Functional-spec W8.3 says mock mode needs no real logins, but all seven settings are required in every build kind. Decision for the person: make some optional in development builds.
- **Failure kinds.** The gateway returns `blockedByGuard` (C0, security-design); the plan's `blocked` kind is in the type but unused. Local storage failures use `notAllowed` with a plain reason.
- **Login look.** The Login backdrop is a solid brand color token, and icons are text glyphs, because the plan names no gradient or icon library.
- **Contract change not asked for.** The C0 failure kinds `rejected`, `blocked` and `config` were added to `contract-summary.md` because C2 depends on them.
- `NFR1.7` (credential search) is a process check, so its traceability row is N/A.

## Pre-merge Credential Search (NFR1.7)

Run from the workspace root before each merge. It must print nothing. It skips `reference/` because the read-only Flutter source holds real values, and it needs the real `.env.development` and `.env.release` files to be present on the developer's machine.

```
$values = Get-Content .env.development,.env.release | Where-Object { $_ -match '=.+' } | ForEach-Object { ($_ -split '=',2)[1].Trim() } | Where-Object { $_.Length -ge 4 }; Get-ChildItem -Recurse -File -Force | Where-Object { $_.FullName -notmatch '\\(node_modules|\.git|reference|android\\build|ios\\Pods)\\' -and $_.Name -notin '.env.development','.env.release' } | Select-String -SimpleMatch $values | Select-Object Path,LineNumber
```
