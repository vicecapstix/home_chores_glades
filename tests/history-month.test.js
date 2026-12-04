import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

let H, state;
const T = (y, m, d, h = 12, mi = 0) => new Date(y, m, d, h, mi).getTime();
const mk = (n, at, over = {}) => ({ taskId: 't' + n, taskName: 'Task ' + n, person: 'Alice', completedAt: at, points: 2, ...over });
const rows = () => (document.getElementById('history-list').innerHTML.match(/hist-row/g) || []).length;
const pick = (id, v) => { const el = document.getElementById(id); el.value = v; H.historyOptChange(el); };

beforeEach(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 4, 12));
  vi.resetModules();
  state = (await import('../src/state.js')).state;
  H = await import('../src/history.js');
  state.members = { Alice: { name: 'Alice', role: 'admin' } };
  state.redemptions = {};
  document.body.innerHTML = '<div id="history-filters"></div><select id="history-chore"></select>' +
    '<select id="history-period"><option value="all"></option><option value="month"></option><option value="lastmonth"></option></select><div id="history-list"></div>';
});
afterEach(() => vi.useRealTimers());

describe('month bounds', () => {
  it('this month is [1st, 1st of next) in local time', () => {
    expect(H.periodRange('month', T(2026, 11, 4))).toEqual([T(2026, 11, 1, 0), T(2027, 0, 1, 0)]);
  });
  it('last month crosses the year boundary', () => {
    expect(H.periodRange('lastmonth', T(2027, 0, 15))).toEqual([T(2026, 11, 1, 0), T(2027, 0, 1, 0)]);
  });
  it('on the 31st, last month is the full previous month (no overflow)', () => {
    expect(H.periodRange('lastmonth', T(2026, 2, 31))).toEqual([T(2026, 1, 1, 0), T(2026, 2, 1, 0)]);
    expect(H.periodRange('month', T(2026, 0, 31, 23, 59))).toEqual([T(2026, 0, 1, 0), T(2026, 1, 1, 0)]);
  });
  it('leap February has 29 days', () => {
    const [a, b] = H.periodRange('month', T(2028, 1, 10));
    expect(Math.round((b - a) / 3600000 / 24)).toBe(29);
  });
  it('bounds are local midnight in DST-change months', () => {
    for (const [y, m] of [[2026, 2], [2026, 9], [2026, 10], [2026, 3]]) {
      const [a, b] = H.periodRange('month', T(y, m, 15));
      expect(new Date(a).getDate()).toBe(1); expect(new Date(a).getHours()).toBe(0);
      expect(new Date(b).getDate()).toBe(1); expect(new Date(b).getHours()).toBe(0);
      expect(new Date(b).getMonth()).toBe((m + 1) % 12);
    }
  });
});

describe('month filter in history', () => {
  beforeEach(() => {
    state.history = [
      mk(1, T(2026, 10, 30, 23, 59), { taskName: 'Bins' }),
      mk(2, T(2026, 11, 1, 0, 0), { taskName: 'Bins' }),
      mk(3, T(2026, 11, 3), { taskName: 'Dishes' }),
      mk(4, T(2026, 10, 2), { taskName: 'Dishes' }),
      mk(5, T(2026, 9, 31, 23, 59), { taskName: 'Bins' }),
    ];
  });
  it('This month keeps only December entries, boundary inclusive', () => {
    H.renderHistory(); pick('history-period', 'month');
    expect(rows()).toBe(2);
  });
  it('Last month keeps only November entries, excluding 1 Dec 00:00', () => {
    H.renderHistory(); pick('history-period', 'lastmonth');
    expect(rows()).toBe(2);
  });
  it('combines with the chore filter', () => {
    H.renderHistory(); pick('history-chore', 'Bins'); pick('history-period', 'lastmonth');
    expect(rows()).toBe(1);
    pick('history-period', 'month');
    expect(rows()).toBe(1);
  });
  it('display only: filter resets on open', () => {
    H.renderHistory(); pick('history-period', 'month'); H.resetHistoryFilters(); H.renderHistory();
    expect(rows()).toBe(5);
  });
  it('index.html offers both options', () => {
    const html = readFileSync(resolve(__dirname, '../src/index.html'), 'utf8');
    expect(html).toContain('<option value="month">This month</option>');
    expect(html).toContain('<option value="lastmonth">Last month</option>');
  });
});
