import { describe, it, expect, vi, beforeEach } from 'vitest';
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import { showToast } from '../src/ui.js';
import { trackWrite, failedIds, setPendingHandler, pendingCount, _resetForTests } from '../src/pending.js';
import { updateSyncChip, retryAllSync } from '../src/syncchip.js';
import { readFileSync } from 'fs';

const chip = () => document.getElementById('btn-sync');
beforeEach(() => {
  vi.clearAllMocks(); _resetForTests();
  document.body.innerHTML = '<button id="btn-sync" class="hidden"><span id="sync-count">0</span></button>';
});

describe('not-synced header chip (#498)', () => {
  it('is hidden at 0 and shows the count with an aria-label while writes are unsynced', () => {
    updateSyncChip(0);
    expect(chip().classList.contains('hidden')).toBe(true);
    setPendingHandler(n => updateSyncChip(n));
    trackWrite('a', () => new Promise(() => {}));
    trackWrite('b', () => new Promise(() => {}));
    expect(pendingCount()).toBe(2);
    expect(chip().classList.contains('hidden')).toBe(false);
    expect(document.getElementById('sync-count').textContent).toBe('2');
    expect(chip().getAttribute('aria-label')).toBe('2 changes not synced. Tap to retry');
    updateSyncChip(1);
    expect(chip().getAttribute('aria-label')).toBe('1 change not synced. Tap to retry');
  });

  it('is a real button in the header markup', () => {
    expect(readFileSync('src/index.html', 'utf8')).toMatch(/<button[^>]*id="btn-sync"[^>]*onclick="window\.retryAllSync\(\)"/);
  });

  it('retries only failed entries and shows one toast', async () => {
    const okOp = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue(1);
    const badOp = vi.fn().mockRejectedValue(new Error('y'));
    await trackWrite('a', okOp).catch(() => {});
    await trackWrite('b', badOp).catch(() => {});
    trackWrite('c', () => new Promise(() => {})); // still in flight: not retried
    expect(failedIds().sort()).toEqual(['a', 'b']);
    await retryAllSync();
    expect(okOp).toHaveBeenCalledTimes(2);
    expect(badOp).toHaveBeenCalledTimes(2);
    expect(showToast).toHaveBeenCalledTimes(1);
    expect(showToast).toHaveBeenCalledWith('Retried 2: 1 saved, 1 still failing');
  });

  it('says so when nothing has failed yet', async () => {
    await retryAllSync();
    expect(showToast).toHaveBeenCalledWith('Still saving, nothing to retry yet');
  });

  it('adds no Firebase import', () => {
    expect(readFileSync('src/syncchip.js', 'utf8')).not.toMatch(/import[^;]*firebase/i);
  });
});
