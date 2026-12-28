# Plan: #492
- Files: src/pause.js (computeResumePatch), tests/pause-resume-streak-inside.test.js.
- Steps: failing test committed first; add the in-pause branch; run npm test and build.
- Test plan: Bo ticked inside pause keeps 11, Al shifted as before, date never after today, patch still clears pause. Existing pause/away tests stay green.
- Rollback: revert the PR; no data migration.
