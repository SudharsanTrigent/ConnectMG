# Risk and Sequencing Rationale: ConnectMG

A Bolt is one build pass over a piece of the work. A walking skeleton is the smallest version that runs the whole way through. Upstream inputs: `requirements.md`, `stories.md`, `components.md`, `unit-of-work.md`, `unit-of-work-dependency.md`, `contract-summary.md`, `team-practices.md`, `bolt-plan.md`. Answers Q1 to Q6 are in `delivery-planning-questions.md`.

## Heuristic Used

Walking-skeleton-first (Cockburn), then value-first. No formal scoring model (such as WSJF, a value and urgency against size ranking) was chosen. Source: Q1.

## Why This Order

- **B1 first**: the team practice requires a thin end-to-end slice before the other screens, and every later Unit needs the shell, theme, session and write guard. Source: `team-practices.md`.
- **B2 next**: Home is the rep's start of day, and Summary builds on its Metrics. The agent directory and Location now belong to U1 (`unit-of-work.md`), so Call Plan no longer waits on B2.
- **B3 anytime**: Prospects depends only on B1 and makes no server call, so it fills time whenever a developer is free.
- **B4 then B5**: Call Plan is the largest area (about 110-150 estimated hours) and the core of the reps' week. B4 depends on B1 only and can run alongside B2 and B3.
- **B6 then B7**: Summary shows the agent and hosts the Check In switch; check-in builds on it.
- Deviation from topological order: none.

## Risk Register

| Risk | Likelihood | Impact | Mitigation | Source |
|------|-----------|--------|------------|--------|
| A data-changing call reaches a real server by mistake | Medium | High | The write guard is built and tested first in B1, with the allowed list limited to check-in, check-out and the automatic check-out. This is the person's biggest worry. | Q5, `contract-summary.md` |
| The full scope does not fit in 3 weeks with 2 developers | High | High | One Unit per Bolt makes slippage visible early; the last Bolts in value order can slip. The scope was kept and the risk accepted. | `scope-document.md` |
| The 247-second background job is limited by iOS and Android | Medium | High | Isolate it in the CheckIn building block (B7), test with a fake clock, and report limits to the rep | `components.md` |
| Contract mistakes found in the Contract Design review (U6 and U7 direction, edit provider, sign-in path, U7 to U4 edge) | Medium | Medium | Settled at the start of B2, B6 and B7 when each Unit's design is detailed | `contract-summary.md` |
| Parallel Bolts collide on a shared contract | Medium | Medium | A contract change needs both developers' review in the same pull request | `contract-summary.md` |
| B2 breaks B4: U4 uses U2's Metrics (`visitCounts`, `Goal`) and shares `HomeScreen.tsx` and `GoalsCard.tsx`, but the Units plan records no U4 to U2 edge (accepted when the Units plan was approved) | Medium | Medium | B2's Definition of Done requires U4's View Call Plan button, Goals visits overlay and tests to keep working; a change to `visitCounts` or `Goal` needs both developers' review | `unit-of-work-dependency.md`, `contract-summary.md` |
| Some Figma frames and the Goals targets are not settled | Medium | Medium | Settled while the Units are built (Q6); the affected Units are B1, B2 and B6 | Q6 |

## Assumptions & Open Questions

- The radius unit, the safe test agent and the Goals targets are not confirmed and are not tracked as outside dependencies (answer Q6). [assumption]
