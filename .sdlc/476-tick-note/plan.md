# Plan: #476

Files
- `src/ticknote.js` (new): `cleanNote`, `offerTickNote`, `saveTickNote`, `hideTickNote`, `initTickNote`.
- `src/firebase.js`: `noteHistoryEntry`, `noteCheckPending` (transactions on one entry).
- `src/tasks.js`: offer the bar after a member's own tick / check request; carry `pending.note` into the history entry.
- `src/history.js`, `src/tocheck.js`: show the note (escaped).
- `src/index.html`, `src/style.css`, `src/main.js`: bar markup, `#ticknote-bar` + `.hidden` rule, window handlers.
- `tests/ticknote.test.js`, `tests/ticknote-readonly.test.js`, display tests.
- `CLAUDE.md` module list + data shape. Root files via `npm run build:pages`.

Test plan: length cap, whitespace, who may write, 10-minute window, READONLY, transaction helpers via mocks, history and To check rendering with escaping, note carried on approve.

Rollback: revert the PR. Existing `note` values are ignored by older code.
