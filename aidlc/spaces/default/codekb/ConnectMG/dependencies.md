# Dependencies

## External Dependencies

### React Native project (`package.json`)

Runtime: `react` 19.3.0, `react-native` 0.88.1, `@react-native/new-app-screen` 0.88.1, `react-native-safe-area-context` ^5.5.2.
Development: `@babel/core` ^7.25.2, `@babel/preset-env` ^7.25.3, `@babel/runtime` ^7.25.0, `@react-native-community/cli` and its Android and iOS platform packages 20.2.0, `@react-native/babel-preset`, `eslint-config`, `jest-preset`, `metro-config`, `typescript-config` all 0.88.1, `@types/jest` ^29.5.13, `@types/react` ^19.2.0, `@types/react-test-renderer` ^19.1.0, `eslint` ^8.19.0, `jest` ^29.6.3, `prettier` 2.8.8, `react-test-renderer` 19.3.0, `typescript` ^6.0.3.
Pinned versions use exact numbers for react, react-native and @react-native packages; the rest use caret ranges. Lock file: `package-lock.json`. Installed packages were not opened.

### Flutter project (`pubspec.yaml`)

`get_it` ^8.0.2, `shared_preferences` ^2.3.3, `http` ^1.2.2, `intl` ^0.19.0, `window_manager` ^0.4.0, `screen_retriever` ^0.2.0, `webview_windows` ^0.4.0, `geolocator` ^13.0.1, `url_launcher` ^6.3.1, `file_picker` ^10.3.10, `excel` ^4.0.6, `csv` ^6.0.0, `fl_chart` ^0.69.0, `font_awesome_flutter` ^11.0.0, `cupertino_icons` ^1.0.8. Dev: `flutter_test`, `flutter_lints` ^6.0.0, `flutter_launcher_icons` ^0.13.1. Lock file `pubspec.lock` was not read. `window_manager`, `screen_retriever` and `webview_windows` are Windows-desktop only and have no meaning on tablets.

### Runtime services the app depends on

- OSIS TX server `osis.amwinsauto.com` and FL server `fl.amwinsauto.com` (Basic auth; credentials [redacted] in source).
- Google Geocoding, Directions and Maps JavaScript (API key [redacted] in source, repeated in at least six screen files).
- Clickatell SMS REST (Bearer token [redacted] in source).
- Gmail and Outlook web compose (links only).

## Internal Dependencies (Flutter layers)

Allowed direction: screens, widgets, view models, then use cases and repositories, then data sources, then `NetworkService` and `ApiEndpoints`, then `ServerStateService` and `StorageService`.

Observed direction breaks (candidates for cleanup in the port):
- `core/constants/api_endpoints.dart` imports `dependency_injection.dart` and `server_state_service.dart` (a constant file depends on the service locator).
- `core/services/location_service.dart` imports `domain/usecases/search_agents_usecase.dart`, `data/repositories/auth_repository_impl.dart` (for `Either`) and `presentation/view_models/summary_view_model.dart` (core depends on presentation).
- `SummaryViewModel` takes data sources, storage and services directly, plus two use cases and a repository.
- `AuthRepositoryImpl` calls `CallPlanRemoteDataSource`, `StorageService` and `CallPlanWorkCheckListService` (repository side effects: background fetch and checklist).
- View models import repository implementation files only to reuse the `Either`, `Left` and `Right` classes, which are defined separately in at least seven files.
- Two classes named `AgentSearchRemoteDataSource` live in `data_sources/remote/agent_search_remote_data_source.dart` and `.../agent_search/agent_search_remote_data_source.dart` and are told apart by an import alias in dependency injection.
- Circular reference: `LocationService` to `SummaryViewModel` (through `getIt`) and `SummaryViewModel` to `AgentSearchRemoteDataSource` and `CheckInRemoteDataSource`, while `SummaryViewModel.updateUserCheckInStatus` is called from `LocationService`.

## Cross-Package (RN) Dependencies

None yet: `src/` is empty and `App.tsx` imports only `@react-native/new-app-screen`, `react-native` and `react-native-safe-area-context`.
