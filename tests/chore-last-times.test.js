// #471: "Last 10 times" list in the chore edit view.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/firebase.js', () => ({
  writeState: vi.fn(), patchTask: vi.fn(), patchMember: vi.fn(), patchRoot: vi.fn(), patchPaths: vi.fn(),
  removeTask: vi.fn(), restoreTask: vi.fn(), patchSubtask: vi.fn(), adjustMemberPoints: vi.fn(),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
import * as fb from '../src/firebase.js';
import { lastTimes, lastTimesHTML } from '../src/chorelast.js';
import { editTask } from '../src/tasks.js';

const at = d => new Date(2026, 10, d, 9).getTime();
const ev = (taskId, d, o = {}) => ({ taskId, taskName: 'Bins', person: 'Bo', completedAt: at(d), points: 2, ...o });

beforeEach(() => {
  vi.clearAllMocks();
  state.members = { Al: { name: 'Al', role: 'admin' }, Bo: { name: 'Bo', role: 'member' } };
  state.tasks = { t1: { id: 't1', name: 'Renamed chore', freq: 'daily', done: false, lastDone: 0, person: '', subtasks: {} } };
  state.history = [];
  document.body.innerHTML = '<div id="tc-t1" class="task-card"></div>';
});

describe('lastTimes builder (#471)', () => {
  it('is newest first and capped at 10', () => {
    const h = Array.from({ length: 14 }, (_, i) => ev('t1', i + 1));
    const r = lastTimes(h, 't1');
    expect(r).toHaveLength(10);
    expect(r[0].completedAt).toBe(at(14));
    expect(r[9].completedAt).toBe(at(5));
  });
  it('matches by taskId, so a renamed chore still matches, and ignores other chores and non-completion rows', () => {
    const h = [ev('t1', 3, { taskName: 'Old name' }), ev('t2', 4), ev('t1', 5, { type: 'bonus' }), ev('t1', 6, { type: 'swap' }), null, ev('t1', 2, { completedAt: 'x' })];
    expect(lastTimes(h, 't1').map(e => e.completedAt)).toEqual([at(3)]);
  });
  it('copes with a missing history', () => {
    expect(lastTimes(undefined, 't1')).toEqual([]);
  });
});

describe('lastTimesHTML (#471)', () => {
  it("says 'Not done yet' when there are none", () => {
    expect(lastTimesHTML('t1', [])).toContain('Not done yet');
    expect(lastTimesHTML('t1', [ev('t2', 3)])).toContain('Not done yet');
  });
  it('shows date, who and points per row', () => {
    const html = lastTimesHTML('t1', [ev('t1', 3, { points: 6 })]);
    expect(html).toContain('<b>Bo</b>');
    expect(html).toContain('6 pts');
    expect(html).toContain('Last 10 times');
    expect((html.match(/<li>/g) || [])).toHaveLength(1);
  });
  it('escapes names', () => {
    const html = lastTimesHTML('t1', [ev('t1', 3, { person: '<img src=x onerror=alert(1)>' })]);
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img');
  });
});

describe('edit view (#471)', () => {
  it('admin edit view lists the last completions and writes nothing', () => {
    state.history = [ev('t1', 3), ev('t1', 4, { person: 'Al' })];
    editTask('t1', () => true);
    const box = document.querySelector('#tc-t1 .edit-last');
    expect(box).not.toBeNull();
    expect(box.querySelectorAll('li')).toHaveLength(2);
    expect(box.querySelector('li b').textContent).toBe('Al');
    Object.values(fb).forEach(f => expect(f).not.toHaveBeenCalled());
  });
  it('shows the empty state in the edit view', () => {
    editTask('t1', () => true);
    expect(document.querySelector('#tc-t1 .edit-last-empty').textContent).toBe('Not done yet');
  });
  it('a non-admin never gets the edit view', () => {
    editTask('t1', () => false);
    expect(document.querySelector('#tc-t1 .edit-last')).toBeNull();
  });
});
