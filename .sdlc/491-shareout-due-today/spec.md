# Spec: Share out includes chores due today (#491)
- Behaviour: `shareOutPlan` (src/shareout.js) keeps unassigned, not-done chores that are overdue OR due today, using `todayProgress` (src/utils.js), the same rule as the progress bar, My done banner and morning reminder. Previously only `dueStatus === 'overdue'`.
- Still excluded (via dueStatus/todayProgress): done, check-pending, switched off, skipped, house pause, assignee away, due tomorrow or later. Away members skipped as assignees; round-robin order unchanged.
- UI: admin Share out modal only. Member and readonly TV views unchanged.
- Data: no /state shape change; same single multi-path write of `tasks/<id>/person`.
- Security/RBAC: `openShareOut` and `confirmShareOut` keep `READONLY || !isAdminFn()` guards; names still pass through esc().
- Cost guardrails: no new reads, writes, services or dependencies.
- Concerns: none.
