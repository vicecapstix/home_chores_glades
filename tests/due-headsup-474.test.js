// #474: device-local heads-up before a chore's due time. Fake timers; Firebase never touched.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { state } from '../src/state.js';

vi.mock('../src/config.js', async orig => ({ ...(await orig()), get READONLY() { return globalThis.__RO === true; } }));
vi.mock('../src/firebase.js', () => ({ patchRoot: vi.fn(), patchTask: vi.fn(), patchPaths: vi.fn(), writeState: vi.fn() }));
import * as fb from '../src/firebase.js';
import { runHeadsUpCheck, initNotifications, _resetForTests } from '../src/notifications.js';
import { getHeadsUp, setHeadsUp, cycleHeadsUp } from '../src/headsup.js';
import { setPauseUntil, setAwayMembers } from '../src/utils.js';

const at = (h, m = 0, d = 14) => new Date(2026, 9, d, h, m).getTime(); // Wed 14 Oct 2026
const chore = (over = {}) => ({ id: 'a', name: 'Piano', freq: 'once', dueDate: '2026-10-14', dueTime: '09:00', done: false, person: 'Bo', lastDone: 0, ...over });
let N;

beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(at(8, 0)); globalThis.__RO = false;
  localStorage.clear(); _resetForTests(); vi.clearAllMocks(); setPauseUntil(''); setAwayMembers({});
  N = vi.fn(); N.permission = 'granted'; N.requestPermission = vi.fn();
  vi.stubGlobal('Notification', N); window.Notification = N;
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: undefined });
  document.body.innerHTML = '<button id="btn-headsup" class="hidden"></button>';
  state.tasks = { a: chore() };
  initNotifications(() => 'Bo');
  N.mockClear();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('heads-up setting (#474)', () => {
  it('is off by default; only 0 / 15 / 30 are stored; corrupt storage reads as off', () => {
    expect(getHeadsUp()).toBe(0);
    expect(setHeadsUp(15)).toBe(15); expect(getHeadsUp()).toBe(15);
    expect(setHeadsUp(20)).toBe(false); expect(getHeadsUp()).toBe(15);
    expect(setHeadsUp(0)).toBe(0); expect(getHeadsUp()).toBe(0);
    localStorage.setItem('ff_headsup', 'nope'); expect(getHeadsUp()).toBe(0);
  });
  it('the header button cycles Off -> 15 -> 30 -> Off and labels itself', () => {
    cycleHeadsUp(); expect(getHeadsUp()).toBe(15);
    expect(document.getElementById('btn-headsup').title).toContain('15 min');
    cycleHeadsUp(); expect(getHeadsUp()).toBe(30);
    cycleHeadsUp(); expect(getHeadsUp()).toBe(0);
    expect(document.getElementById('btn-headsup').classList.contains('hidden')).toBe(false); // permission granted
  });
  it('the button and handler are wired in the page', () => {
    expect(readFileSync('src/index.html', 'utf8')).toContain('id="btn-headsup"');
    expect(readFileSync('src/main.js', 'utf8')).toContain('window.cycleHeadsUp');
  });
});

describe('heads-up notification (#474)', () => {
  it('Off: nothing is sent', async () => {
    await runHeadsUpCheck(at(8, 50));
    expect(N).not.toHaveBeenCalled();
  });
  it('15 min: silent at 08:40, one notification at 08:46, never twice the same day', async () => {
    setHeadsUp(15);
    await runHeadsUpCheck(at(8, 40)); expect(N).not.toHaveBeenCalled();
    await runHeadsUpCheck(at(8, 46));
    expect(N).toHaveBeenCalledTimes(1);
    expect(N.mock.calls[0][1].body).toBe('Piano is due at 09:00');
    await runHeadsUpCheck(at(8, 50)); expect(N).toHaveBeenCalledTimes(1);
  });
  it('30 min: fires at 08:31 but not at 08:29', async () => {
    setHeadsUp(30);
    await runHeadsUpCheck(at(8, 29)); expect(N).not.toHaveBeenCalled();
    await runHeadsUpCheck(at(8, 31)); expect(N).toHaveBeenCalledTimes(1);
  });
  it('does nothing once the due time has passed (the existing due-time reminder takes over)', async () => {
    setHeadsUp(15);
    await runHeadsUpCheck(at(9, 5)); expect(N).not.toHaveBeenCalled();
  });
  it('covers my chores and Anyone chores, not other members\' or done chores', async () => {
    setHeadsUp(15);
    state.tasks = {
      a: chore({ id: 'a', name: 'Mine' }), b: chore({ id: 'b', name: 'Anyone', person: '' }),
      c: chore({ id: 'c', name: 'Theirs', person: 'Cy' }), d: chore({ id: 'd', name: 'Done', done: true }),
    };
    await runHeadsUpCheck(at(8, 50));
    expect(N.mock.calls.map(c => c[1].body).sort()).toEqual(['Anyone is due at 09:00', 'Mine is due at 09:00']);
  });
  it('is held in quiet hours (default 21:00-07:00) and not marked as sent', async () => {
    setHeadsUp(15);
    state.tasks = { a: chore({ dueTime: '07:10' }) };
    await runHeadsUpCheck(at(6, 55)); expect(N).not.toHaveBeenCalled();
    await runHeadsUpCheck(at(7, 0)); expect(N).toHaveBeenCalledTimes(1); // window ended, still inside the lead time
  });
  it('is silent during a house pause and while the assignee is away', async () => {
    setHeadsUp(15);
    setPauseUntil('2026-10-20', at(7));
    await runHeadsUpCheck(at(8, 50)); expect(N).not.toHaveBeenCalled();
    setPauseUntil('');
    setAwayMembers({ Bo: { name: 'Bo', awayUntil: '2026-10-20' } });
    await runHeadsUpCheck(at(8, 50)); expect(N).not.toHaveBeenCalled();
  });
  it('never looks across midnight: 23:55 with a chore due 00:10 tomorrow stays silent', async () => {
    setHeadsUp(30);
    state.tasks = { a: chore({ dueDate: '2026-10-15', dueTime: '00:10' }) };
    await runHeadsUpCheck(at(23, 55)); expect(N).not.toHaveBeenCalled();
  });
  it('READONLY (TV): never sends, and nothing is written to Firebase', async () => {
    setHeadsUp(15); globalThis.__RO = true;
    await runHeadsUpCheck(at(8, 50));
    expect(N).not.toHaveBeenCalled();
    for (const f of ['patchRoot', 'patchTask', 'patchPaths', 'writeState']) expect(fb[f]).not.toHaveBeenCalled();
  });
  it('no notification permission or no member: silent', async () => {
    setHeadsUp(15); N.permission = 'denied';
    await runHeadsUpCheck(at(8, 50)); expect(N).not.toHaveBeenCalled();
    N.permission = 'granted'; initNotifications(() => ''); N.mockClear();
    await runHeadsUpCheck(at(8, 50)); expect(N).not.toHaveBeenCalled();
  });
});
