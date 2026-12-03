# Plan — #432
Files: `src/rewards.js` (one line), `tests/rewards-pending-no-member.test.js` (new), root deploy files (rebuilt).
Steps: 1) failing test committed, 2) `const mine = me ? pendingFor(me) : [];`, 3) `npm test`, `npm run build:pages`.
Test plan: no-member '' and null hide the block while admin list stays; member sees only own.
Rollback: revert the PR (one-line change, no data impact).
