# Infrastructure Specification: u3-prospects (U3)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` from NFR Design, the component catalogue `components.md`, `functional-spec.md` and `contract-summary.md`. The answer to Q1 is in `infrastructure-design-questions.md`. U3 runs inside the same installed tablet app as U1, U2 and U4. It creates no cloud resource, selects no AWS service and makes no network call. Only what U3 adds is listed; U1's build kinds, `.env` files and AsyncStorage choice stay as they are. U3 adds no setting, no secret and no server.

## Deployment

| Facet | Choice | Rationale |
|-------|--------|-----------|
| Compute model | The installed React Native app on an Android tablet or iPad. No server, container or function. | `functional-spec.md` Scope: fully local. |
| Networking | None in, none out. The only outward hand-off is `Linking` to the maps app or browser, the phone app and the email app on the rep's tap. | NFR6.1, NFR6.2; `security-design.md` No Network. |
| Storage strategy | On the tablet only: AsyncStorage keys `prospectData_files`, `prospectData_selected`, `prospectData_<name>` and `prospectData_columns`, through U1's `localStore`. A temporary copy of a picked file in the app's cache folder, deleted after each import. | NFR6.3; `logical-components.md` ProspectStore and FileReader. |
| Build kinds | Unchanged from U1: development and release. Prospects behaves the same in both, since it calls no server. | Project rules. |
| Settings files | No new setting and no new secret. | No server or third-party key. |
| Native setup | Add `@react-native-documents/picker` and `react-native-blob-util`; `pod install` on macOS for iOS. No new Android or iOS permission: the picker uses the system file chooser and the app reads only its own cache copy. | `logical-components.md` Native Modules (NFR5.2). |
| iOS link schemes | None added. The Google Maps web link opens the Google Maps app through the system when it is installed, otherwise Safari; `tel:` and `mailto:` need no declaration. | `functional-spec.md` W7 steps 2 and 3. |
| Environments | No server environments. | Fully local. |
| IaC approach | None. | No infrastructure to provision. |
| Resource sizing | Not applicable; the targets are NFR7.1 to NFR7.3 on the device. | `performance-design.md`. |
| Device support | Android 10 or later and iPadOS 16 or later, as in U1. Both new libraries must build with the New Architecture on. | NFR5.1. |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---------|------|---------------|-------|
| `@react-native-documents/picker` | System file picker | Types limited to `.xlsx` and `.csv`; local copy kept in the cache folder | Reached only through FilePickerPort. |
| `react-native-blob-util` | Read the cache copy | Read as base64 for `.xlsx` (decoded to bytes) and UTF-8 for `.csv`; delete the copy after reading; its network functions are never used | Reached only through FileReader. |
| `exceljs`, `papaparse` | Parse the file in the app | Pure JavaScript, no native part | Reached only through SheetParser. |
| AsyncStorage | Local key-value store | `prospectData_*` keys | Reached only through U1 `localStore` via ProspectStore. |
| Local fixtures | Tests | Small `.xlsx` and `.csv` files with invented data, a fake store, a fake picker and a fake reader | Built in Code Generation. |

No database, cache service, queue, search service, CDN, DNS or load balancer is created.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|-----------------|------------|----------------|-----------------|
| `localStore` and its sign-out key rule | U1 | U3 (and others) | U1 `localStore` module; U3 adds no key outside the `prospectData_` prefix |
| `LogEvent` list in `src/core/logger.ts` | U1 | U3 adds `prospects.importFailed` | One added event name, reviewed in the pull request |
| `.eslintrc.js` | Project | U3 adds an override for its folders | Override listed in `cicd-pipeline.md` |

## Traceability

See `traceability.json`. Requirements that need a library, a setting or a check map to the rows above or to `cicd-pipeline.md`; requirements about code behaviour only are marked N/A with the reason.

## Assumptions & Open Questions

- The iOS part of the native setup can only be done on macOS. [assumption]
- Reading the cache copy as base64 adds a decode step; its cost falls inside the read share of the import budget in `performance-design.md`. [assumption]
