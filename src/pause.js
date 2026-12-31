// Holiday / pause mode: whole-house freeze of due dates and streaks (#70).
import { state } from './state.js';
import { READONLY } from './config.js';
import { patchRoot } from './firebase.js';
import { showToast } from './ui.js';
import { isDisconnected } from './connection.js';
import { esc, localDateStr } from './utils.js';
import { computeReturnPatch } from './away.js';

const DAY = 86400000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseLocal(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }

export function pauseText(pause = state.pause) {
  if (!pause || !DATE_RE.test(pause.until || '')) return '';
  const d = parseLocal(pause.until).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
  return '⏸ Paused until ' + d;
}

export function renderPauseBanner() {
  const el = document.getElementById('pause-banner');
  if (!el) return;
  const txt = pauseText();
  el.textContent = txt;
  el.classList.toggle('hidden', !txt);
}

// #429: a member still away when the pause ends is shifted by their own return (the full away time, which already
// covers any pause inside it), so the resume only shifts the pause time before their away began (union, no double count).
function shiftFor(m, since, dur, endMs) {
  if (!m || !m.awaySince || !DATE_RE.test(m.awayUntil || '')) return dur;
  const awayEnd = parseLocal(m.awayUntil); awayEnd.setDate(awayEnd.getDate() + 1);
  if (awayEnd.getTime() <= endMs || awayEnd.getTime() <= m.awaySince) return dur; // expired: mergeExpiredAway handles it (#391)
  return Math.max(0, Math.min(dur, m.awaySince - since));
}

// Pure: the multi-path update that ends a pause. `endMs` is when the pause ended.
export function computeResumePatch(pause, tasks, members, endMs, today = localDateStr(new Date(endMs))) {
  const since = pause.since || endMs;
  const dur = Math.max(0, endMs - since);
  const patch = { pause: null };
  if (!dur) return patch;
  Object.values(tasks).forEach(t => {
    if (t.freq === 'once') return;
    const shift = shiftFor(members[t.person], since, dur, endMs);
    if (shift <= 0) return;
    if (t.lastDone && t.lastDone < since) patch['tasks/' + t.id + '/lastDone'] = Math.min(t.lastDone + shift, endMs);
    // #504: untick restores prevLastDone, so it moves on by the pause too
    if (t.prevLastDone > 0 && t.prevLastDone < since) patch['tasks/' + t.id + '/prevLastDone'] = Math.min(t.prevLastDone + shift, endMs);
  });
  const days = Math.round(dur / DAY);
  const sinceDay = localDateStr(new Date(since));
  Object.values(members).forEach(m => {
    if (!m.lastStreakDate) return;
    if (m.lastStreakDate > sinceDay) { // ticked inside the pause (#492): keep the streak alive, never later than today
      const y = parseLocal(today); y.setDate(y.getDate() - 1);
      const yest = localDateStr(y);
      if (!m.awaySince && m.lastStreakDate < yest) patch['members/' + m.name + '/lastStreakDate'] = yest;
      return;
    }
    const mDays = Math.round(shiftFor(m, since, dur, endMs) / DAY);
    if (mDays <= 0) return;
    const d = parseLocal(m.lastStreakDate);
    d.setDate(d.getDate() + mDays);
    const shifted = localDateStr(d);
    patch['members/' + m.name + '/lastStreakDate'] = shifted > today ? today : shifted;
  });
  mergeExpiredAway(patch, { since, dur, days }, tasks, members, endMs, today);
  return patch;
}

// #391: an away period that expired during the pause ends with the resume. Its shift is the union of
// away and pause time (away time minus the overlap), added on top of the pause shift.
function mergeExpiredAway(patch, p, tasks, members, endMs, today) {
  Object.values(members).forEach(m => {
    if (!m.awaySince || !DATE_RE.test(m.awayUntil || '')) return;
    const awayEnd = parseLocal(m.awayUntil); awayEnd.setDate(awayEnd.getDate() + 1);
    const aEnd = awayEnd.getTime();
    if (aEnd > endMs || aEnd <= m.awaySince) return; // still away: its own return handles it
    const overlap = Math.max(0, aEnd - Math.max(m.awaySince, p.since));
    const extra = aEnd - m.awaySince - overlap;
    const away = computeReturnPatch(m, tasks, aEnd, today, overlap);
    Object.keys(away).forEach(k => {
      const m2 = k.match(/^tasks\/(.+)\/(lastDone|prevLastDone)$/), id = m2 && m2[1];
      if (id && patch[k] !== undefined) patch[k] = Math.min(tasks[id][m2[2]] + p.dur + extra, endMs);
      else if (k.endsWith('/lastStreakDate') && patch[k] !== undefined) {
        const d = parseLocal(away[k]); d.setDate(d.getDate() + p.days);
        const shifted = localDateStr(d); patch[k] = shifted > today ? today : shifted;
      } else patch[k] = away[k];
    });
  });
}

export async function setPause(until, isAdminFn, currentMemberFn) {
  if (READONLY || !isAdminFn()) return;
  if (!DATE_RE.test(until || '') || until < localDateStr()) { showToast('Pick an end date from today on'); return; }
  const pause = { until, by: currentMemberFn() || '', since: Date.now() };
  try {
    await patchRoot({ pause });
    state.pause = pause;
    showToast('Paused until ' + until);
  } catch (err) { showToast('Save failed: ' + (err.code || err.message)); }
}

let _resuming = false;
async function resume(endMs) {
  if (_resuming) return;
  _resuming = true;
  const patch = computeResumePatch(state.pause, state.tasks, state.members, endMs);
  try {
    await patchRoot(patch); state.pause = null;
    Object.keys(patch).forEach(k => { const m = k.match(/^members\/(.+)\/awaySince$/); if (m && state.members[m[1]]) { delete state.members[m[1]].awayUntil; delete state.members[m[1]].awaySince; } });
  } catch (err) { showToast('Save failed: ' + (err.code || err.message)); }
  _resuming = false;
}

export async function clearPause(isAdminFn) {
  if (READONLY || !isAdminFn() || !state.pause) return;
  await resume(Date.now());
  showToast('Resumed');
}

// Any editing client finishes an expired pause (start of the day after `until`).
export function checkPauseExpiry(now = Date.now()) {
  const p = state.pause;
  if (READONLY || isDisconnected() || !p || !DATE_RE.test(p.until || '') || localDateStr(new Date(now)) <= p.until) return;
  const end = parseLocal(p.until); end.setDate(end.getDate() + 1);
  resume(Math.min(end.getTime(), now));
}

export function pauseAdminHTML() {
  const p = state.pause;
  if (p) {
    return '<div class="pause-admin"><div>' + esc(pauseText(p)) + '</div>' +
      '<button class="btn-sm" onclick="window.clearPause()">Resume now</button></div>';
  }
  return '<div class="pause-admin"><label for="pause-until">Pause the house until</label>' +
    '<input type="date" id="pause-until" min="' + esc(localDateStr()) + '" />' +
    '<button class="btn-sm" onclick="window.setPause()">Pause</button></div>';
}
