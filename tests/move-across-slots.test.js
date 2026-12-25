import { describe, it, expect, vi, beforeEach } from 'vitest';
import { state } from '../src/state.js';
import { moveTask } from '../src/tasks.js';

vi.mock('../src/firebase.js', () => ({
  writeState: vi.fn().mockResolvedValue(undefined),
  patchTask: vi.fn().mockResolvedValue(undefined),
  patchMember: vi.fn().mockResolvedValue(undefined),
  patchRoot: vi.fn().mockResolvedValue(undefined),
  removeTask: vi.fn(), restoreTask: vi.fn(), patchSubtask: vi.fn(),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
import { patchRoot } from '../src/firebase.js';

const admin = () => true;

// #298 review finding: cards sort by time-of-day slot before `order`, so a move
// across a slot edge would change `order` without moving the card.
describe('moveTask with time-of-day slots (#298)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Display order is m1, m2 (morning) then e1 (evening).
    state.tasks = {
      m1: { id: 'm1', name: 'M1', order: 1, timeOfDay: 'morning' },
      m2: { id: 'm2', name: 'M2', order: 2, timeOfDay: 'morning' },
      e1: { id: 'e1', name: 'E1', order: 3, timeOfDay: 'evening' },
    };
    document.body.innerHTML = '<div class="section">' +
      ['m1', 'm2', 'e1'].map(i => '<div class="task-card" id="tc-' + i + '" data-id="' + i + '"></div>').join('') + '</div>';
  });
  it('does nothing when moving the last chore of a slot down into the next slot', async () => {
    await moveTask('m2', 1, admin);
    expect(patchRoot).not.toHaveBeenCalled();
  });
  it('does nothing when moving the first chore of a slot up into the previous slot', async () => {
    await moveTask('e1', -1, admin);
    expect(patchRoot).not.toHaveBeenCalled();
  });
  it('still reorders within one slot', async () => {
    await moveTask('m1', 1, admin);
    expect(patchRoot).toHaveBeenCalledTimes(1);
    expect(patchRoot).toHaveBeenCalledWith({ 'tasks/m1/order': 2, 'tasks/m2/order': 1 });
  });
});
