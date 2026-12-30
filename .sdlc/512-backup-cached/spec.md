# Spec — #512

## Behaviour
- While the cached copy is showing (`setWritesEnabled(false)`), `downloadBackup()` returns false, creates no file, does not call `markBackupDone`, and toasts "Still connecting: try the backup again in a moment".
- Once live, behaviour is unchanged.

## UI states
- Admin: toast while cached; normal download once live.
- Member / readonly TV: unchanged (button is admin-only; READONLY returns false first).

## Data shape
None. No /state read or write.

## Security / RBAC
Guard order stays `READONLY || !isAdminFn()` first, then the live check. New read-only getter `isLive()` in `src/firebase.js` (no secrets, no PIN data).

## Cost guardrails
No new services, reads or writes. Free tier unaffected.

## Flagged concerns
PR #241 introduces `src/writegate.js` with its own `isLive`. Whichever PR merges second needs a small merge: replace `isLive` here with the writegate one. Behaviour is identical.
