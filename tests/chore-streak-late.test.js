import { describe, it, expect } from 'vitest';
import { choreStreak } from '../src/chorestreak.js';

// Fixed local dates: day offsets from Mon 12 Jan 2026 (a Monday).
const d = n => new Date(2026, 0, 12 + n, 9).getTime();
const at = n => new Date(2026, 0, 12 + n, 12).getTime();

describe('choreStreak: weekdays chore done a day late (#466)', () => {
  const MON = { freq: 'weekdays', days: [1] };
  it('Monday-only chore ticked on Tuesday three weeks running = 3', () => {
    expect(choreStreak(MON, [d(1), d(8), d(15)], at(15))).toBe(3);
  });
  it('late ticks still break the run when a whole occurrence is skipped', () => {
    expect(choreStreak(MON, [d(1), d(15)], at(15))).toBe(1);
  });
  it('mixed on-time and late ticks keep the run', () => {
    expect(choreStreak(MON, [d(0), d(8), d(16)], at(16))).toBe(3);
  });
});

describe('choreStreak: fortnightly does not depend on which of two close ticks is newest (#466)', () => {
  const F = { freq: 'fortnightly' };
  it('[0,14,25,28] and [0,14,28,31] both give 3', () => {
    expect(choreStreak(F, [d(0), d(14), d(25), d(28)], at(28))).toBe(3);
    expect(choreStreak(F, [d(0), d(14), d(28), d(31)], at(31))).toBe(3);
  });
});
