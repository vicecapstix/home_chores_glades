# Spec: "Rewards you got" in My progress (#502)

## Behaviour
`openProgress` adds a "Rewards you got" section under the weekly list: the member's redemptions with `status === 'approved'` (given or not) whose date (`givenAt || decidedAt || requestedAt`) falls in the same 4-week window My progress shows (from Monday of the oldest week to now), newest first, max 10. Each row: reward icon (from `state.rewards[rewardId].icon`, else 🎁), name, cost, date. Empty: "No rewards yet - keep going!". Denied and pending requests are excluded.

## UI states
- Member: own progress. Admin: any member's (existing `openProgress` access check). TV (?readonly=1): the modal is not reachable; section is display only anyway.

## Data shape
None. Reads `state.redemptions` and `state.rewards`, both already loaded.

## Security / RBAC
No writes, no new handlers. All names/icons go through `esc()`. Access check unchanged.

## Cost guardrails
No new reads or data; at most 10 rows rendered.

## Flagged concerns
None.
