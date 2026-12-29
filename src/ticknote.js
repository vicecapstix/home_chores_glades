// Tick note (#476): after a member ticks their own chore they may add a short note ("ran out of soap").
// Saved on that history entry (or on the pending parent check); shown in History and To check.
import { READONLY } from './config.js';
import { noteHistoryEntry, noteCheckPending } from './firebase.js';
import { showToast } from './ui.js';

export const NOTE_MAX = 100;
export const NOTE_WINDOW_MS = 10 * 60 * 1000;

// Plain text 1..NOTE_MAX chars after collapsing whitespace, else ''.
export function cleanNote(s) {
  const t = typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '';
  return t.length <= NOTE_MAX ? t : '';
}

let _me = () => '', _offer = null, _timer = null;
export function initTickNote(currentMemberFn) { _me = currentMemberFn; }

const el = id => document.getElementById(id);
export function hideTickNote() {
  clearTimeout(_timer); _offer = null;
  const bar = el('ticknote-bar');
  if (bar) bar.classList.add('hidden');
}

// info: { kind: 'history' | 'check', taskId, taskName, person, at }. Only the member who ticked is asked.
export function offerTickNote(info) {
  if (READONLY || !info || !info.person || info.person !== _me()) return;
  const bar = el('ticknote-bar');
  if (!bar) return;
  clearTimeout(_timer);
  _offer = info;
  el('ticknote-input').value = '';
  el('ticknote-label').textContent = 'Add a note about ' + info.taskName + '?';
  bar.classList.remove('hidden');
  _timer = setTimeout(hideTickNote, NOTE_WINDOW_MS);
}

export async function saveTickNote(text, now = Date.now()) {
  if (READONLY || !_offer) return false;
  const o = _offer;
  if (!o.person || o.person !== _me()) { hideTickNote(); return false; }
  if (now - o.at > NOTE_WINDOW_MS) { hideTickNote(); showToast('Too late to add a note'); return false; }
  const raw = text === undefined ? (el('ticknote-input') || {}).value : text;
  const note = cleanNote(raw);
  if (!note) { showToast(String(raw || '').trim() ? 'Notes can be up to ' + NOTE_MAX + ' characters' : 'Type a note first'); return false; }
  try {
    const r = o.kind === 'check' ? await noteCheckPending(o.taskId, o.person, o.at, note) : await noteHistoryEntry({ taskId: o.taskId, person: o.person, completedAt: o.at }, note);
    if (!r.noted) { showToast('Could not save the note'); return false; }
    hideTickNote(); showToast('Note saved');
    return true;
  } catch (err) {
    showToast('Note failed: ' + (err.code || err.message));
    return false;
  }
}
