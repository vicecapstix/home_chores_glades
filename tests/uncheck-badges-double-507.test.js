// #507: after ticking A (10th) and B (11th) then unticking both, the 10-completion badge must be gone.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';
import { toggleTask } from '../src/tasks.js';

vi.mock('../src/firebase.js', () => ({
  writeState: vi.fn().mockResolvedValue(undefined),
  patchTask: vi.fn(async (id, f) => { Object.assign(state.tasks[id], f); }),
  patchMember: vi.fn(async (n, f) => { Object.assign(state.members[n], f); }),
  patchRoot: vi.fn(async f => { Object.assign(state, f); }),
  removeTask: vi.fn(), restoreTask: vi.fn(), patchSubtask: vi.fn(),
  removeHistoryEntry: vi.fn(async m => {
    const h = state.history || []; let idx = -1;
    for (let i = h.length - 1; i >= 0; i--) if (h[i].completedAt === m.completedAt && (m.person === undefined || h[i].person === m.person) && (m.taskId === undefined || h[i].taskId === m.taskId) && (m.type === undefined || h[i].type === m.type)) { idx = i; break; }
    if (idx < 0) return { ok: false, removed: false, rest: h };
    state.history = h.filter((_, i) => i !== idx);
    return { ok: true, removed: true, rest: state.history };
  }),
  appendHistory: vi.fn(async e => { state.history = (state.history || []).concat([e]).slice(-500); return { ok: true }; }),
  adjustMemberPoints: vi.fn(async (n, o) => {
    const m = state.members[n];
    m.points += o.pts; m.completedCount = Math.max(0, m.completedCount + o.count);
    return { ok: true };
  }),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));

const admin = () => true;
const DAY = 86400000;
const NOW = new Date('2026-05-13T12:00:00').getTime();
const member = extra => ({ name: 'Alice', role: 'member', points: 50, weekPoints: 0, weekStart: '2026-05-11',
  completedCount: 9, streak: 1, lastStreakDate: '2026-05-12', badges: ['first'], pinHash: '', ...extra });
const chore = (id, order) => ({ id, name: 'Chore ' + id, freq: 'daily', difficulty: 'easy', done: false,
  lastDone: NOW - 3 * DAY, person: 'Alice', subtasks: {}, order });

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers(); vi.setSystemTime(NOW);
  state.tasks = { A: chore('A', 1), B: chore('B', 2) };
  state.history = [];
});
afterEach(() => vi.useRealTimers());

const tick = id => toggleTask(id, () => 'Alice', admin);

describe('double untick takes back the count badge (#507)', () => {
  it.each([['A', 'B'], ['B', 'A']])('tick A then B, untick %s then %s: badges back to before', async (u1, u2) => {
    state.members = { Alice: member() };
    await tick('A'); await tick('B');
    expect(state.members.Alice.completedCount).toBe(11);
    expect(state.members.Alice.badges).toEqual(['first', 'getting_started']);
    await tick(u1); await tick(u2);
    expect(state.members.Alice.completedCount).toBe(9);
    expect(state.members.Alice.badges).toEqual(['first']);
  });

  it('a streak badge earned earlier is not swept by an unrelated untick', async () => {
    state.members = { Alice: member({ completedCount: 20, streak: 1, badges: ['first', 'getting_started', 'on_fire'] }) };
    await tick('A'); await tick('A');
    expect(state.members.Alice.completedCount).toBe(20);
    expect(state.members.Alice.badges).toEqual(['first', 'getting_started', 'on_fire']);
  });

  it('a count badge still valid for the resulting count stays', async () => {
    state.members = { Alice: member({ completedCount: 12, badges: ['first', 'getting_started'] }) };
    await tick('A'); await tick('A'); await tick('B'); await tick('B');
    expect(state.members.Alice.badges).toEqual(['first', 'getting_started']);
  });
});
