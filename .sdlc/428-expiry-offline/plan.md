# Plan: #428
- Files: src/away.js, src/pause.js, src/seasonal.js (one guard line + import each), tests/expiry-offline.test.js.
- Steps: failing test committed first; add `isDisconnected()` guard; npm test; build:pages.
- Test plan: each of the three disconnected -> no patch; connected -> patch.
- Rollback: revert the PR (guard lines only).
