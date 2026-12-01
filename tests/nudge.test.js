// #436: parent nudge. Firebase mocked; nothing touches a live DB.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/config.js', async orig => ({ ...(await orig()), get READONLY() { return globalThis.__RO === true; } }));
vi.mock('../src/firebase.js', () => ({ patchRoot: vi.fn().mockResolvedValue(undefined) }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import * as fb from '../src/firebase.js';
import { sendNudge, dismissNudge, canNudge, pendingNudgesFor, nudgesHTML, renderNudges, runNudgeNotify, MAX_NUDGES, NUDGE_TTL_MS } from '../src/nudges.js';

const DAY = 86400000;
const NOW = new Date(2026, 9, 14, 12, 0).getTime();
const task = (id, o = {}) => ({ id, name: 'Bins', freq: 'weekly', person: 'Bo', done: false, lastDone: NOW - 20 * DAY, ...o });
const admin = () => true, notAdmin = () => false, me = () => 'Mum';
let N;

beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(NOW); globalThis.__RO = false; localStorage.clear(); vi.clearAllMocks();
  state.members = { Bo: { name: 'Bo' }, Mum: { name: 'Mum', role: 'admin' } };
  state.tasks = { t1: task('t1') }; state.nudges = {};
  N = vi.fn(); N.permission = 'granted'; vi.stubGlobal('Notification', N); window.Notification = N;
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: undefined });
  document.body.innerHTML = '<div id="nudges-section"></div>';
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('sending a nudge (#436)', () => {
  it('writes state/nudges/<id> with the documented shape', async () => {
    expect(await sendNudge('t1', admin, me)).toBe(true);
    const fields = fb.patchRoot.mock.calls[0][0];
    expect(fields['nudges/nd' + NOW]).toEqual({ id: 'nd' + NOW, taskId: 't1', taskName: 'Bins', to: 'Bo', by: 'Mum', at: NOW });
  });
  it('allows one open nudge per chore', async () => {
    await sendNudge('t1', admin, me);
    expect(canNudge(state.tasks.t1, true)).toBe(false);
    expect(await sendNudge('t1', admin, me)).toBe(false);
    expect(fb.patchRoot).toHaveBeenCalledTimes(1);
  });
  it('keeps at most 20 in total, dropping the oldest, and removes expired ones', async () => {
    state.tasks = {}; state.nudges = {};
    for (let i = 0; i < MAX_NUDGES; i++) { state.tasks['x' + i] = task('x' + i); state.nudges['n' + i] = { id: 'n' + i, taskId: 'x' + i, taskName: 'X', to: 'Bo', by: 'Mum', at: NOW - 1000 * (MAX_NUDGES - i) }; }
    state.tasks.t1 = task('t1');
    await sendNudge('t1', admin, me);
    const f = fb.patchRoot.mock.calls[0][0];
    expect(f['nudges/n0']).toBeNull();
    expect(Object.values(f).filter(v => v === null).length).toBe(1);
    state.tasks.x5.done = true; // expired nudge is cleaned on the next write
    state.nudges = { n5: state.nudges.n5 }; state.tasks.t2 = task('t2');
    await sendNudge('t2', admin, me);
    expect(fb.patchRoot.mock.calls[1][0]['nudges/n5']).toBeNull();
  });
  it('only shows for overdue or due chores assigned to a member, not done ones', () => {
    expect(canNudge(task('a'), true)).toBe(true);
    expect(canNudge(task('a', { person: '' }), true)).toBe(false);
    expect(canNudge(task('a', { done: true }), true)).toBe(false);
    expect(canNudge(task('a', { lastDone: NOW }), true)).toBe(false);
  });
});

describe('receiving a nudge (#436)', () => {
  beforeEach(async () => { await sendNudge('t1', admin, me); fb.patchRoot.mockClear(); });
  it('shows an escaped banner to the child only', () => {
    state.nudges.nd1 = { id: 'nd1', taskId: 't1', taskName: '<b>Bins</b>', to: 'Bo', by: 'Mum', at: NOW - 10 };
    expect(pendingNudgesFor('Cy')).toEqual([]);
    expect(nudgesHTML(pendingNudgesFor('Bo'))).toContain('Mum: please do');
    expect(nudgesHTML([state.nudges.nd1])).toContain('&lt;b&gt;Bins&lt;/b&gt;');
    renderNudges('Bo'); expect(document.getElementById('nudges-section').textContent).toContain('🔔 Mum: please do Bins');
    renderNudges('Cy'); expect(document.getElementById('nudges-section').innerHTML).toBe('');
  });
  it('sends one local notification, not again, and not in quiet hours', async () => {
    vi.setSystemTime(new Date(2026, 9, 14, 22, 0)); // default quiet hours 21:00-07:00
    state.nudges['nd' + NOW].at = Date.now();
    renderNudges('Bo'); await Promise.resolve();
    expect(N).not.toHaveBeenCalled();
    vi.setSystemTime(new Date(2026, 9, 14, 12, 5)); state.nudges['nd' + NOW].at = Date.now();
    await runNudgeNotify(); await runNudgeNotify();
    expect(N).toHaveBeenCalledTimes(1);
    expect(N.mock.calls[0][1].body).toBe('Mum: please do Bins');
  });
  it('OK deletes that nudge, and only for the recipient', async () => {
    const id = 'nd' + NOW;
    expect(await dismissNudge(id, () => 'Cy')).toBe(false);
    expect(await dismissNudge(id, () => 'Bo')).toBe(true);
    expect(fb.patchRoot).toHaveBeenCalledWith({ ['nudges/' + id]: null });
    expect(state.nudges[id]).toBeUndefined();
  });
  it('expires after 24 h, when the chore is done, or when it is reassigned', () => {
    const id = 'nd' + NOW;
    expect(pendingNudgesFor('Bo', NOW + NUDGE_TTL_MS - 1).length).toBe(1);
    expect(pendingNudgesFor('Bo', NOW + NUDGE_TTL_MS).length).toBe(0);
    state.tasks.t1.done = true; expect(pendingNudgesFor('Bo').length).toBe(0);
    state.tasks.t1.done = false; state.tasks.t1.person = 'Cy'; expect(pendingNudgesFor('Bo').length).toBe(0);
    expect(state.nudges[id]).toBeDefined();
  });
});

describe('guards (#436)', () => {
  it('READONLY never writes, shows buttons or banners', async () => {
    globalThis.__RO = true;
    expect(await sendNudge('t1', admin, me)).toBe(false);
    expect(await dismissNudge('x', () => 'Bo')).toBe(false);
    expect(canNudge(task('a'), true)).toBe(false);
    state.nudges.n = { id: 'n', taskId: 't1', taskName: 'Bins', to: 'Bo', by: 'Mum', at: NOW };
    renderNudges('Bo'); expect(document.getElementById('nudges-section').innerHTML).toBe('');
    expect(fb.patchRoot).not.toHaveBeenCalled();
  });
  it('READONLY never dismisses a real nudge and never fires a notification', async () => {
    state.nudges.n = { id: 'n', taskId: 't1', taskName: 'Bins', to: 'Bo', by: 'Mum', at: NOW };
    globalThis.__RO = true;
    expect(await dismissNudge('n', () => 'Bo')).toBe(false);
    renderNudges('Bo'); await runNudgeNotify();
    expect(fb.patchRoot).not.toHaveBeenCalled();
    expect(state.nudges.n).toBeDefined();
    expect(N).not.toHaveBeenCalled();
  });
  it('no notification while browser permission is not granted', async () => {
    state.nudges.n = { id: 'n', taskId: 't1', taskName: 'Bins', to: 'Bo', by: 'Mum', at: NOW };
    N.permission = 'denied';
    renderNudges('Bo'); await runNudgeNotify();
    expect(N).not.toHaveBeenCalled();
    expect(document.getElementById('nudges-section').innerHTML).toContain('please do Bins'); // the in-app banner still shows
  });
  it('a non-admin is refused', async () => {
    expect(await sendNudge('t1', notAdmin, me)).toBe(false);
    expect(canNudge(task('a'), false)).toBe(false);
    expect(fb.patchRoot).not.toHaveBeenCalled();
  });
});

describe('eligibility is overdue or due today only (#436)', () => {
  const tomorrow = () => task('tm', { freq: 'once', dueDate: new Date(NOW + DAY).toISOString().slice(0, 10), lastDone: 0 });
  const today = () => task('td', { freq: 'once', dueDate: new Date(NOW).toISOString().slice(0, 10), lastDone: 0 });
  it('gives no bell for a chore due tomorrow and sendNudge refuses it', async () => {
    state.tasks = { tm: tomorrow() };
    expect(canNudge(state.tasks.tm, true)).toBe(false);
    expect(await sendNudge('tm', admin, me)).toBe(false);
    expect(fb.patchRoot).not.toHaveBeenCalled();
  });
  it('allows a chore due today and an overdue one', async () => {
    state.tasks = { td: today(), t1: task('t1') };
    expect(canNudge(state.tasks.td, true)).toBe(true);
    expect(canNudge(state.tasks.t1, true)).toBe(true);
    expect(await sendNudge('td', admin, me)).toBe(true);
  });
});
