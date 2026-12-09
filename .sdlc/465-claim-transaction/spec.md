# Spec — #465

## Behaviour
- New `claimTaskPerson(id, member)` in `src/firebase.js`: `runTransaction` on `state/tasks/<id>`; aborts if the server copy has a `person` (returns `{ok:false, by}`) or is `done` (`{ok:false, done:true}`); otherwise sets `person`.
- `claimTask` calls it after the existing local guards, and only sets the local `person` on success. Loser toast: `Already claimed by <name>` (or `Already done`).
- Offline/cached start: the helper throws `code: 'offline'` (same as `takeCheckPending`), shown as `Save failed: offline`; nothing changes locally.

## UI states
Member (phone/tablet): Claim button as before. Admin: same. Read-only TV: no Claim button; `READONLY` early return unchanged.

## Data shape
None. Same field `tasks/<id>/person`.

## Security / RBAC
Any logged-in member could already claim; the transaction only narrows when the write succeeds. No rules change.

## Cost guardrails
One small transaction on one task node, replaces one patch. No new services, deps or rules.

## Flagged concerns
Transaction first run sees a null cache value on a cold node; the helper returns it unchanged so Firebase retries with the real value.
