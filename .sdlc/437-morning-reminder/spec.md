# Spec: morning reminder (#437)

## Behaviour
- Device setting `ff_morning` = `{time: minutes}` in localStorage; off by default. A 🌅 header button (visible only with notification permission, never on the TV) asks for a time (HH:MM; empty = off).
- On the rollover tick, `runMorningCheck`: once per local day, from the set time until 4 h later, if the signed-in member has chores due today or overdue (assigned to them, not done), show one local notification "Good morning Bo - 3 chores today" (tag `ff-morning`, service-worker path like other reminders).
- Quiet hours hold it (not marked sent), so it fires when they end if still inside the 4 h window. Nothing due: nothing sent. Marked sent (`ff_morning_sent` = date) only after it was actually shown.

## UI states
Admin/member: 🌅 button when notifications are granted. Readonly TV: button hidden, check returns first.

## Data shape
None in /state. localStorage only: `ff_morning`, `ff_morning_sent`.

## Security / RBAC
No Firebase writes; READONLY guard first. Member name goes only into a notification body (not HTML).

## Cost guardrails
No reads, writes, services or dependencies.

## Concerns
Local notifications only fire while the app/PWA can run a tick (no push service); documented in the PR.
