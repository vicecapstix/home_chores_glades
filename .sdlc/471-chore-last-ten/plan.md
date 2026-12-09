# Plan #471
## Files
- src/chorelast.js (new), src/tasks.js (one import + one line in the edit card), src/style.css (4 lines), CLAUDE.md (file list)
- tests/chore-last-times.test.js (new); root files via `build:pages`
## Steps
1. Builder + HTML, wire into editTask, CSS.
2. Tests per acceptance criterion; `npm test`; `build:pages`.
## Test plan
Ordering, cap 10, empty state, taskId match after rename, non-completion rows skipped, esc(), edit view for admin and non-admin, no writes.
## Rollback
Revert the PR; nothing stored.
