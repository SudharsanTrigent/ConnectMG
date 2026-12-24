# Contract Summary: ConnectMG

Upstream inputs: `unit-of-work.md`, `unit-of-work-dependency.md`, `components.md`, `requirements.md`. Answers Q1 to Q4 are in `contract-design-questions.md`. The app is one deployable, so the inter-unit contracts are TypeScript interfaces in the `domain` layer, owned by the providing Unit (Q1). The two outside boundaries (the DASH servers and Google) are existing formats the app consumes; they are pinned here from `api-documentation.md` so every Unit builds against the same shapes.

## Rules for Every Contract

- **Failures**: a provider call returns a value or a typed failure and never throws across a Unit boundary (Q2). The shared types are in C0.
- **Server switch**: Session publishes a `serverChanged` signal with the new server code; Agents, Metrics and the screens listen (Q3).
- **Changes**: a change to a contract needs both developers' review in the pull request, and this summary is updated in the same pull request. No version numbers (Q4).
- **Secrets**: no contract carries a password, token or key. Callers pass only a server code; the data layer resolves the server's logins from build-time configuration. This replaces the earlier idea that callers pass the logins (ADR-006).

## Contract Index

| ID | Boundary | Provider (owner) | Consumers | Mechanism |
|----|----------|------------------|-----------|-----------|
| C0 | Shared result and failure types | U1 | all | TypeScript types |
| C1 | Session context and server signal | U1 | U2, U4, U5, U6, U7 | TypeScript interface and signal |
| C2 | Server gateway (Write Guard) | U1 | U1, U2, U4, U5, U6, U7 | TypeScript interface |
| C3 | Theme tokens | U1 | every screen Unit | TypeScript interface |
| C4 | Location | U1 | U2, U4, U7 | TypeScript interface |
| C5 | Agent directory | U1 | U2, U4, U5, U6, U7 | TypeScript interface |
| C6 | Metrics | U2 | U4, U6 | TypeScript interface |
| C7 | Call plan lookup for check-in | U4 | U7 | TypeScript interface |
| C8 | Scheduler state | U4 | U5 | TypeScript interface |
| C9 | Check-in port | U7 | U6 | TypeScript interface |
| C10 | Route planner (internal to the Call Plan screens) | U5 | U5 | TypeScript interface |
| E1 | DASH servers (consumed) | existing back end | U1 and all data users | form POST |
| E2 | Google geocoding and directions (consumed) | Google | U4, U5 | HTTPS GET |

## C0 Shared Result and Failure Types (U1)

```typescript
type Result<T> = { ok: true; value: T } | { ok: false; failure: Failure };

type Failure =
  | { kind: 'network' }                                  // no connection or timeout
  | { kind: 'rejected'; message: string }                // login answered, sign-in is wrong (added by U1)
  | { kind: 'config'; missing: string[] }                // a build-time setting is missing, named never valued (added by U1)
  | { kind: 'server'; status: number; message: string }  // server answered with an error
  | { kind: 'blockedByGuard'; actionKey: string }        // write blocked in a development build
  | { kind: 'notAllowed'; reason: string }               // rule refused it, with a plain reason
  | { kind: 'invalid'; field?: string; message: string };

type ServerCode = 'TX' | 'FL';
```

## C1 Session Context and Server Signal (U1)

```typescript
interface SessionContext {
  serverCode(): ServerCode;                       // TX by default
  currentUser(): { username: string; fullName: string; email: string } | null;
  switchServer(next: ServerCode): Promise<Result<void>>;
  onServerChanged(listener: (next: ServerCode) => void): () => void; // returns unsubscribe
  onSignedOut(listener: () => void): () => void;  // added by U2 NFR Design: published once after a successful sign-out; holders of in-memory data clear it
  epoch(): number;                                // added by U2 Code Generation: rises by one at each signedOut, so a late answer from before a sign-out and sign-in on the same server is dropped
  signOut(): Promise<Result<void>>;
  signIn(username: string, password: string): Promise<Result<void>>;  // added by U1 Functional Design; Session is the only caller that holds the password
  restore(): Promise<SessionPhase>;               // added by U1: the app-start check; SessionPhase is 'starting' | 'configStop' | 'checking' | 'signedOut' | 'signingIn' | 'signedIn' | 'switchingServer'
}
```

- Error behavior: `switchServer` fails with `invalid` for an unknown code. `signOut` clears user data and credentials and keeps prospect files. `signIn` fails with `invalid` (field `username` or `password`) for a missing field, with `rejected`, `network` or `server` from the gateway, and with `notAllowed` when the sign-in cannot be saved on the tablet. `restore` never fails: it ends in `configStop`, `signedOut` or `signedIn`.
- Owner: U1 (Session).

## C2 Server Gateway (U1)

```typescript
type CallKind = 'read' | 'write';

interface ServerCall {
  serverCode: ServerCode;
  path: string;                       // for example '/callPlan/'
  action?: string;                    // the form's action value, for example 'getCallPlan'
  table?: string;                     // the reports table, for example 'mobile_mktg_rep'
  form: Record<string, string>;       // form fields, never credentials
  signal?: AbortSignal;               // added by U2 NFR Design: an aborted call returns the ordinary network failure with no warning log
}

interface ServerGateway {
  send<T>(call: ServerCall, parse: (body: unknown) => T): Promise<Result<T>>;
  classify(call: ServerCall): CallKind;   // by action or table, not by HTTP method
  // added by U1 Functional Design: the one exception to "the form never carries credentials".
  // The password is a separate argument, goes into the form body only inside the gateway, and is never logged, stored or echoed.
  login(serverCode: ServerCode, username: string, password: string): Promise<Result<UserRecord>>;
}
```
- `login` failures: `rejected` (the server says the sign-in is wrong, even on HTTP 200; the message has technical prefixes and the trailing code removed), `network`, `server`, `config`. All other calls keep the rule: no credentials in the form. The Basic Authorization header on every call, login included, uses the build-time server login for the selected server.

- Behavior: in development and test builds, `send` lets reads and the three check-in family calls (`checkIn`, `checkOut`, and the automatic check-out) through to the real server, and answers every other write with a `blockedByGuard` failure (no mock is called). Applies a timeout to every call. Never logs credentials or the Authorization header.
- Error behavior: timeouts and lost connections give `network`; 4xx and 5xx give `server` with the server's message.
- Owner: U1 (WriteGuard). Callers pass only `serverCode`; the base address and logins come from build-time configuration inside the data layer.
- Used by U5 Code Generation (no change of shape): `buildCreateCallPlanCall(serverCode, username, payload)` in `callPlanSource.ts` builds the form `{ action: 'createCallPlan', username, call_plan }` (path `/callPlan/`, `call_plan` is JSON text of `[{ checkin_date: YYYYMMDD number, visits: [{ id } | { number }] }]`). `classify` answers `write` by the action value, so the guard answers `blockedByGuard` with action key `createCallPlan` in development and test builds, with no transport call. The plan service treats exactly that failure as the development notice. U5 also uses the existing `getCallPlan` read for the Create check and the Work view.

## C3 Theme Tokens (U1)

```typescript
type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeTokens {
  bgPage: string; bgSurface: string; bgBorder: string; bgBorderStrong: string;
  brandPrimary: string; brandPrimaryDeep: string; brandPrimaryHi: string; brandAccent: string;
  textDark: string; textPrimary: string; textSecondary: string; textLight: string; textLink: string;
  statusDanger: string; statusSuccess: string; statusWarning: string;
  // the remaining color tokens follow design-system-mapping.md
}

interface ThemeProvider {
  mode(): ThemeMode;
  setMode(mode: ThemeMode): Promise<void>;
  tokens(): ThemeTokens;                 // resolved for light or dark
}
```

- No screen writes a color value directly. Owner: U1 (Theme).

## C4 Location (U1)

```typescript
type PermissionState = 'granted' | 'foregroundOnly' | 'denied' | 'unknown';

interface LocationProvider {
  currentPosition(): Promise<Result<{ latitude: number; longitude: number; updatedAt: string }>>;
  permission(): Promise<PermissionState>;
  requestPermission(background: boolean): Promise<PermissionState>;
  clear(): void;                      // added by U2 NFR Design: drops the held position; called when Session publishes signedOut
  lastFix(): { latitude: number; longitude: number; updatedAt: string } | null;  // added by U2 Code Generation: the last position read, memory only
}
```

- Error behavior: a refused permission returns `notAllowed` with a plain reason, so callers show a message and keep working.
- Owner: U1 (Location), following `unit-of-work.md`. The members marked "added by U2" were written during U2's design work and stay as they are; a change to them is now a change to U1's contract.

## C5 Agent Directory (U1)

```typescript
interface AgentSummary {
  agentNumber: string; name: string; address: string; city: string; state: string; zip: string;
  status: 'A' | 'S' | 'C'; latitude: number | null; longitude: number | null; visitId?: string;
}

interface RecentAgent { agentNumber: string; name: string; city: string; state: string; status: 'A' | 'S' | 'C'; viewedAt: string; }  // added by U2
interface AgentSearchFilter {
  centre: { latitude: number; longitude: number };
  radius: number;                       // 10 to 1000; unit to be confirmed by the API owner
  statuses: Array<'A' | 'S' | 'C'>;     // omitted when all three are chosen
  assignedToMe: boolean;
  maxAgents: number;                    // up to 200
}

interface AgentDirectory {
  nearby(position: { latitude: number; longitude: number }): Promise<Result<AgentSummary[]>>;     // 250 m, up to 8
  withinCheckOutRange(position: { latitude: number; longitude: number }): Promise<Result<AgentSummary[]>>; // about 1.2 km
  search(filter: AgentSearchFilter): Promise<Result<AgentSummary[]>>;
  searchByNameOrNumber(text: string, options?: { signal?: AbortSignal }): Promise<Result<AgentSummary[]>>;  // options added by U2 NFR Design
  record(agentNumber: string, forceRefresh?: boolean): Promise<Result<AgentRecord>>;
  recentlyViewed(): RecentAgent[];                                                              // per server, from memory, newest first
  loadRecent(): Promise<RecentAgent[]>;                                                         // added by U2 Code Generation: reads the selected server's list from storage
  addRecentlyViewed(agent: AgentSummary): Promise<void>;                                        // added by U2 Code Generation
  setLastViewed(agentNumber: string): Promise<void>;                                            // added by U2 Code Generation
  lastViewed(): Promise<string | null>;                                                         // added by U2 Code Generation
  update(agentNumber: string, change: AgentChange): Promise<Result<AgentRecord>>;               // a write; blocked in development
}
```

- `AgentRecord` and `AgentChange` follow the agent record and update fields in `api-documentation.md` (R7, W5 to W10); `AgentChange` sends changed fields only, with premium volume padded to 12 digits.
- Behavior: one in-memory cache per server, cleared on `serverChanged` and refreshed after `update`.
- Error behavior: `update` in a development build returns `blockedByGuard`. A search with a radius outside 10 to 1000 returns `invalid` with the field `radius`.
- Owner: U1 (Agents read side), following `unit-of-work.md`: search, record, cache and the recently viewed members. `update` is built by U6, which owns agent edits. The members marked "added by U2" stay as they are; a change to them is now a change to U1's contract.

## C6 Metrics (U2)

```typescript
type Period = 'monthly' | 'ytd' | 'itd';

interface MetricsProvider {
  repStats(): Promise<Result<RepStats | null>>;               // one call, all three periods (changed by U2); null is the empty answer {"success": []}
  visitCounts(): Promise<{ week: Result<number>; month: Result<number> }>;  // two results, never rejects (changed by U2)
  agentProduction(agentNumber: string, period: Period): Promise<Result<AgentProduction>>;
  goals(): Goal[];                                            // fixed targets from settings, no call (changed by U2)
}
```

- Error behavior: a failed read returns a failure and the caller keeps the previous value. Owner: U2 (Metrics).
- Changed by U2 Functional Design: only Home calls `repStats`, `visitCounts` and `goals`; U6 uses only `agentProduction`, which is unchanged.
- U4 also uses `visitCounts` and the `Goal` type for the Goals visits overlay on Home (`useVisitCounts.ts`, `GoalsCard.tsx`). The Units plan records U4 as depending on U1 only, so U4 relies on this Metrics code as it already stands in the project; U2 keeps `visitCounts` and `Goal` working for U4. See Open Items.

## C7 Call Plan Lookup for Check-in (U4)

```typescript
interface CallPlanLookup {
  todaysVisitId(agentNumber: string): Promise<Result<string | null>>;  // null when the agent is not on today's plan
  refresh(options?: { skipIfRecent?: boolean }): Promise<void>;        // never rejects; keeps the old copy on a failure (added by U4)
  copy(): Promise<CallPlanCopy>;                                       // the copy held now, for the Goals overlay (added by U4)
}
```

- Behavior: reads the cached call plan; `null` means visit type `A`, a visit id means visit type `C`. A copy that is missing, failed, or loaded before today is refreshed once first; a failed refresh returns the failure and never guesses type `A`. `refresh` is called by the app shell when Home gains focus (with `skipIfRecent`, which skips a copy loaded less than 1 minute ago) and by U5 after a create or save. Owner: U4 (CallPlan).
- Changed by U4 Code Generation: `refresh` and `copy` added; the shell wiring is in `MainTabs.tsx`. U2's `GoalsCard` gained the optional prop `onRingPress?: (period: 'week' | 'month') => void`; without it the rings stay display only.
- Note: U7 consumes this, but `unit-of-work-dependency.md` has no edge from u7-checkin to u4-callplan-search-and-schedule. See Open Items.

## C8 Scheduler State (U4)

```typescript
interface Scheduler {
  mode(): 'create' | 'edit';
  week(): { weekStart: string; days: Record<'MON'|'TUE'|'WED'|'THU'|'FRI', ScheduledAgent[]> };  // ScheduledAgent = AgentSummary + savedVisitId?
  add(day: 'MON'|'TUE'|'WED'|'THU'|'FRI', agent: AgentSummary): Result<void>;  // refuses an agent already on another day
  remove(day: 'MON'|'TUE'|'WED'|'THU'|'FRI', agentNumber: string): Promise<Result<void>>;  // async: a saved visit in edit mode sends updateVisits
  reorder(day: 'MON'|'TUE'|'WED'|'THU'|'FRI', from: number, to: number): void;
  persist(): Promise<void>;               // per server, user and week, on the tablet
  clear(weekStart: string): Promise<void>;  // U5 calls it after a plan is created or saved
}
```

- Error behavior: `add` returns `notAllowed` with the day the agent is already on. `remove` of a saved visit returns the failure in a release build (the agent stays); in a development build the write guard answers `blockedByGuard` for `updateVisits` and the agent is removed on the tablet only with a notice. Owner: U4 (CallPlan).
- Changed by U4 Code Generation: `mode`, `clear`, `savedVisitId` and the async `remove` added, as planned in Functional Design. The code also exposes `open`, `applyRead`, `selectDay`, `dismissNotice`, `view` and `subscribe` for the screens; U5 uses only the members listed above.

## C10 Route Planner (U5)

```typescript
interface LatLng { latitude: number; longitude: number }

interface DayRoute {
  orderedStops: ScheduledAgent[];   // the day's agents in route order (agents with no position come last)
  path: LatLng[];                   // the decoded line for the map
  distanceText: string | null;      // for example "42.3 km"; null when Google gave no totals
  durationText: string | null;      // for example "1h 12m"
  origin: LatLng | null;            // the tablet position when it was used as the start
}

interface RoutePlanner {
  routeForDay(stops: ScheduledAgent[], origin: LatLng | null, signal?: AbortSignal): Promise<Result<DayRoute>>;
}
```

- Behavior: agents with no valid position are kept out of the Google request and placed after the routed ones. The origin is used only when it is under 100 km from the centre of the agents. Reordering needs at least 2 waypoints. A wrong-length or repeated `waypoint_order` keeps the rep's order with the line; bad leg totals drop the totals line. More than 23 waypoints is refused before any call.
- Error behavior: `invalid` with field `noRoute` (no valid position, or Google `ZERO_RESULTS`) is a day with no route and no Retry; `config` naming `GOOGLE_MAPS_KEY` when the key is missing (no call is made); `network` for a timeout (20 s), an abort or no connection; `server` for any other Google status (the status word only) or an unreadable answer. The request address and key are never logged or returned.
- Owner: U5 (CallPlan). Used by no other Unit. The Google call itself (E2) is made only by `directionsSource.ts`.
- U5 also adds `PlanService` (`send(mode, weekStart, days, routes)`, one module-level instance, single flight) and `WorkService` (week read, ticks on the tablet) to `CallPlanServices`; both are internal to the Call Plan screens.

## C9 Check-in Port (U7)

```typescript
type CheckInState =
  | { state: 'checkedOut' }
  | { state: 'checkedIn'; agentNumber: string; since: string };

interface CheckInPort {
  state(): CheckInState;
  onStateChange(listener: (s: CheckInState) => void): () => void;
  canCheckIn(agent: AgentSummary): { allowed: boolean; reason?: string };   // 250 m and not already checked in
  checkIn(agent: AgentSummary): Promise<Result<void>>;
  checkOut(): Promise<Result<void>>;
}
```

- Behavior: the 247-second job, the 4-miss rule and the automatic check-out live inside U7. U6 mounts the Check In switch from this port and leaves a mount point on the agent card.
- Error behavior: a failed call leaves `state()` unchanged and returns the failure.
- Owner: U7 (CheckIn).

## E1 DASH Servers (consumed, unchanged)

All calls are form POSTs with a Basic Authorization header; the call kind is decided by the action or table value.

| Kind | Calls (keys from `api-documentation.md`) | In development builds |
|------|------------------------------------------|-----------------------|
| Read | login (R1), re-login status (R2), getCallPlan (R3), visitStats (R4), location search (R5), name search (R6), agentAccess (R7), reports tables mobile_mktg_rep, mobile_mktg_store, mobile_mktg_prefix (R8) | Allowed |
| Write, allowed | checkIn (W3), checkOut (W4), automatic check-out | Allowed on the real server |
| Write, blocked | createCallPlan (W1), updateVisits (W2), agentUpdate for notes (W5), rater (W6), competitors (W7), contacts (W8, W9), agent info and hours (W10), SMS (E3, out of scope) | Blocked and answered from a mock |

- Response shapes are as documented in `api-documentation.md`. Error behavior: 4xx and 5xx give a `server` failure; no retry or token refresh exists on the server.

## E2 Google Services (consumed)

| Call | Used by | Notes |
|------|---------|-------|
| Geocoding (address to latitude, longitude and formatted address) | U4 Set Region | First result is used; no result is a plain message |
| Directions with waypoint optimization (20 s timeout) | U5 Optimize Routes | Needs 2 or more waypoints to reorder; origin dropped when over 100 km from the agents' centre |

The Google key comes from build-time configuration and is never in code or documents.

- Added by U5 Code Generation: the map page of U4 gains a **route mode** (the app sends `setMode` with `route` after `mapReady` and again on every `mapReady`). New app-to-page messages: `routeLine` (at most 50,000 points), `numberedPins` (at most 200 pins, stop numbers 1 to 200), `tickColour` (one agent number and true or false), `selectPin` (one agent number or null). New page-to-app message: `pinTapped` (one agent number under 20 characters), accepted by the app only in route mode and only for an agent on the shown day. Set Region and Search Results never send `setMode`, so a pin tap there still does nothing. Every message is checked by the bridge; the page reads them with `JSON.parse` and draws numbers and colours only.
- Decided exception to AC2.5.1 and FR2.6 (U5 Code Generation, NFR1.13): the tick keys of the Work view, `callPlanTicks:<server>:<userHash>:<weekStart>`, stay on the tablet at sign-out. U1's `clearForSignOut` keeps every key that starts with `callPlanTicks:` (one added entry in `KEPT_PREFIXES` in `localStore.ts`); U4's `callplan.` keys are still removed. The keys hold a hash of the user and visit keys only (no name, address or position). The ticks of finished weeks are deleted when Work opens.

## Open Items

- **U7 needs U4.** C7 shows U7 needs today's plan from U4, but the approved edge block has no `u7-checkin` to `u4-callplan-search-and-schedule` edge. Delivery Planning and Construction should treat the edge as present, or the lookup moves to a Unit that U7 already depends on.
- **U4 uses U2's Metrics.** C6 shows U4 calls `visitCounts` and uses `Goal`, and U2 owns Metrics, but the approved edge block has U4 depending on U1 only. This was accepted as a risk when the Units plan was approved: U2 must keep `visitCounts`, `Goal` and U4's changes to `HomeScreen.tsx` and `GoalsCard.tsx` working, and U4's tests must stay green when U2 lands.
- ADR-006 (callers pass the logins to the guard) is replaced by the rule above: callers pass only the server code. `decisions.md` is not edited here.
- The radius unit, the Goals targets and the header search have no confirmed contract.

## Assumptions & Open Questions

- Type names such as `AgentRecord`, `AgentChange`, `RepStats`, `AgentProduction` and `Goal` are completed in Functional Design. [assumption]
- The interfaces are written in TypeScript as a shared schema; the folder placement follows the existing `src/` layers. [assumption]
