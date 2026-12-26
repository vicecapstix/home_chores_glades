# Plan: claiming a chore that was just deleted (#496)

1. Failing tests first: real-transaction test (committed null gives gone) and claimTask test (gone toast, no throw when the task vanished).
2. `src/firebase.js`: after commit, if the snapshot value is null return `{ ok:false, gone:true }`.
3. `src/tasks.js`: toast for `gone`; set `person` only if `state.tasks[id]` still exists.
4. `npm test`, `npm run build`. Rollback: revert the commit.
