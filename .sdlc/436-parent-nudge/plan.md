# Plan: #436
- Files: src/nudges.js (new), state.js, main.js, render.js (button + banner), index.html (#nudges-section), notifications.js (export showLocalNotification), rollover.js, datasize.js, tests/nudge.test.js, README, CLAUDE.md.
- Test plan: one test group per acceptance criterion plus READONLY and non-admin.
- Rollback: revert the PR; stray state/nudges entries are ignored by older code.
