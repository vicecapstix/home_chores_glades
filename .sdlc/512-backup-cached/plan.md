# Plan — #512

## Files
- `src/firebase.js`: export `isLive()` returning `_live`.
- `src/backup.js`: after the READONLY/admin guard, `if (!isLive()) { showToast(...); return false; }`.
- `tests/backup-cached.test.js` (new, committed failing first); add `isLive` to the firebase mock in existing backup tests.

## Steps
1. Failing test commit. 2. Implement. 3. `npm test`, `npm run build:pages`. 4. Open PR.

## Test plan
Cached → false, no anchor click, markBackupDone not called, toast; live → true; READONLY/non-admin → false.

## Rollback
Revert the PR; the change is read-only and local.
