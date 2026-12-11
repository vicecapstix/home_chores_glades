# Spec: Admin "Share out" (#475)

## Behaviour
- Admin Panel gets a "Share out chores" button. It opens a preview modal listing each due-today "Anyone" chore (no person, not done, `dueStatus === 'overdue'`, not waiting for a check) with the member it would go to.
- Assignment is round-robin over members who are not away, starting with the member with the fewest points this week (`currentWeekPoints`), ties by name. Chores are taken in `order`, then name.
- "Share out" writes `tasks/<id>/person` for every listed chore in ONE multi-path update (`patchPaths`). Only chores still unassigned at confirm time are written.
- An undo toast restores the chores to "Anyone" (`person: ''`) in one multi-path update.
- No eligible chores or no eligible members: the modal says so and the confirm button is hidden.

## UI states
- Admin: button in Admin Panel, preview modal (`#shareout-modal`, `.hidden` pattern, role=dialog).
- Member: never sees the button (Admin Panel is admin-only); sees the new assignment through the normal live render.
- Readonly TV: no button; handlers return early.

## Data shape
No new fields. Only `state/tasks/<id>/person` changes (existing field, '' = Anyone).

## Security / RBAC
`openShareOut` and `confirmShareOut` start with `if (READONLY || !isAdminFn()) return;`. `isAdminFn` is passed in from main.js. Chore and member names go through `esc()`. Task ids come from existing state (alphanumeric) and are only used as path segments after a `^[A-Za-z0-9_-]+$` check.

## Cost guardrails
One small multi-path write per use, no new data, no listeners, no dependency.

## Flagged concerns
None. Rotation chores always have a person so are never touched.
