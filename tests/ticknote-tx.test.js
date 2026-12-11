import { describe, it, expect, vi, beforeEach } from 'vitest';

// In-memory fake RTDB (same approach as atomic-history.test.js).
const db = {};
vi.mock('firebase/app', () => ({ initializeApp: vi.fn() }));
vi.mock('firebase/auth', () => ({ getAuth: vi.fn(), signInAnonymously: vi.fn(), onAuthStateChanged: vi.fn() }));
vi.mock('firebase/database', () => ({
  getDatabase: vi.fn(() => ({})), ref: vi.fn((_d, p) => p), onValue: vi.fn(), remove: vi.fn(), set: vi.fn(), update: vi.fn(),
  runTransaction: vi.fn(async (p, fn) => {
    const next = fn(db[p] ?? null);
    if (next === undefined) return { committed: false };
    db[p] = next; return { committed: true };
  }),
}));

let fb;
beforeEach(async () => {
  vi.resetModules();
  Object.keys(db).forEach(k => delete db[k]);
  fb = await import('../src/firebase.js');
  fb.initFirebase();
});
const e = (n, o = {}) => ({ taskId: 't1', taskName: 'Dishes', person: 'Bo', completedAt: n, points: 1, ...o });

describe('noteHistoryEntry (#476)', () => {
  it('sets the note on the matching entry only', async () => {
    db['state/history'] = [e(1), e(2), e(3, { person: 'Al' })];
    const r = await fb.noteHistoryEntry({ taskId: 't1', person: 'Bo', completedAt: 2 }, 'ran out of soap');
    expect(r).toEqual({ ok: true, noted: true });
    expect(db['state/history'].map(h => h.note)).toEqual([undefined, 'ran out of soap', undefined]);
  });
  it('does not write when the entry is gone (unticked) or someone else', async () => {
    db['state/history'] = [e(1)];
    expect((await fb.noteHistoryEntry({ taskId: 't1', person: 'Bo', completedAt: 9 }, 'x')).noted).toBe(false);
    expect((await fb.noteHistoryEntry({ taskId: 't1', person: 'Al', completedAt: 1 }, 'x')).noted).toBe(false);
    expect(db['state/history'][0].note).toBeUndefined();
  });
  it('never overwrites an existing note and skips bonus entries', async () => {
    db['state/history'] = [e(1, { note: 'first' }), e(2, { type: 'bonus' })];
    expect((await fb.noteHistoryEntry({ taskId: 't1', person: 'Bo', completedAt: 1 }, 'second')).noted).toBe(false);
    expect((await fb.noteHistoryEntry({ taskId: 't1', person: 'Bo', completedAt: 2 }, 'x')).noted).toBe(false);
    expect(db['state/history'][0].note).toBe('first');
  });
});

describe('noteCheckPending (#476)', () => {
  const key = 'state/tasks/t1/checkPending';
  it('adds the note while that request is still open', async () => {
    db[key] = { by: 'Bo', at: 5, bonus: 0, mult: 1 };
    expect((await fb.noteCheckPending('t1', 'Bo', 5, 'wet floor')).noted).toBe(true);
    expect(db[key]).toEqual({ by: 'Bo', at: 5, bonus: 0, mult: 1, note: 'wet floor' });
  });
  it('does nothing when the request was approved, sent back, replaced or belongs to someone else', async () => {
    expect((await fb.noteCheckPending('t1', 'Bo', 5, 'x')).noted).toBe(false);
    db[key] = { by: 'Al', at: 5 };
    expect((await fb.noteCheckPending('t1', 'Bo', 5, 'x')).noted).toBe(false);
    db[key] = { by: 'Bo', at: 6 };
    expect((await fb.noteCheckPending('t1', 'Bo', 5, 'x')).noted).toBe(false);
    expect(db[key].note).toBeUndefined();
  });
});
