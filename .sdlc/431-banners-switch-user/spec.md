# Spec #431
**Behaviour:** cheer and "All done" banners belong to the member they were shown for.
- `renderCheerBanner`: when there is nothing fresh and the banner was shown for a different member, hide it. The same member's banner stays until dismissed (unchanged).
- `renderMyDone`: remembers the member the banner was shown for (module variable `_shownFor`); hides when the current member differs.

**UI states:** member: banner follows the signed-in member. Admin: my-done already hidden for admin. Readonly TV: both already hidden/not rendered.
**Data shape:** none; display only, no Firebase access, no new storage keys.
**Security/RBAC:** closes a cross-member display leak on shared devices; no write paths.
**Cost guardrails:** none touched.
**Concerns:** none.
