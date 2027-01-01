# Plan: Share out undo guard (#506)

Files: `src/shareout.js` (undo closure), `tests/shareout-undo-guard.test.js` (new, committed failing first).

Steps
1. Failing test (done): normal undo, deleted + reassigned chores, nothing qualifies.
2. In `confirmShareOut`, keep `{ id, member }` for each write; in undo filter by `state.tasks[id]?.person === member`; throw `Error('the chores have changed')` when none remain.
3. `npm test`, `npm run build`.

Test plan: the three tests above plus the existing shareout tests.

Rollback: revert the PR; undo goes back to blind writes.
