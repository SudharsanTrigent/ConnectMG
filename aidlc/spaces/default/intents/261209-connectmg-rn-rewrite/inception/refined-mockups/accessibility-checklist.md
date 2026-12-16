# Accessibility Checklist: ConnectMG

Upstream inputs: `stories.md`, `requirements.md`, `team-practices.md`, `mockups.md`, `design-system-mapping.md`. The target level is an assumption: WCAG 2.1 AA, applied to touch use on tablets. [assumption]

Status values: To verify (not yet checked, to be done in Construction), Design rule (a rule for the build).

## Per-Screen Notes

One line per screen, from the screens read in `mockups.md`.

| Screen | Heading and landmarks | Entry point | Notes |
|--------|----------------------|-------------|-------|
| Login | h1 "Login" in the card; main = card | Username field | Password eye toggle needs a label that says whether the password is shown |
| Home | h1 "Home" in the header; main = dashboard cards; nav = bottom tabs | First header button | Metric tiles read as "label, value" |
| Call Plan home | h1 "Call Plan"; main = week hero and step card | Week arrows | Day chips announce the day and whether it is planned |
| Set Region | h1 "Set Region"; main = search and filters | Place field | Map needs a text alternative: the filters and Show Results are the accessible path |
| Search Results | h1 "Search Results"; main = list and call plan | List or Map switch | Add, remove and drag need labels; reorder needs a non-drag option |
| Optimize Routes | h1 "Optimize Routes"; main = map and stop list | Day chips | The stop list is the text version of the map route |
| Prospects | h1 "Prospects"; main = table | Search field | Sort buttons announce direction; rank badge has a text label |
| Summary | h1 "Summary"; main = agent cards | Check In switch | Switch states are announced; disabled reason is readable text |

## Checklist

| ID | Check | Type | Status |
|----|-------|------|--------|
| A1 | Every text and icon pair meets 4.5 to 1 contrast (3 to 1 for large text and icons) in both light and dark themes, using the design tokens | Design rule | To verify |
| A2 | Status is never shown by color alone: Active, Suspended, Canceled and Scheduled also have a text or icon cue; the red Contract NO and "Missing!" also have text | Design rule | To verify |
| A3 | Touch targets are at least 44 by 44 points (iOS) and 48 by 48 dp (Android) | Design rule | To verify |
| A4 | Text scales with the device font size setting up to 200% without clipping or overlap | Design rule | To verify |
| A5 | Every interactive element has an accessible label and role (button, switch, checkbox, radio, slider) | Design rule | To verify |
| A6 | Form errors name the field and the fix and keep what the rep typed | Design rule | To verify |
| A7 | Focus order follows reading order, and focus moves into a sheet or dialog when it opens and back to its trigger when it closes | Design rule | To verify |
| A8 | The map has a text alternative: the agent list with the same information | Design rule | To verify |
| A9 | Drag to reorder agents has a non-drag alternative (move up and move down) | Design rule | To verify |
| A10 | Loading, empty and error states are announced to a screen reader | Design rule | To verify |
| A11 | The Check In switch announces the state and the reason when it is disabled | Design rule | To verify |
| A12 | Both themes follow the same rules; the Follow system mode respects the device setting | Design rule | To verify |
| A13 | An external keyboard can reach every control where the platform allows it | Design rule | To verify |

## Assumptions & Open Questions

- No accessibility level was stated by the person; WCAG 2.1 AA is proposed. [assumption]
- Contrast of each token pair is not yet calculated; A1 is checked in Construction. [assumption]
