# Spec: expiry checks must not write offline (#428)

## Behaviour
`checkAwayExpiry`, `checkPauseExpiry` and `checkOffExpiry` return early while `isDisconnected()` is true (same guard as `checkTaskResets`, #388). Once Firebase reports connected, the next rollover tick or snapshot runs them as before.

## UI states
Admin/member: no visible change. Readonly TV: unchanged (READONLY already returns first).

## Data shape
None.

## Security / RBAC
No new write path; fewer writes. Existing READONLY guard kept first.

## Cost guardrails
No new reads or services; fewer queued offline writes.

## Concerns
A per-task transaction on the seen lastDone would be stronger; out of scope (agreed minimum is the guard).
