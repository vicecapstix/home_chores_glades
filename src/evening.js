// Evening reminder (#497): a device-local time (localStorage ff_evening, off by default). Once per local day at or
// after it, notifications.js shows one "Bo - 2 chores still to do today". Nothing is written to or read from Firebase.
import { READONLY } from './config.js';
import { parseTime, fmtTime } from './morning.js';

const KEY = 'ff_evening', SENT = 'ff_evening_sent';
export const EVENING_WINDOW = 180; // minutes after the set time in which the reminder may still fire

// { time: minutes after midnight } or null when off.
export function getEvening() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && Number.isInteger(v.time) && v.time >= 0 && v.time < 1440) return { time: v.time };
  } catch (e) { /* corrupt or blocked: off */ }
  return null;
}
// '' turns it off; returns the stored value, or false for an invalid time.
export function setEvening(text) {
  if (READONLY) return getEvening();
  const t = String(text || '').trim();
  try {
    if (!t) { localStorage.removeItem(KEY); return null; }
    const time = parseTime(t);
    if (time === null) return false;
    localStorage.setItem(KEY, JSON.stringify({ time }));
    return { time };
  } catch (e) { return false; }
}

export const eveningSentToday = today => { try { return localStorage.getItem(SENT) === today; } catch (e) { return false; } };
export const markEveningSent = today => { try { localStorage.setItem(SENT, today); } catch (e) { /* storage blocked */ } };

export function syncEveningButton() {
  const btn = document.getElementById('btn-evening');
  if (!btn) return;
  btn.classList.toggle('hidden', READONLY || typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted');
  const m = getEvening();
  const text = 'Evening reminder: ' + (m ? fmtTime(m.time) : 'off') + '. Tap to change';
  btn.title = text; btn.setAttribute('aria-label', text);
}
export function chooseEvening() {
  if (READONLY) return;
  const m = getEvening();
  const v = window.prompt('Evening reminder time on this device (HH:MM, e.g. 18:30). Leave empty to turn it off.', m ? fmtTime(m.time) : '');
  if (v === null) return;
  if (setEvening(v) === false) window.alert('Please type a time like 18:30');
  syncEveningButton();
}
