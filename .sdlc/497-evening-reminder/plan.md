# Plan: #497
- Files: src/evening.js (new), src/notifications.js (runEveningCheck, sync), src/rollover.js (tick), src/main.js (window.chooseEvening), src/index.html (button), CLAUDE.md (file list), tests/evening-reminder.test.js.
- Steps: add module mirroring morning.js; add check; wire button and tick; tests per acceptance criterion; npm test, build.
- Rollback: revert the PR; localStorage keys are harmless leftovers.
