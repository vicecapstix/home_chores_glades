# Plan: #503
Files: src/tasks.js (undoCompletionRecords), tests/uncheck-both-streak.test.js.
Steps: 1) failing test committed; 2) in the otherSameDay branch hand c.prev* to the earliest remaining same-day done task of the member whose prevStreakDate === day; 3) npm test, build, build:pages.
Tests: untick A then B, B then A, only one untick.
Rollback: revert the PR.
