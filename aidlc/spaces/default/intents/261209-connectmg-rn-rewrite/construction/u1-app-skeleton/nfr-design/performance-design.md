# Performance Design: u1-app-skeleton (U1)

Inputs: `performance-requirements.md`, `security-requirements.md` and `tech-stack-decisions.md` from NFR Requirements, the functional-spec (`functional-spec.md`) and `contract-summary.md` (C2 gateway timeout rule). Answers Q4 and Q7 are in `nfr-design-questions.md`. This is a UI Unit with no stored data growth, so scalability, reliability and observability designs are not produced.

## Start Path (NFR7.1, NFR2.2)

| Decision | Design |
|----------|--------|
| Splash and session check run together | The 2-second splash timer and the Session check (W1) start at the same moment and the app routes when both are done. The wait is therefore the longer of the two, not their sum. A server that answers within 2 seconds adds nothing to the 2-second splash. |
| Nothing else blocks the start | Before the first screen, the app reads only the saved user record, the saved server and the theme choice (small AsyncStorage reads, done together), and the keychain item. Libraries for later Units (maps, charts, file import) are not loaded at start. |
| Slow server bound | The Session check uses the gateway's 30-second timeout. After it the app routes by failure kind (`network` or `server` goes to Home with Retry). This is the bound NFR2.2 names. |
| Build kind | The target is checked in a release build with the Hermes engine on, because a development build is slower and is not measured. |

```typescript
// Start: both finish, then route (illustrative)
const [outcome] = await Promise.all([session.restore(), delay(2000)]);
navigate(routeFor(outcome));
```

## Tap Response (NFR7.2)

| Decision | Design |
|----------|--------|
| Theme and server state live in React context in memory | The moon button, the server button and the tab bar change in-memory state in the same tick; the screen updates without waiting for storage or the network. |
| Saving is behind the change | The theme choice and the server choice are saved after the screen has changed. A failed save shows "Could not save your choice" and keeps the new theme for the session (W5.6). |
| Server switch check is not on the tap path | The sign-in check after a switch (W4.4) runs after the switch is shown, so the tap result appears at once. |
| No scrolling target | None is set (Q2 B). A later Unit with long lists measures it. |

## Server Calls, Timeouts and Failure Display (NFR2.1, NFR2.3)

| Decision | Design |
|----------|--------|
| One timeout in one place | The gateway sets the 30-second timeout on every `axios` request. A timeout or a lost connection becomes a `network` failure and an error status becomes a `server` failure with the server's message (C0). |
| Screen states | A shared `useRemoteData` hook gives each screen four states: loading, empty, error and partial (W7). A later failure sets the error state and keeps the last loaded data, so the rep can still read it. |
| Retry | The error state carries a Retry action that repeats the same call once per tap. No automatic retry loop. |
| No caching in this Unit | There are no agent or call plan data here, so no cache design is needed. Server-change clearing is a signal only (W4.5); the owning Units clear their data. |

## Performance Budget

| Item | Budget | Where checked |
|------|--------|---------------|
| Start to Login or Home | 4 s with a 2 s server answer, splash included (NFR7.1) | Release build on one Android tablet and one iPad, against a local mock server answering in 2 seconds, with no call to a real server (Q4 C, Q7 A). Median of 5 cold starts. |
| Tap to visible result | 1 s (NFR7.2) | Manual timing plus a Jest test that theme and tab state change synchronously. |
| Call timeout | 30 s (NFR2.1) | Jest test with fake timers and a transport that never answers. |

## Traceability

| NFR | Design |
|-----|--------|
| NFR7.1 | Splash and Session check run together; nothing heavy at start; release build measurement |
| NFR7.2 | In-memory context state; save after the change |
| NFR2.1 | One 30-second `axios` timeout in the gateway |
| NFR2.2 | Splash routes by failure kind after the timeout |
| NFR2.3 | `useRemoteData` keeps loaded data on later failure |

## Assumptions & Open Questions

- A server answer between 2 and 30 seconds has no start-time target. It is recorded as an open question for the first measurement. [assumption]
- The local mock server for the measurement is built when the first release build exists (Q7 A); its tooling is chosen then. [assumption]
- The "mid-range tablet" models are named with the first measurement. [assumption]
