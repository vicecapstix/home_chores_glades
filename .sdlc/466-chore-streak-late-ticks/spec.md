# Spec: per-chore streak with late ticks (#466)

## Behaviour
- Weekdays chore: each completion maps to the latest scheduled day on or before it (a Tuesday tick of a Monday-only chore counts as that Monday). Runs are then counted as before: a run breaks only when a scheduled day has no completion mapped to it.
- Fortnightly / every-N-days: two completions closer than half a period count once. The kept anchor is the older of the pair, so the result no longer depends on which of the two is newest ([0,14,25,28] and [0,14,28,31] both give 3).
- "Current" period handling is unchanged (raw today, so an unticked scheduled day still ends the run).

## UI states
Admin, member and readonly TV: same tag `🔁 N in a row`; display only.

## Data shape
None. No writes, nothing stored in /state.

## Security / RBAC
Pure computation over existing history; no new HTML, no new inputs.

## Cost guardrails
No network, no new data, no dependency.

## Flagged concerns
None.
