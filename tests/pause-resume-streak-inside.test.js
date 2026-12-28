// #492: a member who ticked inside a house pause keeps the streak when the pause ends.
import { describe, it, expect } from 'vitest';
import { computeResumePatch } from '../src/pause.js';
import { currentStreak } from '../src/utils.js';

const at = (d, h = 12) => new Date(2026, 9, d, h).getTime();
const SINCE = at(5, 15), END = at(11, 9); // paused Mon 5 Oct 15:00, resumes Sun 11 Oct 09:00
const pause = { until: '2026-10-10', since: SINCE };
const mem = (name, o) => ({ name, streak: 10, lastStreakDate: '2026-10-05', ...o });
const apply = (members, patch) => Object.fromEntries(Object.entries(members).map(([n, m]) => [n, { ...m, lastStreakDate: patch['members/' + n + '/lastStreakDate'] || m.lastStreakDate }]));

describe('resume keeps a streak ticked inside the pause (#492)', () => {
  it('Bo ticked on 7 Oct inside the pause: streak survives, Al (before the pause) still shifts', () => {
    const members = { Al: mem('Al', {}), Bo: mem('Bo', { streak: 11, lastStreakDate: '2026-10-07' }) };
    const after = apply(members, computeResumePatch(pause, {}, members, END));
    expect(currentStreak(after.Al, END)).toBe(10);
    expect(currentStreak(after.Bo, END)).toBe(11);
  });
  it('never moves lastStreakDate later than today', () => {
    const members = { Bo: mem('Bo', { streak: 3, lastStreakDate: '2026-10-10' }) };
    const p = computeResumePatch(pause, {}, members, END);
    expect((p['members/Bo/lastStreakDate'] || '2026-10-10') <= '2026-10-11').toBe(true);
  });
  it('is still a single multi-path patch that clears the pause', () => {
    const p = computeResumePatch(pause, {}, { Bo: mem('Bo', { lastStreakDate: '2026-10-07' }) }, END);
    expect(p.pause).toBe(null);
  });
});
