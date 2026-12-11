# Scope Document: ConnectMG (DASH rewrite in React Native)

Upstream inputs: `intent-statement.md`, `feasibility-assessment.md`, `constraint-register.md`. Source tags: `[Q<n>]` are answers in `scope-definition-questions.md`, `[desc]` is the request description.

## In Scope

| Area | Included parts | Source |
|------|----------------|--------|
| Platform | Android tablets and iPads, with light and dark mode | [desc] [Q4] |
| Servers | Both Texas and Florida servers | [desc] [Q4] |
| Login | Login screen | [desc] [Q1] |
| Home | Home screen (the Figma exports also show switch district, logout and theme change states) | [desc] [Q1] |
| Call plan | Set region, search by list and by map, optimize routes | [desc] [Q1] |
| Prospects | Prospects screen | [desc] [Q1] |
| Summary | Edit, notes, rater, competitors, edit contact | [desc] [Q1] |

Every listed part is must-have for the first release [Q1].

## Out of Scope

- Anything beyond login, home, call plan, prospects and summary [Q7 of Intent Capture] (see `intent-statement.md`).
- Backend or API changes. The backend is unchanged [desc].
- Changes to the Flutter source, which is read-only [desc].

## Sequencing and Dependencies

- Build order is value-first, following the reps' daily path: login, home, call plan, prospects, summary [Q2].
- Everything needs login first, and call plan results lead into prospects and summary [Q3].
- All five screens are shown to reps together as the first working slice [Q5].

## Value Stream Map

| Step | Rep outcome | Backlog item |
|------|-------------|--------------|
| 1. Sign in | The rep reaches the app on the right server | B1, B2 |
| 2. See today's overview | The rep sees stats and switches district | B3 |
| 3. Plan visits | The rep sets a region, finds agents by list or map and optimizes the route | B4 |
| 4. Work the prospects | The rep reviews prospects | B5 |
| 5. Record the visit | The rep edits details and adds notes, rater, competitors and contact changes | B6 |

Source: [Q2] [Q3] [desc].

## Timeline and Capacity Check

- The latest limit is at most 3 weeks of development with 2 developers, roughly 240-270 hours [Q7].
- An earlier figure was one week and 45 working hours for the workflow and development, with testing and field distribution planned later [Q6]. The 3-week limit in [Q7] replaces it.
- A rough estimate for the full scope is 400-555 hours (foundation 50-70, login and home 50-70, call plan 110-150, prospects 30-45, summary 90-120, tests and device checks 70-100). This is the product agent's estimate, not a confirmed figure, and is recorded as a risk in `Assumptions & Open Questions`.
- The full scope is kept and the schedule risk is accepted [Q7].
- Testing and field distribution are planned later [Q6].
- Hard deadlines on specific capabilities: none were named [Q6].

## Constraints Carried Forward

- Texas and Florida servers, unchanged backend, Flutter code as the source of truth over the older API document, and the existing `src/` layout (see `constraint-register.md` C-T1 to C-T6). Source: `constraint-register.md`.
- The marketing test account is on production, so edits during testing would change real prospect records (see `feasibility-assessment.md`). Source: `feasibility-assessment.md`.

## Assumptions & Open Questions

- The full scope can be delivered in about 240-270 team hours, against a rough estimate of 400-555 hours. [assumption]
- Whether the five screens cover all daily work is still to be checked against the Flutter app. [assumption]
- The release route for field testing and distribution is not yet defined. [assumption]
