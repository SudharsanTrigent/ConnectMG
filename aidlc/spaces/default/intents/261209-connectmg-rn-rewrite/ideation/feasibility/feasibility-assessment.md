# Feasibility Assessment: ConnectMG (DASH rewrite in React Native)

Upstream input: `intent-statement.md` (Intent Capture & Framing). Source tags point to answers in `feasibility-questions.md` (`[Q<n>]`) and to the request description (`[desc]`).

## Verdict

The rewrite is technically feasible, with moderate risk. The backend is unchanged and is the only integration [Q1] [desc]. The Flutter source is available as the reference for logic and API flow [desc]. The main risks are not technical. They are testing against production data [Q8], an undefined timeline [Q4], and mixed React Native experience [Q2].

## Technical Viability

| Area | Assessment | Source |
|------|------------|--------|
| Integration | One integration: the existing DASH backend on Texas and Florida servers. No new backend work is needed. | [Q1] [desc] |
| Reference material | Flutter source, an API reference built from that code, Figma exports (light and dark), and theme assets are available. | [desc] |
| Platform | Android tablets and iPads, supporting the OS versions the project's React Native version supports. | [Q7] [desc] |
| Team skills | A mix of experienced and new React Native and TypeScript developers, so some ramp-up time is expected. | [Q2] |
| Project base | The project already has the `src/` layout (config, core, data, domain, presentation). | [desc] |

## Risk Analysis

| Risk | Likelihood | Impact | Basis |
|------|-----------|--------|-------|
| Testing edits change real prospect records because the test account is on production | High | High | The marketing account is on production, and edits during testing would change real records [Q8]. |
| No date or budget is defined, so scope and ordering cannot be checked against a limit | Medium | Medium | [Q4] |
| Mixed React Native experience slows early work or causes rework | Medium | Medium | [Q2] |
| Behavior in the Flutter app differs from the old API document and is missed | Medium | High | The request says the Flutter code is the source of truth over the older API document [desc]. |
| Release route to tablets is undefined, so signing and store rules surface late | Medium | Medium | [Q5] |
| Prospect and contact details need protection beyond what is planned | Low | High | Company policy applies and no specific regulation is named [Q3]. |

## Open Items for Later Stages

- Whether the five screens cover all of the reps' daily work is a claim to verify against the Flutter app, per the intent-capture review. Source: `intent-statement.md`.
- Timeline, budget and release route remain undefined [Q4] [Q5].

## Assumptions & Open Questions

None.
