// #463: a tick during a house pause bridges the paused days, and the streak stays visible during the pause.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';
import { nextStreak, currentStreak, setPauseUntil } from '../src/utils.js';

vi.mock('../src/firebase.js', () => ({
  writeState: vi.fn(), patchRoot: vi.fn(), patchPaths: vi.fn(), removeTask: vi.fn(), restoreTask: vi.fn(), patchSubtask: vi.fn(),
  patchTask: vi.fn(async (id, f) => { Object.assign(state.tasks[id], f); }),
  patchMember: vi.fn(async (n, f) => { Object.assign(state.members[n], f); }),
  adjustMemberPoints: vi.fn(async (n, o) => { state.members[n].points += o.pts; state.members[n].completedCount += o.count; return { ok: true }; }),
  appendHistory: vi.fn(async e => { state.history = (state.history || []).concat([e]); return { ok: true }; }),
  removeHistoryEntry: vi.fn(async () => { state.history = []; return { ok: true, removed: true, rest: [] }; }),
  takeCheckPending: vi.fn(),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
import { toggleTask } from '../src/tasks.js';

const at = (d, h = 12) => new Date(2026, 9, d, h).getTime(); // Oct 2026, local
const SINCE = at(5, 15); // paused Mon 5 Oct 15:00
const mem = o => ({ name: 'Bo', streak: 10, lastStreakDate: '2026-10-05', freezes: 0, ...o });
afterEach(() => { setPauseUntil(''); vi.useRealTimers(); });

describe('nextStreak inside a pause (#463)', () => {
  beforeEach(() => setPauseUntil('2026-10-10', SINCE));
  it('continues the streak when the last tick was on the pause start day', () => {
    expect(nextStreak(mem(), at(8), true).streak).toBe(11);
  });
  it('continues it when the last tick was the day before the pause started', () => {
    expect(nextStreak(mem({ lastStreakDate: '2026-10-04' }), at(8), true).streak).toBe(11);
  });
  it('restarts when the last tick was older than the day before the pause', () => {
    expect(nextStreak(mem({ lastStreakDate: '2026-10-03' }), at(8), true).streak).toBe(1);
  });
  it('is unchanged when the pause start is unknown', () => {
    setPauseUntil('2026-10-10');
    expect(nextStreak(mem(), at(8), true).streak).toBe(1);
  });
  it('is unchanged outside a pause', () => {
    setPauseUntil('');
    expect(nextStreak(mem(), at(8)).streak).toBe(1);
  });
});

describe('currentStreak inside a pause (#463)', () => {
  it('shows the stored streak while paused', () => {
    setPauseUntil('2026-10-10', SINCE);
    expect(currentStreak(mem(), at(8))).toBe(10);
  });
  it('shows 0 when the last tick was before the day before the pause', () => {
    setPauseUntil('2026-10-10', SINCE);
    expect(currentStreak(mem({ lastStreakDate: '2026-10-03' }), at(8))).toBe(0);
  });
  it('shows 0 after the pause when nothing was shifted', () => {
    setPauseUntil('');
    expect(currentStreak(mem(), at(12))).toBe(0);
  });
});

describe('tick and untick inside a pause (#463)', () => {
  it('bridges the streak on tick and restores it on untick', async () => {
    vi.useFakeTimers(); vi.setSystemTime(at(8));
    state.pause = { since: SINCE, until: '2026-10-10', by: 'Bo' };
    setPauseUntil('2026-10-10', SINCE);
    state.members = { Bo: { name: 'Bo', role: 'member', points: 10, weekPoints: 0, weekStart: '2026-10-05', completedCount: 4, streak: 10, lastStreakDate: '2026-10-05', badges: [], pinHash: '' } };
    state.tasks = { t1: { id: 't1', name: 'Bins', freq: 'weekly', difficulty: 'easy', done: false, lastDone: at(1), person: 'Bo', subtasks: {}, order: 1 } };
    state.history = [];
    await toggleTask('t1', () => 'Bo', () => true);
    expect(state.members.Bo.streak).toBe(11);
    expect(state.members.Bo.lastStreakDate).toBe('2026-10-08');
    await toggleTask('t1', () => 'Bo', () => true);
    expect(state.members.Bo.streak).toBe(10);
    expect(state.members.Bo.lastStreakDate).toBe('2026-10-05');
  });
});
