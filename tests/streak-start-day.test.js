// #462: a completion on the day a pause / away period starts must still be shifted forward on return.
import { describe, it, expect } from 'vitest';
import { computeResumePatch } from '../src/pause.js';
import { computeReturnPatch } from '../src/away.js';

const at = (d, h = 0) => new Date(2026, 9, d, h, 0, 0).getTime(); // Oct 2026, local

describe('house pause starting on the day of the last tick (#462)', () => {
  const since = at(5, 15), end = at(11); // paused Mon 5 Oct 15:00, resumes Sun 11 Oct 00:00 (5.4 days)
  it('shifts lastStreakDate that equals the pause start day', () => {
    const p = computeResumePatch({ until: '2026-10-10', since }, {}, { Al: { name: 'Al', lastStreakDate: '2026-10-05', streak: 10 } }, end);
    expect(p['members/Al/lastStreakDate']).toBe('2026-10-10');
  });
  it('still caps the shifted date at today', () => {
    const p = computeResumePatch({ until: '2026-10-10', since }, {}, { Al: { name: 'Al', lastStreakDate: '2026-10-05' } }, end, '2026-10-08');
    expect(p['members/Al/lastStreakDate']).toBe('2026-10-08');
  });
  it('moves a streak day after the start day to the day before the resume (#492)', () => {
    const p = computeResumePatch({ until: '2026-10-10', since }, {}, { Al: { name: 'Al', lastStreakDate: '2026-10-07' } }, end);
    expect(p['members/Al/lastStreakDate']).toBe('2026-10-10');
  });
});

describe('away starting on the day of the last tick (#462)', () => {
  const since = at(5, 15), end = at(11);
  const bo = o => ({ name: 'Bo', role: 'member', streak: 10, awaySince: since, ...o });
  it('shifts lastStreakDate that equals the away start day', () => {
    expect(computeReturnPatch(bo({ lastStreakDate: '2026-10-05' }), {}, end)['members/Bo/lastStreakDate']).toBe('2026-10-10');
  });
  it('still caps at today', () => {
    expect(computeReturnPatch(bo({ lastStreakDate: '2026-10-05' }), {}, end, '2026-10-08')['members/Bo/lastStreakDate']).toBe('2026-10-08');
  });
  it('leaves a streak day after the start day alone', () => {
    expect(computeReturnPatch(bo({ lastStreakDate: '2026-10-07' }), {}, end)['members/Bo/lastStreakDate']).toBeUndefined();
  });
});
