# Intent: #505 Parent approving yesterday's tick after a newer tick leaves the child's streak broken

Source: GitHub issue #505 (type:bug, priority:med).

When a parent approves yesterday's needs-check tick after the child has already ticked today, `completionAward` (src/tasks.js) keeps the old streak (`lateCheck`), so the child's streak stays 1 instead of bridging the gap (Sun, Mon, Tue = 7).

## Acceptance criteria
- [ ] A late approval whose tick day fills the gap before lastStreakDate gives the streak the child would have had if the approval had been instant (Sun-Tue: 7).
- [ ] A late approval that doesn't bridge a gap leaves the streak unchanged (current behaviour).
- [ ] Unchecking the approved chore afterwards restores the streak correctly (no inflation).
- [ ] Week points still go to the tick's week (#272).
