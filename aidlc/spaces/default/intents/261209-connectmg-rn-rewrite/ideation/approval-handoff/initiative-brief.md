# Initiative Brief: ConnectMG (DASH rewrite in React Native)

Compiled from: `intent-statement.md`, `stakeholder-map.md`, `scope-document.md`, `intent-backlog.md`, `feasibility-assessment.md` and `constraint-register.md`. Source tags: `[Q<n>]` are answers in `approval-handoff-questions.md`.

## Intent and Problem

- Insurance marketing reps need DASH (Digital Agent Sales Helper) on Android tablets and iPads. The current Flutter app only runs on Windows, and the team wants one maintainable codebase. Source: `intent-statement.md`.
- ConnectMG is a rewrite in React Native with TypeScript, with light and dark mode. The Flutter source is the reference for logic and API flow, and the backend is unchanged. Source: `intent-statement.md`.

## Market Validation

Not applicable. Market Research was skipped because this is an internal tool for reps, a rewrite of an existing app. No competitive analysis exists. Source: `scope-document.md`.

## Feasibility and Risk Highlights

- Feasible with moderate risk. The only integration is the existing DASH backend on Texas and Florida servers. Source: `feasibility-assessment.md`.
- The marketing test account is on production, live data access is very limited, no call plans are created with the test account, and no data may be sent to the Texas or Florida servers at any cost [Q2]. Login and reading calls are allowed with the test account, but calls that create or change call plans, notes, contacts or prospects are never made [Q6].
- The full scope is roughly 400-555 hours against about 240-270 available (3 weeks, 2 developers), and the schedule risk is accepted. Source: `scope-document.md`.
- The team mixes experienced and new React Native developers. Source: `feasibility-assessment.md`.

## Scope Boundary

- In scope: login, home, call plan (set region, list and map search, optimize routes), prospects, and summary (edit, notes, rater, competitors, edit contact), in light and dark mode on both servers. Every part is must-have. Source: `scope-document.md`.
- Out of scope: anything beyond those five screens, and any backend or API change. Source: `scope-document.md`.
- Build order is value-first, and all five screens are shown to reps together. Source: `intent-backlog.md`.

## Concept Visuals

Rough mockups were skipped. The approved Figma v2.0 design (light and dark) is final and is the design to build [Q4].

## Team Plan

Team Formation was skipped. Two developers are committed for up to 3 weeks [Q3]. The product owner decides scope. Source: `stakeholder-map.md`.

## Go/No-Go Recommendation

Go. The product owner and the team agree on the intent and the scope as written [Q1], and the decision is to proceed to Inception with the scope as written [Q5].

## Assumptions & Open Questions

- Whether the five screens cover all of the reps' daily work is still to be checked against the Flutter app. Source: `scope-document.md`. [assumption]
- The full scope fits within the 3-week limit with 2 developers. Source: `scope-document.md`. [assumption]
- Timeline details beyond the 3-week limit, testing, and the release route for field distribution are not defined yet. Source: `scope-document.md`. [assumption]
