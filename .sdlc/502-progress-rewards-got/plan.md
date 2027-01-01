# Plan: Rewards you got (#502)

Files: `src/progress.js` (new `rewardsGotHTML`, used by `openProgress`), `tests/progress-rewards.test.js` (new), `CLAUDE.md` (progress.js line).
Steps: 1) add pure `rewardsGotHTML(redemptions, rewards, member, now)`; 2) append it in `openProgress`; 3) tests per criterion; 4) `npm test`, `npm run build`.
Rollback: revert the PR; no data changes.
