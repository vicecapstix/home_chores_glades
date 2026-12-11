# Plan #463
## Files
- src/utils.js: `_pausedSince`, `setPauseUntil(until, since)`, `pauseBridges()`, `nextStreak`, `currentStreak`
- src/state.js: pass `state.pause.since`
- tests/streak-in-pause.test.js (new); root files via `build:pages`
## Steps
1. Failing tests committed first.
2. Implement; run full suite and build:pages.
## Test plan
nextStreak bridge/no-bridge/unknown start; currentStreak during and after pause; tick then untick through toggleTask.
## Rollback
Revert the PR; no data reshaped.
