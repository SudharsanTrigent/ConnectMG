<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations

- Step 1: no node_modules in this worktree; linked it by a Windows junction to the sibling checkout with an identical package.json and lock file, nothing installed. Also added three log event names to logger.ts and a listKeys helper to localStore.ts (needed by the tick cleanup and the fixed-text logging rule).
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions

- Step 9 baseline: build:map, check:map and check:credentials all exist. On the unchanged tree check:map reported mapPageHtml.ts out of date only because the Windows checkout holds CRLF line endings (git stores LF); the content is equal after line-end normalisation. check:credentials found no .env files in this worktree, so it cannot pass here. After build:map on the changed page check:map passes.
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
