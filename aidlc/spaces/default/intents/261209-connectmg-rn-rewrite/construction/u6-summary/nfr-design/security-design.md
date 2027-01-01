# Security Design: u6-summary (U6)

Inputs: `security-requirements.md`, `performance-requirements.md` and `tech-stack-decisions.md` from NFR Requirements, `functional-spec.md` and `frontend-components.md` from Functional Design, `contract-summary.md`, and the U1 gateway (`src/data/gateway.ts`), config reader (`src/config/config.ts`) and session. Answers Q1 to Q3 are in `nfr-design-questions.md`. The U1 designs for the keychain, the Authorization header and the logger are reused, not repeated.

Design answer to the NFR Requirements review (R-01, R-02): the test-account block fails closed and lives in one place, below the screens.

## The Edit Guard (NFR1.1 to NFR1.4)

| Decision | Design |
|----------|--------|
| One guard, one place (Q2 A) | C5 `update` runs an edit guard before it builds any form. Every edit from every screen (Edit, Notes, Rater, Competitors, Edit contact update and delete) goes through `update`, so no screen can skip it and a screen added later is covered. The screens still read the guard's answer to show the notice and close the dialog. |
| What the guard checks, in order | 1. The build kind is `release`. A development or test build is refused. 2. `TEST_ACCOUNT_USERNAME` is set. A release build without it is refused for everyone (Q1 A). 3. The signed-in username, trimmed and compared without case, differs from `TEST_ACCOUNT_USERNAME` (Q3 A). A match is refused. Only when all three pass does `update` build the form and call `gateway.send`. |
| Refusal | A refused edit returns `notAllowed` (C0) with a reason, makes no call, and writes nothing. The reason is one of: "Development build: changes are not sent to the server." for step 1 and 3; "Editing is not set up in this build." for step 2. The screens show the reason as the notice, close the dialog and keep every value on screen as it was. |
| Fails closed | A guard that cannot decide (no signed-in user, an unreadable setting) refuses. The guard never reads the network. |
| Second safeguard | The U1 gateway keeps blocking W5 to W10 in every non-release build (`kind !== 'release'`). In a release build the gateway allows them, so the guard is the only block for the test account and for a missing setting. A Jest test fails the build if `update` can reach `gateway.send` in a release build for the test account or with the setting missing. |
| One username for both servers (Q3 A) | The guard compares with the one `TEST_ACCOUNT_USERNAME`; it does not depend on the selected server. |

Guard shape (illustrative):

```typescript
type EditVerdict = { allowed: true } | { allowed: false; reason: string };
function editVerdict(kind: BuildKind, user: string | null, testAccount: string | null): EditVerdict
```

## Build Setting for the Test Account (NFR1.2)

| Decision | Design |
|----------|--------|
| Optional setting | `TEST_ACCOUNT_USERNAME` is added to `.env.example` with no value and read by `readConfig` as an optional setting, like the Google Maps key: a missing value never stops the app or shows the missing-setting screen. It is held as plain text, not a secret, and is never logged. |
| Missing means closed | An empty or missing value leaves the guard at step 2, so every edit is refused for everyone in that release build (Q1 A). Reading still works. |
| Who sets it | The project owner supplies it in each build's settings file, with the other settings. A test names an invented username only. |

## Data Handling (NFR1.5 to NFR1.9)

| Decision | Design |
|----------|--------|
| Logging | The logger takes the call kind and server code only. A refused edit logs one line "edit refused" with the refusal step (1, 2 or 3), never the username, the agent, the note or the changed values. |
| Plain text | Server text is rendered as text. A contact email goes to the email app as a `mailto:` address built from the validated slot value; the agent address goes to the map as map data. No server value becomes a path or code. |
| Elevated notes | The `elevatedNotes` list (agent number and note text) is kept in AsyncStorage through U1's LocalStore, on the tablet only. It is not cleared at sign-out and holds no credential. |
| Agent record cache | The per-server record cache is in memory only (U1 design), cleared on a server switch and at sign-out. Nothing from the record or the production read is written to storage. |
| Stale answers | Every read and every edit carries the server code and the sign-in epoch it started with; an answer that arrives after a switch or sign-out is dropped (U1's server check). |
| Test data | Fixtures hold invented agents, contacts, notes and usernames. The credential search script runs before each merge. |

## Privacy (NFR6.1)

- This Unit reads and stores no prospect data.

## Threats Considered

| Threat | Treatment |
|--------|-----------|
| The test account taps Update in a release build | Guard step 3 refuses; no call. |
| A release build is made without the test account setting | Guard step 2 refuses every edit; reading works. |
| A new screen calls `update` and forgets the check | The check is inside `update`, so it applies anyway. |
| A development build points at a real server | Guard step 1 and the gateway both refuse. |
| The username is typed with spaces or capitals | Trim and ignore case before comparing. |
| A late answer after a server switch | Dropped by the server and epoch check. |

## Assumptions & Open Questions

- The refusal reason text for a development build is shared with the test account, so a tester on a release build sees the same notice; this is acceptable. [assumption]
- The elevated notes list is not cleared at sign-out, as in Flutter; it holds note text from other reps' sessions on a shared tablet. [assumption]
- Certificate pinning is not required for this Unit. [assumption]
