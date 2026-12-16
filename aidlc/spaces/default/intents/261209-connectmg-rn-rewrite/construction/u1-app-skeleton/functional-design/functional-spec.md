# Functional Spec: u1-app-skeleton (U1)

Upstream inputs: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`. Answers Q1 to Q6 are in `functional-design-questions.md`. This Unit is the walking skeleton: the app shell, theme, write guard, sign-in and server choice, running on mock server data. It implements the stories US1.1 to US1.7, US2.1 to US2.5, US3.4 and US3.5.

This is a UI Unit, so this file is self-contained: it specifies the workflows and state transitions. The screen layout is in `frontend-components.md`.

## Scope and Boundaries

- Builds: the shell and tab navigation, header buttons, Theme, WriteGuard (server gateway) with mock answers, Session (sign-in, sign-out, server choice), Login, Switch District, Theme Change, Logout confirmation, and the loading, empty, partial and error building blocks.
- Does not build: agent, call plan, prospect or check-in data, and the Home, Prospects, Call Plan and Summary screens (placeholders only).
- Everything runs on mock server data in this Unit's checks. Real servers are reached only for reads and the check-in family, which this Unit does not yet send.

## Contract Changes Made by This Unit

Two agreed changes to `contract-summary.md` are made by this design and must be applied to C1 and C2 when the Unit is built:

- **C1 Session gains a `signIn(username, password)` method** returning a Result, and `restore()` for the app-start check. Session is the only caller that ever holds the rep's password.
- **C2 gateway gains one exception to "the form never carries credentials":** a dedicated `gateway.login(serverCode, username, password)` method. The password travels as a separate argument, is placed in the form body only inside the gateway, and is never logged, stored or echoed. All other gateway calls (`gateway.send`) keep the rule: no credentials in the form. The Basic Authorization header on every call, login included, uses the build-time server login for the selected server, as the Flutter app does; the rep's own username and password go only in the login form fields.

## Failure Kinds Used Here

The gateway returns one of these failures (C0 Result/Failure types). The spec uses them by name:

| Kind | Meaning |
|------|---------|
| `network` | Timeout, lost connection, no route. |
| `rejected` | The server answered the login call and said the sign-in is wrong (the server's invalid-user or password message, even when the HTTP status is 200). |
| `server` | Any other error status or an answer the app cannot read. Carries the server's message when there is one. |
| `blocked` | The write guard refused the call. |
| `config` | A required build-time setting is missing. |

## Workflow W1: App Start

1. The splash screen shows and stays at least 2 seconds (Q1). [US2.4]
2. If a build-time setting is missing, Session returns `config`: the app stops on a Configuration Problem screen that names the missing setting (never its value) and offers no sign-in. [AC1.7.2]
3. Session reads the saved user record, the saved credentials from secure storage and the saved server (default TX).
4. With no saved record, go to Login. [AC2.4.2]
5. With a saved record but a missing or unreadable saved password, remove the saved record, go to Login and show "Sign in again".
6. With a saved record and password, send `gateway.login` to the saved server, to check them (Q3). The call has a 30 second timeout; the splash routes on the result, so a slow server holds the splash for at most 30 seconds.
   - Accepted: refresh the saved user record and go to Home. [AC2.4.1]
   - `rejected`: remove the saved record and the saved password, go to Login and show "Sign in again". The next start therefore finds no record and goes to Login. [AC2.3.3]
   - `network`: keep the saved record and go to Home so the rep can read what is loaded, and show the failure message with Retry. [AC1.4.1]
   - `server` (any other error): treated like `network`: keep the record, go to Home, show the server's plain message with Retry.
7. Every outcome waits for the 2-second minimum before routing.
8. Retry on Home repeats the check in step 6. Until it is accepted the rep stays signed in locally and the placeholder tabs show the Retry message.

## Workflow W2: Sign In

1. The rep enters a username and password and taps Login. Both are required, with no length rule (Q2). [AC2.1.1]
2. A missing field shows an error that names the field and sends no call.
3. Session calls `gateway.login(serverCode, username, password)` for the selected server (first use is TX). [AC2.1.2]
4. On success Session saves the user record (full name, email, security tags, checked-in agent fields) and saves the username and password in the device's secure keychain or keystore. The rep reaches Home. [AC2.3.1] If saving to secure storage fails, the rep is not signed in: Login shows "Could not save your sign-in on this tablet" and nothing is kept.
5. On failure the gateway returns a typed failure. Session turns a server message into plain text by removing technical prefixes (for example "Failed to perform POST Form request: ", "AppException: ", "INVALID - ", and a trailing "(Code: nnn)"), so "Password is incorrect." shows. [AC2.2.1]
6. A `network` failure shows the failure message with Retry. A `server` failure shows the server's plain message. [AC2.2.2]
7. The password is never written to a log, a fixture, a plain-text store, or any document. [AC2.3.2]

## Workflow W3: Sign Out

1. The rep taps Logout on the profile menu and sees a confirmation that names what happens.
2. On confirm, Session removes the user record and the stored credentials, and clears the stored data (agent caches, recently viewed lists, call plan cache). These keys survive: the prospect files (`prospectData_*`), the elevated notes, the call plan work checklist ticks, the app version marker, **the theme choice and the saved server choice**. [AC2.5.1] [AC2.5.2]
3. The rep reaches Login.
4. If clearing fails, the rep stays signed in and sees "Could not sign out. Try again." with a Retry button; nothing is half-cleared on screen (Session removes the credentials last, so a failed clear leaves a usable sign-in).

## Workflow W4: Switch Server

1. The rep taps the server button (TX or FL) and opens Switch District.
2. Choosing the other server switches at once, with no question (Q4). [AC3.4.1]
3. Session saves the choice (default TX on first use) and publishes a "server changed" signal with the new server code exactly once per switch. [AC3.4.3]
4. Session then checks the saved sign-in on the new server with `gateway.login` (30 second timeout):
   - Accepted: refresh the saved user record.
   - `rejected`: the rep is not valid on that server. Session switches back to the previous server, publishes a second signal for it, and Switch District shows "Your sign-in is not valid on <FL or TX>. Staying on <previous>."
   - `network` or `server`: the switch stays, a Retry message shows, and the rep keeps the saved record.
5. Components that hold per-server data listen to the signal and clear it: the agent caches and the last viewed agent, the recently viewed lists (kept per server), and the call plan cache. In this Unit only the signal and its publisher exist, with one check that the signal reaches each registered listener exactly once per switch; the clearing of real data is **Deferred** to the Units that own the caches. [AC3.4.2]
6. Every call from then on goes to the selected server through the gateway.

## Workflow W5: Theme

1. The theme choice has three values: Light, Dark and Follow system. The default is Follow system. A stored value that cannot be read falls back to Follow system. [AC1.2.2]
2. The moon button in the header goes at once to the opposite of the scheme now shown and stores it as Light or Dark (from Follow system on a dark device it stores Light) (Q6). The Theme Change screen, reached from the profile button, offers all three. [AC3.5.1]
3. The choice is saved on the tablet and applied at the next start. [AC1.2.1]
4. With Follow system, a change of the device's setting changes the app without a restart. [AC1.2.2]
5. Screens read color tokens from the theme; none writes a color value directly. [AC1.3.1] [AC1.3.2]
6. A failed save of the choice keeps the new theme for this session and shows "Could not save your choice".

## Workflow W6: Every Server Call (Write Guard)

1. A caller gives the gateway (`gateway.send`) a call with a server code, a path, the form fields and the action or table value. It never gives credentials; only `gateway.login` takes the rep's typed password (see Contract Changes).
2. The gateway classifies the call by its action or table value, not by the HTTP method, using a fixed allow-list. [AC1.5.3]
   - Allowed reads: login, re-login status, call plan, visit stats, location search, name search, agent access, and the three reports tables.
   - Allowed writes: check-in, check-out and the automatic check-out.
   - **Anything else, including a missing or unknown action or table value, is treated as a blocked write.** The guard fails closed.
3. In a development build run by a person:
   - Allowed reads go through to the selected server.
   - The three allowed writes go through to the selected server. [AC1.5.2]
   - Every other call (create call plan, update visits, agent info, rater, competitors, contacts, notes, SMS, and anything unknown) is blocked and answered from a mock, with a `blocked` failure. [AC1.5.1]
4. In the automated test run the transport is replaced by mocks for every call, including the three allowed writes, so no test reaches a real server. [AC1.6.1]
5. In a release build the guard allows all calls.
6. Every call has a 30 second timeout. A timeout or a lost connection returns `network`; an error status returns `server` with the server's message. [AC1.4.3]
7. Request and response logging never includes the password, the Authorization header or the server logins. [AC1.7.3]

## Workflow W7: Failure Display

1. A screen that loads data has four states: loading, empty, error and partial (some parts loaded, some failed). [AC1.4.1]
2. An error shows a plain message and a Retry button, and keeps whatever was already on screen. [AC1.4.1]
3. A screen that already holds loaded data keeps showing it when a later call fails, so the rep can still read it. This Unit supplies the behavior; the call plan that uses it is built in a later Unit. [AC1.4.2]

## Workflow W8: Build-Time Configuration

1. The server logins, base addresses and the map key come from build-time configuration supplied by the project owner. [AC1.7.1]
2. A build made without the configuration stops at start (W1 step 2) with a message naming the missing setting, never its value. [AC1.7.2]
3. Mock mode (development and test) needs no real logins.
4. How it is checked: a search of the code, fixtures and documents for the credential values, run before each merge, finds none.

## Workflow W9: Platform and Test

1. The app installs and starts on an Android tablet (Android 10 or later) and an iPad (iPadOS 16 or later) and shows the splash and then Login or Home. [AC1.1.1] [AC1.1.2]
2. How it is checked: Light and Dark Login, Home placeholder and Theme Change screens are compared with the Figma frames on one tablet of each kind; the designer lists differences as accepted or fixed. [AC1.3.1]
3. The automated tests use mock server responses only, run with the network disabled, and reach at least 80% line coverage, shown by the coverage report of the approved verification command. [AC1.6.1] [AC1.6.2]

## State Machine: Session

| State | Event | Guard | Next state | Action |
|-------|-------|-------|------------|--------|
| Starting | Start | setting missing | ConfigStop | Show Configuration Problem screen |
| Starting | Start | settings present | Checking | Show splash, read saved record |
| Checking | No saved record | none | SignedOut | Go to Login after 2 s |
| Checking | Saved record, password missing | none | SignedOut | Remove record, message "Sign in again" |
| Checking | Saved record, login accepted | none | SignedIn | Refresh record, go to Home after 2 s |
| Checking | Saved record, login `rejected` | none | SignedOut | Remove record and password, message "Sign in again" |
| Checking | Saved record, `network` or `server` | none | SignedIn | Go to Home, show Retry message |
| SignedOut | Tap Login | username and password present | SigningIn | Call `gateway.login` |
| SigningIn | Login accepted, saved | none | SignedIn | Save record and credentials |
| SigningIn | Login accepted, save failed | none | SignedOut | Message "Could not save your sign-in" |
| SigningIn | `rejected`, `network` or `server` | none | SignedOut | Show plain message |
| SignedIn | Switch server | none | SwitchingServer | Save choice, publish signal, call `gateway.login` |
| SwitchingServer | Login accepted | none | SignedIn | Refresh record |
| SwitchingServer | `rejected` | none | SignedIn | Switch back, publish signal, show message |
| SwitchingServer | `network` or `server` | none | SignedIn | Keep switch, show Retry message |
| SignedIn | Confirm Logout | clear succeeds | SignedOut | Clear data, keep prospect files, theme and server |
| SignedIn | Confirm Logout | clear fails | SignedIn | Show "Could not sign out" with Retry |

## Rules Summary

| Rule | Statement | Source |
|------|-----------|--------|
| Splash minimum | 2 seconds before routing | Q1 |
| Login fields | Username and password both required, no length rule | Q2 |
| Saved sign-in | Checked with a login call at start; rejection removes the saved record and password | Q3 |
| Server switch | Immediate, no question, saved, default TX, publishes a signal, re-checks sign-in on the new server | Q4 |
| Placeholders | Four tabs show name and "Built in a later step"; header search is visible but switched off | Q5 |
| Moon button | Immediate switch to the opposite of the shown scheme; Theme Change screen has all three | Q6 |
| Write guard | Fixed allow-list; unknown calls are blocked; only reads and the check-in family reach real servers in development | contract-summary.md C2 |
| Timeout | 30 seconds on every call | Review finding |
| Secrets | No password, key or login in code, logs, fixtures or documents | project rules |

## Assumptions & Open Questions

- A rejected saved sign-in at start sends a login call, which is a read allowed in development builds. [assumption]
- The exact list of storage keys that survive sign-out follows the Flutter app (`elevatedNotes`, the checklist ticks, `prospectData_*`, `app_version`) plus the theme and server choices, and may be adjusted when the Units that own them are designed. [assumption]
- The sign-in path for the typed password (contract finding R-03) is settled in "Contract Changes Made by This Unit": C1 gains `signIn` and `restore`, C2 gains `gateway.login`. [assumption]
- The 30 second timeout, Android 10 and iPadOS 16 minimums, and the exact wording of the new messages are the lead's choices and can be changed at approval. [assumption]
