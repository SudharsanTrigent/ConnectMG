# ConnectMG Project Questionnaire

Fill in the answers below before starting the AI-DLC workflow. Write short answers. Write "Not decided" where a decision is pending, and "N/A" where it does not apply. AI-DLC uses this document to write requirements, user stories, units and tasks.

Filled by: ____________   Date: ____________

---

## 1. Project Overview

1. What does the ConnectMG app do, in 2-3 sentences?
   - Answer:
2. Who are the target users (roles, such as customer, admin, agent)?
   - Answer:
3. What problem does the app solve for each role?
   - Answer:
4. What changed in scope and screens compared with the old Flutter app?
   - Answer:
5. What is the target launch date or deadline for the first release?
   - Answer:
6. What does success look like (for example, number of users, tasks completed, store rating)?
   - Answer:

## 2. Figma Design

1. Link to the Figma file (or folder path of the exported screens):
   - Answer: Dash-App_V2.0 prototype: https://www.figma.com/proto/afkgyFx55ZMVdT0Y1ywv6B/Dash-App_V2.0?node-id=5423-20701&p=f&viewport=93%2C-566%2C0.07&t=bionOn4ucmwW5jWP-1&scaling=contain&content-scaling=fixed&starting-point-node-id=5188%3A18083&page-id=5201%3A9987 (file key: afkgyFx55ZMVdT0Y1ywv6B)
2. Complete list of screens (name each screen):
   - Answer:
3. Main user flows, written as steps (for example: Splash, Login, OTP, Home, Details):
   - Answer:
4. Which screens are only for specific roles?
   - Answer:
5. Design tokens: where are the colors, fonts, spacing and icons defined (Figma styles, a separate document)?
   - Answer:
6. Reusable components in the design (buttons, cards, inputs, dialogs, bottom sheets, and so on):
   - Answer:
7. Does the design cover loading, empty, error and no-internet states for each screen?
   - Answer:
8. Are there animations, transitions or custom gestures to follow?
   - Answer:
9. Does the design support dark mode? Landscape? Tablets?
   - Answer:
10. Any screens still being changed by the designer?
    - Answer:

## 3. Features and Business Rules

For each feature, list what the user can do and the rules that apply.

1. Features included in the first release (one per line):
   - Answer:
2. Features planned for later releases (so they are not built now):
   - Answer:
3. Business rules and validations (for example, mobile number format, password rules, limits):
   - Answer:
4. Rules that differ by user role:
   - Answer:
5. Features carried over from the Flutter app without change:
   - Answer:
6. Features in the Flutter app that must NOT be carried over:
   - Answer:
7. Old behaviors that developers know well and that must be preserved (write them down here, since the Flutter code is not available):
   - Answer:

## 4. User Stories

Write one story per line using the format below. Add acceptance criteria as bullet points.

Format: As a **[role]**, I want to **[action]** so that **[benefit]**.

| ID | Role | I want to | So that | Screen | Priority (High/Med/Low) |
|----|------|-----------|---------|--------|-------------------------|
| US-01 | | | | | |
| US-02 | | | | | |
| US-03 | | | | | |
| US-04 | | | | | |
| US-05 | | | | | |

Acceptance criteria (Given / When / Then) for each story:

- US-01:
  - Given:
  - When:
  - Then:
- US-02:
  - Given:
  - When:
  - Then:

Questions to help find missing stories:

1. What can a new user do on first launch?
   - Answer:
2. How do users sign up, log in, log out and recover access?
   - Answer:
3. What can users create, view, edit and delete?
   - Answer:
4. What notifications does the user receive, and when?
   - Answer:
5. What can the user do from settings or profile?
   - Answer:
6. What should happen when the user is offline or a request fails?
   - Answer:

## 5. Backend and API (unchanged backend)

1. Base URLs for each environment (dev, staging, production):
   - Answer:
2. Where is the API documentation (Swagger, Postman, document path)? Add the file to this folder if possible.
   - Answer:
3. Authentication method (token, OAuth, session, OTP) and how tokens are refreshed:
   - Answer:
4. List of endpoints used by each screen:
   - Answer:
5. Standard response and error format:
   - Answer:
6. Any API changes needed for the new screens? Who owns them and by when?
   - Answer:
7. Rate limits, timeouts, pagination rules, file upload limits:
   - Answer:
8. Test accounts or sandbox data available for development:
   - Answer:
9. Third-party services used (maps, payments, analytics, push, chat, KYC, and so on):
   - Answer:

## 6. Technical Decisions (React Native)

1. State management preference (Redux Toolkit, Zustand, Context, React Query, undecided):
   - Answer:
2. Navigation library (React Navigation is the standard choice):
   - Answer:
3. UI approach (custom components from Figma, or a library such as React Native Paper):
   - Answer:
4. Form handling and validation library:
   - Answer:
5. Local storage needs (secure token storage, offline cache, database):
   - Answer:
6. Push notifications provider (Firebase, other):
   - Answer:
7. Localization: which languages? Right-to-left support?
   - Answer:
8. Minimum supported Android and iOS versions:
   - Answer:
9. Device types: phones only, or tablets too?
   - Answer:
10. Deep links or universal links required?
    - Answer:
11. Permissions needed (camera, location, contacts, storage, biometrics):
    - Answer:

## 7. Non-functional Requirements

1. Performance expectations (app start time, screen load time):
   - Answer:
2. Security needs (encryption, certificate pinning, jailbreak or root detection, session timeout):
   - Answer:
3. Privacy and compliance (personal data handling, consent, regulations that apply):
   - Answer:
4. Accessibility requirements (screen reader, font scaling, contrast):
   - Answer:
5. Analytics and crash reporting tools and the events to track:
   - Answer:
6. Expected number of users and data volume:
   - Answer:

## 8. Testing and Quality

1. Test levels expected (unit, component, end-to-end):
   - Answer:
2. Minimum test coverage target:
   - Answer:
3. Devices and OS versions to test on:
   - Answer:
4. Who does QA and acceptance testing?
   - Answer:
5. Definition of done for a screen or feature:
   - Answer:

## 9. Delivery and Release

1. Team size and roles (developers, QA, designer, product owner):
   - Answer:
2. Branching and code review process:
   - Answer:
3. CI/CD tools (GitHub Actions, Bitrise, Fastlane, other):
   - Answer:
4. Build flavors or environments needed (dev, staging, production):
   - Answer:
5. App Store and Google Play accounts ready? App IDs and bundle IDs:
   - Answer:
6. Release approach (internal testing, beta, phased rollout):
   - Answer:
7. Who approves releases?
   - Answer:

## 10. Risks, Assumptions and Open Items

1. Known risks (design changes, API delays, missing data, deadlines):
   - Answer:
2. Assumptions we are making:
   - Answer:
3. Decisions waiting on someone else (owner and date):
   - Answer:
4. Anything else the developers know that the AI should be told:
   - Answer:

## 11. Files to Add to This Folder

Tick each item once added to `aidlc/spaces/default/knowledge/documents/`.

- [ ] Figma exports (PNG or PDF), or the Figma link in Section 2
- [ ] API documentation (Swagger, Postman collection)
- [ ] Notes on the old Flutter app's business rules
- [ ] Design token list (colors, fonts, spacing)
- [ ] Any product requirement document or brief
