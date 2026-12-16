# Security Requirements: u1-app-skeleton (U1)

Answers: Q4 (A), Q5 (B) in `nfr-requirements-questions.md`. Project rules apply: no passwords or keys in code or AI-DLC documents; no data-changing calls to real servers beyond check-in, check-out and automatic check-out.

## Authentication

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.1 | The rep's username and password are stored only in the device's secure storage (`react-native-keychain`). They are never stored in AsyncStorage, files or logs. | Jest test with mocked keychain; search of storage writes in tests. | Q5 B, W2.4, W2.7 |
| NFR1.2 | The password is passed only to `gateway.login`, placed in the form body inside the gateway, and never logged, echoed or kept in state after the call. | Jest test that inspects mock transport logs and Session state after sign-in. | Functional Design Contract Changes |
| NFR1.3 | If saving to secure storage fails, the rep is not signed in and nothing is kept. | Jest test with a failing keychain mock. | W2.4 |
| NFR1.4 | Sign-out removes the user record and stored credentials, with credentials removed last so a failed clear leaves a usable sign-in. | Jest test of W3 with a failing clear. | W3 |

## Build-time secrets

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.5 | The server logins, base addresses and the map key come from a `.env` file per build kind (development, release), read at build time with `react-native-config`. The `.env` files are listed in `.gitignore`; the project owner hands them over. A committed `.env.example` lists the setting names with empty values. | Check that `.gitignore` lists the files and `.env.example` has no values. | Q4 A, W8 |
| NFR1.6 | A build with a missing setting stops at start on a Configuration Problem screen that names the setting, never its value. | Jest test of Session start with each setting missing. | W1.2, W8.2 |
| NFR1.7 | Before each merge, a search of the code, fixtures and documents for the credential values finds none. Each developer runs it locally and the reviewer confirms it in the pull request. | Local search recorded in the pull request. | W8.4, team practices |

## Server calls and logging

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR1.8 | Request and response logging never includes the password, the Authorization header or the server logins. | Jest test with a logging spy. | W6.7 |
| NFR1.9 | The write guard classifies calls by action or table value against a fixed allow-list. Unknown calls are blocked and answered by a mock (fail closed). | Jest tests for every allowed and blocked class and for an unknown value. | W6.2, W6.3 |
| NFR1.10 | In development builds only reads and the three allowed writes (check-in, check-out, automatic check-out) reach real servers. In the automated test run no call reaches a real server. | Jest run with the network disabled. | W6.3, W6.4, project rules |
| NFR1.11 | Calls use the selected server only; a server switch publishes the change exactly once. | Jest test of W4. | W4 |

## Privacy

| ID | Requirement | Check | Source |
|----|-------------|-------|--------|
| NFR6.1 | Saved credentials stay on the tablet. This Unit sends no prospect data anywhere and stores none. | Review of the gateway allow-list; no prospect call exists in this Unit. | Requirements NFR6 |

## Threat considerations

- A lost or shared tablet: credentials are in the device keychain, removed on sign-out. Secure storage depends on the device passcode being set; this is not enforced by the app. [assumption]
- A stolen build file: the release `.env` is not in git and is handed over only by the project owner.
- Test account use against real servers is limited by the guard to reads and the check-in family.

## Assumptions & Open Questions

- Certificate pinning and jailbreak or root detection are not required for this Unit. [assumption]
