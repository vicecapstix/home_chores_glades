# Spec #468: calendar note names the month shown

## Behaviour
- `monthCalHTML` note: offset 0 ends "... this month."; any earlier offset ends "... in <Month YYYY>." (same label as the calendar title).
- The note is inside `role="status" aria-live="polite"`, so screen readers get the same text.
- Tapping a day still replaces the note with that day's aria-label (unchanged).

## UI states
- Admin / member: My progress modal. TV (?readonly=1): no change, display only.

## Data / security
- No /state changes, no writes, no new dependency. Month label goes through the existing `esc()`.
- Cost guardrails: none touched (display text only).
