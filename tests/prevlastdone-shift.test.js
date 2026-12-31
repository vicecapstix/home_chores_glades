import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';
import { toggleTask } from '../src/tasks.js';
import { computeResumePatch } from '../src/pause.js';
import { computeReturnPatch } from '../src/away.js';
import { lateLabel } from '../src/utils.js';

// #504: ending a pause or away shifts prevLastDone with lastDone, so an untick afterwards
// restores a due status moved on by the pause (not overdue by the whole pause).
vi.mock('../src/firebase.js', () => ({
  writeState: vi.fn().mockResolvedValue(undefined),
  patchTask: vi.fn(async (id, f) => { Object.assign(state.tasks[id], f); }),
  patchMember: vi.fn(async (n, f) => { Object.assign(state.members[n], f); }),
  patchRoot: vi.fn(async f => { Object.assign(state, f); }),
  patchPaths: vi.fn().mockResolvedValue(undefined),
  removeTask: vi.fn(), restoreTask: vi.fn(), patchSubtask: vi.fn(),
  removeHistoryEntry: vi.fn(async m => {
    const h = state.history || []; const idx = h.findIndex(e => e.completedAt === m.completedAt);
    if (idx < 0) return { ok: false, removed: false, rest: h };
    state.history = h.filter((_, i) => i !== idx);
    return { ok: true, removed: true, rest: state.history };
  }),
  appendHistory: vi.fn(async e => { state.history = (state.history || []).concat([e]); return { ok: true }; }),
  adjustMemberPoints: vi.fn(async (n, o) => {
    const m = state.members[n]; m.points += o.pts; m.completedCount = Math.max(0, m.completedCount + o.count);
    return { ok: true };
  }),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));

const admin = () => true;
const DAY = 86400000;
const MON = new Date('2026-05-11T09:00:00').getTime();

function applyPatch(patch) {
  Object.entries(patch).forEach(([k, v]) => {
    const [kind, id, field] = k.split('/');
    if (kind === 'tasks') state.tasks[id][field] = v;
    if (kind === 'members' && field) state.members[id][field] = v;
  });
}

beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers(); vi.setSystemTime(MON);
  state.pause = null;
  state.members = { Al: { name: 'Al', role: 'member', points: 10, weekPoints: 0, weekStart: '2026-05-11',
    completedCount: 4, streak: 3, lastStreakDate: '2026-05-10', badges: [], pinHash: '' } };
  // weekly chore, due tomorrow: last done 6 days ago
  state.tasks = { t1: { id: 't1', name: 'Bins', freq: 'weekly', difficulty: 'easy', done: false,
    lastDone: MON - 6 * DAY, person: 'Al', subtasks: {}, order: 1 } };
  state.history = [];
});
afterEach(() => vi.useRealTimers());

describe('prevLastDone shifts with lastDone (#504)', () => {
  it('resume patch shifts prevLastDone by the same amount, in the same patch', async () => {
    await toggleTask('t1', () => 'Al', admin);
    const prev = state.tasks.t1.prevLastDone;
    expect(prev).toBe(MON - 6 * DAY);
    const pause = { since: MON + DAY, until: '2026-05-25', by: 'Al' };
    const patch = computeResumePatch(pause, state.tasks, state.members, MON + 15 * DAY);
    expect(patch['tasks/t1/lastDone']).toBe(MON + 14 * DAY);
    expect(patch['tasks/t1/prevLastDone']).toBe(prev + 14 * DAY);
  });

  it('end to end: tick, pause 2 weeks, resume, untick -> due today, not 14 days late', async () => {
    await toggleTask('t1', () => 'Al', admin);
    const pause = { since: MON + DAY, until: '2026-05-25', by: 'Al' };
    const resumeAt = MON + 15 * DAY;
    applyPatch(computeResumePatch(pause, state.tasks, state.members, resumeAt));
    vi.setSystemTime(resumeAt);
    await toggleTask('t1', () => 'Al', admin);
    expect(state.tasks.t1.done).toBe(false);
    expect(state.tasks.t1.lastDone).toBe(MON - 6 * DAY + 14 * DAY);
    expect(lateLabel(state.tasks.t1, resumeAt)).toBe('');
  });

  it('away return shifts prevLastDone too, and untick is not overdue', async () => {
    state.members.Al.awaySince = MON + DAY; state.members.Al.awayUntil = '2026-05-24';
    await toggleTask('t1', () => 'Al', admin);
    const endMs = MON + 15 * DAY;
    const patch = computeReturnPatch(state.members.Al, state.tasks, endMs);
    expect(patch['tasks/t1/prevLastDone']).toBe(MON - 6 * DAY + 14 * DAY);
    applyPatch(patch);
    vi.setSystemTime(endMs);
    await toggleTask('t1', () => 'Al', admin);
    expect(lateLabel(state.tasks.t1, endMs)).toBe('');
  });

  it('chores with no prevLastDone (null/0) are untouched', () => {
    state.tasks.t1.prevLastDone = null;
    state.tasks.t2 = { id: 't2', name: 'X', freq: 'weekly', done: true, lastDone: MON - DAY, prevLastDone: 0, person: 'Al' };
    const pause = { since: MON, until: '2026-05-25', by: 'Al' };
    const p = computeResumePatch(pause, state.tasks, state.members, MON + 5 * DAY);
    expect(p).not.toHaveProperty('tasks/t1/prevLastDone');
    expect(p).not.toHaveProperty('tasks/t2/prevLastDone');
    const a = computeReturnPatch({ ...state.members.Al, awaySince: MON }, state.tasks, MON + 5 * DAY);
    expect(a).not.toHaveProperty('tasks/t2/prevLastDone');
  });

  it('expired away merged into a resume shifts prevLastDone by pause + extra away', () => {
    state.tasks.t1.done = true; state.tasks.t1.lastDone = MON - DAY; state.tasks.t1.prevLastDone = MON - 6 * DAY;
    state.members.Al.awaySince = MON - 2 * DAY + 0; state.members.Al.awayUntil = '2026-05-12'; // ended during the pause
    const pause = { since: MON, until: '2026-05-20', by: 'Al' };
    const endMs = MON + 10 * DAY;
    const p = computeResumePatch(pause, state.tasks, state.members, endMs);
    // 10 days of pause + 2 days of away before the pause began (union), uncapped as it ends before the resume
    expect(p['tasks/t1/prevLastDone'] - (MON - 6 * DAY)).toBe(12 * DAY);
  });
});
