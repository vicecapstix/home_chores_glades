# Spec #471: "Last 10 times" in the chore edit view

## Behaviour
- The admin edit view (`editTask`) shows the chore's last 10 completions from `state.history`, newest first: date, who, points.
- Rows are chore completions only (`!e.type`, so bonus/swap rows are skipped), matched by `taskId` so a renamed chore still matches.
- No rows: "Not done yet".
- New pure builder `lastTimes(history, taskId, limit)` and `lastTimesHTML(taskId)` in `src/chorelast.js`.

## UI states
- Admin: block above Save/Cancel/Copy in the edit card; wraps on phone width.
- Member: unaffected (edit view is admin only). Readonly TV: unaffected.

## Data shape
None. Reads the existing capped history (max 500).

## Security / RBAC
Display only, no writes. `editTask` keeps `if (READONLY || !isAdminFn || !isAdminFn()) return;`. All names and the date text go through `esc()`.

## Cost guardrails
No new fields, reads or services; computed from the already-downloaded history. No rules/auth/PIN changes.

## Flagged concerns
History is capped at 500 rows, so an old chore may show fewer than 10 completions.
