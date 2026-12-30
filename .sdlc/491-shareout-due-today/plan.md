# Plan: #491
- Files: src/shareout.js (predicate), tests/shareout-due-today.test.js (new).
- Steps: failing tests committed first; replace the `overdue` check with a `todayProgress`-based predicate; run npm test, build:pages.
- Test plan: daily done yesterday + weekdays today + one-off today shared; due tomorrow excluded; done/check-pending/off/skipped excluded; overdue still shared. Existing shareout tests stay green.
- Rollback: revert the PR (one-line predicate change; no data migration).
