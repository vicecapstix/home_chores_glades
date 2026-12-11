# Plan: #467

Files: `src/tv.js` (import `iconPrefix`, use it in `tvNextHTML`), `tests/tv-next-up-icon.test.js` (new), `tests/tv-next-up.test.js` (fixture icon 🐕 -> 🐶, from `CHORE_ICONS`), root files via `npm run build:pages`.

Steps: failing test first and commit; fix; `npm test`; `npm run build:pages`.

Rollback: revert the PR (display only).
