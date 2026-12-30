// #216 (JT decision 30 Dec): members, template delete and "Not yet" also refuse while the cached
// copy is showing. Firebase is mocked; no live database.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/auth.js', () => ({ isAdmin: () => true }));
vi.mock('../src/firebase.js', async () => {
  const gate = await import('../src/writegate.js');
  const ok = () => vi.fn().mockResolvedValue(undefined);
  return {
    setWritesEnabled: gate.setLive,
    patchMember: ok(), patchTask: ok(), patchPaths: ok(), patchRoot: ok(),
    takeCheckPending: vi.fn().mockResolvedValue(true),
  };
});
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
import * as fb from '../src/firebase.js';
import { CONNECTING_MSG } from '../src/writegate.js';
import { addMember, removeMember, toggleRole, setAvatar } from '../src/members.js';
import { deleteTemplate } from '../src/ui.js';
import { sendBackCheck } from '../src/tasks.js';

const toast = () => document.getElementById('toast').textContent;
const admin = () => true;
const wrote = () => Object.values(fb).filter(f => f.mock).some(f => f.mock.calls.length);

beforeEach(() => {
  vi.clearAllMocks();
  fb.setWritesEnabled(false);
  state.members = { Ann: { name: 'Ann', role: 'admin', points: 50 }, Bob: { name: 'Bob', role: 'member', points: 5 } };
  state.tasks = { a: { id: 'a', name: 'Dishes', freq: 'daily', done: true, lastDone: 1, person: 'Bob', checkPending: { by: 'Bob', at: 1 } } };
  state.templates = { tpl1: { id: 'tpl1', name: 'Weekend', tasks: [] } };
  document.body.innerHTML = '<div id="toast"></div><input id="new-member" value="Cy">';
  vi.stubGlobal('confirm', () => true);
});
afterEach(() => { fb.setWritesEnabled(true); vi.unstubAllGlobals(); });

const cases = {
  addMember: () => addMember(admin),
  removeMember: () => removeMember('Bob', admin, () => 'Ann', () => {}),
  toggleRole: () => toggleRole('Bob', admin, () => 'Ann'),
  setAvatar: () => setAvatar('Bob', '🦊', admin),
  deleteTemplate: () => deleteTemplate('tpl1'),
  sendBackCheck: () => sendBackCheck('a', 'Not clean', admin),
};

describe('members, template delete and Not yet while cached data is showing (#216)', () => {
  for (const [name, run] of Object.entries(cases)) {
    it(name + ' shows still connecting, writes nothing and changes no local state', async () => {
      const before = JSON.stringify(state);
      await run();
      expect(toast()).toBe(CONNECTING_MSG);
      expect(wrote()).toBe(false);
      expect(JSON.stringify(state)).toBe(before);
    });
  }
  it('addMember still works once live (guard is not stuck on)', async () => {
    fb.setWritesEnabled(true);
    await addMember(admin);
    expect(state.members.Cy).toBeTruthy();
    expect(wrote()).toBe(true);
  });
  it('non-admin gets no toast and no write even while cached', async () => {
    await addMember(() => false);
    await sendBackCheck('a', 'x', () => false); await toggleRole('Bob', () => false, () => 'Bob');
    expect(wrote()).toBe(false);
  });
});
