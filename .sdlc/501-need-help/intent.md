# Intent: #501 Member 'Need help' on a chore, shown in the parent's To check list

Source: GitHub issue #501 (type:feature, priority:med).

**Problem**
Kids get stuck on a chore ("I can't reach the top shelf") and have no way to tell a parent from the app; the chore just goes overdue.

**Outcome / acceptance criteria**
- [ ] On their own (or an "Anyone") pending chore a member can tap "🙋 Need help". Writes `tasks/<id>/helpAsked = { by, at }` (one per chore, so data stays bounded).
- [ ] The admin "To check" list (`src/tocheck.js`) shows help requests with the member and chore name (escaped) and an "OK" button that clears `helpAsked`; the header count includes them.
- [ ] `helpAsked` is cleared when the chore is ticked, reset or reassigned (same multi-path write).
- [ ] RBAC: a member can only ask for help as themselves and only on a chore assigned to them or to Anyone; clearing is admin-only. READONLY guard on all writes. TV shows a small 🙋 tag only.
- [ ] Documented in CLAUDE.md task data shape.

