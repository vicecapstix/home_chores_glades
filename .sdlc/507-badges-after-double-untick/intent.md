**Problem**
Badges stay after both ticks that earned them are undone. This is a leftover case of #220: `revokeBadges` in `src/tasks.js` only takes back badges in the unticked chore's `lastDoneBadges`.
Alice has 9 completions. Tick A (her 10th) awards 'getting_started'. Tick B (11th). Untick A: the count is 10, so the badge check still passes, the badge stays, and A's record of it is cleared. Untick B: B awarded nothing, so nothing is revoked. Result: completedCount 9 but badge 'getting_started' kept. This works at every threshold, and for streak badges together with the double-untick streak bug.
Found by the weekly deep bug hunt and confirmed with a failing Vitest test against main.

**Outcome / acceptance criteria**
- [ ] After any uncheck, every badge whose check fails for the member's resulting state is removed. Badges earned some other way and still valid stay.
- [ ] Ticking A and B and then unticking both, in either order, leaves badges as before A.
- [ ] Existing #220 tests still pass.

**Affected users**
Members (badge fairness), admins.

**Constraints**
- Cost guardrails: GitHub Pages hosting only; Firebase Realtime Database on the free Spark plan (no Blaze, Cloud Functions, Storage or paid APIs); no new services, keys or dependencies; keep data bounded (history cap 500) and downloads small. Tests mock Firebase; never touch the live database.
- CLAUDE.md standards: `if (READONLY) return;` on writes, `if (READONLY || !isAdminFn()) return;` on admin paths, `esc()` on user data, Firebase calls in try/catch with showToast, rebuild root files with `npm run build:pages`.

**Open questions**
None.

**Verification**
Vitest: 9 completions; tick A then B, untick A then B; assert badges are `['first']`. It fails on main. Run `npm test` and `npm run build`.


