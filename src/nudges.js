import { state } from './state.js';
import { READONLY } from './config.js';
import { patchRoot } from './firebase.js';
import { showToast } from './ui.js';
import { esc, jsq, todayProgress } from './utils.js';
import { inQuietHours } from './quiethours.js';
import { showLocalNotification, notificationsSupported } from './notifications.js';
import { writeBlocked } from './writegate.js';

// Parent nudge (#436): an admin taps 🔔 on a member's overdue / due chore; the member's device shows a banner and
// (if allowed, outside quiet hours) one local notification. Stored at state/nudges/<id> = { id, taskId, taskName, to, by, at }.
// Max 1 open nudge per chore, max 20 in total (oldest dropped). Expiry is decided at read time (24 h, chore done,
// or reassigned); expired ones are removed on the next write.
export const MAX_NUDGES = 20;
export const NUDGE_TTL_MS = 24 * 60 * 60 * 1000;
const SEEN = 'ff_nudge_seen';
const busy = new Set();
let _me = '';

export function nudgeExpired(n, now = Date.now()) {
  const t = state.tasks?.[n.taskId];
  return !t || t.done || t.person !== n.to || !(now - n.at < NUDGE_TTL_MS);
}
const all = () => Object.values(state.nudges || {}).filter(n => n && n.id);
export const pendingNudgesFor = (member, now = Date.now()) =>
  all().filter(n => n.to === member && !nudgeExpired(n, now)).sort((a, b) => a.at - b.at);

// Overdue or due today only (a chore due tomorrow is 'soon' in dueStatus, so reuse todayProgress like #448).
const nudgeable = (t, now) => !!t && !!t.person && !t.done && todayProgress([t], now).total > 0;
export const canNudge = (t, isAdmin, now = Date.now()) => !READONLY && !!isAdmin && nudgeable(t, now) &&
  !all().some(n => n.taskId === t.id && !nudgeExpired(n, now));

export async function sendNudge(taskId, isAdminFn, currentMemberFn) {
  if (READONLY || !isAdminFn()) return false;
  if (writeBlocked(showToast)) return false;
  const now = Date.now(), t = state.tasks?.[taskId];
  if (!nudgeable(t, now)) { showToast('Nothing to nudge'); return false; }
  if (all().some(n => n.taskId === taskId && !nudgeExpired(n, now))) { showToast('Already nudged'); return false; }
  if (busy.has(taskId)) return false;
  const id = 'nd' + now;
  const entry = { id, taskId, taskName: t.name, to: t.person, by: currentMemberFn() || 'A parent', at: now };
  const fields = { ['nudges/' + id]: entry };
  const stale = all().filter(n => nudgeExpired(n, now));
  stale.forEach(n => { fields['nudges/' + n.id] = null; });
  const live = all().filter(n => !nudgeExpired(n, now)).sort((a, b) => a.at - b.at);
  const drop = live.slice(0, Math.max(0, live.length + 1 - MAX_NUDGES)); // keep at most MAX_NUDGES
  drop.forEach(n => { fields['nudges/' + n.id] = null; });
  busy.add(taskId);
  try { await patchRoot(fields); }
  catch (err) { showToast('Nudge failed: ' + (err.code || err.message)); return false; }
  finally { busy.delete(taskId); }
  if (!state.nudges) state.nudges = {};
  stale.concat(drop).forEach(n => delete state.nudges[n.id]);
  state.nudges[id] = entry;
  showToast('Nudged ' + t.person);
  return true;
}

// The member taps OK on their own nudge.
export async function dismissNudge(id, currentMemberFn) {
  if (READONLY) return false;
  if (writeBlocked(showToast)) return false;
  const n = state.nudges?.[id], me = currentMemberFn();
  if (!n || !me || n.to !== me) return false;
  if (busy.has(id)) return false;
  busy.add(id);
  try { await patchRoot({ ['nudges/' + id]: null }); }
  catch (err) { showToast('Update failed: ' + (err.code || err.message)); return false; }
  finally { busy.delete(id); }
  delete state.nudges[id];
  renderNudges(me);
  return true;
}

export function nudgesHTML(list) {
  return list.map(n =>
    '<div class="my-done" role="status"><span>🔔 ' + esc(n.by) + ': please do ' + esc(n.taskName) + '</span>' +
    '<button type="button" class="btn-sm" aria-label="Dismiss nudge for ' + esc(n.taskName) + '" onclick="window.dismissNudge(\'' + jsq(n.id) + '\')">OK</button></div>').join('');
}

const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch (e) { return []; } };
const markSeen = id => { try { localStorage.setItem(SEEN, JSON.stringify([...seen(), id].slice(-50))); } catch (e) { /* storage blocked */ } };

// One local notification per nudge, only on the receiving member's own device, outside quiet hours.
export function runNudgeNotify(now = Date.now()) {
  if (READONLY || !_me || !notificationsSupported() || Notification.permission !== 'granted' || inQuietHours(now)) return Promise.resolve();
  return Promise.all(pendingNudgesFor(_me, now).filter(n => !seen().includes(n.id)).map(n =>
    showLocalNotification(n.by + ': please do ' + n.taskName, 'ff-nudge-' + n.id).then(ok => { if (ok) markSeen(n.id); })));
}

// Called from render(); nothing is shown on the read-only TV view.
export function renderNudges(me) {
  _me = me || '';
  const sec = document.getElementById('nudges-section');
  if (sec) sec.innerHTML = READONLY || !me ? '' : nudgesHTML(pendingNudgesFor(me));
  runNudgeNotify();
}
