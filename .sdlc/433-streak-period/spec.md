# Spec #433

## Behaviour
Fortnightly (14 d) and "every N days" chores measure the streak from the chore's own completions, not a fixed 1970 grid. A completion extends the run when the gap (local days) to the next-older completion is at most one period plus a 2-day grace (STREAK_GRACE_DAYS). Completions closer than half a period count once. The run is broken when today is more than period + grace after the latest completion. Other frequencies are unchanged.

## UI states
Admin / member / readonly TV: same `🔁 N in a row` tag (shown at 3 or more), display only. No controls.

## /state shape changes
None. No writes.

## RBAC
None (display only, no write paths).

## Cost-guardrail check
No new reads, services, keys or deps. Computed from the capped history (500). Stays on Pages + Spark.

## Concerns
The due logic has no separate grace (overdue on the cycle day), so the 2-day grace is a chosen value: day 13 to day 29 is 16 days and the issue wants that kept. Open question for JT.
