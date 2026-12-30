# Plan: remove dead writeState (#469)

1. Failing test first: `tests/no-write-state.test.js` (no export, no src mention, CLAUDE.md recommends patchPaths).
2. Delete `writeState` from `src/firebase.js`; drop the tests that only test it; point the offline-cache test at `patchPaths`.
3. Edit the two CLAUDE.md lines.
4. `npm test`, `npm run build`.
5. Rollback: revert the commit (function was unused).
