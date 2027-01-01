<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
- 2026-12-27 Step 17: the one-line hours text joins every open group with three spaces, as Flutter loadStoreHours builds one string, and the card cuts it with an ellipsis; times follow Flutter _formatTime (12-hour, no AM or PM, hour not padded).
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-27 Step 17: the Physical Address map layers button is not built. U4 MapView and its map page have no map-type command, so a working button needs a new bridge message, which is beyond a layout-only change. The address text line is kept above the map (Figma shows none) so the S9 address stays visible.

- 2026-12-25 Step 10: the Physical Address card has the Centre button but no Layers button, because U4's map page has no map type message and no change to it is in the plan. The Hours info and tile info are inline toggles, not pop-ups.
- 2026-12-25 Step 13: the U1 shell test line that expected the Summary placeholder now expects summary-screen, since the placeholder is replaced by this Unit.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
- 2026-12-27: Step 18 draws the Check In switch as a pill with theme tokens instead of React Native Switch, because the native Switch is styled by the platform and does not match the Figma outlined track with a filled knob on the left.
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
