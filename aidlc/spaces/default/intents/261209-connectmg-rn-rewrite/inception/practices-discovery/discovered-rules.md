# Discovered Rules (human-stated hard constraints only)

## Mandated

- ALWAYS use the existing src/ layout (config, core, data, domain, presentation).
- ALWAYS use mock server responses in automated tests and block calls that create or change data in development builds.

## Forbidden

- NEVER store passwords or API keys in code or in AI-DLC documents.
- NEVER send data to the Texas or Florida servers during development or testing, and never create call plans with the test account. Only login and reading calls are allowed with the test account; calls that create or change call plans, notes, contacts, prospects, check-ins or SMS are never made. The Flutter call to updateUserCheckInStatus runs on a timer and can auto check-out, so it must be disabled in the port.
- NEVER modify the Flutter source under reference/flutter-windows/Amwins Dash App; it is read-only.
