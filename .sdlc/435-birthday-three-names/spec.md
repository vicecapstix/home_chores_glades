# Spec — #435 birthday banner with three or more names

## Behaviour
Banner text joined every name with ' and ' ("A and B and C"). New pure helper `joinNames(names)` in `src/birthday.js`: 1 name `A`, 2 names `A and B`, 3+ names `A, B and C`. Banner stays `textContent` only (no markup).

## UI states
Admin, member and TV all use the same banner text; no layout change. Read-only: display only, no write.

## Data / RBAC / cost
No /state change, no writes, no new reads, no rules/auth/PIN change. Free Spark plan unaffected.

## Concerns
None.
