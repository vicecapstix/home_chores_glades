import { describe, it, expect, beforeEach } from 'vitest';
import { monthDayCounts, monthCalHTML, renderProgressCal, progCalNav, progCalPick } from '../src/progresscal.js';
import { state } from '../src/state.js';

const at = (y, mo, d, h = 12, mi = 0) => new Date(y, mo, d, h, mi, 0).getTime();
const NOW = at(2026, 9, 14); // Wed 2026-10-14, fixed clock
const e = (ts, over = {}) => ({ taskName: 'x', person: 'Bo', completedAt: ts, points: 2, ...over });

describe('monthDayCounts (day bucketing)', () => {
  it('counts completions per local day for the member only', () => {
    const h = [e(at(2026, 9, 3)), e(at(2026, 9, 3, 18)), e(at(2026, 9, 5)), e(at(2026, 9, 5), { person: 'Al' })];
    expect(monthDayCounts(h, 'Bo', 2026, 9)).toEqual({ 3: 2, 5: 1 });
  });
  it('ignores bonus rows, bad rows and other months', () => {
    const h = [e(at(2026, 9, 3), { type: 'bonus' }), null, e(0), e(at(2026, 8, 30)), e(at(2026, 10, 1))];
    expect(monthDayCounts(h, 'Bo', 2026, 9)).toEqual({});
  });
  it('month edges: 00:00 first day and 23:59 last day stay in the month', () => {
    const h = [e(at(2026, 9, 1, 0, 0)), e(at(2026, 9, 31, 23, 59)), e(at(2026, 8, 30, 23, 59)), e(at(2026, 10, 1, 0, 0))];
    expect(monthDayCounts(h, 'Bo', 2026, 9)).toEqual({ 1: 1, 31: 1 });
  });
  it('leap day and year edge', () => {
    expect(monthDayCounts([e(at(2028, 1, 29))], 'Bo', 2028, 1)).toEqual({ 29: 1 });
    expect(monthDayCounts([e(at(2026, 11, 31, 23, 59))], 'Bo', 2026, 11)).toEqual({ 31: 1 });
  });
  it('DST change days bucket by local calendar day (23h/25h days)', () => {
    const h = [e(at(2026, 2, 8, 0, 30)), e(at(2026, 2, 8, 23, 30)), e(at(2026, 2, 29, 0, 30)), e(at(2026, 2, 29, 23, 30)),
      e(at(2026, 10, 1, 0, 30)), e(at(2026, 10, 1, 23, 30)), e(at(2026, 9, 25, 0, 30)), e(at(2026, 9, 25, 23, 30))];
    expect(monthDayCounts(h, 'Bo', 2026, 2)).toEqual({ 8: 2, 29: 2 });
    expect(monthDayCounts(h, 'Bo', 2026, 10)).toEqual({ 1: 2 });
    expect(monthDayCounts(h, 'Bo', 2026, 9)).toEqual({ 25: 2 });
  });
});

describe('monthCalHTML', () => {
  const h = [e(at(2026, 9, 3)), e(at(2026, 9, 3)), e(at(2026, 9, 5))];
  it('shades active days, with aria-label and count on every cell', () => {
    const html = monthCalHTML(h, 'Bo', 0, NOW);
    expect(html.match(/pcal-day on/g).length).toBe(2);
    expect(html).toContain(': 2 chores"');
    expect(html).toContain(': 1 chore"');
    expect((html.match(/<button type="button" class="pcal-day[^>]*aria-label=/g) || []).length).toBe(31);
  });
  it('Monday-first: Oct 2026 starts Thursday, so 3 blanks', () => {
    expect(monthCalHTML([], 'Bo', 0, NOW).match(/pcal-blank/g).length).toBe(3);
  });
  it('previous month via offset; next disabled on current month', () => {
    expect(monthCalHTML(h, 'Bo', 0, NOW)).toMatch(/aria-label="Next month" disabled/);
    const prev = monthCalHTML([e(at(2026, 8, 30))], 'Bo', -1, NOW);
    expect(prev.match(/pcal-day on/g).length).toBe(1);
    expect(prev).not.toMatch(/aria-label="Next month" disabled/);
  });
  it('previous disabled at the limit', () => {
    expect(monthCalHTML([], 'Bo', -12, NOW)).toMatch(/aria-label="Previous month" disabled/);
  });
});

describe('interaction (display only, no writes)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="progress-cal"></div>';
    state.history = [e(Date.now())];
  });
  it('navigates back a month, not past the current one; pick shows the count', () => {
    renderProgressCal('Bo', 0);
    const title0 = document.querySelector('.pcal-title').textContent;
    progCalNav(1);
    expect(document.querySelector('.pcal-title').textContent).toBe(title0);
    progCalNav(-1);
    expect(document.querySelector('.pcal-title').textContent).not.toBe(title0);
    progCalNav(1);
    progCalPick(new Date().getDate());
    expect(document.getElementById('pcal-note').textContent).toContain(': 1 chore');
  });
});
