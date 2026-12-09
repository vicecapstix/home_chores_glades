# Spec #462: keep the streak when a pause/away starts on a tick day

## Behaviour
- `computeResumePatch` (src/pause.js) and `computeReturnPatch` (src/away.js) shift `lastStreakDate` forward by the days paused/away so the first tick on return continues the streak.
- Today both skip the shift when `lastStreakDate` is the start day itself (`>= sinceDay` / `< sinceDay`). A tick before the pause is set on the same day is lost.
- Change: skip only when `lastStreakDate > sinceDay` (earned during the pause/away); the start day is shifted.
- The shifted date stays capped at `today`.

## UI states
Admin / member / readonly TV: no UI change. The streak and 🔥 simply survive.

## Data shape
None. Same `members/<name>/lastStreakDate` path already written.

## Security / RBAC
Pure patch computation; callers keep their `READONLY` / `isAdminFn` guards. No new write path.

## Cost guardrails
No new fields, services or reads. No Firebase rules/auth/PIN changes.

## Flagged concerns
A tick made later on the start day (after the pause began) is also shifted. It is capped at today, so it can only make the streak slightly more generous, never future-dated.
