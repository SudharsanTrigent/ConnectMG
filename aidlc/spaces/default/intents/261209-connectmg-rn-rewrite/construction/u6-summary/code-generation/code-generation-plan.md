# Code Generation Plan: u6-summary (U6)

## Summary

- Builds: the Summary screen with its cards, the Notes screen, the Edit, Rater, Competitors and Edit contact dialogs, the edit guard, C5 `update` and C6 `agentProduction`
- Touches: src/config/config.ts, src/data/agentsSource.ts, src/data/metricsSource.ts, src/domain/agents.ts, src/domain/agentDirectory.ts, src/domain/metricsProvider.ts, new src/domain/editGuard.ts, src/domain/summaryView.ts, src/data/elevatedNotesStore.ts, new src/presentation/screens/summary/ and src/presentation/components/summary/, MainTabs.tsx, .eslintrc.js, .env.example, __tests__/u6-summary/
- Change (Step 16): with no agent viewed yet, Summary loads the Flutter default agent 999999 from the server instead of the empty state
- Change (Step 17): the Summary layout matches the Figma frames (one column in portrait, three in landscape) and the hours text uses Flutter's 12-hour form
- Change (Step 18): the agent card shows the Check In label and a disabled switch; U7 makes it work
- Tests: about 60 Jest tests (unit tests for the guard, form builders, parsers, view mapper and store; integration tests for the hooks and the Summary and Notes screens against fake gateways)

Inputs: `functional-spec.md` and `frontend-components.md` (Functional Design), `security-design.md`, `performance-design.md` and `logical-components.md` (NFR Design), `infrastructure-specification.md` and `cicd-pipeline.md` (Infrastructure Design), `contract-summary.md`, `unit-of-work.md`, `requirements.md`. Testing Contract: test-after, Standard strategy, 80% line coverage floor on the whole suite, Jest, mock server answers only.

Safety rules that hold for every step: no edit call (W5 to W10) is ever sent in a development or test build; no test reaches a real server; fixtures hold invented data only; the Flutter source under `reference/` is not changed.

## Story Traceability

| Story | What it covers | Plan steps |
|-------|----------------|-----------|
| US6.1 | Open Summary, agent card and blocks (AC6.1.1, AC6.1.2) | 3, 5, 7, 9, 10, 11 |
| US6.2 | Edit agent info and hours (AC6.2.1 to AC6.2.3) | 3, 5, 7, 9, 12 |
| US6.3 | Notes (AC6.3.1 to AC6.3.3) | 3, 5, 7, 9, 13 |
| US6.4 | Rater (AC6.4.1, AC6.4.2) | 3, 5, 7, 12 |
| US6.5 | Competitors (AC6.5.1 to AC6.5.3) | 3, 5, 7, 12 |
| US6.6 | Contacts (AC6.6.1 to AC6.6.3) | 3, 5, 7, 12 |

## Steps

### Step 1: Project structure and configuration

- [x] Add the optional setting `TEST_ACCOUNT_USERNAME` to `src/config/config.ts`: `AppConfig.testAccountUsername: string | null`, read with `present()` like `GOOGLE_MAPS_KEY`, never required and never logged (NFR1.2, security-design Build Setting).
- [x] Add `TEST_ACCOUNT_USERNAME=` with a one-line comment to `.env.example` (infrastructure-specification Settings files). No value is written anywhere in the repository.
- [x] Add an ESLint override in `.eslintrc.js`: `no-restricted-imports` stops files under `src/presentation/**` from importing `**/data/gateway` (cicd-pipeline Guard-bypass check).
- [x] Create the test folder `__tests__/u6-summary/` with `fixtures.ts` (invented agent record with 5 contact slots including an empty one, an agent with 344 notes, a production answer, an empty production answer, an edit success answer, a malformed body) and `setup` reuse of the U1 and U2 network-closed setup.

### Step 2: Verify the test runner

- [x] Run `npx jest __tests__/u6-summary --passWithNoTests` and confirm Jest starts with the shared setup files. Record the command in `unit-test-instructions.md`.

### Step 3: Data model (domain types) - implement

- [x] `src/domain/agents.ts`: add `AgentRecord.agencyCode: string` (functional-spec Data Shapes, "added by U6", from `AGENT_AGENCY_CODE`) and `AgentContact.slot: number` (1 to 5, the server list position plus one).
- [x] `src/domain/agents.ts`: add `AgentChange` with the optional fields `email`, `phoneArea`, `phoneNumber1`, `phoneNumber2`, `premiumVolume`, `hours` (per-day open and close), `comparativeRater`, `competitors`, `contactSlot` (`slot`, `name`, `title`, `email`) and `note` (`author`, `subject`, `lines`) (functional-spec AgentChange).
- [x] `src/domain/agents.ts`: add the `RATER_OPTIONS` list, the `NOTE_REASONS` table (A to J with text, default I Marketing Call) and the `INTERACTION_TYPES` table (phone, email, on-site CSR, on-site owner with their server subjects) (functional-spec S5, S6).
- [x] `src/domain/metrics.ts`: add `AgentProduction` as the same shape as `RepStats` periods (reportMonth, monthly, ytd, itd) (functional-spec AgentProduction).

### Step 4: Data model - write and run its tests

- [x] `__tests__/u6-summary/domain/agentTypes.test.ts`: the reason table holds the ten Flutter reasons with the default Marketing Call; the interaction table maps each type to its server subject; the rater list matches the eleven Flutter options. Run the unit command.

### Step 5: Data access - implement

- [x] `src/data/agentsSource.ts` `parseAgentRecord`: map `agencyCode`; give each contact its `slot` before any entry is skipped, and keep an entry with empty name, title and email as a free slot (functional-spec Data Shapes).
- [x] `src/data/agentsSource.ts`: add `buildAgentUpdateCall(serverCode, agentNumber, change)`, the only builder of `action=agentUpdate`, mapping each `AgentChange` field to its W5 to W10 form fields: `new_contact` JSON for a note, `agent_comparative_rater`, `competitors` (ids joined with commas, or `0`), `agent_contact_name<n>`, `agent_contact_title<n>`, `agent_contact_email<n>` (empty values for a delete), `agent_email_addr`, `agent_ph_area`, `agent_ph_nbr1`, `agent_ph_nbr2`, `agent_prem_volume` (digits, left-padded to 12 zeros), and `agent_<day>_<open|close>_time` as `HHMM x 10000`. Only present fields go into the form. Add `parseUpdateAnswer`.
- [x] Leave `src/data/gateway.ts` unchanged: `agentUpdate` is on neither allow list, so the gateway already blocks it in every non-release build (the second safeguard). A test in Step 8 proves it.
- [x] `src/data/metricsSource.ts`: add `buildAgentProductionCall(serverCode, agentNumber, reportMonth)` (`Table=mobile_mktg_store`, `Office` = agent number, `RptDate`) and `parseAgentProduction`, reusing the U2 tile mapping (functional-spec AgentProduction).
- [x] New `src/data/elevatedNotesStore.ts`: `list()`, `add(agentNumber, text)` and `isElevated(agentNumber, text)` over the `elevatedNotes` key through `readText` and `writeText`; an unreadable value is an empty list (logical-components Elevated notes store, NFR1.7).

### Step 6: Data access - write and run its tests

- [x] `__tests__/u6-summary/data/agentsSource.test.ts`: `agencyCode` mapped; slots kept with a gap and with fewer than 5 entries; empty entry kept as a free slot; each update field mapping (premium padding and empty value, phone split, hours conversion including an empty time, competitors with none, contact delete, note JSON); a change with one field builds only that field; malformed body throws.
- [x] `__tests__/u6-summary/data/metricsSource.test.ts`: production call form; three periods from one answer; empty answer gives null; malformed body throws.
- [x] `__tests__/u6-summary/data/elevatedNotesStore.test.ts`: add and list; unreadable value treated as empty; the key survives sign-out (`survivesSignOut`). Run the unit command.

### Step 7: Business logic - implement

- [x] New `src/domain/editGuard.ts`: `editVerdict(kind, username, testAccount)` with the three checks in order (release build, setting present, username differs after trim and case-fold), failing closed, and the two refusal reasons from security-design. One log line "edit refused" with the step number only.
- [x] `src/domain/agentDirectory.ts`: build C5 `update(agentNumber, change)`: run `editVerdict` with `buildKind()`, the config setting and `session.currentUser()`; on refusal return `notAllowed` with the reason and call nothing; otherwise send `buildAgentUpdateCall` through the gateway with the starting server and epoch, drop a late answer, then force a `record` read. The guard dependencies are injectable for tests.
- [x] `src/domain/metricsProvider.ts`: build C6 `agentProduction(agentNumber)` for the previous month on the selected server.
- [x] New `src/domain/summaryView.ts`: pure mappers from `AgentRecord` to `SummaryView`: phone `AAA-NNN-NNNN`, hours text per group and the full list, Last Visit or "N/A", Avg.NB/MO with commas or "Needs to be Updated!", Contract "Yes" for grade `001` else "NO", E and O date or "Missing!" (missing or `999999`), limit text "Limits: $NM", rater or "None", assigned competitors, shown contacts, map position; the note subject parse (last " - ", icon type, reason text, unknown code as is, no separator); notes newest first; the "<interaction subject> - <reason code>" builder; the duplicate-note check for a retried save (same author, subject and text as the newest note).
- [x] New `src/domain/agentChange.ts`: build an `AgentChange` from the Edit dialog values compared with the record (only changed fields; all three phone parts when any changed; Mon-Fri group sends five days; an unticked group sends empty times), and from the Rater, Competitors and contact dialogs (unchanged gives no change).

### Step 8: Business logic - write and run its tests

- [x] `__tests__/u6-summary/domain/editGuard.test.ts`: development, test and release with a real user; the test account in capitals and with spaces; no signed-in user; a missing, empty and whitespace-only setting in release and in development. Only release with a real user is allowed.
- [x] `__tests__/u6-summary/domain/agentUpdate.test.ts`: the real gateway in the test build kind refuses `agentUpdate` with `blockedByGuard`; `update` against a fake gateway: refused cases send zero calls (including the test account on a release build kind); a release real-user edit sends only the changed fields then one forced record read; a failure returns the failure and no record read; a late answer after a server switch is dropped.
- [x] `__tests__/u6-summary/domain/summaryView.test.ts` and `agentChange.test.ts`: every format rule and red value; note subject parse cases; the change builder's changed-only rule, phone, hours and no-change cases; the duplicate-note check.
- [x] `__tests__/u6-summary/domain/agentProduction.test.ts`: call on the selected server for the previous month; empty answer is the empty state. Run the unit command.

### Step 9: Presentation hooks - implement

- [x] New `src/presentation/hooks/useAgentSummary.ts`: reads the last viewed agent, returns the empty state with no call when there is none, otherwise the record block (`useBlock` style: loading, loaded, error with Retry, old value kept on refresh); adds the agent to recently viewed when it loads; empties on a server switch.
- [x] New `src/presentation/hooks/useAgentProduction.ts`: production block per agent, started in the same tick as the record, held per agent so reopening makes no call; refresh passes through.
- [x] New `src/presentation/hooks/useAgentEdit.ts`: takes a change, calls C5 `update`, exposes `busy` (in-flight guard: one tap, one call), the refusal notice ("Development build: changes are not sent to the server." or "Editing is not set up in this build."), the failure message with Retry, and a `done` result that closes the dialog. Screens import only domain services, never the gateway.
- [x] New `src/presentation/hooks/useElevatedNotes.ts`: reads the list once and adds an entry after a successful elevated save.

### Step 10: Presentation - Summary screen and cards - implement

- [x] New `src/presentation/screens/summary/SummaryScreen.tsx` replacing the Summary placeholder in `MainTabs.tsx`, with pull-to-refresh and the card order from the Figma frame; `SummaryEmptyState` "No agents near by".
- [x] New components under `src/presentation/components/summary/`: `AgentCard` (initial, name, status chip in words, email, phone, CheckInSlot left empty for U7, Refresh and Edit buttons, FactsGrid with the Hours info icon and red values read out with their label), `AgentMetricsCard` (U2's tiles and period switch with an info icon per tile, "As of" footer and Notes button), `CodesCard`, `LicenseCard` (chevron opens the license detail with date and limit), `RaterCard`, `CompetitorsCard`, `ContactsCard` (rows by slot with email button opening `mailto:` and pencil; the add control is placed at the end of the list when fewer than 5 slots are used, and the limit message at 5), `PhysicalAddressCard` (U4's `MapView` with one pin, mounted when the card scrolls into view; "No map position for this agent" without a position), `DevBuildNotice`.
- [x] Every interactive element gets a `testID`; touch targets at least 44 points; colours from theme tokens for light and dark.

### Step 11: Presentation - Summary screen - write and run its tests

- [x] `__tests__/u6-summary/presentation/summaryScreen.test.tsx`: empty state with no call; both reads start together and each block fails and retries on its own (AC6.1.1, AC6.1.2); refresh keeps old values; server switch empties; red values shown; map message without a position; at most 2 calls on open and none on a period switch.

### Step 12: Presentation - dialogs - implement and test

- [x] New `EditAgentDialog`, `RaterDialog`, `CompetitorsDialog`, `EditContactDialog` (with the Delete confirm "Delete this contact?") under `src/presentation/components/summary/`, filled from the held record, Cancel and tap outside drop changes, Update runs `useAgentEdit` with a spinner while busy.
- [x] `__tests__/u6-summary/presentation/dialogs.test.tsx`: in the test build kind every Update and Delete closes with the development notice, values unchanged, and the fake `update` and fake gateway receive zero calls (AC6.2.3, AC6.4.2, AC6.5.3, AC6.6.3); a release build kind with a real user and a fake `update` records only the changed fields (AC6.2.1, AC6.4.1, AC6.5.1, AC6.5.2, AC6.6.1, AC6.6.2); no change closes with no call (AC6.2.2); the release test-account case reaches the fake gateway zero times; a failed release edit keeps the dialog open with Retry and the typed values; a double tap sends one call; contact edits use the slot, not the row index; the 5-contact limit message.

### Step 13: Presentation - Notes screen - implement and test

- [x] New `src/presentation/screens/summary/NotesScreen.tsx` (full screen with the "Summary" back pill), `PreviousNotesList` (newest first, count in the title, 50 at a time with Show more, interaction icon, reason in the link colour, "MM/DD/YYYY | h:mm AM", elevated flag) and `AddNotesForm` (text, Elevate, Reason and Interaction Type pickers with their defaults, Save). Opened from the Notes button through a Summary stack or modal route added in `src/presentation/navigation/types.ts` and `MainTabs.tsx`.
- [x] `__tests__/u6-summary/presentation/notesScreen.test.tsx`: empty text shows "Please enter a note" and sends nothing (AC6.3.1); test build kind keeps the text, shows the notice and makes no call (AC6.3.3); release build kind with a fake `update` sends the subject "<interaction subject> - <reason code>" and the text (AC6.3.2), clears the text, stores an elevated note when ticked; a retried save whose note already arrived sends nothing; 344 notes draw the first 50 and Show more adds 50.
- [x] Run the unit command.

### Step 14: Environment and build configuration

- [x] No native change, library, permission or pod is added (infrastructure-specification Native setup). `.env.development` and `.env.release` are not touched by this build; the person adds `TEST_ACCOUNT_USERNAME` to them.
- [x] Run `npm run lint`, `npm run format:check`, `npm run typecheck` and `npm run check:credentials` and fix what they report in this Unit's files.

### Step 15: Documentation and traceability

- [x] Inline doc comments on `editVerdict`, `update`, `buildAgentUpdateCall` and `agentProduction` naming the contract and requirement IDs.
- [x] List the contract additions (`update` returns `notAllowed`, `agencyCode`, `slot`, `TEST_ACCOUNT_USERNAME`) in `code-summary.md` for the pull request review, as logical-components Contract Changes says.

### Step 16: Change requested by the person - default agent when none was viewed

The person asked on 2026-12-27 for Summary to show real server data even before an agent is opened, and chose to match the Flutter app: with no last viewed agent, Summary loads the default agent `999999` (Flutter `summary_view_model.dart` `_defaultPlaceID`). This replaces functional-spec S1 step 2 (empty state with no call). The read is the R7 agent record and R8 production reads only; every edit stays blocked in development and test builds.

- [x] `src/config/settings.ts`: add `DEFAULT_SUMMARY_AGENT = '999999'` with a comment naming the Flutter source.
- [x] `src/presentation/hooks/useAgentSummary.ts`: when the route gives no agent and `lastViewed()` returns none (or fails), use `DEFAULT_SUMMARY_AGENT` and save it with `setLastViewed`, as Flutter does; after a server switch, fall back to the default agent on the new server instead of the empty state. The empty state stays for an agent number that cannot be read (the record failure with Retry shows instead).
- [x] Update `__tests__/u6-summary/presentation/summaryScreen.test.tsx`: no last viewed agent loads `999999` (one record read and one production read on the fake services, both read-only); a server switch reloads the default agent; an opened agent still wins over the default. Replace the earlier "empty state with no call" test. Run the unit command.
- [x] Run `npm run lint`, `npm run typecheck` and the full suite `npx jest`.
- [x] Record the change and the replaced S1 step 2 in `code-summary.md`.

### Step 17: Change requested by the person - match the Figma Summary layout

The person asked on 2026-12-27 for the Summary screen to match Figma. References: the Figma frames `5. Summary.png`, `5.1 Summary.png` and `5.2 Summary.png` (portrait, `aidlc/spaces/default/knowledge/documents/figma/light` and `dark`), and the landscape frame the person shared in chat, which puts the cards in three columns. Layout and styling change only; no data rule, call or edit path changes, apart from the hours text below.

- [x] Layout by orientation in `SummaryScreen.tsx`. Portrait (width below height): one column in this order: agent card, Performance Metrics, Codes beside E&O/ License, Rater beside Competitors, Contacts, Physical Address. Landscape: three columns: left Codes, E&O/ License, Physical Address; centre agent card, Performance Metrics; right Rater, Competitors, Contacts. Cards are white rounded panels on the grey page background with even 16-point gaps, and the page scrolls as one.
- [x] `AgentCard`: initial circle, name, status chip and, on one row, the email with its mail icon and the phone with its phone icon. A divider, then a row with the Check In slot on the left (left empty for U7, which places the label and switch) and the round Refresh and the Edit buttons on the right. A divider, then the facts as plain label and value pairs with their icons, with no tinted boxes: Marketing Rep, Hours with its info icon, Last Visit on the first line; Avg.NB/MO and Contract on the second. Red values stay red.
- [x] Hours text in `src/domain/summaryView.ts`: show times the way Flutter `loadStoreHours` and `_formatTime` do, 12-hour with no AM or PM (a 23:00 open time shows as 11:00), cut to one line with "..." on the card; the full list stays behind the info icon.
- [x] `AgentMetricsCard`: tiles in two columns (New Business Apps and Loss Ratio, Written Premium and Inforce Policy Count, Requotes and Penetration). Each tile has the label top left, the info icon top right, the value large at the left and the tile icon bottom right, in the U2 palette. The footer has "As of <year> <month>" on the left and the Notes button with a pencil icon on the right.
- [x] `CodesCard` and `LicenseCard`: icon tile and title on the first row (Codes shows the agent number on the right), a divider, then Group and the agency code, or E&O and the date or "Missing!" in red with the chevron.
- [x] `RaterCard` and `CompetitorsCard`: icon tile, title and the round pencil button on the first row; the rater name below; the competitors as a list with a divider between rows.
- [x] `ContactsCard`: icon tile and title; each contact as "NAME, TITLE" over the email, with the round email and pencil buttons on the right and a divider between rows; the "Add contact" control stays at the end of the list.
- [x] `PhysicalAddressCard`: icon tile and title, then the map filling the card width with the centre button bottom right. The Figma layers button is not built here: U4's map page has no map-type message, so it needs a change to U4's map (recorded in `code-summary.md` as left out).
- [x] Check light and dark: every colour comes from the theme tokens.
- [x] Update the Unit's screen tests for the new layout (both orientations render every card; the hours text uses the 12-hour form) and keep every existing behaviour test green. Run the unit command, the full suite `npx jest`, `npm run lint` and `npm run typecheck`.
- [x] Record the change in `code-summary.md`.

### Step 18: Change requested by the person - show the Check In switch, disabled

The person asked on 2026-12-27 for the Check In option shown in Figma, and chose to show it now as a disabled switch. The working switch (calls, dialogs, location checks, automatic check-out) stays with U7, which replaces this placeholder through the same slot.

- [x] In the agent card's Check In slot, show the "Check In" label and an off switch as in Figma `5. Summary.png`. The switch is disabled: tapping it changes nothing and sends no call. Accessibility label "Check In, not available yet"; testID `check-in-switch`. Colours from the theme tokens for light and dark. U7 can pass its own switch into the slot in place of this one.
- [x] Test: the label and switch render, the switch is disabled and off, and pressing it calls no service. Run the unit command, the full suite `npx jest`, `npm run lint` and `npm run typecheck`.
- [x] Record the change in `code-summary.md`.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "For each layer we write its code first, then write and run that layer's tests.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: The person chose test-after in the interview (Q4). The project has no test history, and its only test has no checks in it.\n- **Ordering**: For each layer we write its code first, then write and run that layer's tests.\n- We keep an 80% line coverage floor (Q5).\n- We use Jest for tests.\n- Automated tests always use mock server responses and never reach the real servers (Q6).\n- Development builds block every call that creates or changes data (Q6)."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:5bbd93167f5b11869b6f6cd27a83cf52d0d245a9b73df122529b28ee4b472308",
  "contract_sha256": "sha256:dcbf85c7928460e117214e4ccbafa219ac5776ed1361dca68b9108a6b92d612b"
}
```
