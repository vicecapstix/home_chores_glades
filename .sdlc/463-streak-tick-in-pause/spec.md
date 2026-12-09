# Spec #463: a tick during a house pause keeps the streak

## Behaviour
- `nextStreak(m, nowTs, paused, pauseSince)`: when paused, the pause start is known, the tick is on/after the pause start day, and `lastStreakDate >= the day before the pause start`, the paused days are bridged: `streak = old + 1` (no freeze spent). Otherwise unchanged.
- `currentStreak`: during an active pause shows the stored streak under the same bridge condition (so 🔥 stays on chips and the TV strip).
- `setPauseUntil(until, since)` also remembers the pause start (ms); `applySnapshot` passes `state.pause.since`. `nextStreak` defaults `pauseSince` to that value and stays pure when it is passed in.
- After resume nothing changes: resume only shifts `lastStreakDate` values before the pause day, so a tick made during the pause is not shifted twice.
- Untick restores `prevStreak` / `prevStreakDate` as today.

## UI states
Admin / member: 🔥 and streak number stay visible during the pause; a tick adds 1. Readonly TV: strip shows the frozen streak. No new UI.

## Data shape
None. No new /state fields (`pause.since` already exists).

## Security / RBAC
Display and streak arithmetic only; `toggleTask` keeps its guards. No new write path.

## Cost guardrails
No new reads, fields, services or dependencies. No rules/auth/PIN changes.

## Flagged concerns
Existing behaviour kept: a streak day earned *inside* a pause is not shifted at resume, so a member who ticks mid-pause and then not again until after the resume still starts over. The issue asks that resume behave as today, so this is left for JT to decide.
