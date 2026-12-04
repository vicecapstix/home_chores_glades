# Spec #434
Behaviour: in the This week .ics, a timed chore (dueTime set) gets DURATION:PT<n>M where n = validMinutes(task.minutes) when 1-180, else 30. All-day events unchanged.
UI states: admin, member and readonly (TV) see no UI change; downloadWeekIcs stays a no-op in READONLY. Only the file content differs.
/state shape changes: none (reads existing task.minutes via weekPlan items).
RBAC: unchanged (no writes, no auth paths).
Cost guardrail check: browser-only string building; no Firebase reads/writes, no new services or deps. Spark/GitHub Pages unaffected.
Concerns: weekPlan items already carry validated minutes (0 when unset/invalid), so reuse it; strings or out-of-range values fall back to 30.
