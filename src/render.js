import { streakTag } from './chorestreak.js';
import { state, getMembers } from './state.js';
import { PCOLS, BADGES, READONLY } from './config.js';
import { updateAppBadge } from './appbadge.js';
import { renderTvStrip, renderTvTomorrow, renderTvNext, tvMember, tvMemberTasks } from './tv.js';
import { renderGoal } from './goal.js';
import { renderMyDone } from './mydone.js';
import { renderCheerBanner } from './cheer.js';
import { renderBackupReminder } from './backupreminder.js';
import { renderTeamGoal } from './teamgoal.js';
import { renderDoublePointsBanner, activeMultiplier } from './doublepoints.js';
import { renderBirthdayBanner } from './birthday.js';
import { bonusFor } from './bonuschore.js';
import { owedHTML } from './pocketmoney.js';
import { awayText, esc, num, jsq, taskPoints, avatarPrefix, validTime, dueStatus, freqLabel, rotationTag, isMine, isSkipped, localDateStr, doneAgoLabel, currentStreak, iconPrefix, minutesLabel, timeOfDayLabel, inNowSlot, todRank, isOffNow, parseLocalDate, goalHTML, isStaleDoneOnce, viewFromSearch, freezeTag, lateLabel } from './utils.js';
import { pColor } from './ui.js';
import { renderSwaps, canOfferSwap } from './swaps.js';
import { renderNudges, canNudge } from './nudges.js';
import { helpOpen, canAskHelp } from './help.js';
import { syncTagHTML } from './pending.js';
import { refreshToCheck } from './tocheck.js';

// ── Session function references (set once via initRender) ─────────────────────
let _isAdmin       = () => false;
let _currentMember = () => '';

export function initRender(isAdminFn, currentMemberFn) {
  _isAdmin       = isAdminFn;
  _currentMember = currentMemberFn;
}

// ── Filter / select state ─────────────────────────────────────────────────────
let filter     = READONLY ? 'now' : 'all'; // the TV starts on Now (#298)
let filterCat  = '';
let searchQ    = ''; // chore search text (#354), render-time only
let selectMode = false;
let selectedIds = new Set();

// ── Filter setters ────────────────────────────────────────────────────────────

let _mineDefaulted = false;
function _applyMineDefault() {
  const me = _currentMember();
  if (_mineDefaulted || READONLY || !me) return;
  _mineDefaulted = true;
  const phone = typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 700px)').matches;
  if (phone || viewFromSearch(location.search) === 'mine') filter = 'mine';
}

// Called after every login. When a different member takes over the device, drop the previous
// member's filter / category / select mode so they start from their own default view (#169).
let _viewMember;
export function syncViewToMember() {
  const me = _currentMember();
  if (_viewMember !== undefined && me !== _viewMember) {
    filter = 'all';
    filterCat = '';
    searchQ = '';
    const si = document.getElementById('chore-search-input');
    if (si) si.value = '';
    const sx = document.getElementById('chore-search-clear');
    if (sx) sx.classList.add('hidden');
    selectMode = false;
    selectedIds = new Set();
    _mineDefaulted = false;
    const btn = document.getElementById('btn-select');
    if (btn) btn.textContent = 'Select';
    _updateBulkBar();
  }
  _viewMember = me;
}

export function setFilter(f) {
  filter    = f;
  _renderFilters();
  _renderTasks();
}

export function setCatFilter(c) {
  filterCat = filterCat === c ? '' : c;
  _renderFilters();
  _renderTasks();
}

// ── Select mode ───────────────────────────────────────────────────────────────

export function getSelectMode() { return selectMode; }
export function getSelectedIds() { return selectedIds; }

export function toggleSelectMode() {
  selectMode  = !selectMode;
  selectedIds = new Set();
  const btn = document.getElementById('btn-select');
  if (btn) btn.textContent = selectMode ? 'Done' : 'Select';
  _renderTasks();
  _updateBulkBar();
}

export function toggleSelect(id) {
  if (selectedIds.has(id)) selectedIds.delete(id);
  else selectedIds.add(id);
  const card = document.getElementById('tc-' + id);
  if (card) {
    card.classList.toggle('selected', selectedIds.has(id));
    const cb = card.querySelector('.sel-box');
    if (cb) cb.setAttribute('aria-checked', String(selectedIds.has(id)));
    const box = card.querySelector('.sel-box svg');
    if (box) box.style.display = selectedIds.has(id) ? 'block' : 'none';
  }
  _updateBulkBar();
}

function _updateBulkBar() {
  const bar = document.getElementById('bulk-bar');
  if (!bar) return;
  if (selectMode && selectedIds.size > 0) {
    bar.classList.add('visible');
    document.getElementById('bulk-count').textContent = selectedIds.size + ' selected';
    const src = document.getElementById('new-person');
    const dst = document.getElementById('bulk-person');
    if (src && dst) dst.innerHTML = src.innerHTML;
  } else {
    bar.classList.remove('visible');
  }
}

// ── Bulk actions ──────────────────────────────────────────────────────────────

export async function bulkAssign() {
  if (READONLY || !_isAdmin() || !selectedIds.size) return;
  const person = document.getElementById('bulk-person').value;
  const { patchPaths } = await import('./firebase.js');
  const { showToast }  = await import('./ui.js');
  // Only the changed leaves, in one multi-path update. A rotation that doesn't
  // include the new assignee (or "Anyone") would override the choice at the next reset, so drop it.
  const paths = {};
  let rotationOff = 0;
  selectedIds.forEach(id => {
    const t = state.tasks[id];
    if (!t) return;
    if (t.helpAsked && t.person !== person) { delete t.helpAsked; paths['tasks/' + id + '/helpAsked'] = null; } // reassigned: the help request goes (#501)
    t.person = person;
    paths['tasks/' + id + '/person'] = person;
    if (t.rotation) {
      const names = Array.isArray(t.rotation) ? t.rotation : Object.values(t.rotation);
      if (!person || !names.includes(person)) {
        delete t.rotation;
        paths['tasks/' + id + '/rotation'] = null;
        rotationOff++;
      }
    }
  });
  try {
    await patchPaths(paths);
    if (rotationOff) showToast('Rotation turned off for ' + rotationOff + ' chore' + (rotationOff > 1 ? 's' : ''));
  } catch (err) { showToast('Save failed: ' + (err.code || err.message)); }
  toggleSelectMode();
}

export async function bulkDelete() {
  if (READONLY || !_isAdmin() || !selectedIds.size) return;
  const n = selectedIds.size;
  if (!confirm('Delete ' + n + ' task' + (n > 1 ? 's' : '') + '?')) return;
  const { removeTask, restoreTask } = await import('./firebase.js');
  const { showToast }               = await import('./ui.js');
  const { pushUndo }                = await import('./undo.js');
  const saved = [...selectedIds].map(id => ({ id, data: { ...state.tasks[id] } }));
  try {
    await Promise.all([...selectedIds].map(id => removeTask(id)));
    pushUndo({
      label: n + ' tasks',
      undo: () => Promise.all(saved.map(({ id, data }) => restoreTask(id, data))),
    });
    showToast('Deleted ' + n + ' task' + (n > 1 ? 's' : ''));
  } catch (err) {
    showToast('Delete failed: ' + (err.code || err.message));
  }
  toggleSelectMode();
}

// ── Main render entry point ───────────────────────────────────────────────────

export function render() {
  _applyMineDefault();
  _renderHeader();
  _renderMembers();
  refreshToCheck(_isAdmin); // badge, live modal, daily notification (#239)
  _renderMemberSelect();
  _renderFilters();
  _renderTasks();
  renderTvStrip();
  renderTvTomorrow();
  renderTvNext();
  renderSwaps(_currentMember());
  renderNudges(_currentMember());
  renderGoal(tvMemberTasks(Object.values(state.tasks || {}), tvMember())); // one-member view counts only that member's chores (#398)

  renderMyDone(state.tasks, _currentMember(), _isAdmin);
  renderCheerBanner(state.history, _currentMember());
  updateAppBadge(state.tasks, _currentMember()); // installed-app icon badge (#399)
  renderBackupReminder(_isAdmin);
  renderTeamGoal();
  renderDoublePointsBanner();
  renderBirthdayBanner();
  if (!READONLY) {
    document.body.setAttribute('data-role', _isAdmin() ? 'admin' : 'member');
  }
}

// ── Header ────────────────────────────────────────────────────────────────────

function _renderHeader() {
  const tasks = _visibleTasks().filter(t => !isOffNow(t)); // switched-off chores aren't counted (#301)
  const total = tasks.length;
  const done  = tasks.filter(t => t.done).length;
  const over  = tasks.filter(t => dueStatus(t) === 'overdue').length;
  const pct   = total ? Math.round(done / total * 100) : 0;
  document.getElementById('h-total').textContent   = total;
  document.getElementById('h-done').textContent    = done;
  document.getElementById('h-overdue').textContent = over;
  document.getElementById('h-pct').textContent     = pct + '%';
  document.getElementById('prog').style.width      = pct + '%';
}

// ── Members bar ───────────────────────────────────────────────────────────────

function _renderMembers() {
  const members = getMembers();
  const admin   = _isAdmin();
  document.getElementById('member-chips').innerHTML = members.map((m, i) => {
    const c = pColor(m) || PCOLS[0];
    const mem = state.members[m] || {};
    const streak = currentStreak(mem);
    const badgeIcons = (mem.badges || []).map(id => {
      const b = BADGES.find(b => b.id === id); return b ? b.icon : '';
    }).join('');
    return '<span class="chip" data-member="' + esc(m) + '" style="background:' + c.bg + ';color:' + c.text + ';">' +
      esc(avatarPrefix(mem)) + esc(m) +
      ' <span style="opacity:0.55;font-size:0.75em">' + num(mem.points) + '</span>' +
      (streak >= 2 ? ' 🔥' + streak + freezeTag(mem) : '') +
      (awayText(mem) ? ' <span class="chip-away">' + esc(awayText(mem)) + '</span>' : '') +
      (badgeIcons ? ' ' + badgeIcons : '') +
      goalHTML(mem, state.rewards, state.history) + owedHTML(mem) +
      ' <span class="chip-del">×</span></span>';
  }).join('');
}

export function initMemberChipClicks(removeMemberFn) {
  document.getElementById('member-chips').addEventListener('click', function(e) {
    if (e.target.classList.contains('chip-del')) {
      removeMemberFn(e.target.closest('.chip').dataset.member);
    }
  });
}

// ── Member select dropdown ────────────────────────────────────────────────────

function _renderMemberSelect() {
  const sel = document.getElementById('new-person');
  const cur = sel.value;
  const members = getMembers();
  sel.innerHTML = '<option value="">Anyone</option>' +
    members.map(m => '<option value="' + esc(m) + '"' + (m === cur ? ' selected' : '') + '>' + esc(m) + '</option>').join('');
}

// ── Filters ───────────────────────────────────────────────────────────────────

// Does task t pass the status filter k? (status and category filters combine with AND, #172)
function _statusPass(k, t) {
  if (k === 'mine') return isMine(t, _currentMember());
  if (k === 'pending') return !t.done;
  if (k === 'overdue') return dueStatus(t) === 'overdue';
  if (k === 'done') return !!t.done;
  if (k === 'now') return inNowSlot(t);
  return true;
}

function _renderFilters() {
  const container = document.getElementById('filters');
  if (!container) return;
  const tasks = _visibleTasks().filter(t => !isOffNow(t)); // switched-off chores aren't counted (#301)
  // Status pill counts respect the active category; category counts respect the active status.
  const inCat = filterCat ? tasks.filter(t => t.category === filterCat) : tasks;
  const counts = {};
  for (const k of ['all', 'pending', 'overdue', 'done', 'mine', 'now']) counts[k] = inCat.filter(t => _statusPass(k, t)).length;
  const me = !READONLY && _currentMember();
  const defs = READONLY ? [] : [
    ...(me ? [{ k: 'mine', label: 'Mine' }] : []),
    { k: 'all',     label: 'All' },
    { k: 'pending', label: 'Pending' },
    { k: 'overdue', label: 'Overdue' },
    { k: 'done',    label: 'Done' },
  ];
  let html = defs.map(d =>
    '<button class="filter-pill' + (filter === d.k ? ' active' : '') + '" aria-pressed="' + (filter === d.k) + '" onclick="window.setFilter(\'' + d.k + '\')">' +
    d.label + '<span class="count">' + counts[d.k] + '</span></button>'
  ).join('');
  // "Now" (#298): this part of the day's chores plus those with no time of day; shown on the TV too (display only).
  html += '<button class="filter-pill' + (filter === 'now' ? ' active' : '') + '" aria-pressed="' + (filter === 'now') + '" onclick="window.setFilter(\'now\')">Now<span class="count">' + counts.now + '</span></button>';
  if (me) html += '<button class="filter-pill" aria-label="My progress" onclick="window.openProgress()">📈 My progress</button>';
  const cats = READONLY ? [] : [...new Set(tasks.map(t => t.category).filter(Boolean))].sort(); // TV: Now chip only (#298)
  if (cats.length) {
    html += '<span style="width:1px;background:var(--border);margin:0 4px;align-self:stretch;flex-shrink:0;display:inline-block;"></span>';
    html += cats.map(c =>
      '<button class="filter-pill' + (filterCat === c ? ' active' : '') + '" aria-pressed="' + (filterCat === c) + '" onclick="window.setCatFilter(\'' + jsq(c) + '\')">' + esc(c) +
        '<span class="count">' + tasks.filter(t => t.category === c && _statusPass(filter, t)).length + '</span></button>'
    ).join('');
  }
  container.innerHTML = html;
}

// Case-insensitive match on a chore's name or notes (#354). Empty query matches everything.
export function matchesSearch(t, q) {
  const needle = String(q || '').trim().toLowerCase();
  return !needle || (String(t.name || '') + ' ' + String(t.notes || '')).toLowerCase().includes(needle);
}

export function setSearch(q) {
  searchQ = String(q || '');
  const input = document.getElementById('chore-search-input');
  if (input && input.value !== searchQ) input.value = searchQ;
  const x = document.getElementById('chore-search-clear');
  if (x) x.classList.toggle('hidden', !searchQ);
  _renderTasks();
}

export function clearSearch() {
  setSearch('');
  const input = document.getElementById('chore-search-input');
  if (input) input.focus();
}

// ── Tasks list ────────────────────────────────────────────────────────────────

export function renderTasks() { _renderTasks(); }
export function renderFilters() { _renderFilters(); }
export function renderHeader() { _renderHeader(); }

function _renderTasks() {
  let tasks = _visibleTasks();
  tasks = tasks.filter(t => _statusPass(filter, t));
  if (filterCat) tasks = tasks.filter(t => t.category === filterCat);
  const searching = !READONLY && !!searchQ.trim();
  if (searching) tasks = tasks.filter(t => matchesSearch(t, searchQ));

  // Switched-off chores (#300) live in a collapsed Off section, shown on the TV too (#301).
  const offs = tasks.filter(t => isOffNow(t)).sort((a, b) => (a.order || 0) - (b.order || 0));
  tasks = tasks.filter(t => !isOffNow(t));

  // Done one-offs from earlier days go to a collapsed section (hidden on the TV view) (#142).
  const stale = tasks.filter(t => isStaleDoneOnce(t)).sort((a, b) => (b.lastDone || 0) - (a.lastDone || 0));
  tasks = tasks.filter(t => !isStaleDoneOnce(t));

  const available = tasks.filter(t => !t.done && !t.person).sort((a, b) => todRank(a) - todRank(b) || (a.order || 0) - (b.order || 0));
  const rest      = tasks.filter(t => t.done || t.person);
  const statusOrder = { overdue: 0, soon: 1, ok: 2, done: 3 };
  rest.sort((a, b) => {
    const sd = (statusOrder[dueStatus(a)] || 2) - (statusOrder[dueStatus(b)] || 2);
    return sd !== 0 ? sd : todRank(a) - todRank(b) || (a.order || 0) - (b.order || 0);
  });

  const sections = { available, overdue: [], soon: [], ok: [], done: [] };
  rest.forEach(t => sections[dueStatus(t)].push(t));

  const defs = [
    { k: 'available', label: 'Available',  dot: 'dot-available' },
    { k: 'overdue',   label: 'Overdue',    dot: 'dot-overdue' },
    { k: 'soon',      label: 'Due soon',   dot: 'dot-soon' },
    { k: 'ok',        label: 'Upcoming',   dot: 'dot-ok' },
    { k: 'done',      label: 'Done', dot: 'dot-done' },
  ];

  let html = '';
  for (const d of defs) {
    if (!sections[d.k].length) continue;
    html += '<div class="section" data-k="' + d.k + '"><h2 class="section-head"><span class="section-dot ' + d.dot + '"></span>' + d.label + '</h2>';
    sections[d.k].forEach(t => { html += cardHTML(t); });
    html += '</div>';
  }
  const showStale = !READONLY && stale.length;
  if (!html && !showStale && !offs.length) {
    const noChores = !READONLY && _isAdmin() && !Object.keys(state.tasks || {}).length;
    html = noChores ? '<div class="empty">No chores yet — <button class="empty-link" onclick="window.openStarter()">Add from list</button></div>'
      : '<div class="empty">' + (searching ? 'No chores match' : 'Nothing here — all clear!') + '</div>';
  }
  const taskList = document.getElementById('task-list');
  const kept = _captureInProgress(taskList);
  const staleOpen = !!taskList.querySelector('details.done-once[open]');
  const offOpen = !!taskList.querySelector('details.off-chores[open]');
  if (showStale) {
    html += '<details class="section done-once" data-k="stale"' + (staleOpen ? ' open' : '') + '><summary class="section-head"><span class="section-dot dot-done"></span>Done (' + stale.length + ')</summary>' +
      (_isAdmin() ? '<button class="btn-sm" onclick="window.clearDoneOnes()">Clear done one-offs</button>' : '') +
      stale.map(cardHTML).join('') + '</details>';
  }
  if (offs.length) {
    html += '<details class="section off-chores" data-k="off"' + (offOpen ? ' open' : '') + '><summary class="section-head"><span class="section-dot dot-ok"></span>💤 Off (' + offs.length + ')</summary>' +
      offs.map(t => '<div class="off-item">' + cardHTML(t) +
        (!READONLY && _isAdmin() ? '<button type="button" class="btn-sm" onclick="window.switchOnNow(\'' + jsq(t.id) + '\')">Switch on now</button>' : '') + '</div>').join('') + '</details>';
  }
  taskList.innerHTML = html;
  _restoreInProgress(taskList, kept);
  taskList.classList.toggle('select-mode', selectMode);
}

// ── Keep in-progress edits across re-renders (#34) ───────────────────────────

// Remember cards being edited / typed into, expanded subtask lists and typed subtask text.
function _captureInProgress(list) {
  const active = document.activeElement;
  const typing = active && list.contains(active) && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) ? active : null;
  const nodes = [...list.querySelectorAll('.task-card')].filter(c => c.classList.contains('editing') || (typing && c.contains(typing)));
  // The focused button (check, edit, ...) is remembered by task id + its first class, so the new node can be refocused.
  const btn = active && active.tagName === 'BUTTON' && list.contains(active) ? active : null;
  const card = btn && btn.closest('.task-card');
  const focus = card && btn.classList[0] ? { id: card.dataset.id, cls: btn.classList[0], n: [...card.querySelectorAll('button.' + btn.classList[0])].indexOf(btn) } : null;
  const caret = typing && typeof typing.selectionStart === 'number' ? [typing.selectionStart, typing.selectionEnd] : null;
  return {
    nodes, typing, caret, focus,
    open: [...list.querySelectorAll('.task-card')].filter(c => c.querySelector('.subtask-list.open')).map(c => c.dataset.id),
    typed: [...list.querySelectorAll('.task-card')]
      .map(c => [c.dataset.id, c.querySelector('.subtask-add input')])
      .filter(([, i]) => i && i.value).map(([id, i]) => [id, i.value]),
  };
}

function _restoreInProgress(list, kept) {
  const byId = id => [...list.querySelectorAll('.task-card')].find(c => c.dataset.id === id);
  kept.nodes.forEach(old => { const fresh = byId(old.dataset.id); if (fresh) fresh.replaceWith(old); });
  kept.open.forEach(id => {
    const c = byId(id);
    c?.querySelector('.subtask-toggle')?.classList.add('open');
    c?.querySelector('.subtask-list')?.classList.add('open');
  });
  kept.typed.forEach(([id, v]) => { const i = byId(id)?.querySelector('.subtask-add input'); if (i && !i.value) i.value = v; });
  if (kept.focus && !kept.typing) {
    const el = byId(kept.focus.id)?.querySelectorAll('button.' + kept.focus.cls)[Math.max(0, kept.focus.n)];
    if (el && document.activeElement !== el) el.focus();
  }
  if (kept.typing && list.contains(kept.typing)) {
    kept.typing.focus();
    if (kept.caret) { try { kept.typing.setSelectionRange(kept.caret[0], kept.caret[1]); } catch (e) { /* non-text input */ } }
  }
}

// ── Card HTML ─────────────────────────────────────────────────────────────────

export function cardHTML(t) {
  const s   = dueStatus(t);
  const pc  = t.person ? pColor(t.person) : null;
  const personTag = t.person
    ? (pc ? '<span class="tag" style="background:' + pc.bg + ';color:' + pc.text + ';">' + esc(t.person) + '</span>' : '')
    : selectMode || t.done || READONLY ? '<span class="tag tag-freq">Anyone</span>'
    : '<button class="btn-claim" onclick="window.claimTask(\'' + jsq(t.id) + '\')">Claim</button>';
  const skipped = isSkipped(t);
  const waiting = !t.done && t.checkPending;
  const dueTag = waiting ? '<span class="tag tag-soon">⏳ Waiting for parent check</span>'
               : skipped ? '<span class="tag tag-ok">' + (localDateStr(new Date(t.skippedAt)) === localDateStr(new Date()) ? 'Skipped today' : 'Skipped') + '</span>'
               : s === 'overdue' ? '<span class="tag tag-overdue">Overdue</span>' + (lateLabel(t) ? '<span class="tag tag-overdue late-label">' + esc(lateLabel(t)) + '</span>' : '')
               : s === 'soon'    ? '<span class="tag tag-soon">Due soon</span>'
               : s === 'ok'      ? '<span class="tag tag-ok">On track</span>'
               : s === 'done' && t.lastDone ? '<span class="tag tag-ok">Done ' + doneAgoLabel(t.lastDone) + '</span>' : '';
  const diff = t.difficulty || 'easy';
  const diffTag = '<span class="tag tag-' + esc(diff) + '">' + esc(diff) + '</span>';
  const freqTag = t.freq === 'once'
    ? '<span class="tag tag-freq">📅 ' + esc(t.dueDate || 'One-off') + '</span>'
    : '<span class="tag tag-freq">' + esc(freqLabel(t)) + '</span>';
  const bonus = t.done ? 0 : bonusFor(t);
  const n = taskPoints(t) * activeMultiplier() + bonus;
  const ptsTag = t.done ? '' : '<span class="tag tag-freq tag-pts" aria-label="worth ' + n + ' point' + (n === 1 ? '' : 's') + '">+' + n + ' pts</span>' + (bonus ? '<span class="tag tag-soon">⭐ +' + bonus + ' today</span>' : '');
  const minTag = minutesLabel(t) ? '<span class="tag tag-freq">' + esc(minutesLabel(t)) + '</span>' : '';
  const timeTag = validTime(t.dueTime) ? '<span class="tag tag-freq">⏰ ' + esc(t.dueTime) + '</span>' : '';
  const offTag = isOffNow(t) ? '<span class="tag tag-freq">💤 Off until ' + esc(parseLocalDate(t.offUntil).toLocaleDateString([], { day: 'numeric', month: 'short' })) + '</span>' : '';
  const todTag = timeOfDayLabel(t.timeOfDay) ? '<span class="tag tag-freq">🕒 ' + esc(timeOfDayLabel(t.timeOfDay)) + '</span>' : '';
  const helpTag = helpOpen(t) ? '<span class="tag tag-help" title="Asked for help">🙋</span>' : '';
  const checkTag = t.needsCheck ? '<span class="tag tag-freq">✓ Parent check</span>' : '';
  const approveBtns = waiting && !READONLY && !selectMode && _isAdmin()
    ? '<div class="check-actions"><span>' + esc(t.checkPending.by) + ' is waiting</span>' +
      '<button class="btn-sm btn-accent" onclick="window.approveCheck(\'' + jsq(t.id) + '\')">Looks good</button>' +
      '<button class="btn-sm" onclick="window.sendBackCheck(\'' + jsq(t.id) + '\')">Not yet</button></div>' : '';
  const catTag = t.category ? '<span class="tag tag-freq">' + esc(t.category) + '</span>' : '';

  const notesLine = t.notes
    ? '<div class="task-note">' + esc(t.notes.length > 80 ? t.notes.slice(0, 80) + '…' : t.notes) + '</div>'
    : '';

  const sentBack = !t.done && !t.checkPending && t.checkNote
    ? '<div class="task-note check-note">Not yet: ' + esc(t.checkNote) + '</div>' : '';

  const subs     = t.subtasks ? Object.values(t.subtasks) : [];
  const subsDone = subs.filter(st => st.done).length;
  const subsBadge = subs.length ? '<span class="subtask-badge">' + subsDone + '/' + subs.length + '</span>' : '';
  const chevronBtn = selectMode ? '' : '<button class="subtask-toggle" onclick="window.toggleSubtasks(\'' + jsq(t.id) + '\')" title="Subtasks">&#9654;</button>';

  let subRows = '';
  subs.forEach(st => {
    subRows +=
      '<div class="subtask-row">' +
        '<button type="button" role="checkbox" aria-checked="' + !!st.done + '" aria-label="' + esc(st.name) + '" class="subtask-check' + (st.done ? ' checked' : '') + '" onclick="window.toggleSubtask(\'' + jsq(t.id) + '\',\'' + jsq(st.id) + '\')">' +
          '<svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true"><polyline points="2,6 5,9 10,3" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</button>' +
        '<span class="subtask-name' + (st.done ? ' done' : '') + '">' + esc(st.name) + '</span>' +
        '<button class="subtask-del" onclick="window.removeSubtask(\'' + jsq(t.id) + '\',\'' + jsq(st.id) + '\')" title="Remove">×</button>' +
      '</div>';
  });
  const subtaskSection =
    '<div class="subtask-list">' +
      subRows +
      '<div class="subtask-add">' +
        '<input type="text" placeholder="Add subtask..." maxlength="60" onkeydown="if(event.key===\'Enter\')window.addSubtask(\'' + jsq(t.id) + '\')" />' +
        '<button onclick="window.addSubtask(\'' + jsq(t.id) + '\')">+ Add</button>' +
      '</div>' +
    '</div>';

  const isSelected = selectMode && selectedIds.has(t.id);
  const cardClass  = 'task-card ' + s + (isSelected ? ' selected' : '');
  const cardClick  = selectMode ? ' onclick="window.toggleSelect(\'' + jsq(t.id) + '\')"' : '';
  const tickSvg    = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><polyline points="2,6 5,9 10,3" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const checkEl    = READONLY
    ? '<span role="img" aria-label="' + esc(t.name) + (t.done ? ' (done)' : ' (not done)') + '" class="check' + (t.done ? ' checked' : '') + '">' + tickSvg + '</span>'
    : selectMode
    ? '<button type="button" role="checkbox" aria-checked="' + isSelected + '" aria-label="Select ' + esc(t.name) + '" class="sel-box" onclick="event.stopPropagation();window.toggleSelect(\'' + jsq(t.id) + '\')"><svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true" style="display:' + (isSelected ? 'block' : 'none') + '"><polyline points="2,6 5,9 10,3" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
    : '<button type="button" role="checkbox" aria-checked="' + !!t.done + '" aria-label="' + esc(t.name) + '" class="check' + (t.done ? ' checked' : '') + '"' +
      (isOffNow(t) && !t.done ? ' disabled title="Switched off"' : ' onclick="window.toggleTask(\'' + jsq(t.id) + '\')"') + '>' +
        '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><polyline points="2,6 5,9 10,3" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '</button>';

  return '<div class="' + cardClass + '" id="tc-' + esc(t.id) + '" data-id="' + esc(t.id) + '"' + cardClick + '>' +
    '<div class="card-main">' +
      checkEl +
      '<div class="card-info">' +
        '<span class="task-name">' + esc(iconPrefix(t)) + esc(t.name) + subsBadge + '</span>' +
        notesLine + sentBack +
      '</div>' +
      '<div class="task-meta">' + dueTag + diffTag + ptsTag + minTag + freqTag + streakTag(t) + timeTag + todTag + offTag + rotationTag(t, getMembers()) + syncTagHTML(t.id) + helpTag + checkTag + catTag + personTag + '</div>' +
      chevronBtn +
      // In select mode a card tap only toggles selection: no per-card action buttons (#167)
      (selectMode ? '' :
      '<span class="move-btns">' +
        '<button class="move-btn" aria-label="Move ' + esc(t.name) + ' up" onclick="event.stopPropagation();window.moveTask(\'' + jsq(t.id) + '\',-1)">▲</button>' +
        '<button class="move-btn" aria-label="Move ' + esc(t.name) + ' down" onclick="event.stopPropagation();window.moveTask(\'' + jsq(t.id) + '\',1)">▼</button>' +
      '</span>' +
      (t.freq !== 'once' && !t.done
        ? '<button class="edit-btn skip-btn" aria-label="Skip ' + esc(t.name) + ' this time" title="Skip this time" onclick="event.stopPropagation();window.skipTask(\'' + jsq(t.id) + '\')">⏭</button>'
        : '') +
      (canNudge(t, _isAdmin()) ? '<button class="swap-btn" aria-label="Nudge ' + esc(t.person) + ' about ' + esc(t.name) + '" title="Nudge" onclick="event.stopPropagation();window.nudgeTask(\'' + jsq(t.id) + '\')">🔔</button>' : '') +
      (canAskHelp(t, _currentMember()) ? '<button class="swap-btn" aria-label="Ask a parent for help with ' + esc(t.name) + '" title="Need help" onclick="event.stopPropagation();window.askHelp(\'' + jsq(t.id) + '\')">🙋</button>' : '') +
      (canOfferSwap(t, _currentMember()) ? '<button class="swap-btn" aria-label="Offer ' + esc(t.name) + ' to a sibling" title="Offer swap" onclick="event.stopPropagation();window.openSwap(\'' + jsq(t.id) + '\')">🔄</button>' : '') +
      '<button class="edit-btn" onclick="window.editTask(\'' + jsq(t.id) + '\')" title="Edit">✎</button>' +
      '<button class="del" onclick="window.deleteTask(\'' + jsq(t.id) + '\')" title="Remove">×</button>'
      ) +
    '</div>' +
    approveBtns +
    (selectMode ? '' : '<div class="subtask-section">' + subtaskSection + '</div>') +
  '</div>';
}

// ── Internal helper ───────────────────────────────────────────────────────────

export function visibleTasks() { return _visibleTasks(); }
function _visibleTasks() {
  const all = Object.values(state.tasks);
  if (READONLY) return tvMemberTasks(all, tvMember()); // one-member tablet view (#398)
  if (_isAdmin() || !_currentMember()) return all;
  const me = _currentMember();
  return all.filter(t => !t.person || t.person === me);
}
