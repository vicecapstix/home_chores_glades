import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/auth.js', () => ({ isAdmin: () => true }));
vi.mock('../src/firebase.js', () => ({
  writeState: vi.fn(), patchRoot: vi.fn(), removeTask: vi.fn(), restoreTask: vi.fn(), patchSubtask: vi.fn(),
  patchMember: vi.fn(async (n, f) => { Object.assign(state.members[n], f); }),
  patchPaths: vi.fn().mockResolvedValue(undefined),
  patchTask: vi.fn(async (id, f) => { Object.assign(state.tasks[id], f); }),
  takeCheckPending: vi.fn(async id => { const p = state.tasks[id].checkPending || null; if (p) state.tasks[id].checkPending = null; return p; }),
  adjustMemberPoints: vi.fn(async (n, o) => { state.members[n].points = (state.members[n].points || 0) + o.pts; return { ok: true, reason: '' }; }),
  appendHistory: vi.fn(async e => { state.history = (state.history || []).concat([e]); return { ok: true }; }),
  removeHistoryEntry: vi.fn(async m => {
    const h = state.history || []; const i = h.findIndex(e => e.completedAt === m.completedAt && e.person === m.person);
    if (i < 0) return { ok: false, removed: false, rest: h };
    state.history = h.filter((_, k) => k !== i);
    return { ok: true, removed: true, rest: state.history };
  }),
}));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import { approveCheck, toggleTask } from '../src/tasks.js';

const at = (d, h) => new Date(2026, 9, d, h).getTime(); // d counts from October (31 + n = November)
const SUN = at(32, 20), MON_TICK = at(33, 20), TUE_TICK = at(34, 8), TUE_APPROVE = at(34, 9);
const adm = () => true, me = () => 'Ann';
const hist = ts => ({ taskId: 'x', taskName: 'x', person: 'Bo', completedAt: ts, points: 1 });

beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers(); vi.setSystemTime(TUE_APPROVE);
  // Bo: streak 5 (Wed 28 Oct - Sun 1 Nov), skipped Mon (needs-check chore waiting), ticked Tue -> streak 1
  state.history = [at(28, 18), at(29, 18), at(30, 18), at(31, 18), SUN, TUE_TICK].map(hist);
  state.members = { Ann: { name: 'Ann', role: 'admin' },
    Bo: { name: 'Bo', role: 'member', points: 0, completedCount: 6, streak: 1, lastStreakDate: '2026-11-03', freezes: 0, badges: [] } };
  state.tasks = { a: { id: 'a', name: 'Bathroom', freq: 'weekly', person: 'Bo', done: false, lastDone: MON_TICK - 9 * 86400000, difficulty: 'medium', needsCheck: true, checkPending: { by: 'Bo', at: MON_TICK } } };
  document.body.innerHTML = '<div id="toast"></div>';
});
afterEach(() => vi.useRealTimers());

describe('late approval bridging a streak gap (#505)', () => {
  it("Sun-Mon(approved Tue)-Tue gives streak 7, as if approved instantly", async () => {
    await approveCheck('a', adm, me);
    expect(state.members.Bo.streak).toBe(7);
    expect(state.members.Bo.lastStreakDate).toBe('2026-11-03');
  });

  it('a late approval that does not bridge a gap leaves the streak unchanged', async () => {
    state.members.Bo.streak = 3; state.members.Bo.lastStreakDate = '2026-11-03'; // Sun, Mon, Tue already counted
    await approveCheck('a', adm, me);
    expect(state.members.Bo.streak).toBe(3);
    state.tasks.a.done = false; state.tasks.a.checkPending = { by: 'Bo', at: at(30, 20) }; // Fri tick, 3 days before the streak start
    state.members.Bo.streak = 1;
    await approveCheck('a', adm, me);
    expect(state.members.Bo.streak).toBe(1);
  });

  it('unticking the approved chore afterwards restores the streak (no inflation)', async () => {
    await approveCheck('a', adm, me);
    expect(state.members.Bo.streak).toBe(7);
    await toggleTask('a', () => 'Ann', adm);
    expect(state.tasks.a.done).toBe(false);
    expect(state.members.Bo.streak).toBe(1);
    expect(state.members.Bo.lastStreakDate).toBe('2026-11-03');
  });

  it('week points still go to the tick week (#272)', async () => {
    const { adjustMemberPoints } = await import('../src/firebase.js');
    await approveCheck('a', adm, me);
    expect(adjustMemberPoints.mock.calls[0][1].countWeek).toBe(true); // tick Mon 2 Nov and approval are in the same week
    expect(state.tasks.a.lastDoneWeek).toBe('2026-11-02');
  });
});
