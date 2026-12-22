# Contract Design Questions

## Q1. [Architect] How should one Unit talk to another?

Why this is asked: everything ships as one app, so there is no network between Units. The agreements between them are code interfaces, and the two developers need them fixed early so they can work in parallel. The only outside services are the unchanged DASH servers and the Google place and route services, which have their own existing formats.

- A. Plain TypeScript interfaces in the `domain` layer, owned by the Unit that provides them, with typed result objects. No event bus. Recommended
- B. An app-wide event bus that Units publish to and listen on
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Plain TypeScript interfaces in the domain layer, owned by the Unit that provides them, with typed result objects

## Q2. [Architect] How should a failure cross a Unit boundary?

Why this is asked: Flutter returns either a failure or a value from every repository (network failure, server failure). Thrown errors that cross Units are hard to test and easy to miss.

- A. Every provider call returns a result that is either a value or a typed failure (network, server, blocked by the write guard, not allowed, invalid input), and nothing is thrown across a boundary. Recommended
- B. Providers throw errors and consumers catch them
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Every provider call returns a result that is either a value or a typed failure, and nothing is thrown across a boundary

## Q3. [Architect] How should the app learn that the server was switched?

Why this is asked: the Agents cache must clear and Home must reload when the rep switches between Texas and Florida. The Units review found that the cache lives in a later Unit than the server switch.

- A. Session publishes a "server changed" signal with the new server code, and Agents, Metrics and the screens listen to it. Recommended
- B. Session calls each interested component directly
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Session publishes a "server changed" signal with the new server code, and Agents, Metrics and the screens listen to it

## Q4. [Architect] How should a contract change be handled?

Why this is asked: with one app, one repo and 2 developers there are no separately released versions to keep compatible. A contract change still affects the other developer's Unit.

- A. A change to a contract interface needs both developers' review in the pull request, and the contract summary is updated in the same pull request. No version numbers. Recommended
- B. Version every contract (v1, v2) and keep old versions working
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. A change to a contract interface needs both developers' review in the pull request, and the contract summary is updated in the same pull request. No version numbers

## Consolidated Summary Confirmation

- Mechanism: plain TypeScript interfaces in the domain layer, owned by the providing Unit, with typed results and no event bus (Q1)
- Failures: every provider call returns a value or a typed failure, and nothing is thrown across a boundary (Q2)
- Server switch: Session publishes a "server changed" signal that Agents, Metrics and the screens listen to (Q3)
- Changes: a contract change needs both developers' review in the pull request and an update to the contract summary in the same pull request, with no version numbers (Q4)
- Ownership follows the approved Units plan (`unit-of-work.md`): Location (C4) and the agent directory (C5) are now owned by U1 instead of U2; Metrics (C6) stays with U2, and U4 is added as a user of it for the Goals visits

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
