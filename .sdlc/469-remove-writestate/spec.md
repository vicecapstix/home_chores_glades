# Spec: remove dead writeState (#469)

**Behaviour:** `writeState()` (whole-/state `set` from a fixed key list) is deleted from `src/firebase.js`. It has no production caller, so runtime behaviour is unchanged for admin, member and TV (`?readonly=1`) views.
**Docs:** CLAUDE.md "Firebase writes" tells contributors to use multi-path `patchPaths` for several top-level changes; the firebase.js line in the file list no longer names writeState.
**Tests:** tests that exercised writeState itself (`firebase-write.test.js` pause/rewards/redemptions carry-through) go with it; `offline-cache.test.js` keeps its "write helpers refuse while showing cached data" check using `patchPaths`. Other tests only list `writeState: vi.fn()` in mock factories (inert, left alone to keep the diff small) or assert it is not called (still true).
**Data shape:** no change to /state. **RBAC:** none. **Rules/auth/PIN/dependency/CI:** untouched. **Cost guardrails:** unaffected.
