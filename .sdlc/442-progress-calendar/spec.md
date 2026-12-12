# Spec: My progress month calendar (#442)

## Behaviour
- "My progress" modal gains a month grid under the weekly bars: current month, Monday-first, days with at least one completion shaded.
- Completions = history rows of the member without `type` (bonus/swap rows excluded). Bucketed by the device's local calendar day (`new Date(ts).getDate()`), so month edges and DST days follow local time.
- ‹ goes to previous months (max 12 back), › returns (disabled on the current month).
- Each day is a button with an aria-label ("Tuesday 3 October: 2 chores") and title (hover); tapping writes that label into an aria-live note below the grid. The note defaults to a month summary.
- Today is outlined.

## UI states
- Member: own progress. Admin: any member (existing openProgress guard). Read-only TV: modal is not reachable there; nothing new on the TV.
- Empty month: all cells unshaded, note "0 chores on 0 days".

## /state shape
No change. No reads beyond existing `state.history` (cap 500), no writes.

## RBAC
Same as progress.js: members own, admin anyone. No write path, so no READONLY/admin write guard is needed.

## Cost guardrails
Pure client computation, GitHub Pages and existing RTDB only, no new services or deps.

## Concerns
- History cap 500: older months may look empty (existing partial note covers weeks; calendar note not added, 12 month limit is a UI bound).
