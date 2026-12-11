# Plan — #464

## Files
- `src/members.js` (two small blocks), `tests/member-reward-ideas-464.test.js`, rebuilt root `index.html`.

## Steps
1. Commit failing tests (done first).
2. Add rewardIdeas handling to `renamePaths` and `removeMember`.
3. `npm test`, `npm run build:pages`.

## Test plan
Rename test, remove test, non-admin guard test (new file).

## Rollback
Revert the PR; no data migration involved.
