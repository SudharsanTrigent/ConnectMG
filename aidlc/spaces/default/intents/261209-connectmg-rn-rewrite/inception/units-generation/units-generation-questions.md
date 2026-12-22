# Units Generation Questions

## Q1. [Architect] How should the work be divided into Units?

Why this is asked: a Unit is a piece of work that is built, tested and approved on its own. Your team practice says to build a thin end-to-end slice first (the app shell, the theme and the login screen on mock server data), and the 9 building blocks from Domain Design can be grouped in more than one way.

- A. By feature slice, following the building blocks: a first runnable skeleton (shell, theme, write guard, sign-in on mock data), then Home, Call Plan, Prospects, Summary and Check-in as their own Units. Recommended
- B. By layer: config, data, domain, then presentation. Nothing runs until the last Unit is done
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. By feature slice, following the building blocks

## Q2. [Architect] How fine-grained should the Units be?

Why this is asked: with 2 developers and at most 3 weeks, smaller Units can be built in parallel and checked sooner, but each one adds review and approval steps. Call Plan is the largest area, about 110-150 estimated hours.

- A. About 8 Units: one per feature, with Call Plan split in two (region and search, then scheduling, routes and creation). Recommended
- B. About 6 Units: one per feature, with Call Plan kept whole
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. About 8 Units: one per feature, with Call Plan split in two

## Q3. [Architect] Should independent Units be built at the same time?

Why this is asked: after the skeleton, Prospects, Call Plan and Summary do not depend on each other (Summary and Check-in need the agent record). Two developers could each take a Unit.

- A. Yes, the dependency graph allows Units with no edge between them to be built in parallel by the two developers. Recommended
- B. No, build one Unit at a time in a single line
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Yes, Units with no dependency between them can be built in parallel by the two developers

## Consolidated Summary Confirmation

- Boundary strategy: by feature slice, following the building blocks, with a first runnable skeleton (Q1)
- Granularity: one Unit per feature with Call Plan split in two. This comes to 7 Units, close to the "about 8" you chose, because Location and Agents fit best inside the Home Unit and the Call Plan split already gives two Units (Q2)
- The 7 Units, all of kind `ui`: u1-app-skeleton (shell, theme, write guard, sign-in and sign-out, server switch, on mock data, plus the shared foundation: agent search, agent record read, per-server agent cache and its data source, Location, the services wiring and the server check), u2-home-and-agents (Home screen, Metrics, the Nearby and recently viewed lists, the header search), u3-prospects, u4-callplan-search-and-schedule (call plan home, set region, search results list and map, scheduling, and its two Home screen changes: the View Call Plan button and the Goals visits), u5-callplan-routes-and-plans (optimize routes, create call plan, edit and work views), u6-summary (agent view, edits, notes, rater, competitors, contacts, metrics, codes, license), u7-checkin (check-in, check-out, 247-second job, automatic check-out) (Q4, Q5)
- Dependencies: u2, u3 and u4 depend on u1; u6 depends on u2; u5 depends on u4; u7 depends on u6. After u1, u2, u3 and u4 can be built in parallel, and after u2, u6 can be built (Q3, Q4, Q5)
- Unit 1 and Unit 4 are already approved. Their built code stays as it is: the move changes which Unit the shared foundation files belong to in the plan, not the code (Q4, Q5)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct

## Q4. [Architect] How should the plan handle the agent code that Unit 4 uses?

Why this is asked: Unit 4 (u4-callplan-search-and-schedule) is approved, but it cannot land while it depends on Unit 2 (u2-home-and-agents), which is still in Functional Design. Unit 4's code imports the agent types and agent search (`src/domain/agents.ts`, `src/domain/agentDirectory.ts`) that the plan gives to Unit 2.

- A. Move the shared agent code into Unit 1 (u1-app-skeleton), so Unit 4 depends only on Unit 1
- B. Keep the dependency on Unit 2 and finish Unit 2 first
- C. Remove the dependency and treat Unit 2's agent files as existing code
- X. Other (please specify)

[Answer]: A. Move the shared agent code into Unit 1 (u1-app-skeleton), so Unit 4 depends only on Unit 1

## Q5. [Architect] How much of Unit 2's code should move into Unit 1?

Why this is asked: a closer look at Unit 4's code shows it uses more of Unit 2 than the agent files. It also uses the device position (Location, `src/domain/location.ts`), the shared services wiring (`src/presentation/providers/ServicesProvider.tsx`) and the server check (`src/domain/serverGuard.ts`), and it changes two Home screen files (`src/presentation/screens/HomeScreen.tsx`, `src/presentation/components/GoalsCard.tsx`) for the View Call Plan button and the Goals visits. Unit 4 depends only on Unit 1 if everything it uses belongs to Unit 1 or to Unit 4 itself.

- A. Move the shared foundation into Unit 1: Agents (search, record read, per-server cache, data source), Location, the services wiring and the server check. Unit 4 owns its two Home screen changes. Unit 2 keeps the Home screen, Metrics, the Nearby and recently viewed lists and the header search
- B. Move only the agent files into Unit 1, and keep Location, the services wiring and the server check in Unit 2 (Unit 4 would still depend on Unit 2)
- C. Go back to keeping the plan as it is: Unit 4 depends on Unit 2, and Unit 2 is finished first
- X. Other (please specify)

[Answer]: A. Move the shared foundation into Unit 1: Agents (search, record read, per-server cache, data source), Location, the services wiring and the server check. Unit 4 owns its two Home screen changes. Unit 2 keeps the Home screen, Metrics, the Nearby and recently viewed lists and the header search
