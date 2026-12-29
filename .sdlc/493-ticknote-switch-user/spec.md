# Spec: #493 tick-note bar and Switch user
Behaviour: Switch user hides the note bar; Save by a member other than the one who ticked hides the bar (not a silent no-op); on phones (<=480px) toasts and the Undo toast get a z-index above the bar.
UI: members only; READONLY/TV never shows the bar (offerTickNote returns early); admin same as member. Desktop layout unchanged (z-index rule is inside the phone media query).
Data: none. Security/RBAC: no new write path; saveTickNote already refuses another member. Cost: none. No concerns.
