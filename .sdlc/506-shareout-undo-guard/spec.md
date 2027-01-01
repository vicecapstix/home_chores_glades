# Spec: Share out undo guard (#506)

## Behaviour
Undo of "Share out" writes `tasks/<id>/person = ''` only for chores that still exist in `state.tasks` and whose `person` is still the member share-out assigned. Others are skipped. If none qualify, undo throws (`undo.js` shows "Restore failed: ...") and nothing is written. If all qualify, one multi-path write, as before.

## UI states
- Admin: undo toast as before; "Restored" on success, "Restore failed: ..." when nothing could be reverted.
- Member / readonly TV: share out is admin-only; no UI change. A ghost card can no longer appear on the TV.

## Data shape
No change to /state. Writes only `tasks/<id>/person` for existing tasks (same as today).

## Security / RBAC
`confirmShareOut` already returns early on READONLY / non-admin; the undo closure is only created after that. No new write paths.

## Cost guardrails
No new reads, services or data. One multi-path update at most.

## Flagged concerns
None. Matches the guard used by swap undo (#393).
