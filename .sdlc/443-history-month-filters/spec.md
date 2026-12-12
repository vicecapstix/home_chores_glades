# Spec #443

Behaviour: History "When" select gains "This month" and "Last month" (local calendar months, [1st 00:00, 1st of next month 00:00) via new Date(y,m,1), so 31st and DST are safe). ANDs with member and chore filters. Resets on open.

UI: same for admin, member and TV (History is display only; TV unaffected).
/state shape: no change. No writes, no new reads.
RBAC: none needed (read-only view).
Cost guardrails: client-side filter of existing capped history (500); no new services.
Concerns: none.
