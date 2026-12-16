<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
- 2026-12-10: Build setting names chosen as TX_BASE_URL, TX_API_LOGIN, TX_API_SECRET, FL_BASE_URL, FL_API_LOGIN, FL_API_SECRET, GOOGLE_MAPS_KEY, and all seven are required in every build kind. Storage failures use the notAllowed failure kind with a plain reason. Call keys in the allow-list: login, reloginStatus, getCallPlan, visitStats, locationSearch, nameSearch, agentAccess, the three report tables, checkIn, checkOut, autoCheckOut.
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-10: No gradient library is in the plan, so the Login backdrop is the solid brand/primary-deep token instead of the Figma gradient. Header and field icons are text glyphs. iOS react-native-config build-kind wiring and pod install were not done (need macOS); only Android reads .env.development (debug) and .env.release. format:check uses --end-of-line auto because the working tree files are CRLF. Also added rejected, blocked and config kinds to C0 in contract-summary.md.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
