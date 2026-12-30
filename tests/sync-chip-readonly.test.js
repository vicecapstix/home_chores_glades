import { describe, it, expect, vi } from 'vitest';
vi.mock('../src/config.js', async (orig) => ({ ...(await orig()), READONLY: true }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import { showToast } from '../src/ui.js';
import { trackWrite } from '../src/pending.js';
import { updateSyncChip, retryAllSync } from '../src/syncchip.js';

describe('not-synced chip on the TV (READONLY, #498)', () => {
  it('stays hidden and retry does nothing', async () => {
    document.body.innerHTML = '<button id="btn-sync" class="hidden"><span id="sync-count">0</span></button>';
    await trackWrite('a', () => Promise.reject(new Error('x'))).catch(() => {});
    updateSyncChip(3);
    expect(document.getElementById('btn-sync').classList.contains('hidden')).toBe(true);
    await retryAllSync();
    expect(showToast).not.toHaveBeenCalled();
  });
});
