import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/firebase.js', () => ({ patchPaths: vi.fn().mockResolvedValue(undefined) }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
vi.mock('../src/modals.js', () => ({ openModal: vi.fn(), closeModal: vi.fn() }));
import { setAwayMembers, localDateStr } from '../src/utils.js';
import { shareOutPlan } from '../src/shareout.js';

const NOW = new Date(2026, 9, 14, 12, 0, 0).getTime(); // Wed 14 Oct 2026, noon
const DAY = 86400000;
const members = { Al: { name: 'Al', role: 'member' }, Bo: { name: 'Bo', role: 'member' } };
const names = ['Al', 'Bo'];
const chore = (id, o = {}) => ({ id, name: 'Chore ' + id, freq: 'daily', person: '', done: false, lastDone: NOW - DAY, order: Number(id.slice(1)), ...o });
const ids = tasks => shareOutPlan(tasks, members, names, NOW).map(p => p.id);

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(NOW); state.members = members; setAwayMembers(members); });
afterEach(() => vi.useRealTimers());

describe('Share out includes chores due today (#491)', () => {
  it('daily chore done yesterday, weekdays chore for Wednesday and a one-off due today are all shared', () => {
    const tasks = {
      t1: chore('t1'),
      t2: chore('t2', { freq: 'weekdays', days: [3], lastDone: NOW - 7 * DAY }),
      t3: chore('t3', { freq: 'once', dueDate: localDateStr(new Date(NOW)), lastDone: 0 }),
    };
    expect(ids(tasks)).toEqual(['t1', 't2', 't3']);
  });
  it('a chore due tomorrow is not shared', () => {
    expect(ids({ t1: chore('t1', { lastDone: NOW }), t2: chore('t2', { freq: 'once', dueDate: localDateStr(new Date(NOW + DAY)), lastDone: 0 }) })).toEqual([]);
  });
  it('done, waiting-for-check, switched-off and skipped chores are still excluded', () => {
    const tasks = {
      t1: chore('t1', { done: true, lastDone: NOW }),
      t2: chore('t2', { checkPending: { by: 'Al', at: NOW } }),
      t3: chore('t3', { offUntil: localDateStr(new Date(NOW + 5 * DAY)) }),
      t4: chore('t4', { skippedAt: NOW - DAY }),
    };
    expect(ids(tasks)).toEqual([]);
  });
  it('already-overdue chores are still shared and order stays round-robin by chore order', () => {
    const plan = shareOutPlan({ t1: chore('t1', { lastDone: NOW - 4 * DAY }), t2: chore('t2') }, members, names, NOW);
    expect(plan.map(p => p.id)).toEqual(['t1', 't2']);
    expect(new Set(plan.map(p => p.member)).size).toBe(2);
  });
});
