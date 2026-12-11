# Technology Stack

## React Native Project (ConnectMG, rewrite target)

| Area | Technology | Version | Source |
|---|---|---|---|
| Language | TypeScript | ^6.0.3 | `package.json` |
| UI runtime | React | 19.3.0 | `package.json` |
| Framework | React Native | 0.88.1, New Architecture on, Hermes on | `package.json`, `android/gradle.properties`, `Info.plist` |
| Safe areas | react-native-safe-area-context | ^5.5.2 | `package.json` |
| Template screen | @react-native/new-app-screen | 0.88.1 (to remove) | `package.json` |
| CLI | @react-native-community/cli and platform packages | 20.2.0 | `package.json` |
| Build config | @react-native/babel-preset, metro-config, typescript-config, eslint-config, jest-preset | 0.88.1 | `package.json` |
| Tests | Jest | ^29.6.3 with `react-test-renderer` 19.3.0, `@types/jest` ^29.5.13 | `package.json`, `jest.config.js` |
| Lint and format | ESLint ^8.19.0 (`@react-native`), Prettier 2.8.8 | | `.eslintrc.js`, `.prettierrc.js` |
| Node | >= 22.11.0 | | `package.json` engines |
| Android | applicationId `com.connectmg`, Gradle wrapper, Kotlin activity files, Hermes | min and target SDK come from RN root project values (not read) | `android/` |
| iOS | Xcode project `ConnectMG`, CocoaPods (`Podfile`), Swift `AppDelegate` and `SceneDelegate`, `ReactNativeSPM` scripts | min iOS from RN helper | `ios/` |
| Ruby tooling | `Gemfile` (CocoaPods) | | `Gemfile` |

No navigation, state, storage, networking, maps, location, file picker, spreadsheet or chart library is installed yet.

## Flutter DASH Project (source of truth)

| Area | Technology | Version | Purpose |
|---|---|---|---|
| Language and SDK | Dart / Flutter | Dart ^3.10.4 | app |
| DI | get_it | ^8.0.2 | service locator |
| Storage | shared_preferences | ^2.3.3 | all local state |
| HTTP | http | ^1.2.2 | OSIS, Google, Clickatell |
| Dates | intl | ^0.19.0 | formatting and parsing |
| Window | window_manager ^0.4.0, screen_retriever ^0.2.0 | | Windows window size (not needed on tablets) |
| Map | webview_windows | ^0.4.0 | Google Maps JS page in a WebView |
| GPS | geolocator | ^13.0.1 | position |
| Links and mail | url_launcher | ^6.3.1 | mailto, web, maps |
| Files | file_picker ^10.3.10, excel ^4.0.6, csv ^6.0.0 | | prospect import |
| Chart | fl_chart | ^0.69.0 | performance drilldown |
| Icons | font_awesome_flutter ^11.0.0, cupertino_icons ^1.0.8 | | icons |
| Lint | flutter_lints | ^6.0.0 | analysis |
| App icons | flutter_launcher_icons | ^0.13.1 | dev tool |

## External Services

OSIS back end (TX and FL), Google Geocoding, Google Directions, Google Maps JavaScript, Clickatell SMS, Gmail and Outlook web compose.

## Proposed React Native Equivalents

| Flutter package | RN candidate | Note |
|---|---|---|
| get_it | plain module singletons or a small container, React context | no library needed |
| shared_preferences | `@react-native-async-storage/async-storage` for non-secret cache; `react-native-keychain` for credentials and session | do not store the password |
| http | `fetch` or axios with an interceptor that adds Basic auth and enforces the write guard | |
| intl | `date-fns` or `dayjs` | formats `YYYYMMDD`, `MM/dd/yyyy`, `MMM d` |
| geolocator | `react-native-geolocation-service` or `@react-native-community/geolocation` | needs permissions on both platforms; no timer in the background |
| webview_windows + map.html | `react-native-maps` (Google provider) or `react-native-webview` reusing `map.html` | markers by status color, scheduled and checked colors, polylines |
| url_launcher | `Linking` | add `LSApplicationQueriesSchemes` on iOS |
| file_picker | `react-native-document-picker` or `@react-native-documents/picker` | `.xlsx` and `.csv` |
| excel / csv | `xlsx` (SheetJS) / `papaparse` | parse in JS; large files may need a worker or chunking |
| fl_chart | `react-native-svg` with `victory-native` or `react-native-gifted-charts` | |
| font_awesome_flutter | `react-native-vector-icons` | |
| window_manager, screen_retriever | none | not needed |
| route polyline | `@mapbox/polyline` | decode `overview_polyline.points` |
| navigation | `@react-navigation/native`, bottom tabs and native stack | mirrors `MainLayout` and `CallPlanTabContainer` |
| draggable list | `react-native-draggable-flatlist` with gesture handler and reanimated | agent reorder within a day |
