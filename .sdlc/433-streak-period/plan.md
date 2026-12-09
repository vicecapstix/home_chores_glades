# Plan #433

## Files
- src/chorestreak.js: gap-based path for fortnightly and interval
- tests/chore-streak-period.test.js: new cases
- root index.html etc. via build:pages

## Steps
1. Failing tests, commit.
2. Implement gap-based run counting.
3. npm test, build, build:pages.

## Tests
Late by one day keeps, very late breaks, open-period expiry, interval N, same-period merge.

## Rollback
Revert the PR. Display only, no data impact.
