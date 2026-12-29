Queue position: 2

**Problem**
When the connection is flaky, unsynced writes are only shown as a small "not synced" tag on each card (`src/pending.js`). A parent can't see at a glance that changes haven't reached the database, and has to retry each card one by one.

**Outcome / acceptance criteria**
- [ ] A header chip "⏳ N not synced" appears only while `pendingCount() > 0` and hides at 0 (uses the existing `setPendingHandler` change hook).
- [ ] Tapping it retries every failed write (`retrySync` for each failed entry) and shows one toast with the result.
- [ ] Chip is a real button with an aria-label ("N changes not synced. Tap to retry"); hidden in READONLY/TV.
- [ ] No new Firebase paths; no extra reads.

**Affected users**
Admin and members on phones/tablets with poor Wi-Fi. TV view unaffected.

**Constraints**
- Cost guardrails: GitHub Pages hosting only; Firebase Realtime Database on the free Spark plan (no Blaze, Cloud Functions, Storage or paid APIs); no new services, keys or dependencies; keep data bounded (history cap 500) and downloads small. Never touch the live database.
- CLAUDE.md standards: `if (READONLY) return;` on writes, `if (READONLY || !isAdminFn()) return;` on admin paths, `esc()` on user data, Firebase calls in try/catch with showToast, modal `.hidden` pattern, rebuild root files with `npm run build:pages`.

**Open questions**
None.

**Verification**
Vitest: chip hidden at 0, shows the count when entries are tracked, tap calls retry for failed entries only, hidden in READONLY. `npm test`, `npm run build`.


