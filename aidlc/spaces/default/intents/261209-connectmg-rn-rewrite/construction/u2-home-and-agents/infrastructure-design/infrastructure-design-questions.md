# Infrastructure Design Questions: u2-home-and-agents
This Unit adds no server, build kind or settings file. U1 already set the build kinds, the `.env` files and the local checks, and those hold here. What U2 adds to the installed app is the location setup on each platform, one new library, the measurement of its speed targets, and a few checks. The team has no build or release automation for now (team practices).
## Q1. [Developer] How should the native location setup be recorded and checked?
Why this is asked: the location library needs changes outside the TypeScript code: the Android manifest permissions, the `Info.plist` text, `pod install` for iOS, and a check that the Android fallback works without Google Play services. The iOS part can only be done on a Mac. R-01 of the NFR Requirements review asked for a real check on both platforms.
- A. Code Generation lists the native setup steps in a short checklist in the code summary. Before the Unit's checkpoint approval, a developer runs the app once on an Android tablet and once on an iPad, confirms a position is read and the permission message shows, and notes the result in the code summary
- B. Same as A, with the checklist also kept as a setup file in the repository for new developers
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Code Generation lists the native setup steps in a short checklist in the code summary. Before the Unit's checkpoint approval, a developer runs the app once on an Android tablet and once on an iPad, confirms a position is read and the permission message shows, and notes the result in the code summary
## Q2. [Developer] Where should the speed measurements be recorded?
Why this is asked: the NFR targets (5 seconds for each Home block, 400 ms search wait, 1 second taps) are checked by hand with a stopwatch on one Android tablet and one iPad. R-04 of the NFR Requirements review asked for a named place to keep the devices and results.
- A. In the Build and Test results for this Unit, with the device names, the OS versions, the build kind and the numbers
- B. In a measurements file in the repository, one section per Unit, so later Units add to the same file
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. In the Build and Test results for this Unit, with the device names, the OS versions, the build kind and the numbers
## Q3. [Developer] How should the local checks before a merge be run?
Why this is asked: U1 set lint, format check, type check and Jest with coverage as separate scripts, and the credential search is now a script of its own (`scripts/credential-search.js`). Two developers should run the same set before each pull request.
- A. Add two npm scripts: `check` (lint, format check, type check, Jest with coverage) and `check:credentials` (the credential search). The pull request description notes both results and the reviewer confirms. No pipeline file is created now
- B. Leave the scripts as separate commands and list them in the pull request description
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Add two npm scripts: `check` (lint, format check, type check, Jest with coverage) and `check:credentials` (the credential search). The pull request description notes both results and the reviewer confirms. No pipeline file is created now
## Q4. [Operations] Should this Unit add any monitoring on the tablet?
Why this is asked: the location, the search and the Home loads can fail on a rep's tablet. U1 keeps warnings and errors on the device only and has no crash or analytics service.
- A. No new monitoring. Failures show plain messages with Retry, and the logger keeps call kind and server code only, on the device. Revisit when field testing is planned
- B. Also keep a small count of failed Home loads and failed position reads on the device, readable during field testing
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. No new monitoring. Failures show plain messages with Retry, and the logger keeps call kind and server code only, on the device. Revisit when field testing is planned
## Consolidated Summary Confirmation
- Native location setup: a checklist in the code summary, and a hand check on one Android tablet and one iPad before the Unit's checkpoint approval, with the result noted in the code summary (Q1)
- Speed measurements: recorded in the Build and Test results for this Unit, with device names, OS versions, build kind and numbers (Q2)
- Local checks: two npm scripts, `check` (lint, format check, type check, Jest with coverage) and `check:credentials`; the pull request notes both results; no pipeline file now (Q3)
- Monitoring: none new; plain messages with Retry, and on-device logs of call kind and server code only (Q4)
Does this all look correct before I generate the artifact?
- Looks correct
- Request changes

[Answer]: Looks correct
