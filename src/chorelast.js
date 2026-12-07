// "Last 10 times" in the chore edit view (#471): the chore's latest completions from the capped history.
// Display only: no writes, no stored fields. Matches by task id, so a renamed chore still matches.
import { state } from './state.js';
import { esc, num } from './utils.js';

export const LAST_TIMES_MAX = 10;

// Pure: newest-first completions of one chore (bonus/swap rows are not completions).
export function lastTimes(history, taskId, limit = LAST_TIMES_MAX) {
  return (Array.isArray(history) ? history : [])
    .filter(e => e && !e.type && e.taskId === taskId && num(e.completedAt) > 0)
    .sort((a, b) => num(b.completedAt) - num(a.completedAt))
    .slice(0, limit);
}

const fmt = ts => new Date(ts).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

export function lastTimesHTML(taskId, history = state.history) {
  const rows = lastTimes(history, taskId);
  return '<div class="edit-last"><div class="edit-last-title">Last ' + LAST_TIMES_MAX + ' times</div>' +
    (rows.length
      ? '<ul>' + rows.map(e => '<li><span>' + esc(fmt(e.completedAt)) + '</span> <b>' + esc(e.person || '?') + '</b> <span>' + esc(String(num(e.points))) + ' pts</span></li>').join('') + '</ul>'
      : '<div class="edit-last-empty">Not done yet</div>') +
    '</div>';
}
