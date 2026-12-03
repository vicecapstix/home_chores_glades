# Spec — #441 kids suggest a reward

## Behaviour
- Member (signed in, in `state.members`) types a name (<=40) and optional note (<=100) in the Rewards modal and taps Suggest. Stored at `rewardIdeas/<id>`.
- Caps checked client-side: 5 open per member, 30 in total (toast when reached). One send at a time (double tap safe).
- Admin sees "N reward ideas" with **Add** and **Dismiss**. Add pre-fills the new-reward name and focuses Cost; the idea is deleted in the same multi-path write when the reward is saved (cancel or Edit leaves it). Dismiss deletes it.
- Member sees only their own waiting ideas (no buttons).

## UI states
Admin: list + buttons (suggest form only if signed in as a member). Member: form + own ideas. Read-only TV: nothing (section empty, form hidden).

## Data shape (/state)
New optional collection `state/rewardIdeas/<id> = { id, member, name, note?, at }`. Max 30 rows of <=~200 bytes. Documented in CLAUDE.md. Snapshot, `datasize.js` key list updated. Existing data untouched.

## Security / RBAC
Every write guarded: `READONLY` first; Dismiss/Add need `isAdminFn()`; suggest uses the current member only (no way to pass another member's name through `window.suggestIdea`). All text through `esc()`, ids through `jsq()`. No rules/auth/PIN change (note: rules are open on /state as today, so server-side enforcement is the parent sign-in epic #95).

## Cost guardrails
Bounded collection (30 rows), tiny reads, no new services/deps. Free Spark plan unaffected.

## Flagged concerns
- Caps are client-side like claims/nudges; two devices racing could exceed by one or two.
- Backup/restore do not include `rewardIdeas` (transient suggestions).
