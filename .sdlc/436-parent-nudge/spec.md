# Spec: parent nudge (#436)

## Behaviour
- Admin sees a 🔔 button on a chore card that is overdue/due, not done and assigned to a member, with no open nudge. Tap writes `state/nudges/<id> = { id, taskId, taskName, to, by, at }` in one `patchRoot` multi-path update.
- Max 1 open nudge per chore; max 20 in total (the oldest live ones are dropped in the same write); expired ones (24 h, chore done, chore reassigned) are removed in the same write. Expiry is decided at read time.
- The assigned member's device shows a banner "🔔 Mum: please do Bins" with OK (deletes that nudge; only the recipient may). If notifications are granted and quiet hours are off, one local notification per nudge (`ff_nudge_seen` in localStorage); a nudge held by quiet hours goes out on the next rollover tick after they end.

## UI states
Admin: 🔔 on eligible cards. Member: banner for own nudges only. Readonly TV: no buttons, no banner, no notification.

## Data shape
New bounded collection `state/nudges` (<= 20 entries). No existing data is reshaped. Not in backup/restore (transient). Counted in the data-size readout.

## Security / RBAC
`sendNudge` returns unless `!READONLY && isAdminFn()`; `dismissNudge` only for `n.to === currentMember`. All names go through `esc()`/`jsq()`. Note: like every other collection, the current open rules do not enforce this server-side (unchanged; rules untouched).

## Cost guardrails
Same onValue listener, no new reads or services; at most 20 small entries.

## Concerns
Local notifications only fire while the member's app can run; no push service by design.
