// #469: writeState() set the whole of /state from a fixed key list, so any caller would wipe keys it did not list
// (teamGoal, doublePoints, bonusChore, pocketMoney, nudges, rewardIdeas, ...). It must not exist, and the docs must not recommend it.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const set = vi.fn().mockResolvedValue(undefined);
vi.mock('firebase/app', () => ({ initializeApp: vi.fn() }));
vi.mock('firebase/auth', () => ({ getAuth: vi.fn(), signInAnonymously: vi.fn(), onAuthStateChanged: vi.fn() }));
vi.mock('firebase/database', () => ({
  getDatabase: vi.fn(() => ({})), ref: vi.fn((_d, p) => p), set: (...a) => set(...a),
  remove: vi.fn(), update: vi.fn(), onValue: vi.fn(), runTransaction: vi.fn(),
}));

const here = dirname(fileURLToPath(import.meta.url));
const read = p => readFileSync(resolve(here, p), 'utf8');

describe('no whole-/state write helper (#469)', () => {
  beforeEach(() => { vi.resetModules(); set.mockClear(); });

  it('firebase.js does not export writeState', async () => {
    const fb = await import('../src/firebase.js');
    expect(fb.writeState).toBeUndefined();
  });

  it('no src module calls or imports writeState', () => {
    for (const f of ['firebase.js', 'main.js', 'tasks.js', 'members.js', 'ui.js', 'auth.js', 'restore.js']) {
      expect(read('../src/' + f), f).not.toMatch(/writeState/);
    }
  });

  it('CLAUDE.md points to multi-path patchPaths, not writeState', () => {
    const doc = read('../CLAUDE.md');
    expect(doc).not.toMatch(/writeState/);
    expect(doc).toMatch(/patchPaths/);
  });
});
