# Plan — #465

## Files
`src/firebase.js` (new helper), `src/tasks.js` (claimTask), `tests/claim-race-465.test.js` (new), four existing tests whose mocks/assertions moved from `patchTask` to `claimTaskPerson` (`tasks`, `granular`, `rbac`, `done-chore-claim`), rebuilt root `index.html`.

## Steps
1. Failing tests committed first. 2. Add helper and use it in `claimTask`. 3. Update the four old claim tests to the new call (same intent). 4. `npm test`, `npm run build:pages`.

## Test plan
Success path, loser by name, loser because done, offline rejection, guards unchanged.

## Rollback
Revert the PR; no data shape change.
