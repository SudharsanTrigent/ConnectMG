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
- The 7 Units, all of kind `ui`: u1-app-skeleton (shell, theme, write guard, sign-in and sign-out, server switch, on mock data), u2-home-and-agents (Home, metrics, agent search and record, location), u3-prospects, u4-callplan-search-and-schedule (call plan home, set region, search results list and map, scheduling), u5-callplan-routes-and-plans (optimize routes, create call plan, edit and work views), u6-summary (agent view, edits, notes, rater, competitors, contacts, metrics, codes, license), u7-checkin (check-in, check-out, 247-second job, automatic check-out)
- Dependencies: u2 and u3 depend on u1; u4 and u6 depend on u2; u5 depends on u4; u7 depends on u6. After u1, u2 and u3 can be built in parallel, and after u2, u4 and u6 can be built in parallel (Q3)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
