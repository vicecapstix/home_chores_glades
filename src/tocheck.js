// Parent check (#239): "To check" list for admins. Display only; the buttons reuse the #238 actions
// (window.approveCheck / window.sendBackCheck), which own the guards and the atomic take.
import { state } from './state.js';
import { READONLY } from './config.js';
import { openModal } from './modals.js';
import { esc, jsq, avatarPrefix, taskPoints } from './utils.js';
import { tickExtras } from './tasks.js';
import { runToCheckNotify } from './notifications.js';
import { cleanNote } from './ticknote.js';
import { helpRequests } from './help.js';

let adminFn = () => false;

// Chores whose tick is waiting for a parent, oldest request first.
export function waitingChecks(tasks = state.tasks) {
  return Object.values(tasks || {})
    .filter(t => t && !t.done && t.checkPending && t.checkPending.by)
    .sort((a, b) => (a.checkPending.at || 0) - (b.checkPending.at || 0) || String(a.id).localeCompare(String(b.id)));
}

function whenLabel(ts) {
  return ts ? new Date(ts).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : '';
}

// #501: members asking for help, with an OK button that clears the request (admin only, window.clearHelp).
function helpHTML(tasks) {
  const list = helpRequests(tasks);
  if (!list.length) return '';
  return '<ul class="tc-list">' + list.map(t => {
    const h = t.helpAsked, nm = esc(t.name);
    return '<li class="tc-row"><div class="tc-info"><span class="tc-name">🙋 ' + nm + '</span>' +
      '<span class="tc-meta">' + esc(avatarPrefix(state.members[h.by]) + h.by) + ' · ' + esc(whenLabel(h.at)) + ' · needs help</span></div>' +
      '<div class="tc-actions"><button class="btn-sm" aria-label="OK, helped with ' + nm + '" onclick="window.clearHelp(\'' + jsq(t.id) + '\')">OK</button></div></li>';
  }).join('') + '</ul>';
}

export function toCheckHTML(tasks = state.tasks) {
  const list = waitingChecks(tasks), help = helpHTML(tasks);
  if (!list.length) return help || '<div class="empty">Nothing is waiting for a check.</div>';
  return help + '<ul class="tc-list">' + list.map(t => {
    const p = t.checkPending;
    const x = tickExtras(t, p.at || Date.now(), p);
    const pts = taskPoints(t) * x.mult + x.bonus;
    const who = avatarPrefix(state.members[p.by]) + p.by;
    const id = jsq(t.id), nm = esc(t.name);
    return '<li class="tc-row"><div class="tc-info"><span class="tc-name">' + nm + '</span>' +
      '<span class="tc-meta">' + esc(who) + ' · ' + esc(whenLabel(p.at)) + ' · +' + pts + ' pts</span>' +
      (cleanNote(p.note) ? '<span class="tc-meta tc-note">“' + esc(cleanNote(p.note)) + '”</span>' : '') + '</div>' +
      '<div class="tc-actions">' +
      '<button class="btn-sm btn-accent" aria-label="Looks good: ' + nm + '" onclick="window.approveCheck(\'' + id + '\')">Looks good</button>' +
      '<button class="btn-sm" aria-label="Not yet: ' + nm + '" onclick="window.sendBackCheck(\'' + id + '\')">Not yet</button></div></li>';
  }).join('') + '</ul>';
}

function renderToCheck() {
  const el = document.getElementById('tocheck-list');
  if (el) el.innerHTML = toCheckHTML();
}

// Count on the header button: admins only, never on the TV, hidden at 0.
export function updateToCheckBadge() {
  const b = document.getElementById('btn-tocheck');
  if (!b) return 0;
  const n = !READONLY && adminFn() ? waitingChecks().length + helpRequests().length : 0;
  const c = document.getElementById('tocheck-count');
  if (c) c.textContent = String(n);
  b.setAttribute('aria-label', 'To check (' + n + ')');
  b.classList.toggle('hidden', !n);
  return n;
}

// Called on every snapshot: badge, live modal, and at most one local notification a day.
export function refreshToCheck(isAdminFn) {
  if (isAdminFn) adminFn = isAdminFn;
  const n = updateToCheckBadge();
  const m = document.getElementById('tocheck-modal');
  if (m && !m.classList.contains('hidden')) renderToCheck();
  const w = n ? waitingChecks().length : 0; // the daily notification counts parent checks only
  if (w) runToCheckNotify(w);
}

export function openToCheck(isAdminFn) {
  if (isAdminFn) adminFn = isAdminFn;
  if (READONLY || !adminFn()) return;
  renderToCheck();
  openModal('tocheck-modal');
}
