import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/firebase.js', () => ({
  patchPaths: vi.fn().mockResolvedValue(undefined), removeTask: vi.fn(), restoreTask: vi.fn(), patchTask: vi.fn(), patchMember: vi.fn(),
  patchRoot: vi.fn(), resetTasks: vi.fn(), takeCheckPending: vi.fn(), adjustMemberPoints: vi.fn(), appendHistory: vi.fn(),
  removeHistoryEntry: vi.fn(), patchSubtask: vi.fn(),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
import { duplicateTask } from '../src/tasks.js';
import { dueStatus } from '../src/utils.js';

beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-20T10:00:00'));
  state.nextId = 7;
  state.tasks = { t1: { id: 't1', name: 'Bins', freq: 'monthly', monthDay: 15, person: '', done: false, lastDone: new Date('2026-10-15T09:00:00').getTime(), order: 1 } };
});
afterEach(() => vi.useRealTimers());

describe('Copy of a monthly chore with a set day (#255)', () => {
  it('keeps monthDay and is not overdue straight away', async () => {
    await duplicateTask('t1', () => true);
    const id = Object.keys(state.tasks).find(k => k !== 't1');
    const c = state.tasks[id];
    expect(c.monthDay).toBe(15);
    expect(dueStatus(c, Date.now())).not.toBe('overdue');
  });
});
