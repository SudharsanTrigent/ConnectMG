# Functional Design Questions: u1-app-skeleton

## Q1. [Product owner] How long should the splash screen stay?

Why this is asked: the Flutter app shows the splash for a fixed 2 seconds and then goes to Login or Home. A fixed wait slows every start.

- A. At least 2 seconds, as Flutter does, then go to Login or Home
- B. Only as long as the saved-session check takes, with no fixed wait
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. At least 2 seconds, as Flutter does, then go to Login or Home

## Q2. [Product owner] Which checks should the login form make before sending?

Why this is asked: the Flutter form only requires a username. A password rule with a 6-character minimum exists in the code but the password field does not appear to use it. The server decides whether the password is right.

- A. Username required only, as in Flutter. Any password problem comes back from the server
- B. Username and password both required, with no length rule
- C. Username and password required, with a 6-character minimum for the password
- D. Not yet defined
- X. Other (please specify)

[Answer]: B. Username and password both required, with no length rule

## Q3. [Product owner] What should happen when the saved sign-in is no longer accepted?

Why this is asked: you chose to store the username and password securely so the rep signs in once. The rep may later change the password on the Web App, so the saved one stops working.

- A. On the first server call that fails because of the sign-in, go to Login with a message that the rep must sign in again, and clear the saved password
- B. Check the saved sign-in with a login call at every app start, and go to Login when it fails
- C. Not yet defined
- X. Other (please specify)

[Answer]: B. Check the saved sign-in with a login call at every app start, and go to Login when it fails

## Q4. [Product owner] How should switching between Texas and Florida work?

Why this is asked: the server button in the header opens Switch District. A switch clears the agent caches and reloads the screen, and calls from then on go to the other server.

- A. Ask "Switch to <server>?" first, naming the target server, then switch and reload the current screen
- B. Switch at once with no question
- C. Not yet defined
- X. Other (please specify)

[Answer]: B. Switch at once with no question

## Q5. [Design] What should the other tabs and the header buttons show before their own Units are built?

Why this is asked: this first Unit builds the shell. Home, Prospects, Call Plan and Summary are built later, and the header search has no defined behavior yet. The review of the Units asked for placeholders so the shell can run end to end.

- A. Placeholder screens for the four tabs, each showing its name and "Built in a later step", and the header search button visible but switched off. Both go away as later Units replace them
- B. Hide the tabs and the header search until their Units are built
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Placeholder screens for the four tabs, each showing its name and "Built in a later step", and the header search button visible but switched off

## Q6. [Design] What should the moon button in the header do?

Why this is asked: the Figma shows a moon button in the header and a separate Theme Change screen. They could do the same thing or different things.

- A. The moon button switches at once between Light and Dark. The Theme Change screen, reached from the profile button, offers Light, Dark and Follow system
- B. The moon button opens the Theme Change screen
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. The moon button switches at once between Light and Dark. The Theme Change screen, reached from the profile button, offers Light, Dark and Follow system

## Consolidated Summary Confirmation

- Splash: stays at least 2 seconds, then goes to Login or Home (Q1)
- Login form: username and password both required, with no length rule (Q2)
- Saved sign-in: checked with a login call at every app start, and a failure goes to Login (Q3)
- Server switch: switches at once with no question (Q4)
- Placeholders: the four tabs show their name and "Built in a later step", and the header search is visible but switched off (Q5)
- Moon button: switches at once between Light and Dark; the Theme Change screen, reached from the profile button, offers Light, Dark and Follow system (Q6)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
