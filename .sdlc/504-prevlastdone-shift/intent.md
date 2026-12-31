# Intent: #504 Unticking a chore after a house pause or away makes it overdue by the whole pause

Source: GitHub issue #504 (type:bug, priority:med).

`computeResumePatch` (src/pause.js) and `computeReturnPatch` (src/away.js) shift `lastDone` but not `prevLastDone`; uncheck (src/tasks.js) restores the unshifted `prevLastDone`, so the chore becomes overdue by the whole pause.

## Acceptance criteria
- [ ] Ending a pause shifts `tasks/<id>/prevLastDone` by the same amount as `lastDone` when it is a number below `since`, in the same multi-path update.
- [ ] Same for an away member's return.
- [ ] Unticking after the pause or away gives the due status the chore had before the tick, moved on by the pause.
- [ ] Chores with no prevLastDone (null/0) are untouched.
