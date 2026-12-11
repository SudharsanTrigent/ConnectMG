# Intent Backlog: ConnectMG (DASH rewrite in React Native)

Upstream inputs: `intent-statement.md`, `feasibility-assessment.md`, `constraint-register.md`. Source tags: `[Q<n>]` are answers in `scope-definition-questions.md`, `[desc]` is the request description.

Prioritization uses MoSCoW. Every listed part is Must Have for the first release [Q1]. Order is value-first [Q2]. Hour figures are rough product-agent estimates, not confirmed.

## Backlog

| ID | Proto-Unit | Contents | Priority | Depends on | Rough hours | Source |
|----|-----------|----------|----------|------------|-------------|--------|
| B1 | Foundation | Navigation, light and dark theme, API client, secure login storage, Texas and Florida server switch, `src/` layers | Must | none | 50-70 | [desc] [Q4] [Q3] |
| B2 | Login | Login screen on both servers | Must | B1 | in B3 range | [desc] [Q1] [Q3] |
| B3 | Home | Home screen, switch district, logout, theme change | Must | B1, B2 | 50-70 (B2 and B3 together) | [desc] [Q1] [Q3] |
| B4 | Call plan | Set region, list and map search, selection, optimize routes | Must | B3 | 110-150 | [desc] [Q1] [Q3] |
| B5 | Prospects | Prospects screen | Must | B4 | 30-45 | [desc] [Q1] [Q3] |
| B6 | Summary | Edit, notes, rater, competitors, edit contact | Must | B4 | 90-120 | [desc] [Q1] [Q3] |
| B7 | Quality | Tests, tablet and iPad checks, fixes | Must | B1 to B6 | 70-100 | [desc] [Q7] |

Total rough estimate: 400-555 hours against about 240-270 available [Q7].

## Won't Have (this time)

- Anything beyond login, home, call plan, prospects and summary. Source: `intent-statement.md`.
- Backend or API changes [desc].

## Notes for Delivery Planning

- All five screens are shown to reps together as the first working slice [Q5], so B1 to B6 are all needed before the first showing.
- The scope keeps the full set and accepts the schedule risk [Q7]. If time runs short, route optimization (B4), rater and competitors (B6) and prospects (B5) are the last in value order. This is an ordering fact, not a decision to drop them.
- Testing and field distribution are planned later [Q6].

## Assumptions & Open Questions

- The rough hour estimates are uncorroborated until requirements and the Flutter code review are complete. [assumption]
- Whether all five screens fit in the 3-week limit is not yet confirmed. [assumption]
