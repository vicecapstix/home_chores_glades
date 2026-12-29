Queue position: 3

**Problem**
Unticking both of a day's ticks leaves the streak that those ticks earned (`src/tasks.js` `undoCompletionRecords`, the `otherSameDay || c.prevStreakDate === day` early return, ~line 278).
Alice has streak 3 from yesterday. She ticks A: streak 4, and A stores prevStreakDate = yesterday. She ticks B the same day: B stores prevStreakDate = today. She unticks A, which is skipped because B still counts for today. She unticks B, which is skipped because `c.prevStreakDate === day`. Result: streak 4 and lastStreakDate today, with no completions today. A child can repeat this every day to grow the streak, along with the freezes and streak badges, without doing any chores.
Found by the weekly deep bug hunt and confirmed with a failing Vitest test against main 7798464.

**Outcome / acceptance criteria**
- [ ] Ticking A and B on one day, then unticking both (in either order), puts streak, lastStreakDate and freezes back to their values before A.
- [ ] Unticking only one of the two keeps today's streak.
- [ ] Existing uncheck/streak tests (#32, #348, #389) still pass.

**Affected users**
Members (streak/badge fairness) and admins (leaderboard, freezes).

**Constraints**
- Cost guardrails: GitHub Pages hosting only; Firebase Realtime Database on the free Spark plan (no Blaze, Cloud Functions, Storage or paid APIs); no new services, keys or dependencies; keep data bounded (history cap 500) and downloads small. Tests mock Firebase; never touch the live database.
- CLAUDE.md standards: `if (READONLY) return;` on writes, `if (READONLY || !isAdminFn()) return;` on admin paths, `esc()` on user data, Firebase calls in try/catch with showToast, rebuild root files with `npm run build:pages`.

**Open questions**
None. Suggested fix: when unticking a chore while another same-day tick remains, copy its prevStreak, prevStreakDate and prevFreezes onto the remaining tick's task, so the last uncheck of the day can restore them.

**Verification**
New Vitest test: tick A and B, untick A then B, then assert streak 3 and lastStreakDate yesterday. It fails on main. Run `npm test` and `npm run build`.


