---
name: aidlc-unit-device-check
description: >
  Manual device check for a finished Unit. Run it after a Unit's code-generation
  stage. It lists the screens the Unit built, gives the run commands for an
  Android tablet emulator or iPad simulator, builds a step-by-step test checklist
  from the Unit's user stories, and waits for the person's Pass or Fail.
  Read-only: never edits code, never advances workflow state, never approves a gate.
argument-hint: "<unit slug, e.g. u1-app-skeleton>"
user-invocable: true
classification: read-only
---
# AI-DLC Unit Device Check

## Purpose
After a Unit's code-generation stage, ask the person to try the Unit's screens on a
real device or emulator before the next Unit starts. Examples: Splash and Login (u1),
Home (u2), Prospects (u3).

## Steps
1. Resolve the Unit. Use the argument. With none, use the first Unit in
   `aidlc-state.md` (Unit Progress table) whose code-generation is `[x]` and whose gate is not `[x]`.
2. Read, for that Unit only:
   - `<record>/inception/units-generation/unit-of-work.md` (screens and scope)
   - `<record>/inception/units-generation/unit-of-work-story-map.md` (its stories)
   - the Unit's acceptance criteria in the user stories
   - `<record>/construction/<unit>/code-generation/` (files written)
3. Print:
   - **Screens to open**: each screen the Unit built, with its file under `src/presentation/`.
   - **Run**: `npx react-native run-android` (tablet emulator or device) and
     `npx react-native run-ios --simulator "iPad (10th generation)"`. Use the scripts in
     `package.json` if they differ. Test both light and dark mode.
   - **Data safety**: the app uses mock data. Only check-in and check-out may reach the real
     Texas or Florida servers; revert that data in the Web App. Never test note, contact,
     prospect, SMS or call-plan changes against real servers.
   - **Checklist**: one line per Given/When/Then of the Unit's stories, as `[ ]` items.
4. Ask the person: **1. Pass**, **2. Fail (describe what is wrong)**, **3. Skip for now**.
5. Record the answer with `aidlc engine log decision` if that command is available.
   - Pass: tell the person to continue with `/aidlc`.
   - Fail: tell the person to ask for a revision of the Unit's code-generation; do not edit code here.
   - Skip: say the Unit stays untested.
6. Stop. Do not run `next`, `report` or any stage work.
