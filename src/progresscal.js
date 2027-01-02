// Month calendar in "My progress" (#442): shades days with at least one completion. Display only,
// built from state.history (max 500 rows); no Firebase reads or writes.
import { state } from './state.js';
import { esc } from './utils.js';

// Completions per local day of one month: { 1: n, 2: n, ... }. month is 0-11. Bonus rows (type) are not completions.
export function monthDayCounts(history, member, year, month) {
  const counts = {};
  (history || []).forEach(e => {
    if (!e || e.type || e.person !== member || !(e.completedAt > 0)) return;
    const d = new Date(e.completedAt); // local time, so DST and month edges follow the device clock
    if (d.getFullYear() !== year || d.getMonth() !== month) return;
    counts[d.getDate()] = (counts[d.getDate()] || 0) + 1;
  });
  return counts;
}

function plural(n) { return n + (n === 1 ? ' chore' : ' chores'); }

// offset 0 = current month, -1 = previous month, and so on. Weeks start Monday like the rest of the app.
export function monthCalHTML(history, member, offset = 0, now = Date.now(), minOffset = -12) {
  const n = new Date(now);
  const first = new Date(n.getFullYear(), n.getMonth() + offset, 1);
  const y = first.getFullYear(), m = first.getMonth();
  const days = new Date(y, m + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const counts = monthDayCounts(history, member, y, m);
  const title = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const todayD = offset === 0 ? n.getDate() : 0;
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<span class="pcal-blank"></span>';
  for (let d = 1; d <= days; d++) {
    const c = counts[d] || 0;
    const label = new Date(y, m, d).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + ': ' + plural(c);
    cells += '<button type="button" class="pcal-day' + (c ? ' on' : '') + (d === todayD ? ' today' : '') + '" data-d="' + d +
      '" aria-label="' + esc(label) + '" title="' + esc(plural(c)) + '" onclick="window.progCalPick(' + d + ')">' + d + '</button>';
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const active = Object.keys(counts).length;
  return '<div class="pcal">' +
    '<div class="pcal-head"><button type="button" class="pcal-nav" aria-label="Previous month"' + (offset <= minOffset ? ' disabled' : '') + ' onclick="window.progCalNav(-1)">‹</button>' +
    '<span class="pcal-title">' + esc(title) + '</span>' +
    '<button type="button" class="pcal-nav" aria-label="Next month"' + (offset >= 0 ? ' disabled' : '') + ' onclick="window.progCalNav(1)">›</button></div>' +
    '<div class="pcal-grid">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(w => '<span class="pcal-dow" aria-hidden="true">' + w + '</span>').join('') + cells + '</div>' +
    '<div class="pcal-note" id="pcal-note" role="status" aria-live="polite">' + esc(plural(total) + ' on ' + active + (active === 1 ? ' day' : ' days') + (offset === 0 ? ' this month' : ' in ' + title) + '. Tap a day for its count.') + '</div></div>';
}

let _member = '', _offset = 0;

export function renderProgressCal(member, offset = 0) {
  _member = member; _offset = offset;
  const el = document.getElementById('progress-cal');
  if (el) el.innerHTML = monthCalHTML(state.history, member, offset);
}

export function progCalNav(delta) {
  const next = _offset + delta;
  if (next > 0 || next < -12) return;
  renderProgressCal(_member, next);
}

export function progCalPick(d) {
  const btn = document.querySelector('#progress-cal .pcal-day[data-d="' + (d | 0) + '"]');
  const note = document.getElementById('pcal-note');
  if (btn && note) note.textContent = btn.getAttribute('aria-label');
}
