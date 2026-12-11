# Plan: #475

Files
- `src/shareout.js` (new): `shareOutPlan` (pure), `openShareOut`, `confirmShareOut`, `shareOutHTML`.
- `src/index.html`: `#shareout-modal` + Admin Panel button.
- `src/style.css`: add `#shareout-modal` to the shared modal rule pair.
- `src/main.js`: import + `window.openShareOut`, `window.confirmShareOut`.
- `tests/shareout.test.js`, `tests/shareout-guards.test.js`.
- Root files via `npm run build:pages`.

Test plan: ordering by fewest weekly points, ties, away members skipped, only unassigned due chores, empty cases, one patchPaths call, undo restores, READONLY and non-admin never write, escaping.

Rollback: revert the PR. Assignments already made stay (ordinary `person` values).
