# Security Design: u5-callplan-routes-and-plans (U5)

Inputs: `security-requirements.md`, `performance-requirements.md` and `tech-stack-decisions.md` from NFR Requirements, `functional-spec.md` of this Unit, `contract-summary.md`. Answers: Q3 (A) in `nfr-design-questions.md`. Project rules apply: no passwords or keys in code or AI-DLC documents; no data-changing call reaches a real server beyond check-in, check-out and the automatic check-out. The U1 gateway and write guard, U2's in-memory position rule, and U4's map page security (key format check, bundled page, navigation filter, JSON messages built with text nodes, no console data) are reused unchanged.

## Server Writes Through the Gateway (NFR1.1 to NFR1.5)

- The call plan data source gains one builder, `buildCreateCallPlanCall(weekStart, days)`, which returns a `ServerCall` with path `/callPlan/`, action `createCallPlan`, and the form fields `username` and `call_plan`. It is sent only through `gateway.send`. The write guard classifies it as a write by its action value and, in development and test builds, answers `blockedByGuard` with no mock call (NFR1.1).
- The plan service checks for `failure.kind === 'blockedByGuard'` with action key `createCallPlan` and shows the development notice. No other failure kind selects that path.
- **Single flight** (NFR1.3): the plan service holds one `sending` flag. A second call while it is set returns at once with no gateway call. The flag is cleared in a `finally` step. There is no automatic retry anywhere.
- **Existing-week check** (NFR1.4): in Create mode the service sends one getCallPlan for Monday to Friday before the write; any visit refuses with "Call plan already exists for this week"; a failed read stops the send with its own message.
- **Payload** (NFR1.5): the builder takes only `{ day, savedVisitId?, agentNumber }` per stop and writes `{ id }` or `{ number }` with the `YYYYMMDD` date. The builder's input type has no name, address or position field, so none can reach the form.
- **Reads** (NFR1.2): the week reads use U4's getCallPlan builder unchanged. The classification test covers gateway calls only: each gateway call this Unit builds is classed by the guard (`createCallPlan` as a write, `getCallPlan` as a read). The Google call is not a gateway call; its test checks that the directions source is the only network caller outside the gateway in this Unit and that it sends a GET only.

## Google Directions Source (NFR1.6, NFR1.7, NFR1.9, NFR1.10)

- One module, the directions source in `data`, is the only caller of the Google directions address. It reads the key from config at call time; with no key it returns a `config` failure naming the setting and makes no call (NFR1.6).
- The request address is built inside the module and is never returned, logged or put in a failure. Failures carry a kind and, for a Google error, the status word only (NFR1.7).
- The request holds only coordinates: the origin when used, and the day's stops with a valid position, rounded to 6 decimals. The input type is `LatLng[]`, so names, numbers and addresses cannot be passed (NFR1.9). The tablet's position goes to Google only in this request, only when the origin is used, and nowhere else.
- **Answer checks** (NFR1.10), in three tiers so a partly odd answer keeps what is usable, as `functional-spec.md` W3 step 6 requires:
  - **The route itself**: the HTTP status is 200, the body parses as JSON, `status` is a string, and on `OK`, `routes[0].overview_polyline.points` is a string under 100,000 characters that the decoder accepts. If any of these fails, the day is `failed` with "The route could not be read" and no line. The decoder rejects a malformed line and returns a failure, never partial points.
  - **The order**: `waypoint_order` is used only when it is an array of whole numbers, each within the waypoint count, with no repeats, and its length equals the waypoint count. Otherwise the rep's order is kept and the line is still shown; the day is `optimized` with the rep's order.
  - **The totals**: each leg's distance and duration values must be numbers. Otherwise the totals line is left out and the route and order are still used.
- **Waypoint limit**: a day whose request would carry more than 23 waypoints is refused before any call with "Too many stops for one route" (the Google limit, added by this design, not Flutter behaviour). Counted in stops, that is more than 24 stops with a valid position when the origin is used, and more than 25 without it. This replaces the "more than 25 stops" line in the edge cases of `functional-spec.md`, which counted stops only.

## Map Page Messages (NFR1.11, Q3 A)

- The new message kinds (`routeLine`, `numberedPins`, `tickColour`, `selectPin` and `pinTapped`, described in `performance-design.md`) are added to U4's map bridge and page with their own shape checks. The limits match what the app can send, so a valid day never loses its pins or line:
  - `routeLine`: an array of at most 50,000 points, each a pair of finite numbers within latitude and longitude ranges. An encoded line is capped at 100,000 characters and each point takes at least 2 characters, so a decoded line always fits.
  - `numberedPins`: at most 200 entries (the search cap of 200 agents), each with a whole stop number from 1 to 200, an agent number string under 20 characters, and a status key from a fixed list.
  - `tickColour`: one agent number and a true or false value.
  - `selectPin`: one agent number, or null to clear.
  - `pinTapped` (page to app): one agent number string under 20 characters. The app accepts it only while the page is in route mode and only for an agent number on the selected day; anything else is ignored.
- The page ignores a message that fails its check. It draws stop numbers and colours from the message values only; no text from Google or the server is inserted as markup.
- On Set Region and Search Results the page keeps U4's rule that a pin tap does nothing and sends nothing; `pinTapped` is sent only in route mode.
- The change to U4's page and bridge is reviewed by the other developer in the pull request, as the contract rules require.

## Ticks on the Tablet (NFR1.12 to NFR1.15)

- The tick store is a small module over the storage service. Its keys are `callPlanTicks:<serverCode>:<userKey>:<weekStart>`, where `<userKey>` is the same user hash U4's planning store uses. The value is a JSON array of tick keys (`MM/dd/yyyy` plus the visit id). It holds no name, address or position (NFR1.12).
- A week holds at most 1,000 ticks (5 days of up to 200 visits). A tick beyond that is refused with "Too many ticks for this week" and is not stored; existing ticks are kept.
- **Sign-out** (NFR1.13, Q2 A of NFR Requirements): ticks stay. The sign-out code owned by U1 must keep every key that starts with `callPlanTicks:`. If it clears local storage by listing keys, it skips that prefix; if it clears everything at once, it must be changed to clear by list. This is a tracked dependency of this Unit on U1: the change, a sign-out test that a `callPlanTicks:` key survives while U4's planning keys are removed, and the matching note in `contract-summary.md` are part of this Unit's pull request. This is recorded as the decided exception to FR2.6 and AC2.5.1.
- **Cleanup** (NFR1.14): the tick store removes every `callPlanTicks:` key, for any server and any user, whose `<weekStart>` is before this week's Monday. It reads the week from the key itself, so it needs no session data. It runs the first time the tick store is used in an app session, and each time Work opens. This runs inside U5 and needs no call from U4's Call Plan home or from app start; it is how `functional-spec.md` W5 step 5 ("the first time Work or Call Plan home opens in the new week") is carried out, narrowed to Work, because a finished week's ticks are invisible until Work opens. After each week read, ticks whose visit is no longer in the week are removed.
- **Corrupt value** (NFR1.15): a value that is not an array of strings is removed and the week starts with no ticks.
- **Route results** (NFR1.16): held in the screen's memory only, never passed to the storage service.

## Logging (NFR1.18)

- The directions source, the plan service and the tick store log through U1's logger with fixed text and only these fields: call kind, server code, day, stop count, failure kind and Google status word. A Jest logging spy runs over a route request, a create call and a tick and fails on any agent name, number, visit id, coordinate, line text or key.

## Privacy (NFR6.1, NFR6.2)

- No prospect module is imported by this Unit (NFR6.1).
- The tablet's position is read from Location (`currentPosition`, else `lastFix`) when Optimize Routes or Work opens, held in the screen's memory, and sent only to Google in the directions request when it is within 100 km. It is never written to storage, a log, or the create payload (NFR6.2).

## Fixtures (NFR1.17)

- The directions fixture and the week fixtures use invented agents, coordinates in open water or test ranges, and visit ids such as `TEST-0001`. The credential search script runs before each merge.

## Google Key Restriction (NFR1.8)

- Still open, as U4 recorded. Owner: the project owner, who holds the build-time settings. It is an entry on the release checklist: restrict the key by API to Maps JavaScript, Geocoding and Directions before the first release build.

## Assumptions & Open Questions

- The user hash for tick keys is the one U4's planning store already uses; if U4 names it differently in code, the tick store uses the same function. [assumption]
- Certificate pinning is not required, as in U2 and U4. [assumption]
