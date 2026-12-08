import { describe, it, expect, vi, beforeEach } from 'vitest';

// #465 review fix: run the REAL claimTaskPerson transaction (src/firebase.js) on an in-memory fake RTDB.
const db = {};
vi.mock('firebase/app', () => ({ initializeApp: vi.fn() }));
vi.mock('firebase/auth', () => ({ getAuth: vi.fn(), signInAnonymously: vi.fn(), onAuthStateChanged: vi.fn() }));
vi.mock('firebase/database', () => ({
  getDatabase: vi.fn(() => ({})), ref: vi.fn((_d, p) => p), onValue: vi.fn(), remove: vi.fn(),
  set: vi.fn(), update: vi.fn(),
  runTransaction: vi.fn(async (p, fn) => {
    const next = fn(db[p] ?? null);
    if (next === undefined) return { committed: false, snapshot: { val: () => db[p] ?? null } };
    db[p] = next; return { committed: true, snapshot: { val: () => next } };
  }),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));

const P = 'state/tasks/t1';
let fb;

beforeEach(async () => {
  vi.resetModules(); vi.clearAllMocks();
  Object.keys(db).forEach(k => delete db[k]);
  fb = await import('../src/firebase.js');
  fb.initFirebase();
  fb.setWritesEnabled(true);
});

describe('real claimTaskPerson transaction (#465)', () => {
  it('claims a free, not-done chore and keeps its other fields', async () => {
    db[P] = { id: 't1', name: 'Dishes', person: '', done: false };
    expect(await fb.claimTaskPerson('t1', 'Bo')).toEqual({ ok: true });
    expect(db[P]).toEqual({ id: 't1', name: 'Dishes', person: 'Bo', done: false });
  });
  it('loses to a server copy that already has an owner and leaves it unchanged', async () => {
    db[P] = { id: 't1', name: 'Dishes', person: 'Al', done: false };
    expect(await fb.claimTaskPerson('t1', 'Bo')).toEqual({ ok: false, by: 'Al' });
    expect(db[P].person).toBe('Al');
  });
  it('loses to a server copy that is already done', async () => {
    db[P] = { id: 't1', name: 'Dishes', person: '', done: true };
    expect(await fb.claimTaskPerson('t1', 'Bo')).toEqual({ ok: false, done: true });
    expect(db[P].person).toBe('');
  });
  it('does not write when cached/offline (writes disabled)', async () => {
    db[P] = { id: 't1', person: '', done: false };
    fb.setWritesEnabled(false);
    await expect(fb.claimTaskPerson('t1', 'Bo')).rejects.toMatchObject({ code: 'offline' });
    expect(db[P].person).toBe('');
  });
});
