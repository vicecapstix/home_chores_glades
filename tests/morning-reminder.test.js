// #437: device-local morning reminder. Fake timers; Firebase never touched.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/config.js', async orig => ({ ...(await orig()), get READONLY() { return globalThis.__RO === true; } }));
vi.mock('../src/firebase.js', () => ({ patchRoot: vi.fn(), patchTask: vi.fn(), patchPaths: vi.fn(), writeState: vi.fn() }));
import * as fb from '../src/firebase.js';
import { runMorningCheck, initNotifications, _resetForTests } from '../src/notifications.js';
import { getMorning, setMorning, parseTime } from '../src/morning.js';
import { remainingToday } from '../src/appbadge.js';

const DAY = 86400000;
const at = (h, m = 0, d = 14) => new Date(2026, 9, d, h, m).getTime();
const overdue = (id, person = 'Bo') => ({ id, name: id, freq: 'weekly', done: false, person, lastDone: at(12) - 20 * DAY });
let N;

beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(at(7, 31)); globalThis.__RO = false;
  localStorage.clear(); _resetForTests(); vi.clearAllMocks();
  N = vi.fn(); N.permission = 'granted'; N.requestPermission = vi.fn();
  vi.stubGlobal('Notification', N); window.Notification = N;
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: undefined });
  document.body.innerHTML = '<button id="btn-morning" class="hidden"></button>';
  state.tasks = { a: overdue('a'), b: overdue('b'), c: overdue('c'), d: overdue('d', 'Cy') };
  initNotifications(() => 'Bo');
  N.mockClear(); // initNotifications also starts the overdue check
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('morning reminder setting (#437)', () => {
  it('is off by default and stores a valid time; junk and bad times are refused', () => {
    expect(getMorning()).toBeNull();
    expect(setMorning('07:30')).toEqual({ time: 450 });
    expect(getMorning()).toEqual({ time: 450 });
    expect(setMorning('25:00')).toBe(false); expect(setMorning('abc')).toBe(false);
    expect(getMorning()).toEqual({ time: 450 });
    expect(setMorning('')).toBeNull(); expect(getMorning()).toBeNull();
    localStorage.setItem('ff_morning', '{nope'); expect(getMorning()).toBeNull();
    expect(parseTime('7:05')).toBe(425);
  });
  it('counts only the member\'s own chores due today or overdue, not ones due tomorrow or done', () => {
    expect(remainingToday(state.tasks, 'Bo')).toBe(3);
    expect(remainingToday(state.tasks, '')).toBe(0);
    state.tasks.e = { id: 'e', name: 'e', freq: 'weekly', done: false, person: 'Bo', lastDone: at(12) - 6 * DAY }; // due tomorrow
    state.tasks.f = { ...overdue('f'), done: true, lastDone: at(7) };                                              // done today
    expect(remainingToday(state.tasks, 'Bo')).toBe(3);
  });
});

describe('morning notification (#437)', () => {
  it('does nothing while off', async () => {
    expect(await runMorningCheck(at(7, 31))).toBe(false);
    expect(N).not.toHaveBeenCalled();
  });
  it('fires once at/after the time and never twice on the same day', async () => {
    setMorning('07:30');
    expect(await runMorningCheck(at(7, 29))).toBe(false); // before the time
    expect(await runMorningCheck(at(7, 31))).toBe(true);
    expect(N).toHaveBeenCalledTimes(1);
    expect(N.mock.calls[0][1].body).toBe('Good morning Bo - 3 chores today');
    expect(await runMorningCheck(at(8, 0))).toBe(false);
    expect(N).toHaveBeenCalledTimes(1);
    expect(await runMorningCheck(at(7, 31, 15))).toBe(true); // next day
  });
  it('says nothing when the only chores are due tomorrow', async () => {
    state.tasks = { e: { id: 'e', name: 'e', freq: 'weekly', done: false, person: 'Bo', lastDone: at(12) - 6 * DAY } };
    setMorning('07:30');
    expect(await runMorningCheck(at(7, 31))).toBe(false);
    expect(N).not.toHaveBeenCalled();
  });
  it('skips when nothing is due, and stops after the 4 hour window', async () => {
    setMorning('07:30'); state.tasks = { d: overdue('d', 'Cy') };
    expect(await runMorningCheck(at(7, 31))).toBe(false);
    state.tasks = { a: overdue('a') };
    expect(await runMorningCheck(at(11, 31))).toBe(false);
    expect(N).not.toHaveBeenCalled();
  });
  it('is held in quiet hours and sent once they end, without being marked', async () => {
    setMorning('06:00');
    expect(await runMorningCheck(at(6, 30))).toBe(false); // default quiet 21:00-07:00
    expect(N).not.toHaveBeenCalled();
    expect(await runMorningCheck(at(7, 1))).toBe(true);
    expect(N).toHaveBeenCalledTimes(1);
  });
  it('needs notification permission, a signed-in member, and never runs on the TV; writes nothing', async () => {
    setMorning('07:30');
    N.permission = 'denied'; expect(await runMorningCheck(at(7, 31))).toBe(false);
    N.permission = 'granted'; _resetForTests(); initNotifications(() => ''); N.mockClear();
    expect(await runMorningCheck(at(7, 31))).toBe(false);
    initNotifications(() => 'Bo'); N.mockClear(); globalThis.__RO = true;
    expect(await runMorningCheck(at(7, 31))).toBe(false);
    expect(N).not.toHaveBeenCalled();
    expect(fb.patchRoot).not.toHaveBeenCalled(); expect(fb.patchPaths).not.toHaveBeenCalled(); expect(fb.writeState).not.toHaveBeenCalled();
  });
  it('a failed show is not marked, so it is retried', async () => {
    setMorning('07:30'); N.mockImplementationOnce(() => { throw new Error('no'); });
    expect(await runMorningCheck(at(7, 31))).toBe(false);
    expect(await runMorningCheck(at(7, 32))).toBe(true);
  });
  it('the header button shows only with permission and is hidden on the TV', () => {
    expect(document.getElementById('btn-morning').classList.contains('hidden')).toBe(false);
    globalThis.__RO = true; initNotifications(() => 'Bo');
    expect(document.getElementById('btn-morning').classList.contains('hidden')).toBe(true);
  });
});
