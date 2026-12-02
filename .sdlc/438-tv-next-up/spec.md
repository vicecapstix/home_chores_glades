# Spec #438
**Behaviour:** on `?readonly=1` a strip under the header clock reads "Next up 7:00 pm · Feed the dog · Bo · in 45 min". It shows the earliest not-done chore whose `dueTime` is still ahead today (due today per `dueStatus` overdue + `daysLate` 0, so done, skipped, paused, switched-off, away and waiting-for-check chores are excluded by `dueStatus`). Hidden when nothing qualifies. Re-rendered by `render()` and the existing 1-minute rollover tick.

**UI states:** TV: strip shown (hidden when empty or below 900px like other TV strips). Admin/member: element stays `display:none` and `renderTvNext` returns early (not READONLY). Sizes use rem so Large/Extra large text applies; the night dim overlay covers it.
**Data shape:** none. Display only, no Firebase access, nothing stored.
**Security/RBAC:** no write path. Chore name, icon and person escaped with `esc()`.
**Cost guardrails:** no new reads, listeners or dependencies.
**Concerns:** none.
