# Plan: #444

Files: src/theme.js, src/index.html (first-paint script), src/style.css, tests/theme-contrast.test.js (new), tests/theme-auto.test.js (cycle assertions).

Steps: theme.js (order, urlTheme, effective setting) -> inline script -> CSS block -> tests -> npm test, npm run build.

Rollback: revert the PR; a stored 'contrast' value is treated as Auto by older code.
