Queue position: 3

**Problem**
A member saving towards a reward (`src/savings.js`, #141) sees a progress bar but no idea how long is left. "About 2 weeks to go" is far more motivating for kids.

**Outcome / acceptance criteria**
- [ ] Pure helper `goalEta(member, reward, history, now)`: points still needed ÷ average points per week over the last 4 weeks (from history, like `progress.js`) → "about N days" (under 2 weeks) or "about N weeks"; "Ready to request!" when affordable; "" when there's no recent pace (0 points in 4 weeks).
- [ ] Shown under the saving goal bar on the member chip/My progress and on the TV goal line, escaped with `esc()` where names are involved.
- [ ] Display only: no Firebase writes.

**Affected users**
Members (own goal), admin (sees everyone's), TV view.

**Constraints**
- Cost guardrails: GitHub Pages hosting only; Firebase Realtime Database on the free Spark plan (no Blaze, Cloud Functions, Storage or paid APIs); no new services, keys or dependencies; keep data bounded (history cap 500) and downloads small. Never touch the live database.
- CLAUDE.md standards: `if (READONLY) return;` on writes, `if (READONLY || !isAdminFn()) return;` on admin paths, `esc()` on user data, Firebase calls in try/catch with showToast, modal `.hidden` pattern, rebuild root files with `npm run build:pages`.

**Open questions**
None.

**Verification**
Vitest for `goalEta`: affordable, steady pace (days and weeks wording), zero pace, pause/away not breaking it; render test that the text appears. `npm test`, `npm run build`.


