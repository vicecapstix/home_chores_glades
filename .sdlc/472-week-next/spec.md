# Spec #472: This week planner: ‹ › to look at next week

## Behaviour
- The planner modal gets ‹ and › buttons (aria-labels "Previous week" / "Next week"). Only this week (offset 0) and next week (offset 1) are reachable; ‹ is disabled on this week, › on next week. Opening the planner always starts on this week.
- Title shows the shown range, e.g. "This week · 12 Oct – 18 Oct" / "Next week · 19 Oct – 25 Oct".
- `weekPlan(tasks, now, offset = 0)`: offset 1 plans Mon..Sun of next week from today's state.
  - daily / weekdays (incl. everyWeeks via `weekIsOn`) / `offUntil` per day / pause per day work as before on the shifted dates.
  - weekly, fortnightly, monthly, interval: the next due date is computed as today, then rolled forward by `cycleDays` (assuming each occurrence is done on time) until it is on or after next Monday.
  - one-offs appear only on their own `dueDate`; overdue one-offs and this-week ones are not repeated.
- `.ics` follows the shown week: `buildWeekIcs(tasks, who, now, offset)`; file name `familyflow-next-week.ics` vs `familyflow-this-week.ics`.

## UI states
- Admin / member: nav buttons above the ics toolbar. Phone: they sit in a row; the day list is unchanged.
- Readonly TV: the planner and its toolbar are not part of the TV strip; the nav is plain buttons inside the same modal (no write).

## Data shape
None. No new /state fields.

## Security / RBAC
Display only; no Firebase access. Names are escaped by the existing `weekHTML` (`esc()`).

## Cost guardrails
No new reads, fields, services or dependencies.

## Flagged concerns
Next week is a projection: it assumes this week's chores are done on time, and it cannot know about chores a member adds or swaps later.
