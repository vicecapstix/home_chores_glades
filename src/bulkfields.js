// Select mode: set difficulty and/or category on every selected chore at once (#500).
// One multi-path update of tasks/<id>/difficulty and tasks/<id>/category only, with undo.
import { state } from './state.js';
import { READONLY, CATEGORIES } from './config.js';
import { patchPaths, isLive } from './firebase.js';
import { showToast } from './ui.js';
import { pushUndo } from './undo.js';
import { getSelectedIds, toggleSelectMode } from './render.js';

export const DIFFICULTIES = ['easy', 'medium', 'hard'];

// Pure: keep only valid fields. difficulty: one of DIFFICULTIES; category: one of CATEGORIES or '' (none).
// undefined / null = leave alone. Returns null when nothing valid is left.
export function validBulkFields({ difficulty, category } = {}) {
  const out = {};
  if (difficulty != null && difficulty !== '') {
    if (!DIFFICULTIES.includes(difficulty)) return null;
    out.difficulty = difficulty;
  }
  if (category != null) {
    if (category !== '' && !CATEGORIES.includes(category)) return null;
    out.category = category;
  }
  return Object.keys(out).length ? out : null;
}

export async function applyBulkFields(ids, fields, isAdminFn) {
  if (READONLY || !isAdminFn()) return false;
  // While the cached copy shows, patchPaths drops the write silently: say so instead of a false success (#216).
  if (!isLive()) { showToast('Still connecting: try again in a moment'); return false; }
  const v = validBulkFields(fields);
  if (!v) { showToast('Pick a difficulty or a category'); return false; }
  const paths = {}, prev = {};
  for (const id of ids) {
    const t = state.tasks?.[id];
    if (!t) continue;
    for (const [k, val] of Object.entries(v)) {
      if ((t[k] || '') === val) continue;
      (prev[id] = prev[id] || {})[k] = t[k] ?? null;
      paths['tasks/' + id + '/' + k] = val;
    }
  }
  const n = Object.keys(prev).length;
  if (!n) { showToast('Nothing to change'); return false; }
  try {
    await patchPaths(paths);
  } catch (err) { showToast('Save failed: ' + (err.code || err.message)); return false; }
  for (const [id, f] of Object.entries(prev)) for (const k of Object.keys(f)) state.tasks[id][k] = v[k];
  pushUndo({
    label: n + ' chore' + (n > 1 ? 's' : '') + ' changed',
    undo: async () => {
      const back = {};
      for (const [id, f] of Object.entries(prev)) {
        if (!state.tasks?.[id]) continue; // deleted in the undo window
        for (const [k, val] of Object.entries(f)) back['tasks/' + id + '/' + k] = val;
      }
      if (Object.keys(back).length) await patchPaths(back);
    },
  });
  showToast('Updated ' + n + ' chore' + (n > 1 ? 's' : ''));
  return true;
}

// Reads the two selects in the bulk bar. 'none' in the category select clears the category.
export async function bulkSetFields(isAdminFn) {
  if (READONLY || !isAdminFn()) return false;
  const ids = [...getSelectedIds()];
  if (!ids.length) return false;
  const d = document.getElementById('bulk-diff')?.value || '';
  const c = document.getElementById('bulk-cat')?.value || '';
  const ok = await applyBulkFields(ids, { difficulty: d, category: c === '' ? undefined : c === 'none' ? '' : c }, isAdminFn);
  if (ok) toggleSelectMode();
  return ok;
}
