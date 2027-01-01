# Plan: #501

Files: src/help.js (new), src/tocheck.js, src/tasks.js (tick, reset, saveTask), src/render.js (button + tag), src/main.js (window handlers), src/style.css (.tag-help), CLAUDE.md, tests/need-help.test.js.

Steps: help.js -> wire render/main -> To check list + count -> clear on tick/reset/reassign -> tests -> npm test, npm run build.

Rollback: revert the PR; helpAsked fields left in the DB are ignored by older code.
