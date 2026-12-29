# Spec: #503 untick both of a day's ticks
Behaviour: when a member's first same-day tick (prevStreakDate before today) is unticked while another same-day tick of theirs remains, that earlier snapshot (prevStreak, prevStreakDate, prevFreezes) is moved onto the earliest remaining same-day tick's task, so the last untick of the day restores the pre-day streak.
UI: no visible change for admin/member/readonly TV; logic runs only on uncheck (write paths already guarded by READONLY and ownershipBlock).
Data: only existing task fields prevStreak/prevStreakDate/prevFreezes are patched via patchTask on a task of the same member. No new fields, no reshaping.
Security/RBAC: unchanged guards; no new window handler. Cost: one extra small task patch on the rare double-tick untick. No concerns.
