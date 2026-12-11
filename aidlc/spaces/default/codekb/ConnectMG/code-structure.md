# Code Structure

## Repository Layout

```
ConnectMG/                         React Native app (rewrite target)
  App.tsx, index.js, app.json      stock template entry
  package.json, tsconfig.json, babel/metro/jest/eslint/prettier configs
  __tests__/App.test.tsx           one render smoke test
  src/                             empty layered skeleton (.gitkeep only)
    config/
    core/{constants,utils,theme,errors,services}/
    data/{dataSources/{local,remote},repositories,models}/
    domain/{entities,repositories,useCases}/
    presentation/{navigation,screens,components,hooks,viewModels}/
  assets/{images,icons,fonts}      Figma-derived images (home hero, map art, welcome backdrop), icons and fonts empty
  android/, ios/                   RN native hosts (com.connectmg, ConnectMG)
  reference/flutter-windows/Amwins Dash App/   Flutter DASH source (read-only)
    lib/
      main.dart                    DI setup, version migration, Windows window setup
      config/                      app_config, environment (placeholder URLs, unused)
      core/{constants,services,utils,errors,themes}/
      data/{data_sources/{local,remote},models,repositories}/
      domain/{entities,repositories,usecases}/
      presentation/{routes,screens,view_models,widgets,models}/
    assets/html/map.html           Google Maps page used in a WebView
    windows/, android/, ios/       Flutter platform runners (not ported)
```

## File Classification (Flutter `lib/`)

| Category | Files |
|---|---|
| Configuration | `config/app_config.dart`, `config/environment.dart`, `core/constants/api_endpoints.dart`, `core/constants/app_strings.dart`, `core/services/dependency_injection.dart` |
| Model / Entity | `data/models/*` (agent_map_modal, agent_access_webapp_response_modal, call_plan_*, competitor, contact, officer, agent_note, login_*, user, rep_stats_*, visit_stats_*, agent_production_*, sms_*), `domain/entities/*`, `presentation/models/*` |
| Repository / DAO | `data/repositories/*_impl.dart` (auth, agent_search, agent_rep_search, call_plan, call_plan_build, agent_update, rep_stats, visit_stats, agent_production, agent_production_drilldown, prospect_upload), `data/data_sources/{remote,local}/*` |
| Service / UseCase | `domain/usecases/*` (15 files, thin wrappers over repositories), `core/services/*` (location, server state, sms, email, google maps directions, storage, network, agent search, agent access, user data, call plan helper, call plan work checklist, navigation) |
| View model (controller) | `presentation/view_models/*` (14 files including `base_view_model.dart`, the base class) |
| Utility | `core/utils/{date_helper,validators,helpers,logger}.dart`, `core/constants/email_templates.dart` |
| UI | `presentation/screens/**`, `presentation/widgets/**`, `presentation/routes/*`, `core/themes/*`, `core/constants/{app_colors,app_dimensions,app_assets}.dart` |
| Static / asset | `assets/html/map.html`, `assets/images/` (in the Flutter project; not opened) |
| Test | none in Flutter; RN `__tests__/App.test.tsx` |

## Code Patterns (Flutter)

- Service locator (`get_it`): `getIt<T>()` is used inside services and constants (even `ApiEndpoints` reads `ServerStateService` through `getIt`).
- `ChangeNotifier` view models with `setLoading`, `setError`, `clearError`, `notifyListeners`.
- `Either<Failure, T>` with `Left` and `Right`, redefined in several repository files; call sites often test `result.runtimeType.toString().contains('Right')`.
- Exceptions: `ServerException` (4xx and 5xx), `NetworkException` (transport and wrapper), `CacheException`, `AuthException`, `ValidationException`; failures `ServerFailure`, `NetworkFailure` carry `message` and `code`.
- Persistence by string keys in `StorageService` (a wrapper around `SharedPreferences` with `saveString/getString/saveBool/saveInt/saveStringList/remove`, `clearAllKeysExcept` and a version-migration helper `checkAndMigrateVersion`).
- Dates are formatted by hand to `YYYYMMDD`, `MM/dd/yyyy` and `yyyy-MM-dd` in different places.

## Module Map: Flutter to the RN `src/` skeleton

| Flutter | RN folder |
|---|---|
| `config/`, `core/constants/api_endpoints.dart` | `src/config/`, `src/core/constants/` |
| `core/services/*` | `src/core/services/` |
| `core/utils/*`, `core/errors/*`, `core/themes/*` | `src/core/utils/`, `src/core/errors/`, `src/core/theme/` |
| `data/data_sources/{remote,local}` | `src/data/dataSources/{remote,local}/` |
| `data/models`, `data/repositories` | `src/data/models/`, `src/data/repositories/` |
| `domain/*` | `src/domain/{entities,repositories,useCases}/` |
| `presentation/view_models` | `src/presentation/viewModels/` (or hooks) |
| `presentation/screens`, `widgets` | `src/presentation/screens/`, `components/` |
| `presentation/routes` | `src/presentation/navigation/` |

## Size Notes

About 36,700 lines of Dart in `lib/`. Largest: `summary_view_model.dart` 3,686; `prospects_screen.dart` 1,209; `agent_edit_modal_widget.dart` 999; `call_plan_tableview_view_model.dart` 981; `home_view_model.dart` 958; `call_plan_tableview_screen.dart` 921; `summary_screen.dart` 898; `notes_screen.dart` 892.
