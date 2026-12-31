# Spec: #504

## Behaviour
- `computeResumePatch`: for each non-`once` task whose `prevLastDone` is a positive number `< since`, add `tasks/<id>/prevLastDone = min(prev + shift, endMs)` using the same `shiftFor` shift as `lastDone`. Independent of whether `lastDone` itself was shifted.
- `computeReturnPatch`: same, using the away `dur`.
- `mergeExpiredAway`: when an expired away is merged into a resume, `prevLastDone` gets pause + extra away like `lastDone` (otherwise the away patch value would overwrite the pause shift).
- Uncheck code in tasks.js is unchanged: it already restores `prevLastDone`.

## UI states
Admin/member/TV: no UI change; only the due/late status after untick is corrected.

## Data shape
No new fields. An existing field (`prevLastDone`) is now included in the existing resume/return multi-path patches. No removal/rename, no reshape of /state.

## Security / RBAC
Pure functions; the callers keep their READONLY/admin guards. No rules, auth, PIN changes.

## Cost guardrails
No new reads, a few extra path entries in an existing single update. No services, deps.

## Concerns
Adds a field to an existing patch; the review task may treat it as always-JT (c) although nothing is deleted or renamed.
