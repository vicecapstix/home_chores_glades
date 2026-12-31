# Spec: #505

## Behaviour
- New pure helper `lateApprovalStreak(m, tickTs, history)` in src/utils.js. When the tick day is exactly the day before the current streak run began (`lastStreakDate - (streak-1)`), the run is extended: new streak = current streak + 1 + length of the run of consecutive completion days in the member's history ending the day before the tick day. Otherwise it returns the current streak.
- `completionAward` uses it only when `lateCheck` is true (lastStreakDate is after the tick day). `lastStreakDate` stays as is. Freezes unchanged.
- Uncheck (`undoCompletionRecords`): a late approval that changed the streak is undone by restoring the snapshot (`prevStreak`/`prevStreakDate`) when the member's `lastStreakDate` still equals the snapshot date and the streak differs. If a newer completion has happened since, it is left alone (cannot be undone reliably).

## UI states
Admin: To check -> "Looks good" behaves as before; member streak chip shows the bridged value. Member/TV: display only, no new UI.

## Data shape
None. Uses existing `streak`, `lastStreakDate`, task snapshot fields.

## Security / RBAC
No new write path; approveCheck keeps its READONLY/admin guards. History is read only.

## Cost guardrails
No extra Firebase reads (state.history is already in memory). No new services.

## Concerns
History is capped at 500, so a very long prior run could be undercounted (never overcounted). Freeze/pause bridging of the earlier run is not replayed.
