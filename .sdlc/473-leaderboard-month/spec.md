# Spec — #473

## Behaviour
- New `monthRecap(history, now, cap)` in `src/utils.js`: per-member points (bonus/deduction rows included) and done-count for the current local calendar month, sorted by points then name; `truncated` when history is at the 500 cap and its oldest entry is after the 1st.
- `leaderboardHTML('month')` renders it with the same row layout as Last week (rank, name, pts, done). Ties share a rank (1, 1, 3). Empty month shows "No chores completed this month yet." A note shows when history may be capped.
- Last week and This month share one row renderer (`recapRowsHTML`); Last week output is unchanged.

## UI states
Admin and member: a 4th tab "This month" in the leaderboard modal. Read-only TV: the TV leaderboard cycle stays as is (This week + Last week); it is NOT extended, to keep the TV panel height. Documented here by decision.

## Data shape
None. Reads `state.history` only.

## Security / RBAC
Display only; no write path. Member names go through `esc()`.

## Cost guardrails
No Firebase reads or writes added; no dependencies.

## Flagged concerns
Month totals come from history (cap 500) so a very busy family may see the capped note; points on member records are not used.
