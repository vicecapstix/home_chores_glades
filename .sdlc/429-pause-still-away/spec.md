# Spec: pause ending while a member is still away (#429)

## Behaviour
- `computeResumePatch`: for a member whose away is still running, their chores and streak shift only by the pause time before their away began (`min(dur, awaySince - pause.since)`, never negative). Their own return then shifts the full away time, which already covers the pause inside it. Total = union of pause and away. Other members and expired-away members (#391) are unchanged.
- `clearAway` ("Back now") during an active pause passes the pause overlap (`now - max(awaySince, pause.since)`) to `computeReturnPatch`, so the later resume's pause shift is not applied twice.

## UI states
No visible change; admin Away "Back now" and Resume behave as before. Readonly TV shows the corrected due dates.

## Data shape
None. No new fields.

## Security / RBAC
No new write paths; same guards (READONLY, isAdminFn) in `clearAway`.

## Cost guardrails
None affected.

## Concerns
Away set during a pause (awaySince > pause.since) is handled by the same formula (pre-away part only).
