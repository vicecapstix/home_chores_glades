import { state } from './state.js';
import { READONLY } from './config.js';
import { patchTask, isLive } from './firebase.js';
import { showToast } from './ui.js';

// Member "Need help" (#501): tasks/<id>/helpAsked = { by, at } (one per chore, so data stays bounded).
// A member sets it on their own or an Anyone chore; an admin clears it from the To check list. It is cleared when the
// chore is ticked, reset or reassigned (see tasks.js); the read-time check below also ignores one left on a chore that
// moved to someone else by another path.
const busy = new Set();

export const helpOpen = t => !!t && !t.done && !!t.helpAsked && !!t.helpAsked.by && (!t.person || t.person === t.helpAsked.by);

export function helpRequests(tasks = state.tasks) {
  return Object.values(tasks || {}).filter(helpOpen)
    .sort((a, b) => (a.helpAsked.at || 0) - (b.helpAsked.at || 0) || String(a.id).localeCompare(String(b.id)));
}

export const canAskHelp = (t, me) => !READONLY && !!me && !!t && !t.done && !t.helpAsked && (!t.person || t.person === me);

export async function askHelp(id, currentMemberFn) {
  if (READONLY) return false;
  const t = state.tasks?.[id], me = currentMemberFn();
  if (!canAskHelp(t, me) || !state.members?.[me] || busy.has(id)) return false;
  // While the cached copy shows, patchTask drops the write silently: say so instead of a false success (#216).
  if (!isLive()) { showToast('Still connecting: try again in a moment'); return false; }
  busy.add(id);
  const helpAsked = { by: me, at: Date.now() };
  try { await patchTask(id, { helpAsked }); }
  catch (err) { showToast('Update failed: ' + (err.code || err.message)); return false; }
  finally { busy.delete(id); }
  t.helpAsked = helpAsked;
  showToast('A parent has been asked to help');
  return true;
}

export async function clearHelp(id, isAdminFn) {
  if (READONLY || !isAdminFn()) return false;
  const t = state.tasks?.[id];
  if (!t || !t.helpAsked || busy.has(id)) return false;
  if (!isLive()) { showToast('Still connecting: try again in a moment'); return false; }
  busy.add(id);
  try { await patchTask(id, { helpAsked: null }); }
  catch (err) { showToast('Update failed: ' + (err.code || err.message)); return false; }
  finally { busy.delete(id); }
  delete t.helpAsked;
  return true;
}
