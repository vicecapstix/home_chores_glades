# Plan: #466

Files: `src/chorestreak.js`, `tests/chore-streak-late.test.js`, root deployed files via `npm run build:pages`.

Steps
1. Failing tests first (committed).
2. `choreStreak`: for weekdays map each tick to its scheduled occurrence (`occurrenceKey`).
3. `gapStreak`: on a within-half-period tick, move the anchor to the older tick.
4. `npm test`, `npm run build:pages`.

Test plan: new file covers both acceptance cases plus a skipped-occurrence case; existing `chore-streak*.test.js` must stay green.

Rollback: revert the PR (display only, no data change).
