# Plan #468
1. Failing test `tests/progresscal-note-468.test.js` (committed first, fails on main).
2. `src/progresscal.js`: reuse the `title` already computed; note ends with `offset === 0 ? 'this month' : 'in ' + title`.
3. `npm test`, `npm run build`.
Rollback: revert the one-line change.
