// #500: select mode sets difficulty / category for several chores in one multi-path update.
// Firebase is mocked; no live database.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { state } from '../src/state.js';

const cfg = vi.hoisted(() => ({ READONLY: false, live: true }));
vi.mock('../src/config.js', async orig => ({ ...(await orig()), get READONLY() { return cfg.READONLY; } }));
vi.mock('../src/firebase.js', () => ({ patchPaths: vi.fn().mockResolvedValue(undefined), isLive: () => cfg.live }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
const sel = vi.hoisted(() => ({ ids: new Set(), toggled: 0 }));
vi.mock('../src/render.js', () => ({ getSelectedIds: () => sel.ids, toggleSelectMode: () => { sel.toggled++; } }));
import { patchPaths } from '../src/firebase.js';
import { showToast } from '../src/ui.js';
import { pushUndo } from '../src/undo.js';
import { validBulkFields, applyBulkFields, bulkSetFields } from '../src/bulkfields.js';

const admin = () => true, member = () => false;
beforeEach(() => {
  vi.clearAllMocks(); cfg.READONLY = false; cfg.live = true; sel.ids = new Set(['a', 'b']); sel.toggled = 0;
  state.tasks = {
    a: { id: 'a', name: 'A', difficulty: 'easy', category: 'Kitchen' },
    b: { id: 'b', name: 'B', difficulty: 'hard' },
    c: { id: 'c', name: 'C', difficulty: 'easy' },
  };
  document.body.innerHTML = '<select id="bulk-diff"><option value="">-</option><option value="medium">m</option></select><select id="bulk-cat"><option value="">-</option><option value="none">none</option><option>Garden</option></select>';
});

describe('bulk difficulty and category (#500)', () => {
  it('validates values: bad difficulty or category rejected', () => {
    expect(validBulkFields({ difficulty: 'extreme' })).toBeNull();
    expect(validBulkFields({ category: 'Nope' })).toBeNull();
    expect(validBulkFields({})).toBeNull();
    expect(validBulkFields({ difficulty: 'medium', category: '' })).toEqual({ difficulty: 'medium', category: '' });
  });
  it('one patchPaths with only the selected ids and the changed leaves', async () => {
    expect(await applyBulkFields(['a', 'b'], { difficulty: 'medium', category: 'Garden' }, admin)).toBe(true);
    expect(patchPaths).toHaveBeenCalledTimes(1);
    expect(patchPaths.mock.calls[0][0]).toEqual({
      'tasks/a/difficulty': 'medium', 'tasks/a/category': 'Garden',
      'tasks/b/difficulty': 'medium', 'tasks/b/category': 'Garden',
    });
    expect(state.tasks.c.difficulty).toBe('easy');
  });
  it('unchanged values and missing ids are skipped', async () => {
    await applyBulkFields(['a', 'zzz'], { difficulty: 'easy' }, admin);
    expect(patchPaths).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith('Nothing to change');
  });
  it('invalid value writes nothing', async () => {
    expect(await applyBulkFields(['a'], { difficulty: 'wild' }, admin)).toBe(false);
    expect(patchPaths).not.toHaveBeenCalled();
  });
  it('undo restores each chore\'s previous values', async () => {
    await applyBulkFields(['a', 'b'], { difficulty: 'medium', category: 'Garden' }, admin);
    patchPaths.mockClear();
    await pushUndo.mock.calls[0][0].undo();
    expect(patchPaths.mock.calls[0][0]).toEqual({
      'tasks/a/difficulty': 'easy', 'tasks/a/category': 'Kitchen',
      'tasks/b/difficulty': 'hard', 'tasks/b/category': null,
    });
  });
  it('undo skips a chore deleted in the undo window', async () => {
    await applyBulkFields(['a', 'b'], { difficulty: 'medium' }, admin);
    patchPaths.mockClear(); delete state.tasks.b;
    await pushUndo.mock.calls[0][0].undo();
    expect(patchPaths.mock.calls[0][0]).toEqual({ 'tasks/a/difficulty': 'easy' });
  });
  it('"No category" clears the category', async () => {
    document.getElementById('bulk-cat').value = 'none';
    await bulkSetFields(admin);
    expect(patchPaths.mock.calls[0][0]).toEqual({ 'tasks/a/category': '' });
    expect(sel.toggled).toBe(1);
  });
  it('a failed save changes no local state and offers no undo', async () => {
    patchPaths.mockRejectedValueOnce(new Error('boom'));
    expect(await applyBulkFields(['a'], { difficulty: 'hard' }, admin)).toBe(false);
    expect(state.tasks.a.difficulty).toBe('easy'); expect(pushUndo).not.toHaveBeenCalled();
  });
  it('non-admin does nothing', async () => {
    expect(await applyBulkFields(['a'], { difficulty: 'hard' }, member)).toBe(false);
    document.getElementById('bulk-diff').value = 'medium';
    expect(await bulkSetFields(member)).toBe(false);
    expect(patchPaths).not.toHaveBeenCalled();
  });
  it('cached copy: no write, no state change, no undo, connecting toast', async () => {
    cfg.live = false;
    expect(await applyBulkFields(['a', 'b'], { difficulty: 'medium' }, admin)).toBe(false);
    expect(patchPaths).not.toHaveBeenCalled(); expect(pushUndo).not.toHaveBeenCalled();
    expect(state.tasks.a.difficulty).toBe('easy');
    expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/Still connecting/));
  });
  it('non-admin while cached gets no toast', async () => {
    cfg.live = false;
    expect(await applyBulkFields(['a'], { difficulty: 'hard' }, member)).toBe(false);
    expect(showToast).not.toHaveBeenCalled();
  });
  it('READONLY does nothing', async () => {
    cfg.READONLY = true;
    expect(await applyBulkFields(['a'], { difficulty: 'hard' }, admin)).toBe(false);
    expect(await bulkSetFields(admin)).toBe(false);
    expect(patchPaths).not.toHaveBeenCalled();
  });
  it('the bulk bar has the controls (and it is hidden on the TV by the readonly rule)', async () => {
    const fs = await import('node:fs');
    const html = fs.readFileSync('src/index.html', 'utf8'), css = fs.readFileSync('src/style.css', 'utf8');
    expect(html).toContain('id="bulk-diff"'); expect(html).toContain('window.bulkSetFields()');
    expect(css).toMatch(/body\[data-readonly\][^{]*#bulk-bar/);
  });
});
