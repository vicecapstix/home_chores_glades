# Spec: TV "Next up" icon whitelist (#467)

## Behaviour
`tvNextHTML` renders the chore icon through `iconPrefix(task)` (only icons in `CHORE_ICONS`, followed by a space). Any other stored `icon` text is not rendered.

## UI states
- Readonly TV: the only place affected (Next up strip). Admin/member views already use `iconPrefix`.

## Data shape
None. Display only; no writes.

## Security / RBAC
Removes a path where arbitrary stored text (escaped, so not XSS) reached the TV. `esc()` stays on the name and who.

## Cost guardrails
No network, data or dependency changes.

## Flagged concerns
None. Side effect: allowed icons now get a trailing space before the name (matches other views).
