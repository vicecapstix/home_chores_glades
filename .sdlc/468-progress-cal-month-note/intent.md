_Found by the weekly deep bug hunt (7 Dec 2026); confirmed against main `cfa3bbe` with a failing Vitest test._

**Problem**
`src/progresscal.js` always ends the summary with '… this month'. Viewing November in December reads '1 chore on 1 day this month.'

**Outcome / acceptance criteria**
- [ ] Current month: '… this month'
- [ ] Previous months: '… in <Month YYYY>' (or 'in November')
- [ ] Screen-reader live region text matches

**Affected users**
Members and admins (My progress).

**Constraints**
- Cost guardrails: stays on GitHub Pages + Firebase RTDB Spark plan; no new services, keys, dependencies or backend; keep data bounded (history cap 500) and downloads small; tests mock Firebase, never touch the live DB.
- Display only

**Open questions**
None.

**Verification**
Test with offset -1 fails on main, passes after.


