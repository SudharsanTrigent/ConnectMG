# Domain Design Questions

## Q1. [Architect] How should the code be divided into building blocks?

Why this is asked: the project already has the layers config, core, data, domain and presentation, and your rule says to keep them. The building blocks (components) go inside those layers. The Flutter app mixes everything for a feature into a few very large files (the Summary view model is 3,686 lines), so a clearer split matters.

- A. By feature, inside the layers: Session (sign-in and server choice), Agents (search, agent record, edits), Call Plan (weeks, scheduling, routes), Check-in (check-in, check-out and the location job), Prospects, Metrics (statistics and goals), Theme, and a Write Guard. Recommended, because each feature changes for its own reasons and has its own data
- B. One building block per screen (login, home, call plan, prospects, summary)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. By feature, inside the layers

## Q2. [Architect] Where should the rule "block data-changing calls in development" live?

Why this is asked: almost every server call is a form POST, so reads and writes can only be told apart by the call's action or table value. Your rule says only check-in and check-out may reach the real servers during development.

- A. In one separate Write Guard building block that every server call passes through, so there is a single place to check and test. Recommended
- B. Inside each repository, next to the call it makes
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. In one separate Write Guard building block that every server call passes through

## Q3. [Architect] Who owns the checked-in state and the 247-second location job?

Why this is asked: in Flutter the Summary view model holds both, and the location service calls back into it. That coupling is why the auto check-out is hard to test and to switch off.

- A. A separate Check-in building block owns the checked-in state, the recurring job and the automatic check-out. Summary only reads its state and asks it to check in or out. Recommended
- B. The Agents building block owns them, as the Summary screen does in Flutter
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. A separate Check-in building block owns the checked-in state, the recurring job and the automatic check-out

## Q4. [Architect] How should the agent record be cached?

Why this is asked: the agent record is read often (Summary, check-in, nearby lists) and Flutter keeps it in memory per agent and server, dropping it on a server switch or after an edit.

- A. Keep one in-memory cache per server, owned by the Agents building block, cleared on a server switch and refreshed after each edit, as Flutter does. Recommended
- B. No cache: every screen reads the agent record again from the server
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Keep one in-memory cache per server, owned by the Agents building block, cleared on a server switch and refreshed after each edit

## Consolidated Summary Confirmation

- Division: by feature inside the existing layers: Session, Agents, Call Plan, Check-in, Prospects, Metrics, Theme and Write Guard (Q1)
- Write Guard: one separate building block that every server call passes through (Q2)
- Check-in: a separate building block owns the checked-in state, the recurring job and the automatic check-out (Q3)
- Agent cache: one in-memory cache per server owned by Agents, cleared on a server switch and refreshed after each edit (Q4)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
