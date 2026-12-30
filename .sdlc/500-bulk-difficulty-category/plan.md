# Plan — #500

## Files
- `src/bulkfields.js` (new): `validBulkFields`, `applyBulkFields`, `bulkSetFields`.
- `src/index.html`: two selects + Set button in `#bulk-bar`.
- `src/main.js`: import and `window.bulkSetFields`.
- `tests/bulk-fields.test.js` (new).

## Steps
Implement module, wire UI, tests per criterion, `npm test`, `npm run build:pages`.

## Test plan
One test per acceptance criterion plus READONLY, non-admin, failed save, deleted-in-undo-window.

## Rollback
Revert the PR; no data shape change, so nothing to migrate.
