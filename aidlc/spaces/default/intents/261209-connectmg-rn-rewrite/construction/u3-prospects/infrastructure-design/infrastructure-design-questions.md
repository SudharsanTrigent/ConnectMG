# Infrastructure Design Questions: u3-prospects

This Unit adds no server, no setting and no secret. The U1 to U4 choices hold and are not asked again: the build kinds and `.env` files, the `check` and `check:credentials` scripts, no monitoring back end (plain messages on screen, on-device logs of event and failure kind only), speed measurements recorded in the Build and Test results, and the hand check on one Android tablet and one iPad before the checkpoint. What U3 adds is two native libraries and a check that `exceljs` works under Hermes before code is built on it.

## Q1. [Developer] Where should the `exceljs` check run before the Unit is built on it?

Why this is asked: NFR Design left open whether `exceljs` runs fast enough under Hermes (the 1.5 s parse share of the 3 s import target). Code Generation checks this first with a 1,000-row file and stops to ask you if it fails, with SheetJS as the alternative. An emulator or simulator is quicker to set up but can be faster or slower than a real tablet.

- A. On an Android emulator and an iPad simulator, to check that `exceljs` runs and roughly how fast; the real timing on one Android tablet and one iPad happens at the hand check before the checkpoint
- B. On one real Android tablet and one real iPad from the start
- X. Other (please specify)

[Answer]: A. On an Android emulator and an iPad simulator, to check that `exceljs` runs and roughly how fast; the real timing on one Android tablet and one iPad happens at the hand check before the checkpoint

## Consolidated Summary Confirmation

- `exceljs` check: Code Generation first runs the 1,000-row file through `exceljs` on an Android emulator and an iPad simulator, to confirm it runs under Hermes and roughly how fast; if it fails or is clearly over 1.5 s it stops and asks, with SheetJS as the alternative. Real timing on one Android tablet and one iPad happens at the hand check before the checkpoint (Q1)
- Carried from earlier Units: no server, setting or secret added; build kinds and `.env` files unchanged; `check` and `check:credentials` as the local gate; no monitoring back end; speed results recorded in the Build and Test results
- Added by U3: the picker and `react-native-blob-util` with `pod install`, an ESLint no-network override for the Prospects folders, and the no-network test

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
