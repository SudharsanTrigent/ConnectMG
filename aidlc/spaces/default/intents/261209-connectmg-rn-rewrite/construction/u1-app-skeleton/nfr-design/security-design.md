# Security Design: u1-app-skeleton (U1)

Inputs: `security-requirements.md`, `performance-requirements.md` and `tech-stack-decisions.md` from NFR Requirements, the functional-spec (`functional-spec.md`) and `contract-summary.md` (C1, C2). Answers Q1, Q2, Q3, Q5 and Q6 are in `nfr-design-questions.md`. Project rules apply: no passwords or keys in code or AI-DLC documents; only login, reads and the check-in family reach real servers.

## Credential Storage (NFR1.1, NFR1.3, NFR1.4)

| Decision | Design |
|----------|--------|
| Keychain | The username and password are stored with `react-native-keychain`. Items are readable only while the device is unlocked and never move to another device (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`, Q3 A). |
| User record | The saved user record (full name, email, security tags) stays in AsyncStorage and is accepted as non-secret. It holds no password or token. |
| Failed save | `Session.signIn` saves to the keychain before it marks the rep signed in. If the save fails, nothing is kept and Login shows "Could not save your sign-in on this tablet". |
| Sign-out order | The clear removes the stored data first and the keychain item last, so a failed clear leaves a usable sign-in. |
| Authorization | This Unit has no authorization model of its own. The security tags the server returns are stored with the user record for later Units to use. |

## Password Handling (NFR1.2)

The password exists only in the Login screen's input, then as an argument to `Session.signIn`, then `gateway.login`. The gateway places it in the form body inside one function and does not keep it. Session state holds the user record only. The screen clears the input after the call.

## Build-time Configuration (NFR1.5, NFR1.6, NFR1.7)

| Decision | Design |
|----------|--------|
| Source of settings | A `config` module in `src/config` reads the `.env` file of the build kind (development or release) through `react-native-config`. It is the only code that reads the settings. |
| Files | The `.env` files are listed in `.gitignore`; the project owner hands them over; a committed `.env.example` lists the setting names with empty values. |
| Missing setting | The config module returns a `config` failure naming each missing setting (never its value). Session passes it to the Configuration Problem screen (W1.2). |
| Pre-merge search | Each developer searches the code, fixtures and documents for the credential values before a merge and notes the result in the pull request. The reviewer confirms it. |

```typescript
// config module result (illustrative)
type ConfigResult = { ok: true; value: AppConfig } | { ok: false; missing: string[] };
```

### Server addresses are not checked for https (Q1 B)

The person chose no extra rule: the config module does not refuse a base address that starts with `http://`, and no cleartext setting is changed by this design. The review of NFR Requirements raised this as its one Major finding (R-01). It is a deliberate choice and a known residual risk: the password and the Basic Authorization header travel in every call, so an http address in a build setting would send them unencrypted. The known server addresses all start with https, so the risk applies only if a setting is changed.

## Secrets Inside the Installed App (Q2 A)

Values read through `react-native-config` are compiled into the installed app. The server logins and the map key can therefore be extracted from a release build by someone with the tablet and tools. The Flutter app has the same exposure. This risk is accepted.

| Item | Decision |
|------|----------|
| Risk owner | The project owner |
| What goes into build settings | Only the logins the project owner agrees may ship in the app: the app's own server logins and the map key |
| Map key | Restricted by app and platform where Google allows it |
| Rep passwords | Never in build settings; they are typed by the rep |

## Write Guard (NFR1.9, NFR1.10)

| Decision | Design |
|----------|--------|
| Allow-list | A fixed table in the gateway maps each action or table value to `read` or `write`. Allowed reads: login, re-login status, call plan, visit stats, location search, name search, agent access and the three reports tables. Allowed writes: check-in, check-out and the automatic check-out. |
| Fail closed | A missing or unknown value is classified as a blocked write and answered by a mock with a `blockedByGuard` failure. |
| Build kinds | Development: allowed reads and the three allowed writes reach the selected server; everything else is blocked. Test run: the transport is replaced by mocks for every call and tests run with the network disabled. Release: all calls allowed. |
| Tests | One Jest case per allowed read, per allowed write, per blocked write class and for an unknown value. |

## Logging (NFR1.8, Q5 A)

One logger module in `src/core` is the only way code writes a log line. It accepts an event name, a failure kind and a server code and nothing else: no form body, no headers, no URL query. Release builds keep warnings and errors only. A Jest test runs sign-in, switch and sign-out with a spy and checks the output holds none of the test values for password, Authorization header or server logins.

## Server Selection (NFR1.11)

Session keeps the selected server in memory and saves it. Every `gateway.send` takes the server code from the caller (the data layer resolves the base address and logins). A switch publishes the `serverChanged` signal exactly once, checked by a Jest test with several registered listeners.

## Privacy (NFR6.1)

This Unit stores no prospect data and sends none. The only data it stores on the tablet is the credentials in the keychain, and the user record, the theme and the server choice in AsyncStorage.

## Deferred: Check-in Failure State (NFR2, Q6 A)

Inception NFR2 also says a failed check-in or check-out never leaves the screen showing a wrong checked-in state. This Unit builds no check-in. That part is deferred to the check-in Unit (U7), which designs and tests it. This Unit supplies the timeout, the typed failures and the failure display it will use.

## Traceability

| NFR | Design |
|-----|--------|
| NFR1.1 | Keychain with unlocked-only access |
| NFR1.2 | Password lives only in the input and the `gateway.login` argument |
| NFR1.3 | Keychain save before signed-in; failure keeps nothing |
| NFR1.4 | Credentials removed last at sign-out |
| NFR1.5 | `config` module, `.env` per build kind, `.env.example` |
| NFR1.6 | `config` failure naming the missing setting |
| NFR1.7 | Pre-merge search in the pull request |
| NFR1.8 | One logger module with a fixed field list |
| NFR1.9 | Allow-list, fail closed |
| NFR1.10 | Build-kind behavior and mock transport in tests |
| NFR1.11 | Selected server in Session; exactly-once signal |
| NFR6.1 | No prospect data stored or sent |

## Assumptions & Open Questions

- Certificate pinning and root or jailbreak detection are not designed. [assumption]
- The keychain accessibility value is the library's name for "when unlocked, this device only"; the exact constant is confirmed against the installed version. [assumption]
