# Intent — #464 Rename and Remove member ignore reward ideas

Source: issue #464 (copied).

**Problem** `renamePaths` and `removeMember` in `src/members.js` handle redemptions and claims but not `state.rewardIdeas` (#441). After a rename the old ideas keep the old name so the member can send 5 more; after a remove, orphan ideas count toward the 30-total cap.

**Acceptance criteria**
- [ ] Rename writes `rewardIdeas/<id>/member` = new name for each of the member's open ideas, in the same multi-path update
- [ ] Remove deletes the member's open ideas (`rewardIdeas/<id>` = null) in the same update, like claims
- [ ] Admin-only guards unchanged; READONLY does nothing

**Constraints** Spark plan, no new deps/services, same multi-path update, no new fields.
