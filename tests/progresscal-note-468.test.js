// #468: the My progress calendar note must name the month being shown, not always say "this month".
import { describe, it, expect } from 'vitest';
import { monthCalHTML } from '../src/progresscal.js';

const at = (y, mo, d, h = 12) => new Date(y, mo, d, h, 0, 0).getTime();
const NOW = at(2026, 11, 7); // Mon 2026-12-07, fixed clock
const e = ts => ({ taskName: 'x', person: 'Bo', completedAt: ts, points: 2 });
const note = html => html.match(/id="pcal-note"[^>]*>([^<]*)</)[1];
const monthName = (y, m) => new Date(y, m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

describe('calendar note names the month shown (#468)', () => {
  it('current month ends with "this month"', () => {
    expect(note(monthCalHTML([e(at(2026, 11, 2))], 'Bo', 0, NOW))).toBe('1 chore on 1 day this month. Tap a day for its count.');
  });
  it('previous month says its month and year, not "this month"', () => {
    const n = note(monthCalHTML([e(at(2026, 10, 5))], 'Bo', -1, NOW));
    expect(n).toBe('1 chore on 1 day in ' + monthName(2026, 10) + '. Tap a day for its count.');
    expect(n).not.toMatch(/this month/);
  });
  it('an empty past month still names the month, and the year rolls over in January', () => {
    expect(note(monthCalHTML([], 'Bo', -11, NOW))).toBe('0 chores on 0 days in ' + monthName(2026, 0) + '. Tap a day for its count.');
    expect(note(monthCalHTML([], 'Bo', -12, NOW))).toMatch('in ' + monthName(2025, 11));
  });
});
