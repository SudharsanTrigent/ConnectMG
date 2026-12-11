# Intent Statement: ConnectMG (DASH rewrite in React Native)

## Problem Statement

- Insurance marketing reps need the DASH (Digital Agent Sales Helper) app on Android tablets and iPads. The current Flutter app only runs on Windows. [Q1] [desc]
- The team also wants one modern, maintainable codebase in place of the Flutter Windows app. [Q1]
- ConnectMG is a rewrite of DASH in React Native with TypeScript, with light and dark mode. The Flutter source is the reference for logic and API flow. [desc]
- The backend is unchanged, and both the Texas and Florida servers stay supported. [desc]

## Target Customer

- The customers are insurance marketing reps. They are internal users who work in the field and today are tied to a Windows machine. [Q2]
- No other user group (managers, admins, external agents or customers) is named for this version. [Q2]

## Success Metrics

- Login, home, call plan, prospects and summary work on Android tablet and iPad with the same logic and API flow as the Flutter app, in light and dark mode. [Q3] [desc]
- The app is rolled out to all reps with no loss of daily work compared with the Windows app. [Q3]
- The five listed screens cover all of the reps' daily work, so no other Windows app features are needed. [Q8]

## Initiative Trigger

- The trigger is the approved Figma v2.0 design (light and dark), which needs a new app. [Q4]
- The new UI follows the Figma exports, with colors and theme from the design folder. [desc]

## Initial Scope Signal

- Workflow-selected scope: `feature` (workflow-selected). [scope]
- User-confirmed product boundary: this first version leaves out anything beyond login, home, call plan, prospects and summary. [Q7]
- The call plan covers setting a region, searching by list and map, and optimizing routes. The summary covers edit, notes, rater, competitors and edit contact. [desc]
- Passwords and API keys are never stored in code or in AI-DLC documents. [desc]

## Assumptions & Open Questions

None.
