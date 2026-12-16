# Intent Capture Questions

## Sources

- [desc] Initial description: "Build the ConnectMG app in React Native (this project, TypeScript) for Android tablets and iPads, with light and dark mode. The app is a rewrite of an existing Flutter Windows app called DASH (Digital Agent Sales Helper, for insurance marketing reps). The Flutter source is the reference for logic and API flow and is in reference/flutter-windows/Amwins Dash App (read-only; do not change it). The new UI comes from the Figma exports in aidlc/spaces/default/knowledge/documents/figma (light and dark folders), with colors and theme in knowledge/documents/design, and images in assets/. The backend is unchanged. Use knowledge/documents/api/DASH-API-Reference-from-Flutter.pdf as the API reference. It was built from the Flutter code, so treat the Flutter code as the source of truth over the old api-documentation.pdf, which describes an older app. Screens: login, home, call plan (set region, search list and map, optimize routes), prospects, summary (edit, notes, rater, competitors, edit contact). Both Texas and Florida servers are supported. Never store passwords or API keys in code or in the AI-DLC documents. Use the src/ folder layout already created (config, core, data, domain, presentation). Based on the new FIGMA flow we need rewrite the new reactnative application which support Android tablet and ios iPad devices."
- [scope] Workflow-selected scope: `feature`.

---

## Q1. [Product owner] What problem does the rewrite solve?

Why this is asked: the description says what to build, but not which business problem it fixes. The answer shapes how success is judged.

- A. Insurance marketing reps need DASH on tablets (Android tablet and iPad), and the current Flutter app only runs on Windows
- B. The team wants one modern, maintainable codebase in place of the Flutter Windows app
- C. Both A and B
- D. Not yet defined
- X. Other (please specify)

[Answer]: C. Both A and B

## Q2. [Product owner] Who uses the app, and what pain do they have today?

Why this is asked: the description names insurance marketing reps as the users of DASH (Digital Agent Sales Helper). We need to know whether anyone else uses it.

- A. Insurance marketing reps only (internal users in the field), who today are tied to a Windows machine
- B. Insurance marketing reps, plus managers or admins who also use the app
- C. Reps, plus external users such as agents or customers
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. Insurance marketing reps only (internal users in the field), who today are tied to a Windows machine

## Q3. [Product owner] What does success look like for the first release?

Why this is asked: success metrics must be measurable so later stages can test against them.

- A. Every screen in the list (login, home, call plan, prospects, summary) works on Android tablet and iPad with the same logic and API flow as the Flutter app, in light and dark mode
- B. Option A, plus the app is rolled out to all reps with no loss of daily work compared with the Windows app
- C. Option A, plus target numbers for speed or crash rate (please give the numbers)
- D. Not yet defined
- X. Other (please specify)

[Answer]: B. Option A, plus the app is rolled out to all reps with no loss of daily work compared with the Windows app

## Q4. [Product owner] Why now?

Why this is asked: the trigger tells later stages how much time pressure and risk the team accepts.

- A. Reps need to work from tablets, and Windows-only DASH no longer fits how they work
- B. A new Figma design (v2.0, light and dark) has been approved and needs a new app
- C. The Flutter stack is being retired or consolidated
- D. More than one of the above (please say which)
- E. Not yet defined
- X. Other (please specify)

[Answer]: B. A new Figma design (v2.0, light and dark) has been approved and needs a new app

## Q5. [Product owner] Who are the key stakeholders and who decides scope?

Why this is asked: the stakeholder map needs real roles. Names are not needed, only roles and what each cares about.

- A. A product owner decides scope; the development team and designer advise; the insurance marketing reps are the end users
- B. A business sponsor decides scope and priority, a product owner manages it, and the development team and designer advise
- C. I will name the roles in my own words
- D. Not identified
- X. Other (please specify)

[Answer]: A. A product owner decides scope; the development team and designer advise; the insurance marketing reps are the end users

## Q6. [Product owner] Is there a reporting cadence or communication need?

Why this is asked: this decides whether the plan needs regular status updates or demos for anyone.

- A. Demo or status update at the end of each major screen group
- B. Weekly status to the sponsor or product owner
- C. No fixed cadence; updates only at approval points in this workflow
- D. Not yet defined
- X. Other (please specify)

[Answer]: D. Not yet defined

## Q7. [Product owner] What does this first version leave out? (select all that apply)

Why this is asked: the workflow plan is already chosen. This asks only what the product should not do in this first version, so later stages do not build it by accident.

- A. Anything beyond the listed screens (login, home, call plan, prospects, summary)
- B. Phone-size layouts (only Android tablets and iPads are in scope)
- C. Offline use of the app
- D. Changes to the backend or its API
- E. Windows or desktop builds
- F. Nothing is excluded beyond what the description already says
- G. Not yet defined
- X. Other (please specify)

[Answer]: A. Anything beyond the listed screens (login, home, call plan, prospects, summary)

## Q8. [Product owner] Does "no loss of daily work" cover Windows app features outside the five listed screens?

Why this is asked: Q3 says reps must lose no daily work compared with the Windows app, while Q7 leaves out anything beyond the five listed screens. If the Windows app has other screens reps use daily, these two answers conflict.

- A. No. The five listed screens (login, home, call plan, prospects, summary) cover all of the reps' daily work
- B. Not sure yet. The Flutter code review in a later stage will show whether other daily-use screens exist, and I will decide then
- C. Yes. Some other Windows app features are also needed in the first release (please name them)
- X. Other (please specify)

[Answer]: A. No. The five listed screens (login, home, call plan, prospects, summary) cover all of the reps' daily work

## Consolidated Summary Confirmation

- Problem: reps need DASH on Android tablets and iPads, and the team wants one maintainable codebase in place of the Flutter Windows app (Q1)
- Users: insurance marketing reps only, internal and in the field (Q2)
- Success: the five listed screens work on Android tablet and iPad with the Flutter app's logic and API flow, in light and dark mode, and the app is rolled out to all reps with no loss of daily work (Q3, Q8)
- Trigger: the approved Figma v2.0 design (Q4)
- Stakeholders: a product owner decides scope; the development team and designer advise; the reps are end users (Q5)
- Reporting cadence: not yet defined (Q6)
- Left out of the first version: anything beyond login, home, call plan, prospects and summary (Q7)
- The five screens cover all daily work, so no other Windows app features are needed (Q8)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
