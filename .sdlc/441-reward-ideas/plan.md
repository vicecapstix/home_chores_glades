# Plan — #441
Files: `src/rewardideas.js` (new), `src/rewards.js` (render hook, `addFromIdea`, delete idea on save), `src/state.js`, `src/main.js` (snapshot + window handlers), `src/index.html` + `src/style.css` (form), `src/datasize.js`, CLAUDE.md + README, `tests/reward-ideas.test.js`, root files rebuilt.
Steps: module → wiring → form → tests → `npm test` → `npm run build:pages`.
Test plan: see PR table (caps, escaping, admin-only dismiss, READONLY, pre-fill + removal on save).
Rollback: revert the PR; leftover `rewardIdeas` rows are ignored by older code.
