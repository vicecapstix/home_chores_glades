# Plan — #435
Files: `src/birthday.js` (helper + one call), `tests/birthday-names-join.test.js` (new), root deploy files (rebuilt).
Steps: failing test committed → add `joinNames` → `npm test` → `npm run build:pages`.
Tests: 1, 2, 3 and 4 names; existing birthday tests keep passing (2 names unchanged).
Rollback: revert the PR.
