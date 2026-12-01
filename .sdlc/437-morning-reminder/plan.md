# Plan: #437
- Files: src/morning.js (new), src/notifications.js (runMorningCheck, sync button), src/rollover.js (call), src/index.html + src/main.js (button, handler), tests/morning-reminder.test.js, README/CLAUDE.md file list.
- Test plan: setting parse/store, fires once, nothing due, window, quiet hours, permission/member/READONLY, failed show retried, button.
- Rollback: revert PR; localStorage keys are harmless.
