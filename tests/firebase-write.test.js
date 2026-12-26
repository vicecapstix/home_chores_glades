import { describe, it, expect, vi, beforeEach } from 'vitest';

const set = vi.fn().mockResolvedValue(undefined);
vi.mock('firebase/app', () => ({ initializeApp: vi.fn() }));
vi.mock('firebase/auth', () => ({ getAuth: vi.fn(), signInAnonymously: vi.fn(), onAuthStateChanged: vi.fn() }));
vi.mock('firebase/database', () => ({
  getDatabase: vi.fn(() => ({})), ref: vi.fn((_d, p) => p), set: (...a) => set(...a),
  remove: vi.fn(), update: vi.fn(), onValue: vi.fn(), runTransaction: vi.fn(),
}));

let fb, state;
beforeEach(async () => {
  vi.resetModules(); set.mockClear();
  state = (await import('../src/state.js')).state;
  fb = await import('../src/firebase.js');
  fb.initFirebase();
  Object.assign(state, { members: {}, tasks: {}, history: [], nextId: 3, templates: {}, rewards: {}, redemptions: {} });
});

describe('redemptions and atomic points', () => {
  it('spendPoints transaction aborts below cost and subtracts otherwise', async () => {
    const { runTransaction } = await import('firebase/database');
    runTransaction.mockImplementation(async (_r, fn) => ({ committed: fn(10) !== undefined }));
    expect(await fb.spendPoints('Al', 20)).toBe(false);
    expect(await fb.spendPoints('Al', 10)).toBe(true);
    let seen;
    // only the points transaction (the `spent` bookkeeping runs on its own path, #347)
    runTransaction.mockImplementation(async (r, fn) => { if (String(r).endsWith('/points')) seen = fn(10); return { committed: true }; });
    await fb.spendPoints('Al', 4);
    expect(seen).toBe(6);
    await fb.refundPoints('Al', 4);
    expect(seen).toBe(14);
  });
});
