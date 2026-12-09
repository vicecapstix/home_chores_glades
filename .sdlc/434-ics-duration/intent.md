# Issue #434: Calendar (.ics) events for chores with a due time are always 30 minutes long

**Problem**
src/weekics.js:39 writes `DURATION:PT30M` for every timed chore, ignoring the chore's `minutes` estimate (1-180) that This week already shows.

**Outcome / acceptance criteria**
- [ ] Timed events use `validMinutes(t.minutes)` as the duration when set, 30 minutes otherwise
- [ ] Test for both

**Affected users**
Anyone downloading the This week calendar.

**Constraints**
- Cost guardrails: stays on GitHub Pages (`main` / root) and the existing Firebase RTDB on the free Spark plan. No Blaze-only features, no new services, API keys, secrets or paid hosting. Keep data bounded and reads small. Never write to or change rules on the live DB; tests mock Firebase.
- CLAUDE.md standards: READONLY / isAdmin guards, `esc()` on user data, try/catch + showToast on writes.

**Open questions**
None.

**Verification**
weekics tests updated with a new case; `npm test` and `npm run build` green.
