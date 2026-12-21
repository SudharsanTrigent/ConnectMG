# Frontend Components: u4-callplan-search-and-schedule (U4)

Upstream inputs: `unit-of-work.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`, and the Figma frames 3.0, 3.1, 3.2 and 3.2.2 described in `mockups.md`. Workflows W1 to W8 are in `functional-spec.md`. Every color comes from the theme tokens (C3); no screen writes a color value.

## Component Hierarchy

```
CallPlanTab
  CallPlanHomeScreen                (W1)
    WeekHero: week label, prev and next arrows, DayChips, PlannedProgress, Create, Edit, Work
    StepsCard: 1 Set Region, 2 Search Results, 3 Optimize Routes, 4 Create Call Plan
    UpcomingCallPlansCard: rows or the empty state
  SetRegionScreen                   (W2, W3)
    BackPill "Call Plan"
    PlaceSearchField: clear, search, Reset
    RegionMap: centre pin, layers, locate button
    FiltersCard: status checkboxes, AssignedTo (Me or Any Rep), RadiusSlider, Reset, Show Results
  SearchResultsScreen               (W4, W5, W6)
    BackPill "Set Region"
    ResultsHeader: count, Legend, ViewSwitch (List or Map)
    AgentFilterField "Search by agent name or number"
    AgentList (AgentRow) or AgentMap (AgentPin)
    SchedulerCard: week switcher, DayChips with counts, ScheduledAgentList (drag handle, red minus), Refine Search, Optimize Routes
    DevNotice (development builds only)
HomeScreen (U2)
  GoalsCard (U2) -> GoalsOverlay   (W8, added by U4)
```

## Components

| Component | Props in | State held | Events out |
|-----------|----------|-----------|------------|
| WeekHero | week, weekStatus, isPast | none | onPrevWeek, onNextWeek, onCreate, onEdit, onWork |
| DayChips | days, counts, selectedDay | none | onSelectDay |
| UpcomingCallPlansCard | weeks with a plan | none | onSelectWeek |
| PlaceSearchField | text, isLooking | typed text | onSearch, onClear, onReset |
| RegionMap | centre, centreName | map view | onLocate |
| FiltersCard | RegionFilter | none | onChange, onReset, onShowResults |
| RadiusSlider | value (10 to 1000) | drag value | onChange |
| AgentRow | agent, isScheduled | none | onAdd, onOpenPin |
| AgentMap | agents with coordinates, scheduled numbers | map view | onAdd from a pin |
| SchedulerCard | SchedulerState, mode, weekStatus, canGoPrevious (false on the current week) | none | onPrevWeek, onNextWeek, onSelectDay, onReorder, onRemove, onRefine, onOptimize |
| GoalsOverlay | period, visits | none | onClose, onRetry |

State lives in a CallPlan view model per screen; the scheduler state is shared through C8 so U5 reads the same week.

## Screen States

| Screen | Loading | Empty | Error |
|--------|---------|-------|-------|
| Call Plan home | Skeleton hero and cards | "No call plan created" in Upcoming | Message and Retry; Create and Edit off for unread weeks |
| Set Region | Spinner on Show Results and on the place search | "No place found for this search" | Message and Retry, filters kept |
| Search Results | Skeleton rows | "No agents found" with Refine Search | Message and Retry |
| Edit week read | Skeleton day lists | Week with no visits shows the day chips at 0 | Message and Retry, no day lists |
| Goals overlay | Spinner | "No visits planned for this period" | Message and Retry |

## Interaction Flows

- Create: Call Plan home, Create, Set Region, Show Results, Search Results, add to days, Optimize Routes (hands to U5).
- Edit: Call Plan home, Edit, Search Results with saved visits, Refine Search to Set Region and back, add or remove, Optimize Routes (hands to U5).
- Back pills return one step: Set Region to Call Plan, Search Results to Set Region. The scheduler is kept.

## Form Validation

| Field | Rule | Message |
|-------|------|---------|
| Radius | Whole number 10 to 1000 | "Radius must be between 10 and 1000" |
| Statuses | At least one on | The last one cannot be switched off |
| Place search | Not blank after trimming | Search button stays disabled |
| Search centre | A centre is set (position, last fix or place) | Show Results stays disabled |
| Week in the scheduler card | Current week or later, and read | Previous arrow disabled; day lists hidden until read |
| Add agent | Not already on any day | "<name> is already scheduled on <day>" |

## API Integration Points

| Call | Through | Kind | In development builds |
|------|---------|------|------------------------|
| getCallPlan (R3) | WriteGuard (C2) | read | allowed |
| Location search (R5) | Agents (C5 `search`) | read | allowed |
| Google geocoding (E2) | Google, key from build-time configuration | read | allowed |
| CallPlanLookup `refresh` (C7) | App shell on Home tab focus, U5 after create | read | allowed |
| GoalsCard `onRingPress` (U2 component, optional prop added by U4) | App shell opens GoalsOverlay | none | not applicable |
| updateVisits (W2) | WriteGuard (C2) | write | blocked; removed on the tablet with DevNotice |

## Accessibility

- Every icon button has a label (add agent, remove agent, previous week, next week, locate, reorder).
- Scheduled state is shown by the check icon and the label "Scheduled", not by green alone.
- Reorder has a non-drag option: move up and move down actions on each scheduled row.
