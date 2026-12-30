# Spec — #500

## Behaviour
In select mode, the bulk bar gains a Difficulty select (no change / Easy / Medium / Hard), a Category select (no change / No category / the 7 `CATEGORIES`) and a Set button. Set writes only changed leaves `tasks/<id>/difficulty` and `tasks/<id>/category` for the selected chores in one `patchPaths`, updates local state after success, pushes one undo and leaves select mode. Invalid values are rejected; nothing chosen shows a toast.

## UI states
- Admin: bar visible in select mode with the new controls.
- Member: select mode is not offered; `bulkSetFields` returns false (isAdmin guard).
- Readonly TV: `#bulk-bar` is hidden by the existing `body[data-readonly]` rule; function returns on READONLY.

## Data shape
No new fields. Same `difficulty` / `category` fields as today (`category: ''` = none, as the edit form stores it). Points of already-ticked chores are unaffected (`lastDonePoints`).

## Security / RBAC
`if (READONLY || !isAdminFn()) return false;` in both exported functions. Values whitelisted against `DIFFICULTIES` / `CATEGORIES`. No user text in innerHTML (static option lists).

## Cost guardrails
One small multi-path write per use. No new services, keys or dependencies.

## Flagged concerns
Undo writes the previous values back; a chore deleted meanwhile is skipped.
