// Share out (#475): admin spreads today's unassigned ("Anyone") chores across members, fewest points this week first.
// One multi-path write of tasks/<id>/person; undo puts them back to Anyone.
import { state, getMembers } from './state.js';
import { READONLY } from './config.js';
import { patchPaths } from './firebase.js';
import { showToast } from './ui.js';
import { openModal, closeModal } from './modals.js';
import { pushUndo } from './undo.js';
import { esc, dueStatus, isAwayNow, currentWeekPoints } from './utils.js';

const ID_RE = /^[A-Za-z0-9_-]+$/;
let _plan = [];

// Pure. [{ id, name, member }] for every due, unassigned chore, round-robin from the member with the fewest weekly points.
export function shareOutPlan(tasks, members, names, now = Date.now()) {
  const people = (names || []).filter(n => members[n] && !isAwayNow(n, now))
    .sort((a, b) => currentWeekPoints(members[a]) - currentWeekPoints(members[b]) || a.localeCompare(b));
  if (!people.length) return [];
  return Object.values(tasks || {})
    .filter(t => t && ID_RE.test(String(t.id)) && !t.person && !t.done && !t.checkPending && dueStatus(t, now) === 'overdue')
    .sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.name).localeCompare(String(b.name)))
    .map((t, i) => ({ id: t.id, name: t.name, member: people[i % people.length] }));
}

export function shareOutHTML(plan) {
  if (!plan.length) return '<div class="lb-note">Nothing to share out: no unassigned chores are due, or everyone is away.</div>';
  return '<div class="lb-note">Starts with the member who has the fewest points this week. Away members are skipped.</div><ul class="prog-list">' +
    plan.map(p => '<li class="prog-row"><span class="prog-label">' + esc(p.name) + '</span><span class="prog-val">→ ' + esc(p.member) + '</span></li>').join('') + '</ul>';
}

export function openShareOut(isAdminFn) {
  if (READONLY || !isAdminFn()) return;
  _plan = shareOutPlan(state.tasks, state.members, getMembers());
  document.getElementById('shareout-list').innerHTML = shareOutHTML(_plan);
  document.getElementById('shareout-confirm').classList.toggle('hidden', !_plan.length);
  openModal('shareout-modal');
}

export async function confirmShareOut(isAdminFn) {
  if (READONLY || !isAdminFn()) return false;
  // Chores someone else assigned or ticked since the preview opened are left alone.
  const todo = _plan.filter(p => state.tasks[p.id] && !state.tasks[p.id].person && !state.tasks[p.id].done && state.members[p.member]);
  closeModal('shareout-modal');
  if (!todo.length) { showToast('Nothing to share out'); return false; }
  const set = {}, back = {};
  todo.forEach(p => { set['tasks/' + p.id + '/person'] = p.member; back['tasks/' + p.id + '/person'] = ''; });
  try {
    await patchPaths(set);
    pushUndo({
      label: todo.length + (todo.length === 1 ? ' chore' : ' chores'), verb: 'Shared out',
      undo: async () => { await patchPaths(back); },
    });
    return true;
  } catch (err) {
    showToast('Share out failed: ' + (err.code || err.message));
    return false;
  }
}
