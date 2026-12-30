import { state } from './state.js';
import { READONLY } from './config.js';
import { patchRoot } from './firebase.js';
import { showToast } from './ui.js';
import { openModal } from './modals.js';
import { esc, jsq, goalHTML, validRewardDays, rewardOpenOn, rewardDaysText } from './utils.js';
import { setGoal } from './savings.js';
import { pendingClaims, renderClaims } from './claims.js';
import { renderIdeas } from './rewardideas.js';
import { pendingFor, decidedFor, toGive, usedThisWeek } from './redemptions.js';
import { writeBlocked } from './writegate.js';

export const MAX_REWARDS = 50;
export const MAX_NAME = 40;
export const MAX_COST = 999;
export const MAX_PER_WEEK = 14;
export const MAX_STOCK = 99;
const DEFAULT_ICON = '🎁';

let editingId = '';
let ideaFrom = ''; // reward idea being turned into a reward; removed with the save (#441)
let adminFn = () => false;
let meFn = () => '';
let goalTarget = '';

// Validate raw form input; returns { reward } or { error }.
export function validateReward(name, cost, icon, perWeek, stock, days) {
  const n = String(name || '').trim().slice(0, MAX_NAME);
  if (!n) return { error: 'Reward needs a name' };
  const c = Number(cost);
  if (!Number.isInteger(c) || c < 1 || c > MAX_COST) return { error: 'Cost must be 1–' + MAX_COST + ' points' };
  const i = Array.from(String(icon || '').trim()).slice(0, 2).join('') || DEFAULT_ICON;
  const pw = String(perWeek == null ? '' : perWeek).trim();
  const reward = { name: n, cost: c, icon: i };
  if (pw) {
    const w = Number(pw);
    if (!Number.isInteger(w) || w < 1 || w > MAX_PER_WEEK) return { error: 'Weekly limit must be 1–' + MAX_PER_WEEK };
    reward.perWeek = w;
  }
  const st = String(stock == null ? '' : stock).trim();
  if (st) {
    const k = Number(st);
    if (!Number.isInteger(k) || k < 0 || k > MAX_STOCK) return { error: 'Stock must be 0–' + MAX_STOCK + ' (blank = unlimited)' };
    reward.stock = k;
  }
  const dv = validRewardDays(days);
  if (!dv) return { error: 'Days must be Sun–Sat' };
  if (dv.length) reward.days = dv;
  return { reward };
}

export function sortedRewards(rewards) {
  return Object.values(rewards || {})
    .filter(r => r && r.id && r.name)
    .sort((a, b) => (a.cost - b.cost) || String(a.name).localeCompare(String(b.name)));
}

// Optional note a member added to a request (#404), escaped; '' when none.
const noteText = r => r && r.note ? ' — “' + esc(r.note) + '”' : '';

const atLimit = (r, me) => !!r.perWeek && usedThisWeek(state.redemptions, r.id, me) >= r.perWeek;
const limitText = (r, me) => Math.min(usedThisWeek(state.redemptions, r.id, me), r.perWeek) + '/' + r.perWeek + ' this week';

// opts.me / opts.points: when set, each row gets a Request button for that member.
export function rewardsHTML(rewards, canEdit, opts = {}) {
  const list = sortedRewards(rewards);
  if (!list.length) return '<div class="empty">No rewards yet.' + (canEdit ? ' Add the first one below.' : '') + '</div>';
  return list.map(r =>
    '<div class="reward-row">' +
      '<span class="reward-icon" aria-hidden="true">' + esc(r.icon || DEFAULT_ICON) + '</span>' +
      '<span class="reward-name">' + esc(r.name) + '</span>' +
      '<span class="reward-cost">' + esc(String(r.cost)) + ' pts</span>' +
      (r.perWeek ? '<span class="reward-limit">' + (opts.me ? esc(limitText(r, opts.me)) : esc(r.perWeek + ' per week')) + '</span>' : '') +
      (opts.me && (opts.points || 0) < r.cost ? '<span class="reward-limit reward-short">' + (r.cost - (opts.points || 0)) + ' more point' + (r.cost - (opts.points || 0) === 1 ? '' : 's') + '</span>' : '') +
      (rewardDaysText(r) ? '<span class="reward-limit">' + esc(rewardDaysText(r)) + '</span>' : '') +
      (r.stock != null ? '<span class="reward-limit">' + (r.stock < 1 ? 'Sold out' : esc(String(r.stock)) + ' left') + '</span>' : '') +
      (opts.me
        ? '<button class="btn-sm" aria-label="' + (opts.goalId === r.id ? 'Clear goal ' : 'Make goal ') + esc(r.name) + '"' +
          ' onclick="window.setGoal(\'' + (opts.goalId === r.id ? '' : jsq(r.id)) + '\')">' + (opts.goalId === r.id ? 'Clear goal' : 'Make this my goal') + '</button>' +
          '<button class="btn-sm btn-accent" aria-label="Request ' + esc(r.name) + '"' + ((opts.points || 0) < r.cost || atLimit(r, opts.me) || r.stock === 0 || !rewardOpenOn(r) ? ' disabled' : '') +
          ' onclick="window.requestReward(\'' + jsq(r.id) + '\')">' + (r.stock === 0 ? 'Sold out' : atLimit(r, opts.me) ? esc(limitText(r, opts.me)) : 'Request') + '</button>'
        : '') +
      (canEdit
        ? '<button class="btn-sm" aria-label="Edit ' + esc(r.name) + '" onclick="window.editReward(\'' + jsq(r.id) + '\')">Edit</button>' +
          '<button class="btn-sm" aria-label="Delete ' + esc(r.name) + '" onclick="window.deleteReward(\'' + jsq(r.id) + '\')">Delete</button>'
        : '') +
    '</div>'
  ).join('');
}

export function renderRewards() {
  const list = document.getElementById('rewards-list');
  if (!list) return;
  const canEdit = !READONLY && adminFn();
  const me = READONLY ? '' : meFn();
  const target = canEdit && state.members[goalTarget] ? goalTarget : me;
  const member = target && state.members[target];
  const sel = document.getElementById('goal-target');
  if (sel) {
    sel.classList.toggle('hidden', !canEdit);
    sel.innerHTML = canEdit ? Object.keys(state.members).map(n => '<option value="' + esc(n) + '"' + (n === target ? ' selected' : '') + '>' + esc(n) + '</option>').join('') : '';
  }
  // Request buttons are always for the logged-in member; the dropdown only picks the saving-goal target (#248).
  const self = me && state.members[me];
  document.getElementById('rewards-note-wrap')?.classList.toggle('hidden', READONLY || !self);
  list.innerHTML = rewardsHTML(state.rewards, canEdit, self ? { me, points: self.points || 0, goalId: member ? member.goalRewardId : '' } : {});
  const pend = document.getElementById('rewards-pending');
  if (pend) {
    const mine = me ? pendingFor(me) : []; // '' means everyone to pendingFor, so never ask with no member (#432)
    const all = pendingFor('');
    pend.innerHTML = READONLY ? '' :
      (member ? '<div class="reward-pts">' + (target === me ? 'Your' : esc(target) + "'s") + ' points: ' + esc(String(member.points || 0)) + '</div>' + goalHTML(member, state.rewards, state.history) : '') +
      (mine.length ? '<div class="reward-pending-h">Your pending requests</div>' +
        mine.map(r => '<div class="reward-row"><span class="reward-name">' + esc(r.rewardName) + noteText(r) + '</span><span class="reward-cost">' + esc(String(r.cost)) + ' pts</span></div>').join('') : '') +
      (member ? decidedFor(me).map(r => '<div class="reward-row"><span class="reward-name">' + esc(r.rewardName) + '</span><span class="reward-status ' + esc(r.status) + '">' +
        statusText(r) + '</span></div>').join('') : '') +
      (canEdit && all.length ? '<div class="reward-pending-h">' + all.length + ' request' + (all.length === 1 ? '' : 's') + ' awaiting approval</div>' +
        all.map(r => '<div class="reward-row"><span class="reward-name">' + esc(r.member) + ' — ' + esc(r.rewardName) + noteText(r) + '</span><span class="reward-cost">' + esc(String(r.cost)) + ' pts</span>' +
          '<button class="btn-sm btn-accent" aria-label="Approve ' + esc(r.rewardName) + ' for ' + esc(r.member) + '" onclick="window.approveRedemption(\'' + jsq(r.id) + '\')">Approve</button>' +
          '<button class="btn-sm" aria-label="Deny ' + esc(r.rewardName) + ' for ' + esc(r.member) + '" onclick="window.denyRedemption(\'' + jsq(r.id) + '\')">Deny</button></div>').join('') : '') +
      (canEdit ? toGiveHTML(toGive()) : '');
  }
  renderClaims(adminFn, me);
  renderIdeas(adminFn, me);
  document.getElementById('rewards-admin')?.classList.toggle('hidden', !canEdit);
  updateRewardsBadge();
}

function statusText(r) {
  if (r.status === 'denied') return 'Denied — points refunded';
  return r.givenAt ? 'Given ✓ ' + new Date(r.givenAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : 'Approved — waiting';
}

// Admin list of approved rewards still to hand over (#173).
export function toGiveHTML(list) {
  if (!list.length) return '';
  return '<div class="reward-pending-h">To give (' + list.length + ')</div>' +
    list.map(r => '<div class="reward-row"><span class="reward-name">' + esc(r.member) + ' — ' + esc(r.rewardName) + noteText(r) + '</span>' +
      '<button class="btn-sm btn-accent" aria-label="Mark ' + esc(r.rewardName) + ' as given to ' + esc(r.member) + '" onclick="window.markRewardGiven(\'' + jsq(r.id) + '\')">Given ✓</button></div>').join('');
}

// Pending-request count on the 🎁 button (admin only).
export function updateRewardsBadge() {
  const b = document.getElementById('rewards-badge');
  if (!b) return;
  const n = !READONLY && adminFn() ? pendingFor('').length + toGive().length + pendingClaims('').length : 0;
  b.textContent = String(n);
  b.classList.toggle('hidden', !n);
}

// Re-render live when a snapshot arrives while the modal is open.
export function refreshRewards(isAdminFn) {
  if (isAdminFn) adminFn = isAdminFn;
  updateRewardsBadge();
  const m = document.getElementById('rewards-modal');
  if (m && !m.classList.contains('hidden')) renderRewards();
}

export function openRewards(isAdminFn, currentMemberFn) {
  adminFn = isAdminFn || adminFn;
  meFn = currentMemberFn || meFn;
  cancelRewardEdit();
  renderRewards();
  openModal('rewards-modal');
}

function field(id) { return document.getElementById(id); }

export function cancelRewardEdit() {
  editingId = ''; ideaFrom = '';
  ['reward-name', 'reward-cost', 'reward-icon', 'reward-perweek', 'reward-stock'].forEach(id => { if (field(id)) field(id).value = ''; });
  setDayBoxes([]);
  const b = field('reward-save'); if (b) b.textContent = 'Add reward';
  field('reward-cancel')?.classList.add('hidden');
}

// Weekday tick boxes in the admin form (#440): values are day numbers 0-6.
const dayBoxes = () => Array.from(document.querySelectorAll('#reward-days input[type=checkbox]'));
const setDayBoxes = days => { const d = validRewardDays(days) || []; dayBoxes().forEach(b => { b.checked = d.includes(Number(b.value)); }); };
const pickedDays = () => dayBoxes().filter(b => b.checked).map(b => b.value);

let editingStock = null; // stock shown when Edit was tapped (null = unlimited), so a save only changes stock the admin touched (#390)

export function editReward(id, isAdminFn) {
  if (READONLY || !isAdminFn()) return;
  const r = state.rewards?.[id];
  if (!r) return;
  editingId = id; ideaFrom = '';
  editingStock = r.stock != null ? r.stock : null;
  field('reward-name').value = r.name;
  field('reward-cost').value = r.cost;
  field('reward-icon').value = r.icon || '';
  if (field('reward-perweek')) field('reward-perweek').value = r.perWeek || '';
  if (field('reward-stock')) field('reward-stock').value = r.stock != null ? r.stock : '';
  setDayBoxes(r.days);
  field('reward-save').textContent = 'Save reward';
  field('reward-cancel')?.classList.remove('hidden');
  field('reward-name').focus();
}

// Admin: open the new-reward form with a member's idea as the name; the idea is removed when the reward is saved (#441).
export function addFromIdea(id, isAdminFn) {
  if (READONLY || !isAdminFn()) return;
  const idea = state.rewardIdeas?.[id];
  if (!idea || !field('reward-name')) return;
  cancelRewardEdit();
  ideaFrom = id;
  field('reward-name').value = idea.name;
  field('reward-cost')?.focus();
}

export async function saveReward(isAdminFn) {
  if (READONLY || !isAdminFn()) return;
  if (writeBlocked(showToast)) return;
  const { reward, error } = validateReward(field('reward-name').value, field('reward-cost').value, field('reward-icon').value, field('reward-perweek')?.value, field('reward-stock')?.value, pickedDays());
  if (error) { showToast(error); return; }
  if (!state.rewards) state.rewards = {};
  const isEdit = !!editingId && !!state.rewards[editingId];
  if (!isEdit && Object.keys(state.rewards).length >= MAX_REWARDS) {
    showToast('Reward limit reached (' + MAX_REWARDS + ')');
    return;
  }
  const id = isEdit ? editingId : 'r' + Date.now();
  let full = { id, ...reward }, update = { ['rewards/' + id]: full };
  if (isEdit) {
    // Leaf patches: stock is only written when the admin changed it, and then relative to the live value,
    // so a copy reserved while the form was open is not given back (#390).
    const cur = state.rewards[id], typed = reward.stock != null ? reward.stock : null;
    let stock = cur.stock != null ? cur.stock : null;
    if (typed !== editingStock) stock = typed === null || stock === null || editingStock === null ? typed : Math.max(0, Math.min(MAX_STOCK, stock + typed - editingStock));
    full = { id, ...reward, ...(stock !== null ? { stock } : {}) };
    update = {};
    ['name', 'cost', 'icon', 'perWeek'].forEach(k => { update['rewards/' + id + '/' + k] = full[k] != null ? full[k] : null; });
    if (stock !== (cur.stock != null ? cur.stock : null)) update['rewards/' + id + '/stock'] = stock;
    if (String(validRewardDays(cur.days) || []) !== String(full.days || [])) update['rewards/' + id + '/days'] = full.days || null; // only when changed (#440)
  }
  const fromIdea = !isEdit && ideaFrom && state.rewardIdeas?.[ideaFrom] ? ideaFrom : '';
  if (fromIdea) update['rewardIdeas/' + fromIdea] = null;
  try {
    await patchRoot(update);
    if (fromIdea) delete state.rewardIdeas[fromIdea];
    state.rewards[id] = full;
    cancelRewardEdit();
    renderRewards();
  } catch (err) { showToast('Save failed: ' + (err.code || err.message)); }
}

export async function deleteReward(id, isAdminFn) {
  if (READONLY || !isAdminFn()) return;
  if (writeBlocked(showToast)) return;
  const r = state.rewards?.[id];
  if (!r) return;
  if (!confirm('Delete reward "' + r.name + '"?')) return;
  try {
    await patchRoot({ ['rewards/' + id]: null });
    delete state.rewards[id];
    if (editingId === id) cancelRewardEdit();
    renderRewards();
  } catch (err) { showToast('Delete failed: ' + (err.code || err.message)); }
}

// "Make this my goal" / "Clear goal" (rewardId ''). Admins act on the member picked in #goal-target.
export async function setGoalFor(rewardId, isAdminFn, currentMemberFn) {
  if (READONLY) return;
  const target = (isAdminFn() && state.members[goalTarget] ? goalTarget : '') || currentMemberFn();
  if (await setGoal(target, rewardId, currentMemberFn, isAdminFn)) renderRewards();
}

export function pickGoalTarget(name) { goalTarget = name; renderRewards(); }
