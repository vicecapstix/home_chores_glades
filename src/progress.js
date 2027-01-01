// "My progress" modal (#149): last 4 weeks of points and completions. Display only, computed from state.history.
import { state } from './state.js';
import { openModal } from './modals.js';
import { esc, memberWeeks, goalHTML } from './utils.js';
import { renderProgressCal } from './progresscal.js';

function weekName(ws) {
  const [y, m, d] = ws.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function progressHTML(history, member, now = Date.now()) {
  const weeks = memberWeeks(history, member, now);
  const max = Math.max(1, ...weeks.map(w => Math.abs(w.points)));
  return '<ul class="prog-list">' + weeks.map((w, i) => {
    const label = i === weeks.length - 1 ? 'This week' : 'Week of ' + weekName(w.weekStart);
    const pct = Math.round(Math.abs(w.points) / max * 100);
    return '<li class="prog-row">' +
      '<span class="prog-label">' + esc(label) + (w.partial ? ' <em class="prog-partial">(partial)</em>' : '') + '</span>' +
      '<span class="prog-bar" aria-hidden="true"><span class="prog-fill' + (w.points < 0 ? ' neg' : '') + '" style="width:' + pct + '%"></span></span>' +
      '<span class="prog-val">' + esc(w.points + ' pts, ' + w.count + (w.count === 1 ? ' chore' : ' chores')) + '</span></li>';
  }).join('') + '</ul>' +
    (weeks.some(w => w.partial) ? '<div class="lb-note" role="note">Activity history is capped, so older weeks may be incomplete.</div>' : '');
}

// "Rewards you got" (#502): the member's approved redemptions from the 4 weeks My progress covers, newest first, max 10. Display only.
export function rewardsGotHTML(redemptions, rewards, member, now = Date.now()) {
  const [y, m, d] = memberWeeks([], member, now)[0].weekStart.split('-').map(Number);
  const from = new Date(y, m - 1, d).getTime();
  const when = r => r.givenAt || r.decidedAt || r.requestedAt || 0;
  const got = Object.values(redemptions || {})
    .filter(r => r && r.member === member && r.status === 'approved' && when(r) >= from && when(r) <= now)
    .sort((a, b) => when(b) - when(a)).slice(0, 10);
  const body = got.length
    ? '<ul class="prog-list">' + got.map(r => {
      const icon = (rewards && rewards[r.rewardId] && rewards[r.rewardId].icon) || '🎁';
      return '<li class="prog-row"><span class="prog-label">' + esc(icon) + ' ' + esc(r.rewardName) + '</span>' +
        '<span class="prog-val">' + esc(r.cost + ' pts, ' + new Date(when(r)).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })) + '</span></li>';
    }).join('') + '</ul>'
    : '<div class="lb-note">No rewards yet - keep going!</div>';
  return '<h3 class="prog-sub">Rewards you got</h3>' + body;
}

// Members see their own progress; admins can see anyone's.
export function openProgress(name, isAdminFn, currentMemberFn) {
  const me = currentMemberFn();
  if (!name || (name !== me && !isAdminFn())) return;
  document.getElementById('progress-title').textContent = '📈 Progress — ' + name;
  document.getElementById('progress-list').innerHTML = goalHTML(state.members[name], state.rewards, state.history) + progressHTML(state.history, name) +
    rewardsGotHTML(state.redemptions, state.rewards, name);
  renderProgressCal(name, 0);
  openModal('progress-modal');
}
