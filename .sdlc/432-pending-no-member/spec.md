# Spec — #432 pending requests with no current member

## Behaviour
`pendingFor('')` returns every pending request (empty = everyone). The Rewards modal called it with the current member, so a parent signed in by email without a member name (`me === ''`) saw all children's requests under "Your pending requests".
Fix: `mine` is `[]` when `me` is empty. `pendingFor` itself is unchanged (other callers rely on '' = everyone).

## UI states
- Admin with no member name: no "Your pending requests" block; the admin approval list is unchanged.
- Member: unchanged, only own requests.
- Read-only TV: block was already blank.

## Data / RBAC / cost
No /state shape change, no writes, no new reads. No rules, auth or PIN change. Free Spark plan unaffected.

## Concerns
None.
