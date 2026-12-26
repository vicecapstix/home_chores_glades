import { describe, it, expect, vi, beforeEach } from 'vitest';

// #496: claiming a chore that an admin deleted at the same moment must say so, not "Save failed: Cannot set properties".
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
const toast = vi.fn();
vi.mock('../src/ui.js', () => ({ showToast: (...a) => toast(...a) }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));

let fb, tasks, state;
beforeEach(async () => {
  vi.resetModules(); vi.clearAllMocks();
  Object.keys(db).forEach(k => delete db[k]);
  fb = await import('../src/firebase.js');
  fb.initFirebase();
  fb.setWritesEnabled(true);
  state = (await import('../src/state.js')).state;
  tasks = await import('../src/tasks.js');
});

describe('claimTaskPerson when the chore is gone (#496)', () => {
  it('reports gone and writes nothing', async () => {
    expect(await fb.claimTaskPerson('t1', 'Bo')).toEqual({ ok: false, gone: true });
    expect(db['state/tasks/t1'] ?? null).toBeNull(); // the fake DB stores the committed null
  });
  it('still claims a free chore and still loses the #465 race', async () => {
    db['state/tasks/t1'] = { id: 't1', person: '', done: false };
    expect(await fb.claimTaskPerson('t1', 'Bo')).toEqual({ ok: true });
    expect(await fb.claimTaskPerson('t1', 'Al')).toEqual({ ok: false, by: 'Bo' });
  });
});

describe('claimTask when the chore is gone (#496)', () => {
  beforeEach(() => {
    state.members = { Bo: { name: 'Bo', role: 'member' } };
    state.tasks = { t1: { id: 't1', name: 'Dishes', person: '', done: false } };
  });
  it('shows "This chore was removed" when the server copy is gone', async () => {
    await tasks.claimTask('t1', () => 'Bo');
    expect(toast).toHaveBeenCalledWith('This chore was removed');
    expect(toast).not.toHaveBeenCalledWith(expect.stringContaining('Save failed'));
  });
  it('does not throw when the local chore vanished while the claim was in flight', async () => {
    db['state/tasks/t1'] = { id: 't1', person: '', done: false };
    const p = tasks.claimTask('t1', () => 'Bo');
    delete state.tasks.t1; // snapshot from the admin's delete arrives mid-claim
    await p;
    expect(toast).not.toHaveBeenCalledWith(expect.stringContaining('Save failed'));
  });
  it('claims normally and sets the owner locally', async () => {
    db['state/tasks/t1'] = { id: 't1', person: '', done: false };
    await tasks.claimTask('t1', () => 'Bo');
    expect(state.tasks.t1.person).toBe('Bo');
  });
});
