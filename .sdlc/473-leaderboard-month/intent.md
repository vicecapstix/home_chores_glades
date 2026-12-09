# Intent — #473 Leaderboard: 'This month' tab computed from history

Source: issue #473 (copied).

**Problem** The leaderboard has All-time, This week and Last week, but no monthly view, which suits monthly pocket money.

**Acceptance criteria**
- [ ] New 'This month' tab sums history points (including bonus/deduction rows) per member for the current local calendar month
- [ ] Ties share a rank as on other tabs
- [ ] TV auto-cycle includes it only if it fits the existing cycle (or stays out, documented)
- [ ] Display only

**Constraints** Spark plan, no new deps/services; display only, from the capped history, with a note in the UI if history may not cover the whole month.
