# Plan #430
Files: `src/swaps.js` (3 one-line condition changes), `tests/swap-check-pending.test.js` (new).
Steps: 1) failing tests committed; 2) add `t.checkPending` to `swapExpired`, `canOfferSwap`, `offerSwap` guard; 3) `npm test`, `build:pages`.
Test plan: one test per acceptance criterion plus accept-on-expired.
Rollback: revert the PR; no data change.
