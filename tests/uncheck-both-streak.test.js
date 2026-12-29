import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';
import { toggleTask } from '../src/tasks.js';
import { computeResumePatch } from '../src/pause.js';
import { computeReturnPatch } from '../src/away.js';

// In-memory fake DB: helpers apply writes to state like the onValue listener would.
vi.mock('../src/firebase.js', () => ({
  writeState: vi.fn().mockResolvedValue(undefined),
  patchTask: vi.fn(async (id, f) => { Object.assign(state.tasks[id], f); }),
  patchMember: vi.fn(async (n, f) => { Object.assign(state.members[n], f); }),
  patchRoot: vi.fn(async f => { Object.assign(state, f); }),
  patchPaths: vi.fn().mockResolvedValue(undefined),
  removeTask: vi.fn(), restoreTask: vi.fn(), patchSubtask: vi.fn(),
  removeHistoryEntry: vi.fn(async m => {
    const h = state.history || []; let idx = -1;
    for (let i = h.length - 1; i >= 0; i--) if (h[i].completedAt === m.completedAt && (m.person === undefined || h[i].person === m.person) && (m.taskId === undefined || h[i].taskId === m.taskId) && (m.type === undefined || h[i].type === m.type)) { idx = i; break; }
    if (idx < 0) return { ok: false, removed: false, rest: h };
    state.history = h.filter((_, i) => i !== idx);
    return { ok: true, removed: true, rest: state.history };
  }),
  appendHistory: vi.fn(async e => { state.history = (state.history || []).concat([e]); return { ok: true }; }),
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
const MON = new Date('2026-05-11T09:00:00').getTime();

beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers(); vi.setSystemTime(MON);
  state.pause = null;
  state.members = { Al: { name: 'Al', role: 'member', points: 10, weekPoints: 0, weekStart: '2026-05-11',
    completedCount: 4, streak: 3, lastStreakDate: '2026-05-10', freezes: 0, badges: [], pinHash: '' } };
  const mk = (id, n) => ({ id, name: n, freq: 'weekly', difficulty: 'easy', done: false, lastDone: MON - 8 * DAY, person: 'Al', subtasks: {}, order: 1 });
  state.tasks = { tA: mk('tA', 'Bins'), tB: mk('tB', 'Dishes') };
  state.history = [];
});
afterEach(() => vi.useRealTimers());

const streakBack = () => {
  expect(state.members.Al.streak).toBe(3);
  expect(state.members.Al.lastStreakDate).toBe('2026-05-10');
  expect(state.members.Al.freezes || 0).toBe(0);
};

describe('unticking both of a day\'s ticks gives the streak back (#503)', () => {
  it('untick A then B restores the streak from before A', async () => {
    await toggleTask('tA', () => 'Al', admin);
    await toggleTask('tB', () => 'Al', admin);
    expect(state.members.Al.streak).toBe(4);
    await toggleTask('tA', () => 'Al', admin);
    expect(state.members.Al.streak).toBe(4); // B still counts today
    await toggleTask('tB', () => 'Al', admin);
    streakBack();
  });

  it('untick B then A restores the streak too', async () => {
    await toggleTask('tA', () => 'Al', admin);
    await toggleTask('tB', () => 'Al', admin);
    await toggleTask('tB', () => 'Al', admin);
    expect(state.members.Al.streak).toBe(4);
    await toggleTask('tA', () => 'Al', admin);
    streakBack();
  });

  it('unticking only one of the two keeps today\'s streak', async () => {
    await toggleTask('tA', () => 'Al', admin);
    await toggleTask('tB', () => 'Al', admin);
    await toggleTask('tA', () => 'Al', admin);
    expect(state.members.Al.streak).toBe(4);
    expect(state.members.Al.lastStreakDate).toBe('2026-05-11');
  });
});
