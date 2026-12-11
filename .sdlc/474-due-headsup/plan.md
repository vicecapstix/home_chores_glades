# Plan — #474

## Files
`src/headsup.js` (new), `src/notifications.js` (select + run), `src/rollover.js` (one call), `src/main.js` (handler), `src/index.html` (button), `CLAUDE.md` (file list line), `tests/due-headsup-474.test.js`, rebuilt root files.

## Steps
1. Tests first (committed). 2. headsup.js. 3. notifications + rollover. 4. Button and handler. 5. `npm test`, `npm run build:pages`.

## Test plan
Default off and validation, button cycle and wiring, 15/30 min windows, once per day, after-due silent, me + Anyone only, quiet hours, pause, away, midnight, READONLY with no Firebase writes, no permission / no member.

## Rollback
Revert the PR; the localStorage keys are harmless if left behind.
