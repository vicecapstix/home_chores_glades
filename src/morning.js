// Morning reminder (#437): a device-local time (localStorage ff_morning, off by default). Once per local day at or
// after it, notifications.js shows one "Good morning Bo - 3 chores today". Nothing is written to Firebase.
import { READONLY } from './config.js';
import { dueStatus } from './utils.js';

const KEY = 'ff_morning', SENT = 'ff_morning_sent';
export const MORNING_WINDOW = 240; // minutes after the set time in which the reminder may still fire

export function parseTime(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return +m[1] * 60 + +m[2];
}
export const fmtTime = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');

// { time: minutes after midnight } or null when off.
export function getMorning() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && Number.isInteger(v.time) && v.time >= 0 && v.time < 1440) return { time: v.time };
  } catch (e) { /* corrupt or blocked: off */ }
  return null;
}
// '' turns it off; returns the stored value, or false for an invalid time.
export function setMorning(text) {
  if (READONLY) return getMorning();
  const t = String(text || '').trim();
  try {
    if (!t) { localStorage.removeItem(KEY); return null; }
    const time = parseTime(t);
    if (time === null) return false;
    localStorage.setItem(KEY, JSON.stringify({ time }));
    return { time };
  } catch (e) { return false; }
}

// The member's own chores that are due today or already overdue.
export function countDueToday(tasks, me, now = Date.now()) {
  if (!me) return 0;
  return Object.values(tasks || {}).filter(t => !t.done && t.person === me && ['overdue', 'soon'].includes(dueStatus(t, now))).length;
}
export const morningSentToday = today => { try { return localStorage.getItem(SENT) === today; } catch (e) { return false; } };
export const markMorningSent = today => { try { localStorage.setItem(SENT, today); } catch (e) { /* storage blocked */ } };

export function syncMorningButton() {
  const btn = document.getElementById('btn-morning');
  if (!btn) return;
  btn.classList.toggle('hidden', READONLY || typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted');
  const m = getMorning();
  const text = 'Morning reminder: ' + (m ? fmtTime(m.time) : 'off') + '. Tap to change';
  btn.title = text; btn.setAttribute('aria-label', text);
}
export function chooseMorning() {
  if (READONLY) return;
  const m = getMorning();
  const v = window.prompt('Morning reminder time on this device (HH:MM, e.g. 07:30). Leave empty to turn it off.', m ? fmtTime(m.time) : '');
  if (v === null) return;
  if (setMorning(v) === false) window.alert('Please type a time like 07:30');
  syncMorningButton();
}
