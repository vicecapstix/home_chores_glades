# Spec: optional note when ticking a chore (#476)

## Behaviour
- After a member ticks a chore for themselves, a small bar appears ("Add a note", one text field, max 100 chars, Save / Skip). It hides on Save, Skip, or after 10 minutes.
- Normal tick: Save sets `note` on that chore's history entry (matched by `taskId` + `person` + `completedAt`, newest, no note yet) in a transaction.
- Chore that needs a parent check: the history entry does not exist yet, so Save sets `checkPending.note` (transaction: `by` and `at` must still match). When a parent approves, the history entry is written with that `note`.
- Only the member who ticked can save a note, and only within 10 minutes of the tick. Parent-approved ticks and READONLY never offer the bar or write.
- History shows the note under the chore name; the admin To check list shows it for waiting chores. All text goes through `esc()`; a stored note longer than 100 chars is ignored on display.
- Unticking removes the history entry as today (the note goes with it). A member cancelling their own check request clears `checkPending` (the note goes with it).

## UI states
- Member: bar after their own tick. Admin: sees the note in History and To check (an admin ticking their own chore also gets the bar). Readonly TV: nothing, TV unaffected.

## Data shape (/state)
- `history[i].note?: string` (<= 100 chars, plain text)
- `tasks/<id>/checkPending.note?: string` (<= 100 chars)
No other changes. History cap (500) is unchanged; each note adds at most 100 chars to an entry.

## Security / RBAC
- `if (READONLY) return;` on offer and save. Save requires the current member to equal the tick's person and the 10-minute window.
- Transactions only touch the one entry/request and refuse when it no longer matches or already has a note.
- Notes are rendered with `esc()` only; never in an inline handler.
- Firebase rules are NOT changed. `firebase-rules.json` (draft, not applied) does not list `note`; if those drafted rules are ever applied they need `note` allowed on history entries and `checkPending`.

## Cost guardrails
One small transaction per note, no new listeners or services, bounded text.

## Flagged concerns
Rules enforcement of "only the ticker may write the note" is client-side, same as other member writes today.
