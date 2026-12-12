import { describe, it, expect, vi, beforeEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/firebase.js', () => ({
  patchRoot: vi.fn().mockResolvedValue(undefined),
  appendHistory: vi.fn().mockResolvedValue({ ok: true }),
  removeHistoryEntry: vi.fn().mockResolvedValue({ ok: true }),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
import { patchRoot, appendHistory } from '../src/firebase.js';
import { showToast } from '../src/ui.js';
import { canOfferSwap, offerSwap, acceptSwap, pendingSwapsFor } from '../src/swaps.js';

const NOW = 1_700_000_000_000;
beforeEach(() => {
  vi.clearAllMocks();
  state.members = { Amy: { name: 'Amy' }, Ben: { name: 'Ben' } };
  state.tasks = { t1: { id: 't1', name: 'Dishes', person: 'Amy', done: false, lastDone: 0 } };
  state.swaps = {};
});
const wait = () => { state.tasks.t1.checkPending = { by: 'Amy', at: NOW }; };

describe('swaps and chores waiting for a parent check (#430)', () => {
  it('shows no Offer swap button while checkPending is set', () => {
    expect(canOfferSwap(state.tasks.t1, 'Amy')).toBe(true);
    wait();
    expect(canOfferSwap(state.tasks.t1, 'Amy')).toBe(false);
  });
  it('offerSwap refuses with a toast and writes nothing', async () => {
    wait();
    expect(await offerSwap('t1', 'Ben', () => 'Amy')).toBe(false);
    expect(showToast).toHaveBeenCalled();
    expect(patchRoot).not.toHaveBeenCalled();
  });
  it('an open offer whose chore gets checkPending is expired and cannot be accepted', async () => {
    state.swaps = { sw1: { id: 'sw1', taskId: 't1', taskName: 'Dishes', from: 'Amy', to: 'Ben', offeredAt: Date.now(), lastDone: 0 } };
    expect(pendingSwapsFor('Ben')).toHaveLength(1);
    wait();
    expect(pendingSwapsFor('Ben')).toHaveLength(0);
    expect(await acceptSwap('sw1', () => 'Ben')).toBe(false);
    expect(state.tasks.t1.person).toBe('Amy');
    expect(appendHistory).not.toHaveBeenCalled();
    expect(patchRoot).not.toHaveBeenCalledWith(expect.objectContaining({ 'tasks/t1/person': 'Ben' }));
  });
});
