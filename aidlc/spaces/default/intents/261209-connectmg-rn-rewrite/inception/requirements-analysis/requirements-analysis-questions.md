# Requirements Analysis Questions

## Q1. [Product owner] How should the app remember a signed-in rep?

Why this is asked: the Flutter app saves the typed password in plain text on the device and re-sends it every few minutes to check status. Your rule says passwords must never be stored in code or documents, and the new app must not copy that behavior.

- A. Do not store the password at all. Keep only the signed-in user record in the device's secure storage, and ask for the password again after sign-out or when the server asks for it
- B. Store the username and password in the device's secure keychain or keystore, so the rep signs in once
- C. Do not remember anything: the rep signs in every time the app starts
- D. Not yet defined
- X. Other (please specify)

[Answer]: B. Store the username and password in the device's secure keychain or keystore, so the rep signs in once

## Q2. [Product owner] Which Flutter features outside the five listed screens are needed in the first release?

Why this is asked: the Flutter Summary screen also has check-in and check-out, texting an agent (SMS), drafting an email, and a production drilldown by prefix. None of them is in your list of Summary parts (edit, notes, rater, competitors, edit contact). Check-in, check-out and SMS also send data to the servers.

- A. None of them. The first release has only the parts you listed
- B. Production metrics and the drilldown (read only), but not check-in, check-out, SMS or email
- C. Production metrics, the drilldown, and email drafts, but not check-in, check-out or SMS
- D. Not yet defined
- X. Other (please specify)

[Answer]: X. Other (please specify) - We are performing only check in and check out for now.

## Q3. [Quality engineer] How should features that change data (edit, notes, rater, competitors, contacts, create call plan) be accepted when no data may be sent to the servers?

Why this is asked: those features cannot be tried against the Texas or Florida servers during development. We need a clear rule for when they count as done.

- A. They count as done when tests with mock server responses pass and the request they would send matches the Flutter app's request exactly. They are tried against the real servers only during field testing, which is planned later
- B. They count as done only after one controlled try against a real server (please say which server and how)
- C. Not yet defined
- X. Other (please specify)

[Answer]: X. Other (please specify) - We are changing the data and revert it after few checks. Also, there is notes page/feature in this phase.

## Q4. [Product owner] How should the app use the tablet's location?

Why this is asked: the Flutter app reads GPS every 247 seconds in the background and can send an automatic check-out. A tablet app cannot run that way in the background, and your rule blocks any call that changes data.

- A. Read the location only when needed (set region, nearby agents), and never send an automatic check-out
- B. Refresh the location while the app is open in the foreground, for nearby agents only, and never send an automatic check-out
- C. Not yet defined
- X. Other (please specify)

[Answer]: X. Other (please specify) - Confirm the logics defined in the flutter application. After check in we need to do location API call on every 247 seconds with 4 attempts as a background recurring job. Suppose there is no agents after the 4 attempts and within the mentioned radius (i think 1.2KM) , we can do check out. The same thing we need to acheive in React Native application.

## Q5. [Product owner] How should prospects work?

Why this is asked: in the Flutter app a rep imports a spreadsheet of prospect agencies (`.xlsx` or `.csv`), and the data stays on the device with no server call.

- A. Keep it as is: import `.xlsx` and `.csv` files, keep several files, search, sort and page, all stored on the tablet only
- B. Import `.csv` only, with the same search, sort and paging, stored on the tablet only
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Keep it as is: import `.xlsx` and `.csv` files, keep several files, search, sort and page, all stored on the tablet only

## Q6. [Design] How should the theme choice work?

Why this is asked: the Figma design has a Theme Change screen, and the Flutter app has no dark theme at all.

- A. Light, Dark and Follow system, and the choice is remembered on the tablet
- B. Light and Dark only, and the choice is remembered on the tablet
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Light, Dark and Follow system, and the choice is remembered on the tablet

## Q7. [Developer] Where will the server logins and the Google Maps key come from?

Why this is asked: the Flutter source has these values written into code, and your rule says they must never be stored in code or in AI-DLC documents. The call plan needs the Google key for place search and routes.

- A. Each developer keeps them in a local file that is not committed to git, and release builds get them from the company's secret store at build time
- B. They are supplied at build time by the project owner, and no developer keeps copies
- C. Not yet defined
- X. Other (please specify)

[Answer]: B. They are supplied at build time by the project owner, and no developer keeps copies

## Q8. [Product owner] What should happen when the tablet has no internet or a server call fails?

Why this is asked: the Flutter app often swallows errors silently and has no retry. Reps work in the field, where connections drop.

- A. Show a clear message with a Retry button, keep what is already on screen, and let the rep keep reading the call plan already loaded
- B. Show a clear message with a Retry button only
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Show a clear message with a Retry button, keep what is already on screen, and let the rep keep reading the call plan already loaded

## Q9. [Product owner] Which rule governs testing: "never send data to the servers" or "change data and revert it"?

Why this is asked: in Approval & Handoff you said no data may be sent to the Texas or Florida servers at any cost, and only login and reading calls are allowed. That is now an affirmed project rule. In Q2 and Q3 above you said check-in and check-out are in scope, and that data will be changed and reverted after a few checks. Check-in, check-out and notes all change data on the servers. Also, the Flutter code has no call that undoes a check-in or removes a note, so a change may not be revertible through the app.

- A. The old rule stands. Check-in, check-out and notes are built and tested with mock server responses only, and never sent to the real servers during development
- B. The rule is relaxed for a small, named set of calls. Check-in, check-out and notes may be tried on the real server, with a designated test agent, and the team reverts the data afterwards by another means (please say which calls, which server and which agent)
- C. Not yet defined
- X. Other (please specify)

[Answer]: B. The rule is relaxed for a small, named set of calls. Calls allowed on the real servers: check-in, check-out, and the automatic check-out that follows the 247-second job with 4 attempts. Notes are NOT allowed for this development. Both Texas and Florida. The test agent is not known yet: the agents allocated to those districts load with the test account. The data is reverted through the Web App.

## Q10. [Product owner] How should the app use the tablet's location?

Why this is asked: this repeats Q4, which you answered with "Other" and no words. The Flutter app reads GPS every 247 seconds in the background and can send an automatic check-out. A tablet app cannot run that way, and the rule above blocks any automatic call that changes data.

- A. Read the location only when needed (set region, nearby agents, check-in and check-out), and never send an automatic check-out
- B. Refresh the location while the app is open in the foreground, for nearby agents only, and never send an automatic check-out
- C. Not yet defined
- X. Other (please specify)

[Answer]: X. Other (please specify) - Same as Q4: keep the Flutter logic. After check in, a location API call every 247 seconds as a background recurring job, and a check out after 4 attempts with no agents within the radius (about 1.2 km).

## Consolidated Summary Confirmation

- Sign-in: the username and password are stored in the device's secure keychain or keystore, so the rep signs in once (Q1)
- Extra features: only check-in and check-out are added beyond the five screens' listed parts (Q2)
- Location and automatic check-out: after check-in, a location call every 247 seconds as a background recurring job, and an automatic check-out after 4 attempts with no agents within the radius (about 1.2 km), as in the Flutter app (Q4, Q10)
- Testing rule relaxed: check-in, check-out and the automatic check-out may be tried on the real Texas and Florida servers. Notes and every other data-changing call stay blocked. The agents allocated to the test account's districts load, and the data is reverted through the Web App. The exact test agent is not known yet (Q3, Q9)
- Prospects: import `.xlsx` and `.csv`, keep several files, search, sort and page, stored on the tablet only (Q5)
- Theme: Light, Dark and Follow system, remembered on the tablet (Q6)
- Credentials: server logins and the Google Maps key are supplied at build time by the project owner, and no developer keeps copies (Q7)
- Errors: a clear message with a Retry button, keep what is on screen, and keep the loaded call plan readable (Q8)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
