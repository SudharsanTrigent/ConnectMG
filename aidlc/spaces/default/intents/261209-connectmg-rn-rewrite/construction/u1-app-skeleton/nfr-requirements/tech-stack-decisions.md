# Tech Stack Decisions: u1-app-skeleton (U1)

Answers: Q3 (A), Q4 (A), Q5 (B) in `nfr-requirements-questions.md`.

## Platform

| ID | Decision | Rationale |
|----|----------|-----------|
| NFR5.1 | Support Android 10 or later and iPadOS 16 or later, on tablets and iPads, with React Native 0.88. | Q3 A. Matches the functional spec; the lower React Native floor is not targeted. |

## Libraries added by this Unit

| Library | Purpose | Rationale |
|---------|---------|-----------|
| `@react-navigation/native`, `@react-navigation/bottom-tabs`, `@react-navigation/native-stack`, `react-native-screens`, `react-native-gesture-handler` | Shell, four tabs, Login and Switch District screens | Standard for React Native; fits tab bar plus stack. |
| `react-native-keychain` | Username and password in the device keychain or keystore | Required by NFR1.1. |
| `@react-native-async-storage/async-storage` | Theme, server, user record and other non-secret data | Simple key-value store, matches the Flutter storage keys. |
| `axios` | Server calls through the gateway | Q5 B. Gives per-request timeouts and clear error objects for the `network` and `server` failure kinds. |
| `react-native-config` | Build-time `.env` settings per build kind | Q4 A (NFR1.5). |
| React context (built in) | App state (session, theme, server) | No state library for this Unit. |

Later Units add maps, charts, file import and location libraries; they are decided there.

## Process and quality

| ID | Decision | Source |
|----|----------|--------|
| NFR3.1 | Jest tests written after the code for each layer, using mock server responses only, run with the network disabled, with at least 80% line coverage shown by the coverage report. | team.md, W9.3 |
| NFR4.1 | Code follows the `src/` layout (config, core, data, domain, presentation) and strict TypeScript. | project.md |
| NFR4.2 | Lint, format (existing Prettier and ESLint setup) and type checks pass before a change is merged; each developer runs them locally and the reviewer confirms in the pull request. | team.md |
| NFR1.5 | `.env` files per build kind, kept out of git, with a committed `.env.example`. | Q4 A |

## Alternatives considered

- `fetch` instead of `axios`: no new dependency, but timeouts need an abort controller written by us. `axios` chosen by the person (Q5 B).
- A state library (Redux, Zustand): not needed for session, theme and server in this Unit; can be added later.
- Environment values through native build settings only: more setup per platform than `react-native-config`.

## Assumptions & Open Questions

- Exact library versions are chosen when the Unit is built and must be compatible with React Native 0.88. [assumption]
- `axios` timeouts and cancel behaviour are verified against the 30 second rule (NFR2.1) in the build. [assumption]
