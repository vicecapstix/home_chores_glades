# Spec — #440 rewards available only on certain days

## Behaviour
- Optional `rewards/<id>/days`: number[] 0-6 (Sun=0), stored Mon-first, deduped. Omitted = every day. Picking none or all seven omits it.
- `validRewardDays` / `rewardOpenOn` / `rewardDaysText` (pure, `src/utils.js`). The device's local day decides (same as chores).
- Rewards list: a "Fri, Sat only" tag on any reward with days; the Request button is disabled when today is not allowed.
- `requestReward` refuses on an off day (toast, no stock reserved, no points spent, nothing written).
- Admin form: a row of Mon..Sun tick boxes (`#reward-days`); Edit loads them; saving none removes the limit (`days` patched to null).

## UI states
- Admin: tick boxes in the reward form; tags on the list. Member: tag + disabled Request off-day. Read-only TV: tag only (no buttons).

## Data shape (/state)
New optional leaf `rewards/<id>/days`. Existing rewards unchanged. Edit uses leaf patches (existing pattern), so a concurrent stock reservation is untouched.

## Security / RBAC
Writes only via `saveReward` (`READONLY || !isAdminFn()` guard kept). Day labels come from a fixed name table, not user data; reward names still `esc()`'d. No rules/auth/PIN change.

## Cost guardrails
One small array per reward, rewards capped at 50. No new reads, no new services. Free Spark plan unaffected.

## Flagged concerns
- Restore (`src/restore.js`) rebuilds rewards through `validateReward` with 5 arguments, so a restored backup drops `days` (issue says no restore changes). Follow-up: pass `r.days` as the 6th argument.
- The list does not re-render at midnight; the check at tap time is always current.
