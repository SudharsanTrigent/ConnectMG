# Team Practices (affirmed by interview)

## Way of Working

- **Integration branch**: main
- We merge finished work into `main`.
- Every change goes through a pull request that the other developer reviews. We merge it as a single squashed commit.
- Branches stay short-lived and changes stay small, since the team is 2 developers working within 3 weeks.

## Walking Skeleton

- We build a thin end-to-end slice first and check it before building the other screens.
- The slice is the app shell, the light and dark theme, and the login screen, running on mock server data.

## Testing Posture

- **Methodology**: test-after
- **Methodology evidence**: The person chose test-after in the interview (Q4). The project has no test history, and its only test has no checks in it.
- **Ordering**: For each layer we write its code first, then write and run that layer's tests.
- We keep an 80% line coverage floor (Q5).
- We use Jest for tests.
- Automated tests always use mock server responses and never reach the real servers (Q6).
- Development builds block every call that creates or changes data (Q6).

## Deployment

- We have no build or release automation for now.
- We add it when field testing and distribution are planned.

## Code Style

- We use strict TypeScript.
- Lint, format and type checks must pass before a change is merged.
- We keep the existing Prettier and ESLint setup as the base. With no CI yet, each developer runs these checks locally and the reviewer confirms them in the pull request.
