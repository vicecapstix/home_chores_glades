# Spec — #474

## Behaviour
- New `src/headsup.js`: setting `ff_headsup` in localStorage (0 off, 15 or 30), default off; once-per-day record `ff_headsup_notified` ({date, ids}).
- `runHeadsUpCheck(now)` in `notifications.js`, called from the existing 60 s rollover tick (no new timer). A chore qualifies when it is mine or unassigned, not done, not overdue now, and would count as due-time-passed (`dueTimePassedToday`) at now + lead on the same local day. Because it reuses `dueStatus`, done / skipped / paused / away / switched-off / waiting-for-check chores are excluded.
- Body: "<chore> is due at HH:MM", tag `ff-headsup-<id>`; the id is recorded only after it was actually shown.
- Quiet hours: nothing is sent and nothing is marked, so a chore still inside its window when quiet hours end gets its heads-up.
- Never looks across midnight (now + lead must be the same local date).

## UI states
Member (phone/tablet): a ⏰ header button, visible once notification permission is granted, cycles Off -> 15 -> 30 -> Off; its title says the current value. Admin: same. Read-only TV: button hidden, check returns early.

## Data shape
None in /state. localStorage only.

## Security / RBAC
No write path, no Firebase calls, reads only the member's own and unassigned chores. Chore names go to the OS notification as text, not HTML.

## Cost guardrails
Zero Firebase reads or writes; no dependencies; no backend or push service.

## Flagged concerns
The 60 s tick can be throttled in a background tab, so a heads-up may arrive a few minutes late; the window is "from lead minutes before until the due time".
