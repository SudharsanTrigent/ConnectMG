# Flutter with MVVM design pattern structure for windows desktop app

## Root Folder Structure 

```
project_root/
│
├── lib/
│   ├── main.dart
│   │
│   ├── core/
│   │   ├── constants/
│   │   │   ├── app_colors.dart
│   │   │   ├── app_strings.dart
│   │   │   ├── app_dimensions.dart
│   │   │   └── api_endpoints.dart
│   │   │
│   │   ├── themes/
│   │   │   ├── app_theme.dart
│   │   │   └── text_styles.dart
│   │   │
│   │   ├── utils/
│   │   │   ├── validators.dart
│   │   │   ├── helpers.dart
│   │   │   └── logger.dart
│   │   │
│   │   ├── errors/
│   │   │   ├── exceptions.dart
│   │   │   └── failures.dart
│   │   │
│   │   └── services/
│   │       ├── network_service.dart
│   │       ├── storage_service.dart
│   │       ├── navigation_service.dart
│   │       └── dependency_injection.dart
│   │
│   ├── data/
│   │   ├── models/
│   │   │   ├── user_model.dart
│   │   │   ├── login_request_model.dart
│   │   │   └── login_response_model.dart
│   │   │
│   │   ├── repositories/
│   │   │   ├── auth_repository_impl.dart
│   │   │   └── user_repository_impl.dart
│   │   │
│   │   └── data_sources/
│   │       ├── remote/
│   │       │   ├── auth_remote_data_source.dart
│   │       │   └── api_client.dart
│   │       │
│   │       └── local/
│   │           ├── auth_local_data_source.dart
│   │           └── shared_prefs_helper.dart
│   │
│   ├── domain/
│   │   ├── entities/
│   │   │   └── user_entity.dart
│   │   │
│   │   ├── repositories/
│   │   │   ├── auth_repository.dart
│   │   │   └── user_repository.dart
│   │   │
│   │   └── usecases/
│   │       ├── login_usecase.dart
│   │       ├── logout_usecase.dart
│   │       └── check_auth_status_usecase.dart
│   │
│   ├── presentation/
│   │   ├── screens/
│   │   │   ├── login/
│   │   │   │   ├── login_screen.dart
│   │   │   │   └── widgets/
│   │   │   │       ├── login_form.dart
│   │   │   │       ├── login_button.dart
│   │   │   │       └── password_field.dart
│   │   │   │
│   │   │   ├── home/
│   │   │   │   ├── home_screen.dart
│   │   │   │   └── widgets/
│   │   │   │
│   │   │   └── splash/
│   │   │       └── splash_screen.dart
│   │   │
│   │   ├── view_models/
│   │   │   ├── login_view_model.dart
│   │   │   ├── home_view_model.dart
│   │   │   └── base_view_model.dart
│   │   │
│   │   ├── widgets/
│   │   │   ├── common/
│   │   │   │   ├── custom_button.dart
│   │   │   │   ├── custom_text_field.dart
│   │   │   │   ├── loading_indicator.dart
│   │   │   │   └── error_dialog.dart
│   │   │   │
│   │   │   └── app_bar/
│   │   │       └── custom_app_bar.dart
│   │   │
│   │   └── routes/
│   │       ├── app_router.dart
│   │       └── route_names.dart
│   │
│   └── config/
│       ├── app_config.dart
│       └── environment.dart
│
├── assets/
│   ├── images/
│   │   ├── logo.png
│   │   └── background.png
│   │
│   ├── icons/
│   │   └── app_icon.png
│   │
│   └── fonts/
│       └── custom_font.ttf
│
├── test/
│   ├── unit/
│   │   ├── view_models/
│   │   └── usecases/
│   │
│   └── widget/
│       └── login_screen_test.dart
│
├── windows/
│   └── (Windows specific files)
│
├── pubspec.yaml
└── README.md
```

## Key Directories Explanation

### 1. **core/** - Core functionality and utilities
   - **constants/**: App-wide constants (colors, strings, dimensions, API endpoints)
   - **themes/**: Theme configuration and text styles
   - **utils/**: Helper functions, validators, logger
   - **errors/**: Custom exceptions and failure classes
   - **services/**: Global services (network, storage, navigation, DI)

### 2. **data/** - Data layer (MVVM's Model)
   - **models/**: Data models for API responses/requests
   - **repositories/**: Implementation of repository interfaces
   - **data_sources/**: API clients and local storage handlers

### 3. **domain/** - Business logic layer
   - **entities/**: Business entities (pure Dart classes)
   - **repositories/**: Repository interfaces (contracts)
   - **usecases/**: Business logic use cases

### 4. **presentation/** - UI layer (MVVM's View + ViewModel)
   - **screens/**: All screen UIs organized by feature
   - **view_models/**: State management and business logic for screens
   - **widgets/**: Reusable UI components
   - **routes/**: Navigation and routing configuration

### 5. **config/** - Configuration files
   - Environment-specific configurations

## MVVM Pattern Flow

**View (UI) ↔ ViewModel (State + Logic) ↔ Model (Data)**

1. **View** (Screens) displays UI and captures user input
2. **ViewModel** processes logic and manages state
3. **Model** (Domain + Data layers) handles data operations