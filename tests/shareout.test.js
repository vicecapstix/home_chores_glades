import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/firebase.js', () => ({ patchPaths: vi.fn().mockResolvedValue(undefined) }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
vi.mock('../src/modals.js', () => ({ openModal: vi.fn(), closeModal: vi.fn() }));
import { patchPaths } from '../src/firebase.js';
import { showToast } from '../src/ui.js';
import { pushUndo } from '../src/undo.js';
import { openModal, closeModal } from '../src/modals.js';
import { setAwayMembers, getWeekStart } from '../src/utils.js';
import { shareOutPlan, shareOutHTML, openShareOut, confirmShareOut } from '../src/shareout.js';

const NOW = new Date(2026, 9, 14, 12, 0, 0).getTime(); // Wed 14 Oct 2026
const DAY = 86400000;
const admin = () => true, notAdmin = () => false;
const wk = () => getWeekStart();
const mem = (name, weekPoints) => ({ name, role: 'member', weekPoints, weekStart: wk() });
const chore = (id, o = {}) => ({ id, name: 'Chore ' + id, freq: 'daily', person: '', done: false, lastDone: NOW - 3 * DAY, order: Number(id.slice(1)), ...o });

beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers(); vi.setSystemTime(NOW);
  state.members = { Al: mem('Al', 10), Bo: mem('Bo', 2), Cy: mem('Cy', 5) };
  state.tasks = { t1: chore('t1'), t2: chore('t2'), t3: chore('t3'), t4: chore('t4') };
  setAwayMembers(state.members);
  document.body.innerHTML = '<div id="shareout-list"></div><button id="shareout-confirm" class="hidden"></button>';
});
afterEach(() => vi.useRealTimers());

const names = () => Object.keys(state.members);

describe('shareOutPlan (#475)', () => {
  it('round-robin starting with the fewest points this week', () => {
    expect(shareOutPlan(state.tasks, state.members, names(), NOW).map(p => p.member)).toEqual(['Bo', 'Cy', 'Al', 'Bo']);
  });
  it('ties on points go by name', () => {
    state.members.Al.weekPoints = 2;
    expect(shareOutPlan(state.tasks, state.members, names(), NOW)[0].member).toBe('Al');
  });
  it('stale-week points count as 0', () => {
    state.members.Cy.weekStart = '2000-01-03';
    expect(shareOutPlan(state.tasks, state.members, names(), NOW)[0].member).toBe('Cy');
  });
  it('skips away members', () => {
    state.members.Bo.awayUntil = '2026-10-20';
    setAwayMembers(state.members);
    expect(shareOutPlan(state.tasks, state.members, names(), NOW).map(p => p.member)).toEqual(['Cy', 'Al', 'Cy', 'Al']);
  });
  it('only unassigned, not-done, due chores', () => {
    state.tasks.t2.person = 'Al';
    state.tasks.t3.done = true;
    state.tasks.t4.lastDone = NOW; // done just now, not due
    expect(shareOutPlan(state.tasks, state.members, names(), NOW).map(p => p.id)).toEqual(['t1']);
  });
  it('skips a chore waiting for a parent check', () => {
    state.tasks.t1.checkPending = { by: 'Bo', at: 1 };
    expect(shareOutPlan(state.tasks, state.members, names(), NOW).map(p => p.id)).toEqual(['t2', 't3', 't4']);
  });
  it('empty family or everyone away gives an empty plan', () => {
    expect(shareOutPlan(state.tasks, {}, [], NOW)).toEqual([]);
    Object.values(state.members).forEach(m => { m.awayUntil = '2026-10-20'; });
    setAwayMembers(state.members);
    expect(shareOutPlan(state.tasks, state.members, names(), NOW)).toEqual([]);
  });
  it('preview escapes chore and member names', () => {
    const html = shareOutHTML([{ id: 't1', name: '<img src=x onerror=1>', member: '<b>Bo</b>' }]);
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<b>Bo');
    expect(html).toContain('&lt;img');
  });
});

describe('open and confirm (#475)', () => {
  it('admin opens a preview and the confirm button shows', () => {
    openShareOut(admin);
    expect(openModal).toHaveBeenCalledWith('shareout-modal');
    expect(document.getElementById('shareout-list').textContent).toContain('Chore t1');
    expect(document.getElementById('shareout-confirm').classList.contains('hidden')).toBe(false);
  });
  it('with nothing to share the confirm button stays hidden', () => {
    state.tasks = {};
    openShareOut(admin);
    expect(document.getElementById('shareout-confirm').classList.contains('hidden')).toBe(true);
  });
  it('confirm writes one multi-path update of person only, and closes the modal', async () => {
    openShareOut(admin);
    await confirmShareOut(admin);
    expect(patchPaths).toHaveBeenCalledTimes(1);
    expect(patchPaths).toHaveBeenCalledWith({ 'tasks/t1/person': 'Bo', 'tasks/t2/person': 'Cy', 'tasks/t3/person': 'Al', 'tasks/t4/person': 'Bo' });
    expect(closeModal).toHaveBeenCalledWith('shareout-modal');
  });
  it('undo restores every chore to Anyone in one update', async () => {
    openShareOut(admin);
    await confirmShareOut(admin);
    for (const [path, v] of Object.entries(patchPaths.mock.calls[0][0])) state.tasks[path.split('/')[1]].person = v; // the snapshot echo (the mock does not do it)
    await pushUndo.mock.calls[0][0].undo();
    expect(patchPaths).toHaveBeenLastCalledWith({ 'tasks/t1/person': '', 'tasks/t2/person': '', 'tasks/t3/person': '', 'tasks/t4/person': '' });
  });
  it('chores assigned since the preview are left alone', async () => {
    openShareOut(admin);
    state.tasks.t1.person = 'Cy';
    await confirmShareOut(admin);
    expect(Object.keys(patchPaths.mock.calls[0][0])).not.toContain('tasks/t1/person');
  });
  it('a failed write shows a toast and offers no undo', async () => {
    patchPaths.mockRejectedValueOnce(new Error('offline'));
    openShareOut(admin);
    expect(await confirmShareOut(admin)).toBe(false);
    expect(showToast).toHaveBeenCalled();
    expect(pushUndo).not.toHaveBeenCalled();
  });
});

describe('non-admin (#475)', () => {
  it('never opens and never writes', async () => {
    openShareOut(notAdmin);
    expect(openModal).not.toHaveBeenCalled();
    await confirmShareOut(notAdmin);
    expect(patchPaths).not.toHaveBeenCalled();
  });
});
