# Team Allocation: ConnectMG

A Bolt is one build pass over a piece of the work. A mob is a small group working together on one thing. Upstream inputs: `requirements.md`, `components.md`, `unit-of-work.md`, `unit-of-work-dependency.md`, `bolt-plan.md`, `team-practices.md`.

Team Formation was skipped (a small team of 2 developers), so every Bolt is built by the AI developer, with the two human developers reviewing. Source: `team-practices.md`.

## Allocation

| Bolt | Builder | Reviewer (human) | Notes |
|------|---------|------------------|-------|
| B1 | AI developer | Developer A and Developer B | Both review the skeleton, since it fixes the base for everything else |
| B2 | AI developer | Developer A | Runs alongside B3 and B4 |
| B3 | AI developer | Developer B | Runs alongside B2 and B4 |
| B4 | AI developer | Developer B | Runs alongside B2, B3 and B6 |
| B5 | AI developer | Developer B | Runs alongside B6 and B7 |
| B6 | AI developer | Developer A | Runs alongside B4 and B5 |
| B7 | AI developer | Developer A | Runs alongside B5; both developers approve the background job design |

## Working Rules

- Each change goes through a pull request that the other developer reviews, merged as a single squashed commit into `develop`; a reviewer promotes `develop` into `main` after integration. Source: `team-practices.md` and the project rules in `project.md`.
- Two Bolts may be built at the same time where `bolt-plan.md` allows, each in its own copy of the project. A Bolt that changes a contract in `contract-summary.md` needs both developers' review. Source: Q3 and contract rules.
- The reviewer split above is a proposal; the two developers choose who reviews which Bolt. [assumption]

## Assumptions & Open Questions

- The two developers are called Developer A and Developer B here; no names were given. [assumption]
