# Plan — #440
Files: `src/utils.js` (3 helpers), `src/rewards.js` (validate, HTML, form read/write), `src/redemptions.js` (refuse), `src/index.html` (tick boxes), `src/style.css`, `CLAUDE.md` + `README.md` (docs), `tests/reward-days.test.js`, root files rebuilt.
Steps: helpers → validateReward → list tag + disabled → requestReward guard → form → tests → `npm test` → `npm run build:pages`.
Test plan: one test per acceptance criterion plus READONLY and non-admin (see PR table).
Rollback: revert the PR; `days` left on rewards is ignored by older code.
