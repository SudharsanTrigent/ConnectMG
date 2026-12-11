# NFR Design Questions: u1-app-skeleton

This Unit is the app shell, sign-in, theme and server gateway. It has no stored data growth, so scalability, reliability and observability designs are not produced (the stage produces performance, security and logical component files for a UI Unit). The questions below settle points the NFR Requirements review raised.

## Q1. [Architect] How should the app make sure calls to the servers are encrypted?

Why this is asked: the rep's password goes in a form body and the server login goes in a Basic Authorization header on every call. The known server addresses all start with https, but nothing yet stops a build setting from pointing at an http address.

- A. The configuration check at start refuses any server base address that does not start with `https://` (the app stops on the Configuration Problem screen, naming the setting). Cleartext traffic stays switched off on Android and iPadOS. A Jest test covers an http address
- B. No extra rule; trust the build settings
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q2. [Product owner] How should we treat server logins and the map key being inside the installed app?

Why this is asked: values read at build time with `react-native-config` are compiled into the installed app, so someone with the tablet and tools could extract them. The Flutter app has the same exposure.

- A. Accept the risk and record it. The project owner is the named owner of the risk, and the build settings hold only the logins the project owner agrees may ship in the app (the app's own server logins and the map key, restricted by app and platform where Google allows it)
- B. Do not accept it; plan a different way for a later Unit (for example, a login that the server issues per rep)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Architect] How should the sign-in and the saved user record be kept on the tablet?

Why this is asked: the username and password go in the device keychain. The saved user record (full name, email, security tags) goes in AsyncStorage, which is not encrypted. The keychain can be set to release its data only while the device is unlocked.

- A. Keychain items readable only while the device is unlocked and never moved to another device (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`). The user record stays in AsyncStorage and is accepted as non-secret. This Unit has no authorization model of its own beyond the security tags the server returns
- B. Same as A, but the user record also goes in the keychain
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q4. [Developer] Where should the 4-second start time be measured?

Why this is asked: the start time is checked in a release build, where the write guard allows all calls. Measuring against a real server would send real calls, which the project rules limit.

- A. Against a local mock server that answers in 2 seconds, with no call to a real server. A slower answer between 2 and 30 seconds has no target and is recorded as an open question
- B. Against the real server with the test account, sending only the login read and no other call
- C. Not yet defined
- X. Other (please specify)

[Answer]: C

## Q5. [Developer] How should this Unit log what happens?

Why this is asked: the requirements say no password, header or server login may appear in logs. A single logging module makes that easy to check and test.

- A. One small logger module used by all code. It records event names, failure kinds and server codes only, never a form body or header. In release builds it keeps warnings and errors only. A Jest test checks that nothing sensitive appears in its output
- B. Plain `console` calls with care, no module
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q6. [Product owner] The requirement that a failed check-in or check-out never leaves a wrong checked-in state: when is it designed?

Why this is asked: that half of the reliability requirement (NFR2) is about check-in, which this Unit does not build. The check-in Unit (U7) is where it can be designed and tested.

- A. Deferred to U7 (the check-in Unit), noted in this Unit's NFR design so it is not lost. This Unit supplies only the failure display and timeout behavior
- B. Design it here as a shared rule for U7 to follow
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q7. [Developer] Follow-up to Q4: how should the start time be measured, given no setup is defined yet?

Why this is asked: Q4 was answered "Not yet defined", but the 4-second start target (NFR7.1) needs some way to be measured. The design can name the way now, or state that the way is chosen when the first release build exists.

- A. Use a local mock server answering in 2 seconds, so no real call is sent. The setup is built when the first release build exists
- B. Leave the measurement setup open: the design says the target is checked by the two developers on one tablet of each kind, with no call to a real server beyond the login read, and records the exact setup as an open question
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
