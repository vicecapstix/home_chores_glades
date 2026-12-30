Queue position: 4

**Problem**
Two problems with the tick-note bar (#476, `src/ticknote.js`, `src/style.css:430`):
1. **Switch user:** nothing hides the bar when the member changes (`src/auth.js` switch user never calls `hideTickNote()`). On a shared tablet Bo ticks Dishes, then Switch user to Al: after Al logs in the bar still says "Add a note about Dishes?" for up to 10 minutes. If Al types and taps Save, `saveTickNote` returns false (`o.person !== _me()`) with no toast and the bar stays open.
2. **Phone layout:** `#ticknote-bar` is fixed at the bottom, full width on phones, z-index 997, above `.toast` (z-index 100) and `#undo-toast`. For up to 10 minutes after a member's own tick, toasts ("Badge earned", errors) and the Undo button are hidden behind it, so the 5 s undo window can pass unseen.
Found by the weekly deep bug hunt; (1) confirmed with a failing test, (2) confirmed from the CSS values.

**Outcome / acceptance criteria**
- [ ] Switching member (or logging out) hides the note bar; an offer is only shown to the member who ticked.
- [ ] If Save is somehow pressed by another member it hides the bar instead of doing nothing silently.
- [ ] On phone widths toasts and the Undo toast stay visible and tappable while the bar is open (e.g. toasts placed above the bar, or the bar given a lower z-index than the toasts).
- [ ] Desktop and TV (`?readonly=1` never shows the bar) unchanged.

**Affected users**
Members on shared tablets and phones.

**Constraints**
- Cost guardrails: GitHub Pages hosting only; Firebase Realtime Database on the free Spark plan (no Blaze, Cloud Functions, Storage or paid APIs); no new services, keys or dependencies; keep data bounded (history cap 500) and downloads small. Never touch the live database.
- CLAUDE.md standards: `if (READONLY) return;` on writes, `if (READONLY || !isAdminFn()) return;` on admin paths, `esc()` on user data, Firebase calls in try/catch with showToast, rebuild root files with `npm run build:pages`.

**Open questions**
None.

**Verification**
Vitest: offer a note for Bo, switch current member to Al → bar has `.hidden` (fails on main). CSS test (like existing style tests) that the toast/undo z-index or offset keeps them above the bar at the phone breakpoint. `npm test`, `npm run build`.


