# Frontend Components: u6-summary (U6)

Upstream inputs: `unit-of-work.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`, `functional-spec.md`. Answers Q1 to Q8 are in `functional-design-questions.md`. The layout reference is the Figma Summary frames (light and dark) in `aidlc/spaces/default/knowledge/documents/figma` and the frames the person shared on 2026-12-24. Portrait iPad (810 by 1236) is the reference frame. Colours come from the theme tokens (C3).

## Component Hierarchy

```
SummaryScreen (replaces the Summary placeholder in MainTabs)
  SummaryEmptyState ("No agents near by")
  AgentCard
    AgentAvatar, name, StatusChip, email, phone
    CheckInSlot (mount point for U7's Check In switch)
    RefreshButton, EditButton
    FactsGrid: Marketing Rep, Hours (info icon), Last Visit, Avg.NB/MO, Contract
  AgentMetricsCard (U2's PerformanceMetricsCard layout, agent production)
    PeriodSwitch, MetricTile x 6 (info icon), AsOfFooter, NotesButton
  CodesCard (agent number, Group)
  LicenseCard (E&O date, chevron to LicenseDetail)
  RaterCard (pencil)
  CompetitorsCard (pencil)
  ContactsCard
    ContactRow x up to 5 (email button, pencil)
    AddContactControl
  PhysicalAddressCard (U4's MapView, layers and centre buttons)
Dialogs (centred over Summary)
  EditAgentDialog (Email, Phone No, Avg.NB/MO, Hours x 3 groups, Cancel, Update)
  RaterDialog (radio list, Cancel, Update)
  CompetitorsDialog (Select All, tick list, Cancel, Update)
  EditContactDialog (Name, Title, Email, Delete, Update)
NotesScreen (full screen, "Summary" back pill)
  PreviousNotesList (count in the title)
  AddNotesForm (Note, Elevate, Reason, Interaction Type, Save)
Shared
  DevBuildNotice ("Development build: changes are not sent to the server.")
Hooks
  useAgentSummary, useAgentProduction, useAgentEdit (holds the Edit Safety Rule)
```

## Components

### SummaryScreen
- Props: none (a tab screen). Reads the last viewed agent and the selected server.
- State: one state per block (record, production), and which dialog is open.
- Order from the Figma frame: AgentCard, AgentMetricsCard, CodesCard beside LicenseCard, RaterCard beside CompetitorsCard, ContactsCard, PhysicalAddressCard. Pull-to-refresh runs S2.

### AgentCard
- The initial in a brand-coloured circle, the name in capitals, the status chip (red for Cancelled, amber for Suspended, green for Active, with the word in it), the email with a mail icon and the phone with a phone icon.
- Check In: the slot U7 fills with its switch; empty until U7.
- Refresh (round button) and Edit (brand button).
- FactsGrid: two rows of label and value with icons. "Needs to be Updated!", "N/A" and "NO" show in the danger colour and are read out with their label.

### AgentMetricsCard
- The same tiles, palette, icons and period switch as U2's Performance Metrics, plus an info icon on each tile that explains the figure. Footer: "As of <year> <month>" on the left half and the Notes button on the right half.

### CodesCard and LicenseCard
- Codes: a lock icon, "Codes" and the agent number on the title row, then "Group" and the agency code.
- E&O/ License: "E&O" and the date or "Missing!" in the danger colour, with a chevron that opens the license detail.

### RaterCard, CompetitorsCard, ContactsCard
- Each has its icon and title, and a round pencil button that opens its dialog.
- ContactsCard rows: "NAME, TITLE" and the email, with an email button and a pencil. Each row carries its server `slot`, and edit and delete use that slot. The add control shows when fewer than 5 slots are used.
- Previous Notes rows show the interaction icon and reason text parsed from the note subject (functional-spec Note subject parse), and an elevated flag when the note is in the tablet's `elevatedNotes` list.
- Every Update and Save button shows a spinner and ignores taps while its call is in flight.

### PhysicalAddressCard
- U4's MapView with one pin at the agent's position, and the layers and centre buttons. No position: the address and "No map position for this agent".

### EditAgentDialog, RaterDialog, CompetitorsDialog, EditContactDialog
- Centred dialogs with a dimmed Summary behind, as in the Figma frames. Fields start from the record.
- Cancel (where shown) or a tap outside closes and drops changes (Q7). Update runs `useAgentEdit`.
- EditAgentDialog Hours: three rows (Mon-Fri, Sat, Sun) with a tick box, a clock icon, and Open and Close time pickers.
- RaterDialog: one-choice list with the current rater selected and highlighted.
- CompetitorsDialog: Select All above a divider, then ticked rows highlighted.
- EditContactDialog: Delete and Update; Delete asks to confirm.

### NotesScreen
- AppHeader with the "Summary" back pill and the title "Notes".
- PreviousNotesList: rows with an interaction icon, author, reason in the link colour, the text, and "MM/DD/YYYY | h:mm AM".
- AddNotesForm: the note text area ("Enter your notes here..."), Elevate tick box, Reason picker with icons, Interaction Type picker, and Save.

### useAgentEdit (the Edit Safety Rule)
- Takes the change built by a dialog. Checks the build kind first: in a development or test build it calls nothing, closes the dialog and shows DevBuildNotice. In a release build it calls C5 `update`, then a forced `record` read.
- Holds no edit value itself, so the on-screen values only change through a fresh record read.

## Form Validation

| Field | Rule | Message |
|-------|------|---------|
| Note text | Not empty after trimming | "Please enter a note" |
| Email, phone | None, sent as typed (Q3) | None |
| Avg.NB/MO | Digits kept, others dropped | None |
| Contact add | At most 5 slots | "The limit of 5 contacts is reached." |
| Contact delete | Confirm first | "Delete this contact?" |

## Server and Session Integration Points

- Reads: R7 agent access (C5 `record`), R8 `mobile_mktg_store` (C6 `agentProduction`), both through `gateway.send` with the selected server.
- Writes: W5 to W10 through C5 `update`, release build only (Edit Safety Rule).
- `serverChanged` empties Summary; `signedOut` clears it.
- U7 mounts the Check In switch in CheckInSlot through C9.

## Accessibility

- Every card, tile, row and button has a text label; the status chip and the red values are spelled out in words.
- Touch targets are at least 44 points; dialogs trap focus and Cancel or Escape closes them.
- Light and dark use the same layout; only tokens change.

## Assumptions & Open Questions

- The add-contact control's place is decided in Code Generation. [assumption]
- The info icon texts on the tiles and the Hours field are written in Code Generation from the Flutter labels. [assumption]
