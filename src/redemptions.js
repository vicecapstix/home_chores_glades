import { state } from './state.js';
import { READONLY } from './config.js';
import { patchRoot, spendPoints, refundPoints, decideRedemption, takePendingRedemption, reserveStock, releaseStock } from './firebase.js';
import { showToast } from './ui.js';
import { writeBlocked } from './writegate.js';
import { pushUndo } from './undo.js';
import { getWeekStart, rewardOpenOn, rewardDaysText } from './utils.js';

export const MAX_REDEMPTIONS = 100;
export const NOTE_MAX = 60;

// Optional short note on a request (#404): trimmed, whitespace collapsed, cut to NOTE_MAX. '' = none.
export function cleanNote(s) {
  return typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX).trim() : '';
}
let busy = false;
let deciding = false;

export function pendingFor(member) {
  return Object.values(state.redemptions || {})
    .filter(r => r && r.status === 'pending' && (!member || r.member === member))
    .sort((a, b) => b.requestedAt - a.requestedAt);
}

// Newest-first decided (approved/denied) requests for a member.
export function decidedFor(member, limit = 5) {
  return Object.values(state.redemptions || {})
    .filter(r => r && (r.status === 'approved' || r.status === 'denied') && r.member === member)
    .sort((a, b) => (b.decidedAt || 0) - (a.decidedAt || 0))
    .slice(0, limit);
}

// Approved requests the parents have not handed out yet, oldest approval first (#173).
export function toGive() {
  return Object.values(state.redemptions || {})
    .filter(r => r && r.status === 'approved' && !r.givenAt)
    .sort((a, b) => (a.decidedAt || a.requestedAt || 0) - (b.decidedAt || b.requestedAt || 0));
}

// Ids to drop (oldest first) so one more entry fits under the cap. Only finished entries go:
// denied, or approved and already handed out. Pending and approved-not-given are never dropped (#217).
export function idsToDrop(redemptions) {
  const all = Object.values(redemptions || {});
  const over = all.length - (MAX_REDEMPTIONS - 1);
  if (over <= 0) return [];
  return all.filter(r => r.status === 'denied' || (r.status === 'approved' && r.givenAt))
    .sort((a, b) => a.requestedAt - b.requestedAt)
    .slice(0, over).map(r => r.id);
}

// Reward limits (#181): pending/approved requests by `member` for `rewardId` in the local
// Mon-Sun week containing `now`. Denied requests do not count.
export function usedThisWeek(redemptions, rewardId, member, now = Date.now()) {
  const [y, m, d] = getWeekStart(now).split('-').map(Number);
  const start = new Date(y, m - 1, d).getTime();
  const end = new Date(y, m - 1, d + 7).getTime();
  return Object.values(redemptions || {}).filter(r => r && r.rewardId === rewardId && r.member === member &&
    (r.status === 'pending' || r.status === 'approved') && r.requestedAt >= start && r.requestedAt < end).length;
}

export async function requestReward(rewardId, currentMemberFn, noteText) {
  if (READONLY || busy) return;
  if (writeBlocked(showToast)) return;
  const me = currentMemberFn();
  const m = me && state.members[me];
  const reward = state.rewards?.[rewardId];
  if (!m) { showToast('Select a member first'); return; }
  if (!reward) return;
  if ((m.points || 0) < reward.cost) { showToast('Not enough points'); return; }
  if (reward.perWeek && usedThisWeek(state.redemptions, rewardId, me) >= reward.perWeek) {
    showToast('Limit reached: ' + reward.perWeek + ' per week'); return;
  }
  if (reward.stock === 0) { showToast('Sold out'); return; }
  if (!rewardOpenOn(reward)) { showToast(reward.name + ': ' + rewardDaysText(reward)); return; }
  const drops = idsToDrop(state.redemptions);
  if (Object.keys(state.redemptions || {}).length - drops.length >= MAX_REDEMPTIONS) {
    showToast('Too many unfinished requests - ask a parent to give or clear some'); return;
  }
  busy = true;
  try {
    let ok;
    try { ok = await reserveStock(rewardId); }
    catch (err) { showToast('Request failed: ' + (err.code || err.message)); return; }
    if (!ok) { showToast('Sold out'); return; }
    const giveBack = () => releaseStock(rewardId).catch(() => {});
    try { ok = await spendPoints(me, reward.cost); }
    catch (err) { await giveBack(); showToast('Request failed: ' + (err.code || err.message)); return; }
    if (!ok) { await giveBack(); showToast('Not enough points'); return; }
    const id = 'rd' + Date.now();
    const note = cleanNote(noteText);
    const entry = { id, rewardId, rewardName: reward.name, cost: reward.cost, member: me, requestedAt: Date.now(), status: 'pending', ...(note ? { note } : {}) };
    const fields = { ['redemptions/' + id]: entry };
    drops.forEach(d => { fields['redemptions/' + d] = null; });
    try { await patchRoot(fields); }
    catch (err) {
      if (state.members[me]) await refundPoints(me, reward.cost).catch(() => {});
      await giveBack();
      showToast('Request failed: ' + (err.code || err.message));
      return;
    }
    if (!state.redemptions) state.redemptions = {};
    state.redemptions[id] = entry;
    drops.forEach(d => { delete state.redemptions[d]; });
    showToast('Requested ' + reward.name);
    const box = document.getElementById('reward-note');
    if (box) box.value = '';
    pushUndo({
      label: reward.name, verb: 'Requested',
      undo: async () => {
        if (state.redemptions?.[id]?.status !== 'pending') throw new Error('Already processed');
        if (!(await takePendingRedemption(id))) throw new Error('Already processed');
        delete state.redemptions[id];
        await releaseStock(rewardId).catch(() => {}); // before the refund, so a failed refund can't strand the copy
        if (state.members[me]) await refundPoints(me, reward.cost);
      },
    });
  } finally { busy = false; }
}

// Admin approves or denies a pending request. Deny refunds the points.
export async function decideRequest(id, status, isAdminFn, currentMemberFn) {
  if (READONLY || !isAdminFn()) return;
  if (writeBlocked(showToast)) return;
  if (status !== 'approved' && status !== 'denied') return;
  const r = state.redemptions?.[id];
  if (!r || r.status !== 'pending' || deciding) return;
  deciding = true;
  try {
    let ok;
    try { ok = await decideRedemption(id, status, currentMemberFn() || 'admin'); }
    catch (err) { showToast('Update failed: ' + (err.code || err.message)); return; }
    if (!ok) { showToast('Already decided'); return; }
    r.status = status; r.decidedAt = Date.now(); r.decidedBy = currentMemberFn() || 'admin';
    if (status === 'denied') await releaseStock(r.rewardId).catch(() => showToast('Could not return the copy to stock — fix the stock by hand'));
    if (status === 'denied' && state.members[r.member]) {
      try { await refundPoints(r.member, r.cost); }
      catch (err) { showToast('Denied, but refund failed for ' + r.member + ' (' + r.cost + ' pts) — add manually'); return; }
    }
    showToast((status === 'approved' ? 'Approved ' : 'Denied ') + r.rewardName);
  } finally { deciding = false; }
}

// Admin marks an approved reward as handed over (#173). Status stays 'approved'.
export async function markGiven(id, isAdminFn, currentMemberFn) {
  if (READONLY || !isAdminFn()) return;
  if (writeBlocked(showToast)) return;
  const r = state.redemptions?.[id];
  if (!r || r.status !== 'approved' || r.givenAt) return;
  const at = Date.now(), by = currentMemberFn() || 'admin';
  try { await patchRoot({ ['redemptions/' + id + '/givenAt']: at, ['redemptions/' + id + '/givenBy']: by }); }
  catch (err) { showToast('Update failed: ' + (err.code || err.message)); return; }
  r.givenAt = at; r.givenBy = by;
  showToast('Marked ' + r.rewardName + ' as given to ' + r.member);
  pushUndo({
    label: r.rewardName, verb: 'Given',
    undo: async () => {
      await patchRoot({ ['redemptions/' + id + '/givenAt']: null, ['redemptions/' + id + '/givenBy']: null });
      delete r.givenAt; delete r.givenBy;
    },
  });
}
