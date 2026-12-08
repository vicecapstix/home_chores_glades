# Plan — #473

## Files
`src/utils.js` (monthRecap), `src/ui.js` (shared row renderer, thisMonthHTML, tab routing), `src/index.html` (tab button), `tests/leaderboard-month-473.test.js`, rebuilt root `index.html`.

## Steps
1. Tests first. 2. monthRecap. 3. UI + tab. 4. `npm test`, `npm run build:pages`.

## Test plan
Month boundaries (23:59 / 00:00), bonus/deduction, truncation, ranks with ties, empty month, capped note, escaping, no writes, tab present and TV cycle unchanged.

## Rollback
Revert the PR; nothing stored.
