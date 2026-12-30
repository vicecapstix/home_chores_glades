// #216 (JT decision 29 Dec): every remaining write entry point refuses while the cached copy is
// showing, with the "Still connecting" toast, no write and no local state change.
// Firebase is mocked; no live database.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/auth.js', () => ({ isAdmin: () => true }));
vi.mock('../src/firebase.js', async () => {
  const gate = await import('../src/writegate.js');
  const ok = () => vi.fn().mockResolvedValue(undefined);
  return {
    setWritesEnabled: gate.setLive, writeState: vi.fn(),
    patchMember: ok(), patchTask: ok(), patchPaths: ok(), patchRoot: ok(),
    claimTaskPerson: vi.fn().mockResolvedValue(true), claimSwap: vi.fn().mockResolvedValue(true),
  };
});
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
import * as fb from '../src/firebase.js';
import { CONNECTING_MSG } from '../src/writegate.js';
import { setDoublePoints, clearDoublePoints } from '../src/doublepoints.js';
import { submitClaim, decideClaim } from '../src/claims.js';
import { setBonusChore, clearBonusChore } from '../src/bonuschore.js';
import { setPocketMoney, clearPocketMoney, markPaid } from '../src/pocketmoney.js';
import { setGoal } from '../src/savings.js';
import { deleteReward } from '../src/rewards.js';
import { suggestIdea, dismissIdea } from '../src/rewardideas.js';
import { offerSwap, acceptSwap, declineSwap } from '../src/swaps.js';
import { sendNudge, dismissNudge } from '../src/nudges.js';
import { setBirthday } from '../src/birthday.js';
import { switchOnNow } from '../src/seasonal.js';
import { duplicateTask, addSubtask, removeSubtask, toggleSubtask, claimTask } from '../src/tasks.js';

const toast = () => document.getElementById('toast').textContent;
const admin = () => true;
const me = () => 'Bob';
const wrote = () => Object.values(fb).filter(f => f.mock).some(f => f.mock.calls.length);
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

beforeEach(() => {
  vi.clearAllMocks();
  fb.setWritesEnabled(false);
  state.members = { Ann: { name: 'Ann', role: 'admin', points: 50 }, Bob: { name: 'Bob', role: 'member', points: 5 } };
  state.tasks = {
    a: { id: 'a', name: 'Dishes', freq: 'daily', done: false, lastDone: 0, person: 'Bob', subtasks: { s1: { id: 's1', name: 'Plates', done: false } } },
    off: { id: 'off', name: 'Pool', freq: 'weekly', done: false, lastDone: 0, offUntil: '2999-01-01' },
    free: { id: 'free', name: 'Bins', freq: 'daily', done: false, lastDone: 0, person: '' },
  };
  state.rewards = { r1: { id: 'r1', name: 'Ice cream', cost: 10, icon: '🍦' } };
  state.claims = { cl1: { id: 'cl1', member: 'Bob', name: 'Car wash', points: 3, requestedAt: 1 } };
  state.rewardIdeas = { ri1: { id: 'ri1', member: 'Bob', name: 'Zoo', at: 1 } };
  state.swaps = { sw1: { id: 'sw1', taskId: 'a', taskName: 'Dishes', from: 'Ann', to: 'Bob', offeredAt: Date.now(), lastDone: 0 } };
  state.nudges = { nd1: { id: 'nd1', taskId: 'a', taskName: 'Dishes', to: 'Bob', by: 'Ann', at: Date.now() } };
  state.pocketMoney = { pts: 10, amount: 1 };
  state.doublePoints = null; state.bonusChore = null; state.teamGoal = null;
  document.body.innerHTML = '<div id="toast"></div>';
  vi.stubGlobal('confirm', () => true);
});
afterEach(() => { fb.setWritesEnabled(true); vi.unstubAllGlobals(); });

const cases = {
  setDoublePoints: () => setDoublePoints(today(), 2, admin),
  clearDoublePoints: () => clearDoublePoints(admin),
  submitClaim: () => submitClaim('Wash car', 3, me),
  decideClaim: () => decideClaim('cl1', 'approved', 3, admin, () => 'Ann'),
  setBonusChore: () => setBonusChore('a', 5, admin),
  clearBonusChore: () => clearBonusChore(admin),
  setPocketMoney: () => setPocketMoney(10, 1, admin),
  clearPocketMoney: () => clearPocketMoney(admin),
  markPaid: () => markPaid('Bob', admin, () => 'Ann'),
  setGoal: () => setGoal('Bob', 'r1', me, admin),
  deleteReward: () => deleteReward('r1', admin),
  suggestIdea: () => suggestIdea('Trampoline park', '', me),
  dismissIdea: () => dismissIdea('ri1', admin),
  offerSwap: () => offerSwap('a', 'Ann', me),
  acceptSwap: () => acceptSwap('sw1', me),
  declineSwap: () => declineSwap('sw1', me),
  sendNudge: () => sendNudge('a', admin, () => 'Ann'),
  dismissNudge: () => dismissNudge('nd1', me),
  setBirthday: () => setBirthday('Bob', '07-04', admin),
  switchOnNow: () => switchOnNow('off', admin),
  duplicateTask: () => duplicateTask('a', admin),
  addSubtask: () => { document.body.insertAdjacentHTML('beforeend', '<div id="tc-a"><div class="subtask-add"><input value="Cups"></div></div>'); return addSubtask('a', admin); },
  removeSubtask: () => removeSubtask('a', 's1', admin),
  toggleSubtask: () => toggleSubtask('a', 's1', me, admin),
  claimTask: () => claimTask('free', me),
};

describe('remaining write entry points while cached data is showing (#216)', () => {
  for (const [name, run] of Object.entries(cases)) {
    it(name + ' shows still connecting, writes nothing and changes no local state', async () => {
      const before = JSON.stringify(state);
      await run();
      expect(toast()).toBe(CONNECTING_MSG);
      expect(wrote()).toBe(false);
      expect(JSON.stringify(state)).toBe(before);
    });
  }
  it('setDoublePoints still works once live (guard is not stuck on)', async () => {
    fb.setWritesEnabled(true);
    expect(await setDoublePoints(today(), 2, admin)).toBe(true);
    expect(fb.patchRoot).toHaveBeenCalled();
  });
  it('READONLY / non-admin callers still get no write even when live', async () => {
    fb.setWritesEnabled(true);
    expect(await setDoublePoints(today(), 2, () => false)).toBe(false);
    expect(await setBonusChore('a', 5, () => false)).toBe(false);
    expect(wrote()).toBe(false);
  });
});
