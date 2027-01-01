# Functional Spec: u6-summary (U6)

Upstream inputs: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`. Answers Q1 to Q8 are in `functional-design-questions.md`. The layout reference is the Figma Summary frames (`5. Summary`, `5.1`, `5.2`, `5.3.1 Edit`, `5.3.2 Notes`, `5.3.2.1 Notes`, `5.4 Rater`, `5.5 Competitors`, `5.6 Edit contact`, light and dark) in `aidlc/spaces/default/knowledge/documents/figma`, and the frames the person shared on 2026-12-24. The Flutter code (`summary_view_model.dart`, `notes_view_model.dart`, `rater_competitors_modal_widget.dart`, `contact_edit_modal_widget.dart`) is the source of truth for field rules.

This Unit implements the stories US6.1 to US6.6 from `stories.md`. It is a UI Unit, so this file is self-contained: it specifies the workflows, the data shapes and the state transitions. The screen layout is in `frontend-components.md`.

## Scope and Boundaries

- Builds: the Summary screen (agent card, refresh, Edit, Performance Metrics, Codes, E and O or License, Rater, Competitors, Contacts, Physical Address map), the Notes screen, the Edit, Rater, Competitors and Edit contact dialogs, the C5 `update` method and `AgentChange`, and the C6 `agentProduction` method.
- Uses from U1: the agent record read and per-server cache (C5 `record`), the last viewed agent, Session (C1), the gateway (C2), the theme tokens (C3). Uses from U2: the Performance Metrics tiles and period switch. Uses from U4: the map page (`MapView`).
- Does not build: the Check In switch (U7 places it on the agent card through C9), the production drilldown by prefix (out of scope in `requirements.md`), SMS and email drafts.

## The Edit Safety Rule (Q1, Q8)

This rule comes before every workflow below. The person's words: "dont edit any values in the summary screen and dont call any edit operation API from the screen as the part of development and testing time" and "The edit and other operations should work with the release build."

1. In a development or test build, no Summary screen sends an edit call. The edit calls are W5 notes, W6 rater, W7 competitors, W8 and W9 contacts, and W10 agent info and hours (`contract-summary.md` E1).
2. The check is made in the screen's save step, before `update` is called: in a development or test build the save step calls nothing. The U1 gateway's block of these calls stays as a second safeguard.
3. The Edit button, the pencils, the Notes form and every dialog are shown as in Figma, so the screens can be checked. In a development or test build, Update closes the dialog, leaves every value on screen as it was, and shows the notice "Development build: changes are not sent to the server." The Notes screen keeps its text and shows the same notice.
4. A test checks that a development or test build makes no `update` call from any Summary screen.
5. In a release build every edit works for the real rep as described below.
6. How the release path is tested without a real call: the save step takes the build kind as an input, so a Jest test can run it as a release build against a fake `update` that records the `AgentChange` and returns a mock answer. A second test runs the C5 `update` form builder against a fake gateway that records the form fields (W5 to W10) and sends nothing. No test reaches the network, and no test runs a release build against a real server.
7. The stories' criteria AC6.2.3, AC6.3.3, AC6.4.2, AC6.5.3 and AC6.6.3 say a development build blocks the call and answers from a mock. This design meets them more strictly, as the person asked: the call is not made at all, and the screen shows the development notice in place of a mock answer.

## Edit Robustness (all edit workflows)

- While an Update or a note Save is in flight, its button shows a spinner and does not respond, so one tap sends one call.
- After a note Save fails, the text stays and the rep may save again; a note is never resent on its own. Before that second Save sends, the record is read again with `forceRefresh`; when the newest note already has the same author, subject and text (the first call reached the server before the timeout), the save is treated as done and nothing is sent.
- An edit answer that arrives after a server switch or a sign-out is dropped (U1's server check by server code and sign-in epoch), and nothing on screen changes.

## Data Shapes

Workflows in this file are numbered S1 to S9. The server calls keep the contract's IDs: R7 and R8 are reads, W5 to W10 are the edit writes (`contract-summary.md` E1).

**AgentRecord** (C5, built by U1, in `src/domain/agents.ts`). U6 adds three things to the record and its parser in `src/data/agentsSource.ts`, as contract additions marked "added by U6" in C5, reviewed in the pull request:
- `agencyCode`: from `AGENT_AGENCY_CODE`, shown as Group on the Codes card (Flutter `loadGroupCode`).
- `AgentContact.slot`: the contact's position in the server's `Contacts` list plus one (1 to 5), as Flutter uses (`loadContacts`: `contactId = i + 1`). The slot is set before any entry is skipped, so a gap never shifts a slot. An entry with an empty name, title and email is kept as a free slot and is not shown as a row.
- Nothing else in the record changes, so U2, U4 and U7 are unaffected.

**Note subject parse** (for Previous Notes, from Flutter `loadPreviousNotes`): the server's `NOTES_SUBJECT` is "<interaction subject> - <reason code>".
- Split on the last " - ". The part before it is the interaction subject: TELEPHONE CONTACT is phone, EMAIL CONTACT is email, PERSONAL CONTACT (CSR) is on-site with the CSR, PERSONAL CONTACT (AGT) is on-site with the owner; each has its own icon, and any other subject has the general note icon.
- The part after it is the reason code, shown as its reason text from the table in S5 (A to J). An unknown code is shown as it is.
- A subject with no " - " is shown whole as the reason, with the general note icon.
- The date and time come from `NOTES_DATE`, shown as "MM/DD/YYYY | h:mm AM"; the author from `NOTES_CREATE_USER`.

**SummaryView** (derived from the record for the screen, no call):
- Agent card: initial, name, status chip (Active, Suspended, Cancelled), email, phone shown as `AAA-NNN-NNNN`, Marketing Rep (the rep's username in capitals), Hours (first group, for example "Mon-Fri: 11:00-12:00", with the full list on tap of the info icon), Last Visit (`MM/DD/YYYY`, or "N/A" in red), Avg.NB/MO (premium volume with thousands commas, or "Needs to be Updated!" in red when 0 or missing), Contract ("Yes" when the underwriting grade is `001`, otherwise "NO" in red).
- Codes: the agent number as the card value, and Group (the agency code).
- E and O or License: the E and O date (`MM/DD/YYYY`, or "Missing!" in red when the date is missing or `999999`), with a chevron that opens the license detail (the E and O limit as "Limits: $NM").
- Rater: the comparative rater name, or "None".
- Competitors: the assigned competitors' company names, in server order.
- Contacts: up to 5 slots, each "NAME, TITLE" and the email.
- Physical Address: the latitude and longitude, and the address for the map.

**AgentChange** (C5 `update`, completed here): `{ email?, phoneArea?, phoneNumber1?, phoneNumber2?, premiumVolume?, hours?, comparativeRater?, competitors?, contactSlot?, note? }`. Only the fields the rep changed are present.
- `premiumVolume`: digits only, left-padded with zeros to 12 characters (`agent_prem_volume`). An empty value sends 12 zeros.
- `phone*`: the typed phone split on `-` into area code and two parts (`agent_ph_area`, `agent_ph_nbr1`, `agent_ph_nbr2`). When any part changed, all three are sent. No format check (Q3).
- `email`: sent as typed, trimmed (`agent_email_addr`). No format check (Q3).
- `hours`: for each changed group, the open and close times of its days as `HHMM x 10000` (for example 9:30 AM is `9300000`, an empty time is `0`); a Mon-Fri change sends `mon`, `tues`, `wed`, `thur` and `fri` (Q2).
- `comparativeRater`: the chosen option text (`agent_comparative_rater`).
- `competitors`: the chosen ids joined with commas, or `0` when none is chosen.
- `contactSlot`: `{ slot 1 to 5, name, title, email }`, sent as `agent_contact_name<n>`, `agent_contact_title<n>`, `agent_contact_email<n>` with `n` the slot (W8); a delete sends the three fields empty (W9).
- `note`: `{ author: the signed-in username, subject: "<interaction subject> - <reason code>", lines: the text }`, sent as `new_contact` = JSON `{"NOTES_AUTHOR", "NOTES_SUBJECT", "NOTES_LINES"}` (W5).
- Every write is `action=agentUpdate` with `agent_number`; the rater is `agent_comparative_rater` (W6), the competitors `competitors` (W7), agent info and hours the W10 fields named above and `agent_<mon|tues|wed|thur|fri|sat|sun>_<open|close>_time`.

**AgentProduction** (C6 `agentProduction`, completed here): the reports call with `Table=mobile_mktg_store`, `Office` = the agent number, `RptDate` = the previous month, mapped to the same six tiles and three periods as U2's `RepStats`, with the same number format and tone rules.

## Workflow S1: Open Summary

1. Summary opens on the Summary tab, after a tap on an agent in Home, the header search or the call plan (the last viewed agent, U1). [AC6.1.1]
2. With no last viewed agent (first use, or after a server switch cleared it) the screen shows the empty state "No agents near by" and makes no call (Q5).
3. Otherwise it calls `record(agentNumber)` (C5, cached per server) and `agentProduction(agentNumber, period)` at the same time. Each block loads, fails and retries on its own.
4. While the record loads, the cards show their loading state. A loaded record fills every card from `SummaryView`. [AC6.1.1]
5. A failed record read shows the failure message with Retry (U1's building blocks), and nothing else is shown for the agent. [AC6.1.2]
6. When the record loads, the agent is added to the recently viewed list (`addRecentlyViewed`, U2).
7. An answer for a server that is no longer selected is dropped (U1's server check).

## Workflow S2: Refresh

1. The refresh button calls `record(agentNumber, true)` and the production read again.
2. The old values stay on screen until the new ones arrive. A failure shows the message with Retry and keeps the old values.

## Workflow S3: Performance Metrics

1. The six tiles (New Business Apps, Loss Ratio, Written Premium, Inforce Policy Count, Requotes, Penetration) with the Monthly, YTD and ITD switch, the same as Home (Q6). Switching sends no call.
2. An empty production answer shows the tiles' empty state. A failure shows its own Retry.
3. The footer shows "As of <year> <month>" and the Notes button, which opens the Notes screen (S5). There is no drilldown.

## Workflow S4: Edit Agent Info and Hours

1. Edit opens the Edit dialog with Email, Phone No, Avg.NB/MO and Hours filled from the record.
2. Hours has three groups, Mon-Fri, Sat and Sun, each with a tick box and Open and Close time pickers. An unticked group sends empty times for its days (Q2).
3. Cancel, or closing the dialog, drops every change; nothing is saved until Update (Q7).
4. Update compares each field with the record and builds an `AgentChange` with the changed fields only. With nothing changed, the dialog closes and no call is made. [AC6.2.1] [AC6.2.2]
5. Development or test build: the Edit Safety Rule applies; nothing is sent. [AC6.2.3]
6. Release build: `update` sends the change (W10). On success the dialog closes and the record is read again with `forceRefresh`. On a failure the dialog stays open with the message and Retry, and the typed values are kept.

## Workflow S5: Notes

1. The Notes screen opens full screen with a "Summary" back pill (Q4).
2. Previous Notes lists the record's notes newest first, with the count in the title. Each row shows the author, the reason as text, the note text, the date and time, and an icon for the interaction type.
3. Add Notes has the note text, an Elevate tick box, Reason (New Appointment/Train A, New Appointment/Follow-up B, Low Volume C, Underwriting Request E, Claims Request F, Loss Ratio G, Agent Request H, Marketing Call I, Other J; default Marketing Call) and Interaction Type (phone, email, on-site with the CSR, on-site with the owner; default phone, sent as TELEPHONE CONTACT, EMAIL CONTACT, PERSONAL CONTACT (CSR), PERSONAL CONTACT (AGT)).
4. Save with empty text shows "Please enter a note" and sends nothing. [AC6.3.1]
5. Development or test build: the Edit Safety Rule applies; nothing is sent, the text is kept. [AC6.3.3]
6. Release build: `update` sends the note (W5) with the subject "<interaction subject> - <reason code>" and the text. [AC6.3.2] On success the text clears and the record is read again. When Elevate was ticked, the note is kept as elevated on the tablet, as Flutter does: an entry "<agent number>|<note text>" in the local list `elevatedNotes`, and Previous Notes shows an elevated flag on the matching row. Sign-out keeps this list, as it is not user data.

## Workflow S6: Rater

1. The Rater pencil opens the Rater dialog: one choice from ITC, AmWINS Rater, Quick Quote, FSC, Quomation, Accu-Auto, CCI, EZLYNX, PL Rater, Other and None, with the current one selected. [AC6.4.1]
2. Cancel drops the choice. Update with an unchanged choice closes with no call.
3. Development or test build: the Edit Safety Rule applies. [AC6.4.2]
4. Release build: `update` sends the rater (W6), then the record is read again.

## Workflow S7: Competitors

1. The Competitors pencil opens the Competitors dialog: every competitor from the record with its tick, and Select All.
2. Update sends the ticked ids joined with commas, or `0` when none is ticked. [AC6.5.1] [AC6.5.2]
3. Development or test build: the Edit Safety Rule applies. [AC6.5.3]
4. Release build: `update` sends the competitors (W7), then the record is read again.

## Workflow S8: Contacts

1. Each contact row has an email button, which opens the email app at that address, and a pencil, which opens the Edit contact dialog (Name, Title, Email, with Delete and Update).
2. Each row is edited and deleted by its `slot` from the record, never by its place on screen. An add control is shown when fewer than 5 slots are used; it opens the same dialog for the lowest free slot (an empty entry, or the next slot number after the last one the server sent). With 5 slots used it says "The limit of 5 contacts is reached." [AC6.6.1]
3. Delete asks "Delete this contact?"; on confirm it sends three empty values for the slot (W9). [AC6.6.2]
4. Update sends the slot's name, title and email (W8).
5. Development or test build: the Edit Safety Rule applies to both Update and Delete. [AC6.6.3]
6. Release build: on success the record is read again.

## Workflow S9: Physical Address

1. The card shows the agent's position as a pin on the map page from U4 (`MapView`), with the layers and centre buttons from Figma.
2. An agent with no valid position shows the address and the message "No map position for this agent" in place of the map.

## State Machine: Summary Screen

| From | Event | To |
|------|-------|----|
| empty | an agent is picked | loading |
| loading | record read succeeds | loaded |
| loading | record read fails | error (Retry) |
| loaded, error | refresh or Retry | loading (old values kept) |
| any | server switch | empty (last viewed agent cleared) |
| loaded | Edit, a pencil or Notes | editing (dialog or Notes screen open) |
| editing | Cancel or close | loaded (nothing changed) |
| editing | Update in a development or test build | loaded (values unchanged, notice shown) |
| editing | Update in a release build, success | loading (forced refresh) |
| editing | Update in a release build, failure | editing (message and Retry) |

## Rules Summary

- No edit call from any Summary screen in a development or test build; the screen checks before calling, and the gateway blocks as a second safeguard.
- Release builds send only the changed fields; premium volume is padded to 12 digits; competitors send `0` when none is picked; a deleted contact sends empty values.
- Email and phone are sent as typed (Q3).
- Nothing is saved until Update; Cancel drops changes (Q7).
- A server switch empties Summary.

## Assumptions & Open Questions

- The add control for a new contact is not in the Figma frames; its place on the Contacts card is decided in Code Generation. [assumption]
- The license detail opened by the E and O chevron shows the E and O date and limit only; Flutter also reads a 1099 type that the Figma does not show. [assumption]
- The interaction type list is Flutter's; the Figma Notes frame shows the control but not its options. [assumption]
- The Elevate flag is kept on the tablet only, as in Flutter, and is not sent to the server. [assumption]
- The server sends all five contact entries, empty ones included, as Flutter's "(Empty)" rows suggest; when it sends fewer, the next slot number is used for an add. [assumption]
