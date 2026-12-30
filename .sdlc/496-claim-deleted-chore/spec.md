# Spec: claiming a chore that was just deleted (#496)

**Behaviour:** `claimTaskPerson` (src/firebase.js) returns `{ ok: false, gone: true }` when the transaction commits `null` (the chore no longer exists). `claimTask` (src/tasks.js) shows "This chore was removed" for `gone`, and never writes `state.tasks[id].person` when that chore is missing from the local snapshot.
**Unchanged:** the two-kids race (#465): owner already set gives `{ ok:false, by }`, done gives `{ ok:false, done:true }`, a free chore is claimed, offline still throws `code: 'offline'`.
**UI states:** member (and admin) tapping Claim sees the toast; TV (`?readonly=1`) has no Claim button and `READONLY` still returns first.
**Data:** no change to /state shape; no write happens for a missing chore. **RBAC/rules/auth/PIN/deps/CI:** untouched. **Cost guardrails:** unaffected.
