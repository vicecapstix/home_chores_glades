# Spec #430
**Behaviour:** a chore with `checkPending` (member ticked, parent check outstanding) is not swappable.
- `canOfferSwap` false when `t.checkPending` is set (no Offer swap button).
- `offerSwap` refuses with a toast and writes nothing.
- `swapExpired` true when the chore gets `checkPending`, so the offer drops out of `pendingSwapsFor`, and `acceptSwap` shows "expired" and clears it.

**UI states:** member: button hidden / offer disappears from recipient list. Admin: unchanged. Readonly TV: no swap UI (unchanged).
**Data shape:** none (no /state change; reads existing `checkPending`).
**Security/RBAC:** no new write path; existing READONLY and own-chore guards stay. Refusal happens before any write.
**Cost guardrails:** no new reads, writes, services or dependencies.
**Concerns:** none.
