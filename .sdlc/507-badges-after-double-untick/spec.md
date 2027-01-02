# Spec #507: badges stay after both ticks that earned them are unticked

## Behaviour
- On uncheck, `revokeBadges` removes (a) the badges that tick awarded (`lastDoneBadges`, unchanged, #220) and (b) any completion-count badge the member holds whose check now fails for the resulting `completedCount`.
- Streak badges are NOT swept: they are earned history (a member can hold 'on_fire' with a current streak of 1), so only the tick's own record revokes them (unchanged).
- Tick A (10th) then B (11th), untick A then B (either order) leaves badges as before A.

## UI states
Admin/member: unchanged screens. TV (?readonly=1): no writes (READONLY guard in `toggleTask` unchanged).

## Data / security
- Same single `patchMember(name, { badges })` write as today, only when something is removed; no new fields, no rules/auth/PIN change, no dependency. Badge ids come from `BADGES`.
- Cost guardrails: untouched.
- Flagged concern: the double-untick *streak* bug mentioned in the issue is out of scope (separate issue).
