# Intent — #474 Heads-up notification 15 minutes before a chore's due time

Source: issue #474 (copied).

**Problem** Due-time reminders (#150) fire only after the due time passes. Kids would rather be told shortly before.

**Acceptance criteria**
- [ ] Device-local setting (localStorage) Off / 15 min / 30 min, default Off
- [ ] One local notification per chore per day at the chosen lead time, for my chores and 'Anyone' chores
- [ ] Respects quiet hours, pause, away and READONLY (never on the TV)
- [ ] No Firebase writes

**Constraints** Local notifications only; no push service or backend; Spark plan; no new dependencies.
