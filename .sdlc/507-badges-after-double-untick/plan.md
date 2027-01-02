# Plan #507
1. Failing test `tests/uncheck-badges-double-507.test.js` (both untick orders + streak badge stays). Committed first.
2. `src/tasks.js` `revokeBadges`: `ids = have.filter(id => failsNow(id) && (awarded.includes(id) || isCountBadge(id)))`, where a count badge is one that passes on `{completedCount: huge}` only.
3. `npm test`, `npm run build`.
Rollback: revert the commit (one function).
