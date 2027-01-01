import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/firebase.js', () => ({ patchPaths: vi.fn().mockResolvedValue(undefined) }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
vi.mock('../src/modals.js', () => ({ openModal: vi.fn(), closeModal: vi.fn() }));
import { patchPaths } from '../src/firebase.js';
import { pushUndo } from '../src/undo.js';
import { setAwayMembers, getWeekStart } from '../src/utils.js';
import { openShareOut, confirmShareOut } from '../src/shareout.js';

const NOW = new Date(2026, 9, 14, 12, 0, 0).getTime();
const DAY = 86400000;
const admin = () => true;
const chore = (id, o = {}) => ({ id, name: 'Chore ' + id, freq: 'daily', person: '', done: false, lastDone: NOW - 3 * DAY, order: Number(id.slice(1)), ...o });

beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers(); vi.setSystemTime(NOW);
  const wk = getWeekStart();
  state.members = { Al: { name: 'Al', role: 'member', weekPoints: 1, weekStart: wk }, Bo: { name: 'Bo', role: 'member', weekPoints: 5, weekStart: wk } };
  state.tasks = { t1: chore('t1'), t2: chore('t2'), t3: chore('t3') };
  setAwayMembers(state.members);
  document.body.innerHTML = '<div id="shareout-list"></div><button id="shareout-confirm" class="hidden"></button>';
});
afterEach(() => vi.useRealTimers());

async function shared() {
  openShareOut(admin); await confirmShareOut(admin);
  patchPaths.mockClear();
  return pushUndo.mock.calls[0][0].undo;
}

describe('Share out undo only reverts what it set (#506)', () => {
  it('normal undo clears every shared chore in one multi-path write', async () => {
    const undo = await shared();
    await undo();
    expect(patchPaths).toHaveBeenCalledTimes(1);
    expect(patchPaths.mock.calls[0][0]).toEqual({ 'tasks/t1/person': '', 'tasks/t2/person': '', 'tasks/t3/person': '' });
  });
  it('a chore deleted meanwhile is not recreated, and a reassigned one is left alone', async () => {
    const undo = await shared();
    const p1 = state.tasks.t1.person;
    delete state.tasks.t1; // deleted on another device
    state.tasks.t2.person = p1 === 'Bo' ? 'Al' : 'Bo'; // reassigned by a parent
    await undo();
    expect(patchPaths).toHaveBeenCalledTimes(1);
    expect(patchPaths.mock.calls[0][0]).toEqual({ 'tasks/t3/person': '' });
  });
  it('when nothing qualifies, undo throws (Restore failed) and writes nothing', async () => {
    const undo = await shared();
    delete state.tasks.t1; delete state.tasks.t2;
    state.tasks.t3.person = 'Zed';
    await expect(undo()).rejects.toThrow();
    expect(patchPaths).not.toHaveBeenCalled();
  });
});
