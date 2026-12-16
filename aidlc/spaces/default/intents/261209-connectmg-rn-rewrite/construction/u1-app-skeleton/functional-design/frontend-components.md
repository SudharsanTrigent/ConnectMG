# Frontend Components: u1-app-skeleton (U1)

Upstream inputs: `unit-of-work.md`, `stories.md`, `requirements.md`, `components.md`, `mockups.md`, `interaction-spec.md`, `design-system-mapping.md`, `functional-spec.md`. Answers Q1 to Q6 are in `functional-design-questions.md`. Portrait iPad size (810 by 1236) is the reference frame; landscape is a later priority.

## Component Hierarchy

```
App
  ThemeProvider
    SessionProvider
      Splash
      AuthStack
        LoginScreen
      MainTabs (bottom tab bar: Home, Prospects, Call Plan, Summary)
        AppHeader (search, theme moon, server TX or FL, profile)
        PlaceholderScreen (one per tab, replaced by later Units)
      ModalScreens
        SwitchDistrictScreen
        ThemeChangeScreen
        LogoutConfirm
```

## Components

### AppHeader
- Props: screen title, optional back label.
- State: current server code, current theme mode.
- Shows the DASH wordmark on tab screens or a back pill on child screens, the title, and four round buttons: search (switched off for now), moon, server (TX or FL), profile (the rep's initial).
- Interactions: moon switches Light and Dark at once; server opens Switch District; profile opens a menu with Theme Change and Logout.

### MainTabs
- Four tabs: Home, Prospects, Call Plan, Summary. The selected tab is highlighted with the brand color. Each tab keeps its own state.

### PlaceholderScreen
- Props: tab name. Shows the name and "Built in a later step". Replaced by the real screen when its Unit is built.

### LoginScreen
- Gradient backdrop with the DASH badge and a white card: "Hey, Welcome", "Login", Username with a person icon, Password with a lock icon and a show-password eye, and a full-width Login button.
- State: username, password, show-password, loading, error.
- Validation: both fields required, no length rule. A missing field shows an error naming the field and sends nothing.
- States: empty, typing, loading (spinner in the button), field error, server error message under the card, no-internet message with Retry.
- Accessibility: heading "Login", the first field is the entry point, the eye toggle announces whether the password is shown.

- Notice line: when the app returns here after a rejected saved sign-in or a missing saved password, a notice above the card says "Sign in again". When saving to secure storage fails it shows "Could not save your sign-in on this tablet".

### Splash
- Shows for at least 2 seconds (at most 30 seconds when the server is slow), then routes to Login or Home. A spinner shows under the wordmark.

### ConfigProblemScreen
- Shown when a build-time setting is missing. Names the setting, never its value, and offers no sign-in.

### SwitchDistrictScreen
- Lists TX and FL with the current one marked. Choosing the other switches at once and returns to the previous screen.
- States: busy (spinner on the chosen row while the sign-in is checked on the new server), rejected ("Your sign-in is not valid on that server. Staying on the previous one."), network or server failure (Retry message, switch kept), save failure message.

### ThemeChangeScreen
- Three choices: Light, Dark, Follow system, with the current one marked. Saved at once. A failed save keeps the choice for this session and shows "Could not save your choice".

### LogoutConfirm
- A dialog that says the rep will be signed out and that prospect files, the theme and the server choice stay on the tablet. Buttons: Logout and Cancel. While clearing, the Logout button shows a spinner; a failure shows "Could not sign out. Try again." with Retry and the rep stays signed in.

### State Blocks (used by every later Unit)
- `Skeleton`: loading blocks in the border color on the surface color.
- `EmptyState`: a round tinted icon, a short message and the next action.
- `ErrorState`: a danger icon, a plain message and a Retry button; keeps loaded content visible.
- `PartialState`: shows the parts that loaded, and a banner for the parts that failed with a Retry button that repeats only the failed calls.
- Placeholder tabs after a failed start-up check show the `ErrorState` message with Retry; Retry repeats the saved sign-in check (functional-spec W1 step 8).

### Accessibility
- The switched-off search button has the label "Search, not available yet" and is announced as disabled. The moon, server and profile buttons have labels that name their action ("Switch theme", "Switch district, now TX", "Profile menu").

## Form Validation

| Field | Rule | Message |
|-------|------|---------|
| Username | Required | Names the username field |
| Password | Required, no length rule | Names the password field |

## Server and Session Integration Points

- The Login button calls `Session.signIn(username, password)`; Session calls `gateway.login` (contract C2, see the Contract Changes in functional-spec.md) with the selected server code.
- The server button reads and sets the server through Session (contract C1) and listens to the "server changed" signal to refresh the header label.
- The theme comes from the Theme provider (contract C3); no component writes a color value.

## Assumptions & Open Questions

- The profile menu with Theme Change and Logout is my reading of the Figma header and the Q6 answer; the Figma frames for Switch District, Logout and Theme Change were read by name only. [assumption]
- Component names are proposals for Code Generation. [assumption]
