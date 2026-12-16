# Infrastructure Design Questions: u1-app-skeleton

This Unit is an installed tablet app with no server of its own: the DASH servers already exist. "Infrastructure" here means the build kinds, the settings files, the local checks, and how problems are noticed. The team has no build or release automation for now (team practices).

## Q1. [Developer] Which build kinds should the app have?

Why this is asked: the settings files (`.env`) and the write guard both depend on the build kind. The write guard already needs development, test and release behavior.

- A. Two settings files, development and release. The automated test run is a Jest run, not a third build, and uses mocks for every call. Both developers build on their own machines
- B. Three settings files: development, staging-like test and release
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Developer] How should checks run before a change is merged, given no build automation yet?

Why this is asked: the team rules say lint, format, type checks and tests must pass before a merge, and each developer runs them locally. A named set of commands makes that the same for both developers.

- A. A small set of npm scripts the developers run before a pull request: lint, format check, type check, and Jest with the coverage report (80% floor). The pull request description notes the result, and the reviewer confirms. A pipeline file is described in the design but not created now
- B. A pre-commit hook that runs the checks automatically
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Operations] How should problems in the installed app be noticed?

Why this is asked: with no crash-reporting service, a failure on a rep's tablet is only seen if the rep reports it. A service would send data out of the tablet, which needs a decision.

- A. No crash or analytics service in this Unit. Failures show as plain messages with Retry on the screen, and the logger keeps warnings and errors on the device only. Revisit when field testing is planned
- B. Add a crash-reporting service now
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
