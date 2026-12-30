// #497: device-local evening reminder. Fake timers; Firebase never touched.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/config.js', async orig => ({ ...(await orig()), get READONLY() { return globalThis.__RO === true; } }));
vi.mock('../src/firebase.js', () => ({ patchRoot: vi.fn(), patchTask: vi.fn(), patchPaths: vi.fn(), writeState: vi.fn() }));
import * as fb from '../src/firebase.js';
import { runEveningCheck, initNotifications, _resetForTests } from '../src/notifications.js';
import { getEvening, setEvening, syncEveningButton } from '../src/evening.js';

const DAY = 86400000;
const at = (h, m = 0, d = 14) => new Date(2026, 9, d, h, m).getTime();
const overdue = (id, person = 'Bo') => ({ id, name: id, freq: 'weekly', done: false, person, lastDone: at(12) - 20 * DAY });
let N;

beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(at(18, 31)); globalThis.__RO = false;
  localStorage.clear(); _resetForTests(); vi.clearAllMocks();
  N = vi.fn(); N.permission = 'granted'; N.requestPermission = vi.fn();
  vi.stubGlobal('Notification', N); window.Notification = N;
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: undefined });
  document.body.innerHTML = '<button id="btn-evening" class="hidden"></button>';
  state.tasks = { a: overdue('a'), b: overdue('b'), c: overdue('c', 'Cy') };
  initNotifications(() => 'Bo');
  N.mockClear();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('evening reminder setting (#497)', () => {
  it('is off by default; stores a valid time; refuses junk; empty turns it off', () => {
    expect(getEvening()).toBeNull();
    expect(setEvening('18:30')).toEqual({ time: 1110 });
    expect(getEvening()).toEqual({ time: 1110 });
    expect(setEvening('25:00')).toBe(false); expect(setEvening('abc')).toBe(false);
    expect(getEvening()).toEqual({ time: 1110 });
    expect(setEvening('')).toBeNull(); expect(getEvening()).toBeNull();
    localStorage.setItem('ff_evening', '{nope'); expect(getEvening()).toBeNull();
  });
});

describe('evening notification (#497)', () => {
  it('does nothing while off', async () => {
    expect(await runEveningCheck(at(18, 31))).toBe(false);
    expect(N).not.toHaveBeenCalled();
  });
  it('fires once at/after the time with the member\'s own count, never twice a day, again next day', async () => {
    setEvening('18:30');
    expect(await runEveningCheck(at(18, 29))).toBe(false);
    expect(await runEveningCheck(at(18, 31))).toBe(true);
    expect(N.mock.calls[0][1].body).toBe('Bo - 2 chores still to do today');
    expect(await runEveningCheck(at(19, 0))).toBe(false);
    expect(N).toHaveBeenCalledTimes(1);
    expect(await runEveningCheck(at(18, 31, 15))).toBe(true);
  });
  it('uses the singular for one chore', async () => {
    setEvening('18:30'); state.tasks = { a: overdue('a') };
    await runEveningCheck(at(18, 31));
    expect(N.mock.calls[0][1].body).toBe('Bo - 1 chore still to do today');
  });
  it('sends nothing when 0 chores are left, and stops after the 3 hour window', async () => {
    setEvening('18:30'); state.tasks = { c: overdue('c', 'Cy'), d: { ...overdue('d'), done: true, lastDone: at(10) } };
    expect(await runEveningCheck(at(18, 31))).toBe(false);
    state.tasks = { a: overdue('a') };
    expect(await runEveningCheck(at(21, 31))).toBe(false);
    expect(N).not.toHaveBeenCalled();
  });
  it('is held in quiet hours (21:00-07:00) and not marked as sent', async () => {
    setEvening('20:30');
    expect(await runEveningCheck(at(21, 5))).toBe(false);
    expect(localStorage.getItem('ff_evening_sent')).toBeNull();
    expect(N).not.toHaveBeenCalled();
  });
  it('is not sent in READONLY / TV, without permission, or without a current member', async () => {
    setEvening('18:30');
    globalThis.__RO = true; expect(await runEveningCheck(at(18, 31))).toBe(false); globalThis.__RO = false;
    N.permission = 'denied'; expect(await runEveningCheck(at(18, 31))).toBe(false); N.permission = 'granted';
    initNotifications(() => ''); expect(await runEveningCheck(at(18, 31))).toBe(false);
    expect(N).not.toHaveBeenCalled();
  });
  it('does not touch Firebase', async () => {
    setEvening('18:30'); await runEveningCheck(at(18, 31));
    for (const f of ['patchRoot', 'patchTask', 'patchPaths', 'writeState']) expect(fb[f]).not.toHaveBeenCalled();
  });
});

describe('evening button (#497)', () => {
  it('shows only with notification permission, hides in READONLY, and its label shows the time', () => {
    const b = document.getElementById('btn-evening');
    syncEveningButton(); expect(b.classList.contains('hidden')).toBe(false);
    expect(b.getAttribute('aria-label')).toBe('Evening reminder: off. Tap to change');
    setEvening('18:30'); syncEveningButton(); expect(b.getAttribute('aria-label')).toBe('Evening reminder: 18:30. Tap to change');
    N.permission = 'default'; syncEveningButton(); expect(b.classList.contains('hidden')).toBe(true);
    N.permission = 'granted'; globalThis.__RO = true; syncEveningButton(); expect(b.classList.contains('hidden')).toBe(true);
  });
});
