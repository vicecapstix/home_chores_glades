# Plan #462
## Files
- src/pause.js (one comparison), src/away.js (one comparison)
- tests/streak-start-day.test.js (new)
- root deploy files via `npm run build:pages`
## Steps
1. Commit failing tests (done first).
2. `m.lastStreakDate > sinceDay` skip in pause.js; `<= sinceDay` shift in away.js.
3. `npm test`, `npm run build:pages`.
## Test plan
Pause and away: start-day shifted, cap at today, day-after-start untouched. Existing pause/away suites must stay green.
## Rollback
Revert the PR; no data was reshaped.
