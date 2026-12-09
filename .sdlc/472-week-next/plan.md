# Plan #472
## Files
- src/utils.js (`weekPlan` offset), src/week.js (title, `stepWeek`), src/weekics.js (offset state, `.ics`), src/index.html (nav buttons), src/main.js (`window.stepWeek`), src/style.css (`.week-nav`)
- tests/week-next.test.js (new); root files via `build:pages`
## Steps
1. `weekPlan` offset + projection; 2. UI and `.ics`; 3. tests per criterion; 4. `npm test`, `build:pages`.
## Test plan
Offset 1 across a month end, everyWeeks=2, each frequency, one-offs, offUntil, pause, stepping limits, title, aria-labels, `.ics` content and file name, no writes.
## Rollback
Revert the PR; nothing stored.
