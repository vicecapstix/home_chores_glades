# Plan: #429
- Files: src/pause.js (shiftFor helper, used for tasks and streak), src/away.js (overlap in clearAway/endAway), tests/away-pause-still-away.test.js.
- Steps: failing tests committed first; implement; run pause/away suites + full suite; build:pages.
- Test plan: union for old and recent lastDone, other member unaffected, Back now during pause.
- Rollback: revert the PR; no data shape change.
