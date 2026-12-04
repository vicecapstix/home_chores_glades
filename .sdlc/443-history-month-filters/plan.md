# Plan #443

Files: src/history.js (periodRange, historyOptChange), src/index.html (2 options), tests/history-month.test.js, root build files.
Steps: extend periodRange; add options; tests; npm test; build:pages.
Tests: month bounds incl. 31st, leap, year wrap, DST months; filter and combine with chore.
Rollback: revert the PR.
