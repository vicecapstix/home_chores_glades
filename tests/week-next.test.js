// #472: This week planner: ‹ › to look at next week (this week and next week only, display only).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/firebase.js', () => ({
  writeState: vi.fn(), patchTask: vi.fn(), patchMember: vi.fn(), patchRoot: vi.fn(), patchPaths: vi.fn(),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import * as fb from '../src/firebase.js';
import { weekPlan, setPauseUntil } from '../src/utils.js';
import { weekHTML, weekTitle, stepWeek, renderWeek, openWeek } from '../src/week.js';
import { buildWeekIcs, downloadWeekIcs, setWeekOffset, getWeekOffset } from '../src/weekics.js';

const at = (d, h = 12, mo = 9) => new Date(2026, mo, d, h).getTime();
const NOW = at(14); // Wed 14 Oct 2026; this week Mon 12-Sun 18, next week Mon 19-Sun 25
const T = o => ({ id: 't' + Math.random().toString(36).slice(2), name: 'Chore', freq: 'daily', person: '', done: false, lastDone: at(13), ...o });
const names = (plan, date) => plan.find(d => d.date === date).items.map(i => i.name);
const all = plan => plan.flatMap(d => d.items.map(i => i.name));

beforeEach(() => { vi.clearAllMocks(); setPauseUntil(''); setWeekOffset(0); state.tasks = {}; state.members = {}; });
afterEach(() => { setPauseUntil(''); setWeekOffset(0); vi.useRealTimers(); });

describe('weekPlan offset (#472)', () => {
  it('offset 1 is next Mon..Sun with nothing flagged as today; anything else is this week', () => {
    const p = weekPlan({}, NOW, 1);
    expect(p.map(d => d.date)).toEqual(['2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23', '2026-10-24', '2026-10-25']);
    expect(p.some(d => d.isToday)).toBe(false);
    expect(weekPlan({}, NOW, 0)[0].date).toBe('2026-10-12');
    expect(weekPlan({}, NOW, -1)[0].date).toBe('2026-10-12');
    expect(weekPlan({}, NOW, 2)[0].date).toBe('2026-10-12');
  });
  it('next week across a month end', () => {
    const p = weekPlan({}, at(28), 1);
    expect(p.map(d => d.date)).toEqual(['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-07', '2026-11-08']);
  });
  it('daily and weekdays chores appear on their days', () => {
    const p = weekPlan({ a: T({ name: 'Dishes' }), b: T({ name: 'Bins', freq: 'weekdays', days: [2, 0] }) }, NOW, 1);
    expect(p.every(d => d.items.some(i => i.name === 'Dishes'))).toBe(true);
    expect(p.filter(d => d.items.some(i => i.name === 'Bins')).map(d => d.date)).toEqual(['2026-10-20', '2026-10-25']);
  });
  it('every 2 weeks: only in on-weeks (this week on, next week off, the one after on)', () => {
    const bins = T({ name: 'Bins', freq: 'weekdays', days: [2], everyWeeks: 2, weekAnchor: '2026-10-12' });
    expect(all(weekPlan({ a: bins }, NOW, 0))).toEqual(['Bins']);
    expect(all(weekPlan({ a: bins }, NOW, 1))).toEqual([]);
    expect(names(weekPlan({ a: bins }, at(21), 1), '2026-10-27')).toEqual(['Bins']);
  });
  it('weekly: due this week repeats next week; overdue ones are projected from today', () => {
    const p = weekPlan({ a: T({ name: 'Vac', freq: 'weekly', lastDone: at(11) }), b: T({ name: 'Old', freq: 'weekly', lastDone: at(1) }) }, NOW, 1);
    expect(names(p, '2026-10-25')).toEqual(['Vac']); // due Sun 18, done on time, next Sun 25
    expect(names(p, '2026-10-21')).toEqual(['Old']);  // overdue = due Wed 14, next Wed 21
  });
  it('fortnightly, interval and monthly land on their projected date', () => {
    const p = weekPlan({
      a: T({ name: 'Fort', freq: 'fortnightly', lastDone: at(5) }),
      b: T({ name: 'Every3', freq: 'interval', intervalDays: 3, lastDone: at(13) }),
      c: T({ name: 'Mo', freq: 'monthly', lastDone: new Date(2026, 8, 24, 12).getTime() }),
      d: T({ name: 'FarMo', freq: 'monthly', lastDone: at(10) }),
    }, NOW, 1);
    expect(names(p, '2026-10-19')).toEqual(expect.arrayContaining(['Fort', 'Every3'])); // Every3: Fri 16 then Mon 19
    expect(names(p, '2026-10-24')).toEqual(['Mo']);
    expect(all(p)).not.toContain('FarMo');
  });
  it('one-offs only on their own date in next week; overdue and this-week ones are not repeated', () => {
    const p = weekPlan({
      a: T({ name: 'Wed', freq: 'once', dueDate: '2026-10-21' }),
      b: T({ name: 'Late', freq: 'once', dueDate: '2026-10-01' }),
      c: T({ name: 'ThisWeek', freq: 'once', dueDate: '2026-10-16' }),
      d: T({ name: 'Done', freq: 'once', dueDate: '2026-10-22', done: true }),
    }, NOW, 1);
    expect(all(p)).toEqual(['Wed']);
  });
  it('offUntil and a pause are honoured per day', () => {
    setPauseUntil('2026-10-20');
    const p = weekPlan({ a: T({ name: 'Dishes' }), b: T({ id: 'o', name: 'Off', offUntil: '2026-10-21' }) }, NOW, 1);
    expect(p.map(d => d.paused)).toEqual([true, true, false, false, false, false, false]);
    expect(names(p, '2026-10-20')).toEqual([]);
    expect(names(p, '2026-10-21')).toEqual(['Dishes']); // 'Off' is switched off through Wed 21
    expect(names(p, '2026-10-22').sort()).toEqual(['Dishes', 'Off']);
  });
  it('is display only (writes nothing)', () => {
    weekPlan({ a: T() }, NOW, 1);
    Object.values(fb).forEach(f => expect(f).not.toHaveBeenCalled());
  });
});

describe('planner modal (#472)', () => {
  beforeEach(() => {
    vi.useFakeTimers(); vi.setSystemTime(NOW);
    document.body.innerHTML = '<div id="week-modal" class="hidden"><span id="week-range"></span><button id="week-prev"></button><button id="week-next"></button><select id="week-ics-who"></select><div id="week-list"></div></div>';
  });
  it('title shows the date range of the shown week', () => {
    const a = weekTitle({}, NOW, 0), b = weekTitle({}, NOW, 1);
    expect(a).toMatch(/^This week · .*12.* – .*18/);
    expect(b).toMatch(/^Next week · .*19.* – .*25/);
  });
  it('› goes to next week, ‹ back; it stops at this week and next week', () => {
    openWeek();
    expect(getWeekOffset()).toBe(0);
    expect(document.getElementById('week-prev').disabled).toBe(true);
    stepWeek(-1);
    expect(getWeekOffset()).toBe(0);
    stepWeek(1);
    expect(getWeekOffset()).toBe(1);
    expect(document.getElementById('week-range').textContent).toMatch(/^Next week/);
    expect(document.getElementById('week-next').disabled).toBe(true);
    expect(document.getElementById('week-prev').disabled).toBe(false);
    stepWeek(1);
    expect(getWeekOffset()).toBe(1);
    expect(document.querySelectorAll('.wk-today')).toHaveLength(0);
    stepWeek(-1);
    expect(document.getElementById('week-range').textContent).toMatch(/^This week/);
    expect(document.querySelectorAll('.wk-today')).toHaveLength(1);
  });
  it('reopening starts on this week again', () => {
    openWeek(); stepWeek(1);
    openWeek();
    expect(getWeekOffset()).toBe(0);
  });
  it('weekHTML escapes names in next week too', () => {
    const html = weekHTML({ a: T({ name: '<img src=x onerror=1>' }) }, NOW, 1);
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img');
  });
  it('the buttons carry aria-labels', async () => {
    const html = (await import('node:fs')).readFileSync('src/index.html', 'utf8');
    expect(html).toMatch(/id="week-prev" aria-label="Previous week"/);
    expect(html).toMatch(/id="week-next" aria-label="Next week"/);
  });
});

describe('.ics follows the shown week (#472)', () => {
  it('builds next week events for offset 1 and this week by default', () => {
    const tasks = { a: T({ name: 'Bins', freq: 'once', dueDate: '2026-10-21' }), b: T({ name: 'Now', freq: 'once', dueDate: '2026-10-15' }) };
    const next = buildWeekIcs(tasks, '', NOW, 1), cur = buildWeekIcs(tasks, '', NOW);
    expect(next).toContain('DTSTART;VALUE=DATE:20261021');
    expect(next).not.toContain('SUMMARY:Now');
    expect(cur).toContain('SUMMARY:Now');
    expect(cur).not.toContain('SUMMARY:Bins');
  });
  it('the download is named after the shown week', () => {
    URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = vi.fn();
    const names = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () { names.push(this.download); });
    downloadWeekIcs('');
    setWeekOffset(1);
    downloadWeekIcs('');
    click.mockRestore();
    expect(names).toEqual(['familyflow-this-week.ics', 'familyflow-next-week.ics']);
  });
});
