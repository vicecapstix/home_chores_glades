import { describe, it, expect } from 'vitest';
import { choreStreak } from '../src/chorestreak.js';

// Fixed local dates, independent of the 1970 grid: day offsets from 12 Jan 2026.
const d = n => new Date(2026, 0, 12 + n, 9).getTime();
const at = n => new Date(2026, 0, 12 + n, 12).getTime();
const F = { freq: 'fortnightly' };

describe('choreStreak: fortnightly/interval follow the chore own schedule (#433)', () => {
  it('done a day or two late keeps the streak', () => {
    expect(choreStreak(F, [d(-1), d(13), d(29)], at(29))).toBe(3);
  });
  it('on time every 14 days counts every completion wherever the grid falls', () => {
    for (let s = 0; s < 14; s++) expect(choreStreak(F, [d(s), d(s + 14), d(s + 28)], at(s + 28))).toBe(3);
  });
  it('very late (13 days late) breaks the run even if it lands in the next grid period', () => {
    expect(choreStreak(F, [d(0), d(27), d(41)], at(41))).toBe(2);
    expect(choreStreak(F, [d(-14), d(0), d(27)], at(27))).toBe(1);
  });
  it('open period: still kept within period+grace, broken after', () => {
    expect(choreStreak(F, [d(0), d(14), d(28)], at(40))).toBe(3);
    expect(choreStreak(F, [d(0), d(14), d(28)], at(46))).toBe(0);
  });
  it('every N days uses N from the chore', () => {
    const I = { freq: 'interval', intervalDays: 10 };
    expect(choreStreak(I, [d(0), d(11), d(23), d(33)], at(33))).toBe(4);
    expect(choreStreak(I, [d(0), d(11), d(30), d(40)], at(40))).toBe(2);
  });
  it('two ticks within half a period count once', () => {
    expect(choreStreak(F, [d(0), d(3), d(14), d(28)], at(28))).toBe(3);
  });
});
