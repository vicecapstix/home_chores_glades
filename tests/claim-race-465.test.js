import { describe, it, expect, vi, beforeEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/firebase.js', () => ({
  patchTask: vi.fn().mockResolvedValue(undefined),
  claimTaskPerson: vi.fn().mockResolvedValue({ ok: true }),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
import { patchTask, claimTaskPerson } from '../src/firebase.js';
import { showToast } from '../src/ui.js';
import { claimTask } from '../src/tasks.js';

beforeEach(() => {
  vi.clearAllMocks();
  claimTaskPerson.mockResolvedValue({ ok: true });
  state.tasks = { t1: { id: 't1', name: 'Bins', freq: 'daily', person: '', done: false, lastDone: 0 } };
});

describe('claimTask uses an atomic claim (#465)', () => {
  it('success: claims through the transaction helper, not a blind patch', async () => {
    await claimTask('t1', () => 'Cy');
    expect(claimTaskPerson).toHaveBeenCalledWith('t1', 'Cy');
    expect(patchTask).not.toHaveBeenCalled();
    expect(state.tasks.t1.person).toBe('Cy');
  });
  it('loser: server already has an owner -> toast with the winner, local copy unchanged', async () => {
    claimTaskPerson.mockResolvedValue({ ok: false, by: 'Bo' });
    await claimTask('t1', () => 'Cy');
    expect(showToast).toHaveBeenCalledWith('Already claimed by Bo');
    expect(state.tasks.t1.person).toBe('');
  });
  it('loser: chore was ticked done on the server -> "Already done", local copy unchanged', async () => {
    claimTaskPerson.mockResolvedValue({ ok: false, done: true });
    await claimTask('t1', () => 'Cy');
    expect(showToast).toHaveBeenCalledWith('Already done');
    expect(state.tasks.t1.person).toBe('');
  });
  it('offline / cached start: a rejected write shows Save failed and changes nothing', async () => {
    claimTaskPerson.mockRejectedValue(Object.assign(new Error('Still connecting'), { code: 'offline' }));
    await claimTask('t1', () => 'Cy');
    expect(showToast).toHaveBeenCalledWith('Save failed: offline');
    expect(state.tasks.t1.person).toBe('');
  });
  it('guards unchanged: no member -> toast and no write; already assigned locally -> no write', async () => {
    await claimTask('t1', () => '');
    state.tasks.t1.person = 'Bo';
    await claimTask('t1', () => 'Cy');
    expect(claimTaskPerson).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith('Select a member first');
    expect(showToast).toHaveBeenCalledWith('Already assigned to Bo');
  });
});
