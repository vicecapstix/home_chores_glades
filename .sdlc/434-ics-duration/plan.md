# Plan #434
Files: src/weekics.js (one line), tests/week-ics-duration.test.js (new), root build files via build:pages.
Steps: failing test first, then use `it.minutes || 30` for the DURATION.
Tests: minutes set (45 -> PT45M, 180), unset/invalid/out-of-range -> PT30M.
Rollback: revert the PR; no data changes.
