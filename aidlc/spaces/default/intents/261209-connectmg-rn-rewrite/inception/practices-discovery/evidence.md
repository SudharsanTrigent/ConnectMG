# Evidence: Practices Discovery (lead draft)

Lead worked alone (collaborators off). The interview is complete and its decisions are recorded below.

## Inspected (read only)

| Source | What it showed |
|---|---|
| `git branch -a` | Branches `AIDLC_Setup` (current), `develop`, `main`; remotes `origin/AIDLC_Setup`, `origin/develop`, `origin/main`; `origin/HEAD` points to `origin/main`. |
| `git log --oneline -20` | Six commits: initial code, AIDLC install, inception files, a credentials redaction commit, theme and architecture folders, API document update. `main` and `develop` are at the initial commit. No merge commits. |
| `package.json` | React Native 0.88.1, React 19.3.0, TypeScript ^6.0.3, Jest ^29.6.3, ESLint ^8.19.0, Prettier 2.8.8. Scripts: android, ios, lint, start, test. Node >= 22.11.0. |
| `jest.config.js` | Only `preset: '@react-native/jest-preset'`. No coverage settings. |
| `__tests__/App.test.tsx` | One test, renders `App`, no assertion. |
| `.eslintrc.js`, `.prettierrc.js`, `tsconfig.json`, `babel.config.js` | Standard React Native template configs; Prettier overrides listed in team-practices.md. |
| CI search (`.github/`, `fastlane/`, `android/fastlane`, `ios/fastlane`) | None exist. `Gemfile` is for CocoaPods. |
| `README.md` | Unmodified React Native template text. |
| Reverse-engineering artifacts | `technology-stack.md`, `code-quality-assessment.md` read. They confirm no CI (rated poor), the single no-assertion test, the 80 percent coverage floor not met, and the security findings. `code-structure.md`, `dependencies.md`, `architecture.md`, `business-overview.md` exist in `aidlc/spaces/default/codekb/ConnectMG/`; they were not needed for these five practice areas. |

Not read: `android/` and `ios/` native config beyond what `technology-stack.md` reports.

## Human-stated constraints (recorded in discovered-rules.md)

Four hard constraints from the person: no secrets in code or documents; no server writes or call plan creation with the test account (login and reads only; the check-in status timer call disabled); Flutter reference source read-only; keep the `src/` layout.

## Inferred versus evidence-backed

- Evidence-backed: tool configs, branch names, commit history, absence of CI, the one empty test, project layout.
- Inferred: integration branch `main`, test-after methodology, no deployment environments, short-lived branch habits, Walking Skeleton suggestion.

## Interview decisions (8 answers, confirmed by the person)

- Q1, Q2: finished work merges into `main`. Each change goes through a pull request reviewed by the other developer and is squash merged.
- Q3: build a thin slice first (app shell, light and dark theme, login on mock server data).
- Q4: test-after ordering. Write each layer's code, then write and run its tests.
- Q5: the 80% line coverage floor stands.
- Q6: tests always use mock server responses, and development builds block every call that creates or changes data. Recorded as an ALWAYS rule in discovered-rules.md because it is a hard constraint.
- Q7: no build or release automation for now. It is added when field testing and distribution are planned.
- Q8: strict TypeScript, with lint, format and type checks that must pass before a change is merged.

The other practices are recorded in team-practices.md only and are not turned into rules.

## Remaining uncertainty

- No CI exists, so the merge-time lint, format, type and test checks run locally and are confirmed in pull request review. Nothing enforces them automatically.
- The 80% floor against the 3-week schedule (about 400-555 hours of estimated work against about 240-270 available) is a stated risk. The person kept the floor.
- Strict TypeScript is chosen, but whether the inherited base config already enables it, and whether a type-check script and format script exist, is not yet confirmed. The project has neither script today.
- Whether any non-test API environment is reachable from development is not settled; the mock-only rule makes it unnecessary for now.
- Review and pairing practices for the mixed React Native experience were not discussed beyond the pull request review.

## Unresolved uncertainty before the interview (superseded by the decisions above where answered)

1. Integration branch: `main` or `develop`. Both exist and neither has received merges.
2. Merge method (squash, merge commit, rebase) and whether pull request review is used for a 2-person team.
3. Methodology and ordering: test-after is a default, not a team choice. No test history.
4. Whether to build a thin end-to-end slice first, and what it covers under the no-write rule.
5. Coverage floor: whether the 80 percent line-coverage default stands for a 3-week schedule, and how network calls are mocked.
6. Deployment: whether any CI or distribution (internal builds for tablets and iPads) is wanted inside 3 weeks, and what environments exist.
7. Whether TypeScript strict mode is on (inherited from `@react-native/typescript-config`, not confirmed), and whether a type-check script, format script or pre-commit hook is wanted.
8. Whether any non-test API environment is reachable from development at all, or all network work is mocked.
9. Mixed React Native experience: whether review or pairing practices are wanted.
