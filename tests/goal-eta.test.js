import { describe, it, expect, vi, afterEach } from 'vitest';
import { goalEta, goalHTML } from '../src/utils.js';
import { tvStripHTML } from '../src/tv.js';

const NOW = new Date(2026, 4, 13, 12).getTime(); // Wed 13 May 2026
const DAY = 86400000;
const reward = { id: 'r1', name: '<b>Lego</b>', cost: 100 };
const m = (points, extra = {}) => ({ name: 'Al', points, goalRewardId: 'r1', ...extra });
const h = (pts, daysAgo) => ({ taskId: 't', taskName: 'x', person: 'Al', points: pts, completedAt: NOW - daysAgo * DAY });

describe('goalEta (#499)', () => {
  it('says Ready to request! when affordable', () => { expect(goalEta(m(100), reward, [], NOW)).toBe('Ready to request!'); });
  it('is empty with no points in the last 4 weeks', () => {
    expect(goalEta(m(10), reward, [], NOW)).toBe('');
    expect(goalEta(m(10), reward, [h(5, 60)], NOW)).toBe('');
  });
  it('uses days under two weeks', () => {
    // 28 pts in 4 weeks = 1 pt/day; 90 - ... need 10 -> 10 days
    expect(goalEta(m(90), reward, [h(14, 2), h(14, 9)], NOW)).toBe('about 10 days');
  });
  it('uses 1 day singular', () => { expect(goalEta(m(99), reward, [h(28, 1)], NOW)).toBe('about 1 day'); });
  it('uses weeks from two weeks', () => {
    // 28 pts / 4 weeks = 7/week; need 50 -> 50 days -> about 7 weeks
    expect(goalEta(m(50), reward, [h(14, 2), h(14, 9)], NOW)).toBe('about 7 weeks');
  });
  it('ignores other members and a pause week lowers pace without breaking', () => {
    expect(goalEta(m(50), reward, [{ ...h(500, 1), person: 'Bo' }, h(28, 20)], NOW)).toBe('about 7 weeks');
  });
});

describe('goalHTML with the ETA (#499)', () => {
  const rewards = { r1: reward };
  it('shows the escaped reward name and the ETA under the bar text', () => {
    const html = goalHTML(m(50), rewards, [h(28, 3)], NOW);
    expect(html).toContain('about 7 weeks');
    expect(html).toContain('to go');
    expect(html).not.toContain('<b>Lego</b>');
    expect(html).toContain('&lt;b&gt;Lego');
  });
  it('shows no ETA without history, with no pace, or when ready', () => {
    expect(goalHTML(m(50), rewards)).not.toContain('to go');
    expect(goalHTML(m(50), rewards, [], NOW)).not.toContain('to go');
    expect(goalHTML(m(120), rewards, [h(28, 3)], NOW)).not.toContain('to go');
  });
});

describe('display only', () => {
  it('goalEta does not touch the member', () => {
    const mem = Object.freeze(m(50));
    expect(() => goalEta(mem, reward, [h(28, 3)], NOW)).not.toThrow();
  });
});

afterEach(() => vi.useRealTimers());
describe('TV goal line (#499)', () => {
  it('shows the ETA on the TV strip', () => {
    vi.useFakeTimers(); vi.setSystemTime(NOW);
    const mem = { name: 'Al', role: 'member', points: 50, goalRewardId: 'r1', weekPoints: 0, weekStart: '2026-05-11' };
    expect(tvStripHTML({ Al: mem }, [h(28, 3)], { r1: reward })).toContain('to go');
  });
});
