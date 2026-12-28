# Spec: keep a streak ticked inside a pause (#492)
- Behaviour: `computeResumePatch` (src/pause.js). A member whose `lastStreakDate` is inside the pause (after the pause start day) and older than yesterday gets `lastStreakDate` set to the day before the resume day, so `currentStreak` keeps the streak. Never later than today. Members whose date is on/before the pause start keep the existing shift. Members with `awaySince` are left to the away logic (unchanged, #391/#429).
- UI: streak 🔥 on chips and TV; admin ends the pause (or it expires). No new UI.
- Data: same single multi-path `patchRoot` update; one extra `members/<name>/lastStreakDate` path at most per member. No shape change.
- RBAC: unchanged (`clearPause` keeps READONLY/admin guard; expiry path unchanged).
- Cost: no new reads/writes beyond one field per member.
- Concerns: none.
