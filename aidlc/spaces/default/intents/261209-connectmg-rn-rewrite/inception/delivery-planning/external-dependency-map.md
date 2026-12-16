# External Dependency Map: ConnectMG

A Bolt is one build pass over a piece of the work. Upstream inputs: `requirements.md`, `components.md`, `unit-of-work.md`, `unit-of-work-dependency.md`, `contract-summary.md`, `bolt-plan.md`.

No outside item is outstanding. The person said nothing outside the team holds the work up (Q4) and chose not to track the earlier open items here (Q6). The work is built by the AI developer and reviewed by the two developers, so there are no hand-offs from another team.

| Item | Owner | Needed by | Blocks | Fallback |
|------|-------|-----------|--------|----------|
| None | none | none | none | none |

## Services the app uses (for reference, not blockers)

- The unchanged DASH servers (Texas and Florida) and Google geocoding and directions, described in `contract-summary.md`. Development uses mock responses, apart from check-in and check-out.

## Assumptions & Open Questions

- Items named earlier and left to be settled during the build: the radius unit of the call plan search, the safe test agent for real check-in and check-out, the Goals targets, and the Figma frames read by name only. They can block B2, B4, B6 and B7 if not settled in time. [assumption]
