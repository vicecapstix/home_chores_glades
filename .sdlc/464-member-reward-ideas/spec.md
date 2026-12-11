# Spec — #464

## Behaviour
- `renamePaths(old, new)` adds `rewardIdeas/<id>/member = new` for every idea whose `member === old`.
- `removeMember` adds `rewardIdeas/<id> = null` for the member's ideas and deletes them from local state; all in the existing single `patchPaths` call.

## UI states
Admin: rename/remove as before. Member: their idea cap (5 open) follows the new name. Read-only TV: no change (guards `READONLY || !isAdminFn()` untouched).

## Data shape
No new fields. Existing `state/rewardIdeas/<id>.member` is rewritten or the entry removed.

## Security / RBAC
Admin-only paths unchanged; names inside paths are the same member-name keys already used for claims.

## Cost guardrails
Same single multi-path write; shrinks data. No rules, auth, PIN or dependency changes.

## Flagged concerns
None.
