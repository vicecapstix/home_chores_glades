// Heads-up before a due time (#474): a device-local lead time (localStorage ff_headsup: 0 = off, 15 or 30 minutes).
// notifications.js sends one local notification per chore per day inside that window. Nothing is written to Firebase.
import { READONLY } from './config.js';

const KEY = 'ff_headsup', SEEN = 'ff_headsup_notified';
export const HEADSUP_CHOICES = [0, 15, 30];

export function getHeadsUp() {
  try { const n = Number(localStorage.getItem(KEY)); return HEADSUP_CHOICES.includes(n) ? n : 0; } catch (e) { return 0; }
}
// Returns the stored minutes, or false for a value that is not 0 / 15 / 30.
export function setHeadsUp(n) {
  if (READONLY) return getHeadsUp();
  if (!HEADSUP_CHOICES.includes(n)) return false;
  try { if (n) localStorage.setItem(KEY, String(n)); else localStorage.removeItem(KEY); } catch (e) { return false; }
  return n;
}

export function headsUpSeen(today) {
  try { const v = JSON.parse(localStorage.getItem(SEEN) || 'null'); if (v && v.date === today && Array.isArray(v.ids)) return v.ids; } catch (e) { /* none */ }
  return [];
}
export function markHeadsUpSeen(today, id) {
  try { localStorage.setItem(SEEN, JSON.stringify({ date: today, ids: [...new Set([...headsUpSeen(today), id])] })); } catch (e) { /* storage blocked */ }
}

export function syncHeadsUpButton() {
  const btn = document.getElementById('btn-headsup');
  if (!btn) return;
  btn.classList.toggle('hidden', READONLY || typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted');
  const n = getHeadsUp();
  const text = 'Heads-up before due time: ' + (n ? n + ' min' : 'off') + '. Tap to change';
  btn.title = text; btn.setAttribute('aria-label', text);
}
export function cycleHeadsUp() {
  if (READONLY) return;
  setHeadsUp(HEADSUP_CHOICES[(HEADSUP_CHOICES.indexOf(getHeadsUp()) + 1) % HEADSUP_CHOICES.length]);
  syncHeadsUpButton();
}
