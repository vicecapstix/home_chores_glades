// "This week" planner modal (#143) — display only, no Firebase access.
import { state, memberColor } from './state.js';
import { openModal } from './modals.js';
import { esc, avatarPrefix, weekPlan, DAY_NAMES, minutesLabel } from './utils.js';
import { ANYONE, getWeekOffset, setWeekOffset } from './weekics.js';

function dayLabel(date) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
}

// Total estimated minutes per person for one day (#358); empty when no chore has an estimate.
function minutesSummary(day) {
  const parts = Object.keys(day.minutes || {}).sort().map(p => esc(p || 'Anyone') + ' ' + day.minutes[p] + ' min');
  return parts.length ? '<div class="wk-mins">' + parts.join(' · ') + '</div>' : '';
}

function shortDate(date) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

// Title text for the shown week, e.g. "This week · 12 Oct – 18 Oct" (#472).
export function weekTitle(tasks = state.tasks, now = Date.now(), offset = getWeekOffset()) {
  const plan = weekPlan(tasks, now, offset);
  return (offset === 1 ? 'Next week' : 'This week') + ' · ' + shortDate(plan[0].date) + ' – ' + shortDate(plan[6].date);
}

export function weekHTML(tasks = state.tasks, now = Date.now(), offset = getWeekOffset()) {
  return weekPlan(tasks, now, offset).map(day => {
    const rows = day.items.map(it => {
      const c = memberColor(it.person) || { bg: 'var(--bg)', text: 'var(--muted)' };
      const who = it.person ? avatarPrefix(state.members[it.person]) + it.person : 'Anyone';
      return '<li class="wk-item' + (it.done ? ' wk-done' : '') + '">' +
        (it.dueTime ? '<span class="wk-time">' + esc(it.dueTime) + '</span>' : '') +
        '<span class="wk-name">' + (it.done ? '✓ ' : '') + esc(it.icon || '') + esc(it.name) + '</span>' +
        (it.minutes ? '<span class="wk-time">' + esc(minutesLabel(it)) + '</span>' : '') +
        '<span class="lb-name wk-who" style="background:' + c.bg + ';color:' + c.text + '">' + esc(who) + '</span></li>';
    }).join('');
    return '<section class="wk-day' + (day.isToday ? ' wk-today' : '') + '" aria-label="' + esc(dayLabel(day.date)) + '">' +
      '<h3>' + esc(DAY_NAMES[day.dow]) + (day.isToday ? ' <span class="wk-badge">Today</span>' : '') + '</h3>' +
      minutesSummary(day) +
      (day.paused ? '<div class="empty">⏸ Paused</div>' : rows ? '<ul>' + rows + '</ul>' : '<div class="empty">Nothing due</div>') +
      '</section>';
  }).join('');
}

export function renderWeek() {
  const el = document.getElementById('week-list');
  if (el) el.innerHTML = weekHTML();
  const t = document.getElementById('week-range');
  if (t) t.textContent = weekTitle();
  const prev = document.getElementById('week-prev'), next = document.getElementById('week-next');
  if (prev) prev.disabled = getWeekOffset() === 0;
  if (next) next.disabled = getWeekOffset() === 1;
}

// ‹ › (#472): this week or next week only, no past weeks. Display only.
export function stepWeek(delta) {
  setWeekOffset(Math.min(1, Math.max(0, getWeekOffset() + (delta > 0 ? 1 : -1))));
  renderWeek();
}

function renderIcsWho() {
  const sel = document.getElementById('week-ics-who');
  if (!sel) return;
  const keep = sel.value;
  sel.innerHTML = '<option value="">Everyone</option><option value="' + ANYONE + '">Anyone (unassigned)</option>' +
    Object.keys(state.members || {}).map(n => '<option value="' + esc(n) + '">' + esc(n) + '</option>').join('');
  sel.value = [...sel.options].some(o => o.value === keep) ? keep : '';
}

export function openWeek() {
  setWeekOffset(0);
  renderIcsWho();
  renderWeek();
  openModal('week-modal');
}
