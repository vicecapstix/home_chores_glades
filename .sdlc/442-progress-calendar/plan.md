# Plan: #442

## Files
- `src/progresscal.js` (new): `monthDayCounts`, `monthCalHTML`, render/nav/pick handlers.
- `src/progress.js`: render calendar on open. `src/index.html`: `#progress-cal` container. `src/main.js`: `window.progCalNav/progCalPick`. `src/style.css`: `.pcal*` (uses theme vars, so dark mode works). `CLAUDE.md`: module list.
- `tests/progresscal.test.js` (new).

## Steps
1. Module + tests. 2. Wire into modal. 3. build:pages and commit root files.

## Tests
Bucketing (member filter, bonus ignored, month edges, leap/year edge, DST days), HTML (shading, aria-labels, Monday offset, nav limits), interaction (nav, pick).

## Rollback
Revert the PR; no data changes.
