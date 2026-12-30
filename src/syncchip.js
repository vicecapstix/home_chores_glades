// Header chip "N not synced" with Retry all (#498). In-memory counts only: no Firebase paths, no reads.
import { READONLY } from './config.js';
import { pendingCount, failedIds, retrySync } from './pending.js';
import { showToast } from './ui.js';

// Shown only while writes are unsynced; never on the TV.
export function updateSyncChip(n = pendingCount(), doc = document) {
  const b = doc.getElementById('btn-sync');
  if (!b) return;
  const show = !READONLY && n > 0;
  const c = doc.getElementById('sync-count');
  if (c) c.textContent = String(n);
  b.setAttribute('aria-label', n + (n === 1 ? ' change' : ' changes') + ' not synced. Tap to retry');
  b.classList.toggle('hidden', !show);
}

export async function retryAllSync() {
  if (READONLY) return;
  const ids = failedIds();
  if (!ids.length) { showToast('Still saving, nothing to retry yet'); return; }
  const results = await Promise.all(ids.map(id => retrySync(id)));
  const ok = results.filter(Boolean).length;
  showToast(ok === ids.length ? 'Retried ' + ok + ': all saved' : 'Retried ' + ids.length + ': ' + ok + ' saved, ' + (ids.length - ok) + ' still failing');
}
