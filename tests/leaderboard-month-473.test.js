import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { state } from '../src/state.js';
vi.mock('../src/auth.js', () => ({ isAdmin: () => true }));
vi.mock('../src/firebase.js', () => ({ writeState: vi.fn(), patchPaths: vi.fn(), patchRoot: vi.fn() }));
import { monthRecap } from '../src/utils.js';
import { leaderboardHTML } from '../src/ui.js';

const at = (y, m, d, h = 12, mi = 0) => new Date(y, m - 1, d, h, mi).getTime();
const e = (person, ts, points, extra = {}) => ({ taskId: 't', taskName: 'x', person, completedAt: ts, points, ...extra });
// "Now" is Wed 21 Oct 2026 (local).
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 9, 21, 10, 0)); state.members = { A: { name: 'A' }, B: { name: 'B' }, C: { name: 'C' } }; state.history = []; });
afterEach(() => vi.useRealTimers());

describe('monthRecap (#473)', () => {
  it('uses local month boundaries: last day 23:59 is out, first day 00:00 is in, next month 00:00 is out', () => {
    const h = [e('A', at(2026, 9, 30, 23, 59), 5), e('A', at(2026, 10, 1, 0, 0), 3), e('A', at(2026, 10, 31, 23, 59), 2), e('A', at(2026, 11, 1, 0, 0), 9)];
    expect(monthRecap(h).rows).toEqual([{ name: 'A', points: 5, count: 2 }]);
  });
  it('counts bonus and deduction rows in points but not in done count', () => {
    const h = [e('A', at(2026, 10, 3), 4), e('A', at(2026, 10, 4), 10, { type: 'bonus' }), e('A', at(2026, 10, 5), -3, { type: 'bonus' })];
    expect(monthRecap(h).rows).toEqual([{ name: 'A', points: 11, count: 1 }]);
  });
  it('flags truncated only when the capped history may not reach the start of the month', () => {
    const full = Array.from({ length: 500 }, (_, i) => e('A', at(2026, 9, 30, 8) + i, 1));
    expect(monthRecap(full, Date.now(), 500).truncated).toBe(false); // history reaches back before the 1st
    const capped = Array.from({ length: 500 }, (_, i) => e('A', at(2026, 10, 10) + i, 1));
    expect(monthRecap(capped, Date.now(), 500).truncated).toBe(true);
    expect(monthRecap(capped.slice(0, 10), Date.now(), 500).truncated).toBe(false);
  });
});

describe('leaderboardHTML("month") (#473)', () => {
  it('ranks by month points; equal points share a rank (1, 1, 3)', () => {
    state.history = [e('A', at(2026, 10, 2), 5), e('B', at(2026, 10, 3), 5), e('C', at(2026, 10, 4), 2)];
    const html = leaderboardHTML('month');
    expect([...html.matchAll(/class="lb-rank">(\d+)</g)].map(m => m[1])).toEqual(['1', '1', '3']);
    expect(html).toContain('5 pts');
  });
  it('shows an empty message when nobody has points this month', () => {
    state.history = [e('A', at(2026, 9, 2), 5)];
    expect(leaderboardHTML('month')).toContain('No chores');
  });
  it('shows the capped-history note when the month may be incomplete', () => {
    state.history = Array.from({ length: 500 }, (_, i) => e('A', at(2026, 10, 10) + i, 1));
    expect(leaderboardHTML('month')).toContain('capped');
  });
  it('escapes member names from history', () => {
    state.members = {};
    state.history = [e('<img src=x onerror=1>', at(2026, 10, 2), 5)];
    expect(leaderboardHTML('month')).not.toContain('<img');
  });
  it('display only: no Firebase writes', async () => {
    const fb = await import('../src/firebase.js');
    state.history = [e('A', at(2026, 10, 2), 5)];
    leaderboardHTML('month');
    expect(fb.writeState).not.toHaveBeenCalled(); expect(fb.patchPaths).not.toHaveBeenCalled(); expect(fb.patchRoot).not.toHaveBeenCalled();
  });
  it('the leaderboard modal has a This month tab; the TV cycle keeps week + last week only', () => {
    expect(readFileSync('src/index.html', 'utf8')).toContain("window.setLbTab('month',this)");
    expect(readFileSync('src/main.js', 'utf8')).not.toContain("leaderboardHTML('month')");
  });
});
