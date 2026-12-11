# Plan #439
Files: `src/rewards.js` (one span in `rewardsHTML`), `tests/reward-points-short.test.js` (new).
Steps: 1) add the span when `opts.me` and `points < cost`; 2) tests (affordable, not affordable, singular, TV/no member, rendered list via `renderRewards` readonly); 3) `npm test`, `build:pages`.
Rollback: revert the PR; display only.
