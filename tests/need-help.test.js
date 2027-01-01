import { describe, it, expect, vi, beforeEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/firebase.js', () => ({
  patchTask: vi.fn(async (id, f) => { Object.assign(state.tasks[id], f); }),
  patchPaths: vi.fn().mockResolvedValue(undefined), resetTasks: vi.fn().mockResolvedValue(undefined),
  isLive: vi.fn(() => true), patchMember: vi.fn(), patchRoot: vi.fn(), writeState: vi.fn(), removeTask: vi.fn(), restoreTask: vi.fn(), patchSubtask: vi.fn(),
  takeCheckPending: vi.fn(), adjustMemberPoints: vi.fn().mockResolvedValue({ ok: true }),
  appendHistory: vi.fn().mockResolvedValue({ ok: true }), removeHistoryEntry: vi.fn().mockResolvedValue({ removed: false }),
}));
vi.mock('../src/ui.js', async orig => ({ ...(await orig()), showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
vi.mock('../src/notifications.js', () => ({ runToCheckNotify: vi.fn() }));
vi.mock('../src/auth.js', () => ({ isAdmin: () => true }));
vi.mock('../src/config.js', async orig => {
  const m = await orig(); return { ...m, get READONLY() { return globalThis.__RO === true; } };
});
import { patchTask, patchPaths, isLive } from '../src/firebase.js';
import { askHelp, clearHelp, helpRequests, canAskHelp } from '../src/help.js';
import { toCheckHTML, updateToCheckBadge, refreshToCheck } from '../src/tocheck.js';
import { toggleTask, checkTaskResets, saveTask, duplicateTask } from '../src/tasks.js';
import { cardHTML, initRender, toggleSelectMode, toggleSelect, bulkAssign } from '../src/render.js';
import { removeMember } from '../src/members.js';
import { showToast } from '../src/ui.js';

const adm = () => true, notAdm = () => false;
const NOW = new Date('2026-05-12T09:00:00').getTime();
beforeEach(() => {
  vi.clearAllMocks(); globalThis.__RO = false; vi.useFakeTimers(); vi.setSystemTime(NOW);
  state.members = { Al: { name: 'Al', role: 'member', points: 0, completedCount: 0, streak: 0, badges: [] }, Bo: { name: 'Bo', role: 'member' }, Ann: { name: 'Ann', role: 'admin' } };
  state.tasks = {
    a: { id: 'a', name: 'Top shelf <b>', freq: 'daily', person: 'Al', done: false, lastDone: NOW - 2 * 86400000, difficulty: 'easy' },
    b: { id: 'b', name: 'Anyone job', freq: 'daily', person: '', done: false, lastDone: NOW - 2 * 86400000, difficulty: 'easy' },
    c: { id: 'c', name: 'Bo job', freq: 'daily', person: 'Bo', done: false, lastDone: NOW - 2 * 86400000, difficulty: 'easy' },
  };
  state.history = [];
  document.body.innerHTML = '<button id="btn-tocheck" class="hidden"><span id="tocheck-count"></span></button><div id="toast"></div>';
});

describe('Need help (#501)', () => {
  it('member asks on their own chore: one patch of tasks/<id>/helpAsked {by, at}', async () => {
    expect(await askHelp('a', () => 'Al')).toBe(true);
    expect(patchTask).toHaveBeenCalledTimes(1);
    expect(patchTask).toHaveBeenCalledWith('a', { helpAsked: { by: 'Al', at: NOW } });
  });
  it('works on an Anyone chore; only one request per chore', async () => {
    expect(await askHelp('b', () => 'Bo')).toBe(true);
    expect(await askHelp('b', () => 'Al')).toBe(false);
    expect(patchTask).toHaveBeenCalledTimes(1);
  });
  it("RBAC: cannot ask on another member's chore, or as nobody / an unknown member", async () => {
    expect(await askHelp('c', () => 'Al')).toBe(false);
    expect(await askHelp('a', () => '')).toBe(false);
    expect(await askHelp('a', () => 'Ghost')).toBe(false);
    expect(patchTask).not.toHaveBeenCalled();
    expect(canAskHelp(state.tasks.c, 'Al')).toBe(false);
  });
  it('READONLY: asking and clearing do nothing', async () => {
    globalThis.__RO = true;
    state.tasks.a.helpAsked = { by: 'Al', at: 1 };
    expect(await askHelp('b', () => 'Al')).toBe(false);
    expect(await clearHelp('a', adm)).toBe(false);
    expect(patchTask).not.toHaveBeenCalled();
  });
  it('clearing is admin only', async () => {
    state.tasks.a.helpAsked = { by: 'Al', at: 1 };
    expect(await clearHelp('a', notAdm)).toBe(false);
    expect(patchTask).not.toHaveBeenCalled();
    expect(await clearHelp('a', adm)).toBe(true);
    expect(patchTask).toHaveBeenCalledWith('a', { helpAsked: null });
  });
  it('To check lists the request with escaped chore name and an OK button; the header count includes it', () => {
    state.tasks.a.helpAsked = { by: 'Al', at: NOW };
    const html = toCheckHTML();
    expect(html).toContain('Top shelf &lt;b&gt;');
    expect(html).not.toContain('<b>');
    expect(html).toContain('window.clearHelp(');
    expect(html).toContain('Al');
    refreshToCheck(adm);
    expect(updateToCheckBadge()).toBe(1);
    expect(document.getElementById('tocheck-count').textContent).toBe('1');
    expect(toCheckHTML({})).toContain('Nothing is waiting');
  });
  it('the badge is 0 for non-admins and on the TV', () => {
    state.tasks.a.helpAsked = { by: 'Al', at: NOW };
    refreshToCheck(notAdm);
    expect(document.getElementById('tocheck-count').textContent).toBe('0');
  });
  it('ticking the chore clears helpAsked in the same update', async () => {
    state.tasks.a.helpAsked = { by: 'Al', at: NOW };
    await toggleTask('a', () => 'Al', notAdm);
    const upd = patchTask.mock.calls.find(c => c[1].done)[1];
    expect(upd.helpAsked).toBeNull();
  });
  it('a reset clears helpAsked in the same multi-path write', async () => {
    const { resetTasks } = await import('../src/firebase.js');
    state.tasks.a.done = true; state.tasks.a.lastDone = NOW - 3 * 86400000; state.tasks.a.helpAsked = { by: 'Al', at: 1 };
    checkTaskResets();
    expect(resetTasks.mock.calls[0][0]['tasks/a/helpAsked']).toBeNull();
    expect(state.tasks.a.helpAsked).toBeUndefined();
  });
  it('a request left on a chore that moved to someone else is ignored', () => {
    state.tasks.a.helpAsked = { by: 'Al', at: 1 };
    state.tasks.a.person = 'Bo';
    expect(helpRequests()).toHaveLength(0);
    state.tasks.a.person = 'Al'; state.tasks.a.done = true;
    expect(helpRequests()).toHaveLength(0);
  });
});

describe('Need help (#501) - editor, Copy and card gaps', () => {
  const editCard = person => {
    document.body.innerHTML = '<div id="toast"></div><div id="tc-a"><input class="edit-name" value="Top shelf"><select class="edit-freq"><option value="daily" selected></option></select>' +
      '<div class="edit-days"></div><input class="edit-interval"><input class="edit-duedate"><input class="edit-duetime"><select class="edit-diff"><option value="easy" selected></option></select>' +
      '<select class="edit-cat"><option value="" selected></option></select><select class="edit-person"><option value="' + person + '" selected></option></select><textarea class="edit-notes"></textarea></div>';
  };
  it('saving with a new assignee clears helpAsked in the same multi-path write; the same assignee leaves it', async () => {
    state.tasks.a.helpAsked = { by: 'Al', at: 1 };
    editCard('Al'); await saveTask('a', adm);
    expect(patchPaths.mock.calls[0][0]).not.toHaveProperty('tasks/a/helpAsked');
    expect(state.tasks.a.helpAsked).toBeTruthy();
    editCard('Bo'); await saveTask('a', adm);
    expect(patchPaths.mock.calls[1][0]['tasks/a/helpAsked']).toBeNull();
    expect(state.tasks.a.helpAsked).toBeUndefined();
  });
  it('Copy does not carry an open help request onto the new chore', async () => {
    state.tasks.a.helpAsked = { by: 'Al', at: 1 };
    await duplicateTask('a', adm);
    const copy = Object.values(state.tasks).find(t => t.name === 'Top shelf <b> (copy)');
    expect(copy).toBeTruthy();
    expect(copy).not.toHaveProperty('helpAsked');
    expect(state.tasks.a.helpAsked).toBeTruthy();
  });
  it('card: 🙋 tag when a request is open; the ask button only for the owner and never on the TV', () => {
    initRender(() => false, () => 'Al');
    state.tasks.a.helpAsked = { by: 'Al', at: 1 };
    expect(cardHTML(state.tasks.a)).toContain('tag-help');
    expect(cardHTML(state.tasks.a)).not.toContain('window.askHelp');
    expect(cardHTML(state.tasks.b)).toContain("window.askHelp('b')");
    expect(cardHTML(state.tasks.c)).not.toContain('window.askHelp');
    globalThis.__RO = true;
    expect(cardHTML(state.tasks.b)).not.toContain('window.askHelp');
    expect(cardHTML(state.tasks.a)).toContain('tag-help');
  });
});

describe('Need help (#501) - offline guard, bulk assign and member removal', () => {
  it('cached start (isLive false): asking and clearing write nothing, change nothing and toast', async () => {
    isLive.mockReturnValue(false);
    expect(await askHelp('a', () => 'Al')).toBe(false);
    expect(state.tasks.a.helpAsked).toBeUndefined();
    state.tasks.a.helpAsked = { by: 'Al', at: 1 };
    expect(await clearHelp('a', adm)).toBe(false);
    expect(state.tasks.a.helpAsked).toEqual({ by: 'Al', at: 1 });
    expect(patchTask).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith('Still connecting: try again in a moment');
    isLive.mockReturnValue(true);
  });
  it('bulk reassign nulls helpAsked in the same multi-path write when the person changes', async () => {
    state.tasks.a.helpAsked = { by: 'Al', at: 1 };
    document.body.innerHTML = '<select id="bulk-person"><option value="Bo" selected>Bo</option></select><div id="bulk-bar"></div><span id="bulk-count"></span><div id="toast"></div><div id="task-list"></div>';
    initRender(adm, () => 'Ann');
    toggleSelectMode(); toggleSelect('a');
    await bulkAssign();
    expect(patchPaths.mock.calls[0][0]).toMatchObject({ 'tasks/a/person': 'Bo', 'tasks/a/helpAsked': null });
    expect(state.tasks.a.helpAsked).toBeUndefined();
  });
  it('removing a member clears their open help request in the same write', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true));
    state.tasks.a.helpAsked = { by: 'Al', at: 1 };
    state.tasks.b.helpAsked = { by: 'Al', at: 2 }; // Anyone chore they asked on
    state.redemptions = {}; state.claims = {};
    await removeMember('Al', adm, () => 'Ann');
    const paths = patchPaths.mock.calls[0][0];
    expect(paths['tasks/a/helpAsked']).toBeNull();
    expect(paths['tasks/b/helpAsked']).toBeNull();
    expect(helpRequests()).toHaveLength(0);
  });
});
