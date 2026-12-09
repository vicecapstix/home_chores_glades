# Spec #439
**Behaviour:** in the Rewards list, a signed-in member sees "N more points" on each reward costing more than their points; affordable rewards show no label and keep the Request button. The figure is `cost - opts.points`, the same `opts.points` that disables Request (`points < cost`).

**UI states:** member: label on unaffordable rewards (singular "1 more point"). Admin: `renderRewards` passes the signed-in admin's own points, same as the Request button today, so the label follows it; edit/delete unchanged. Readonly TV and nobody signed in: `opts.me` empty, so no label.
**Data shape:** none. Display only, reuses the `.reward-limit` style, no new CSS.
**Security/RBAC:** no write path; no new data exposed (a member's own points only). Costs are numbers rendered with String math, no user HTML added.
**Cost guardrails:** none touched.
**Concerns:** none.
