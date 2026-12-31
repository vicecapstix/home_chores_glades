# Plan: #504

Files: src/pause.js, src/away.js, tests/prevlastdone-shift.test.js (new, committed first and failing on main).

Steps
1. Commit failing tests.
2. pause.js: shift prevLastDone in computeResumePatch; handle the `prevLastDone` key in mergeExpiredAway.
3. away.js: shift prevLastDone in computeReturnPatch.
4. npm test, npm run build, build:pages.

Test plan: resume patch, end-to-end tick/pause/resume/untick (lateLabel ''), away return, null/0 untouched, expired-away merge.

Rollback: revert the PR; the extra patch entries are harmless to older code.
