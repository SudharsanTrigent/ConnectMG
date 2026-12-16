# Design System Mapping: ConnectMG

Upstream inputs: `stories.md`, `requirements.md`, `team-practices.md`, `mockups.md`. Source: the design pages `core-color.png` (Theme) and `color-code.png` (Color details, 37 color tokens) under `aidlc/spaces/default/knowledge/documents/design/`, and the Figma exports.

## Color Tokens

Eight-digit hex values include alpha. Light and dark values are from the Color details page.

### Surfaces
| Token | Light | Dark |
|-------|-------|------|
| bg/page | #F5F7FB | #080D1C |
| bg/surface | #FFFFFF | #111A30 |
| bg/border | #E3E8F1 | #243252 |
| bg/border-strong | #C7D0E0 | #34466B |

### Brand
| Token | Light | Dark |
|-------|-------|------|
| brand/primary | #33419E | #35439F |
| brand/primary-deep | #1B2559 | #232F7A |
| brand/primary-hi | #3F4EB4 | #3F4EB4 |
| brand/accent | #2F3D9A | #B0BBFF |

### Text
| Token | Light | Dark |
|-------|-------|------|
| text/dark | #0A1030 | #F5F7FF |
| text/primary | #1D2440 | #E3E8F8 |
| text/secondary | #38425F | #C9D2EC |
| text/light | #434D6C | #AAB5D6 |
| text/link | #2F3D9A | #B5C1FF |
| text/on-primary | #FFFFFF | #FFFFFF |
| text/success | #0A5A27 | #6EE79A |
| text/danger | #9A0A1E | #FFA3AE |
| text/warning | #6E4400 | #FFD08A |
| text/on-status | #FFFFFF | #111111 |

### Icons
| Token | Light | Dark |
|-------|-------|------|
| icon/primary | #3A49AE | #A3B0FF |
| icon/dark | #0F1630 | #EAEFFF |
| icon/secondary | #5B6784 | #9DAACB |
| icon/neutral | #8A94AD | #8F9BBF |

### Tints
| Token | Light | Dark |
|-------|-------|------|
| tint/blue | #E6ECFC | #18274A |
| tint/blue-strong | #D5DFF9 | #1F3361 |
| tint/red | #FDE6EA | #3A1C2A |
| tint/amber | #FFF0D2 | #3A2D14 |
| tint/green | #DDF5E6 | #14301F |
| tint/purple | #EBE6FB | #241F4D |
| tint/teal | #D9F2F4 | #14323A |
| tint/neutral | #EDF0F7 | #19233F |
| tint/orange | #FFE8D6 | #3A2616 |

### Status
| Token | Light | Dark |
|-------|-------|------|
| status/danger | #A5112E | #FF7A8A |
| status/success | #0B5F28 | #4ADE80 |
| status/warning | #F5A524 | #FFB547 |

### Overlays
| Token | Light | Dark |
|-------|-------|------|
| overlay/white-18 | #FFFFFF2E | #FFFFFF1F |
| overlay/white-16 | #FFFFFF29 | #FFFFFF29 |
| overlay/scrim | #00000066 | #0000008C |

### Gradient recipes
- Light hero: linear #1B2559 at 0%, #33419E at 55%, #3F4EB4 at 100%. Action buttons: #3F4EB4 to #33419E.
- Dark hero: linear #232F7A at 0%, #35439F at 55%, #3F4EB4 at 100%. Action buttons: #3F4EB4 to #35439F.

### Artwork usage
- Welcome (Login): full-screen gradient backdrop behind the login card; the gradient-only PNG omits roads, connections and people icons.
- Home: a solid page fill behind the dashboard; the light or dark artwork sits inside the hero banner, not behind the whole page.
- Home map: the map PNG is the popover artwork; interactive controls stay separate.

## Tile Color Use (Performance Metrics)

From the light Home and Summary frames: New Business Apps on `tint/blue`, Loss Ratio on `tint/green` with `text/success`, Written Premium on `tint/purple`, Inforce Policy Count on `tint/teal`, Requotes on `tint/amber` with `text/warning`, Penetration on `tint/red` with `text/danger`. [Figma]

## Component Mapping

| Figma component | React Native component (in `src/presentation`) | Notes |
|-----------------|-----------------------------------------------|-------|
| Header with 4 round buttons and back pill | `AppHeader` | Server button shows TX or FL |
| Bottom tab bar (4 tabs) | Tab navigator | Home, Prospects, Call Plan, Summary |
| Hero banner with gradient | `HeroBanner` | Gradient from the recipes above |
| White card with title | `Card` | `bg/surface`, `bg/border` outline |
| Metric tile | `MetricTile` | Tint, value, icon; info icon on Summary |
| Segmented switch (Monthly, YTD, ITD; List, Map) | `SegmentedControl` | |
| Day chip (Mon to Fri) with count badge | `DayChip` | Selected state uses the hero gradient |
| Primary button (gradient) | `PrimaryButton` | Loading and disabled states |
| Secondary button (tint) | `SecondaryButton` | |
| Text field with icon | `TextField` | Show-password eye on password |
| Checkbox, radio, slider | `Checkbox`, `Radio`, `RangeSlider` | Radius 10 to 1000 |
| Agent row (plus, check, minus, drag handle) | `AgentRow` | States: addable, scheduled, removable |
| Status chip | `StatusChip` | Active, Suspended, Cancelled |
| Rank badge A, B, C | `RankBadge` | |
| Data table with sortable columns | `DataTable` | Prospects |
| Bottom sheet | `BottomSheet` | Prospect detail, edit sheets |
| Switch (Check In) | `Switch` | Confirmation dialog on change |
| Map with layers and locate buttons | `MapView` wrapper | Google Maps |
| Empty, loading, error blocks | `EmptyState`, `Skeleton`, `ErrorState` | From the state table in `interaction-spec.md` |

Component names are proposals for Construction. [assumption]

## Theme Implementation Notes

- One theme object per mode holding the tokens above, selected by the Light, Dark or Follow system choice, in `src/presentation` (theme) with token names matching this document. [US1.2]
- No color value is written directly in a screen; screens read tokens. [assumption]
- Typography and spacing scales are not in the design pages I read; they need to be taken from the Figma styles. [assumption]

## Assumptions & Open Questions

- The font family, text sizes and spacing scale are not documented in the design pages. [assumption]
- Dark-mode frames were not read in detail; the dark token column is used as given. [assumption]
