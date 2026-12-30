// #512: Download backup must not save a trimmed file while the cached copy is showing.
// Firebase is mocked; no live database.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { state } from '../src/state.js';

const live = { v: true };
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/firebase.js', () => ({ isLive: () => live.v }));
vi.mock('../src/config.js', () => ({ READONLY: false }));
vi.mock('../src/backupreminder.js', () => ({ markBackupDone: vi.fn() }));
import { downloadBackup } from '../src/backup.js';
import { showToast } from '../src/ui.js';
import { markBackupDone } from '../src/backupreminder.js';

let clicks;
beforeEach(() => {
  vi.clearAllMocks();
  live.v = true; clicks = 0;
  state.members = { Al: { name: 'Al', role: 'admin' } };
  state.tasks = {}; state.history = []; state.nextId = 1;
  URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = vi.fn();
  HTMLAnchorElement.prototype.click = () => { clicks++; };
});

describe('download backup while cached (#512)', () => {
  it('cached copy: no file, toast, reminder stays, returns false', () => {
    live.v = false;
    expect(downloadBackup(() => true)).toBe(false);
    expect(clicks).toBe(0);
    expect(markBackupDone).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/Still connecting/));
  });
  it('live: downloads and marks the backup done', () => {
    expect(downloadBackup(() => true)).toBe(true);
    expect(clicks).toBe(1);
    expect(markBackupDone).toHaveBeenCalledTimes(1);
  });
  it('non-admin gets no file, live or cached', () => {
    expect(downloadBackup(() => false)).toBe(false);
    live.v = false;
    expect(downloadBackup(() => false)).toBe(false);
    expect(clicks).toBe(0);
  });
});
