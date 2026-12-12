# Intent — #465 Two kids claiming the same 'Anyone' chore at once

Source: issue #465 (copied).

**Problem** `claimTask` checks `t.person` on the local copy then `patchTask(id, { person })`. Two devices tapping Claim within the sync delay both pass the check; the later write overwrites the first and the first child believes the chore is theirs.

**Acceptance criteria**
- [ ] Claim uses a Firebase transaction on the task that only succeeds while it has no owner and is not done
- [ ] The loser gets a toast 'Already claimed by <name>' and the local copy is not changed
- [ ] READONLY and no-current-member guards unchanged; offline/cached start still blocks the write

**Constraints** Spark plan, no new deps/services, existing transaction pattern in `src/firebase.js`, no rules change.
