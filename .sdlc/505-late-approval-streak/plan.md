# Plan: #505

Files: src/utils.js (helper), src/tasks.js (completionAward, undoCompletionRecords), tests/late-approval-streak.test.js.

Steps: 1) commit failing tests; 2) add lateApprovalStreak; 3) wire into completionAward and uncheck; 4) npm test, npm run build.

Test plan: Sun-Mon(late)-Tue = 7; no-bridge cases unchanged; untick restores 1; week points/lastDoneWeek.

Rollback: revert the PR (no data shape change).
