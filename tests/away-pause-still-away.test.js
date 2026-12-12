// #429: a house pause that ends while a member is still away must shift their chores by the union of pause and away time.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/config.js', async orig => ({ ...(await orig()), READONLY: false }));
vi.mock('../src/firebase.js', () => ({
  writeState: vi.fn(), patchTask: vi.fn(), patchRoot: vi.fn().mockResolvedValue(undefined),
  patchMember: vi.fn().mockResolvedValue(undefined), patchPaths: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn(), pColor: vi.fn(() => null) }));
import * as fb from '../src/firebase.js';
import { computeReturnPatch, clearAway } from '../src/away.js';
import { computeResumePatch } from '../src/pause.js';

const H = 3600000;
const MON = new Date(2026, 9, 12, 9, 0, 0).getTime();   // away starts
const TUE = new Date(2026, 9, 13, 9, 0, 0).getTime();   // pause starts
const WED = new Date(2026, 9, 14, 9, 0, 0).getTime();
const SAT = new Date(2026, 9, 17, 0, 0, 0).getTime();   // pause ends
const AEND = new Date(2026, 9, 19, 0, 0, 0).getTime();  // away (until Sun 18) ends
const LAST = new Date(2026, 9, 5, 12, 0, 0).getTime();
const SUN_BEFORE = new Date(2026, 9, 11, 12, 0, 0).getTime();
const bo = (o = {}) => ({ name: 'Bo', role: 'member', awayUntil: '2026-10-18', awaySince: MON, ...o });
const pause = { until: '2026-10-16', since: TUE };
const apply = (tasks, patch) => { const t = { ...tasks.t1 }; if (patch['tasks/t1/lastDone']) t.lastDone = patch['tasks/t1/lastDone']; return { t1: t }; };

beforeEach(() => { vi.clearAllMocks(); vi.useFakeTimers(); vi.setSystemTime(SAT); state.pause = null; });
afterEach(() => vi.useRealTimers());

describe('pause ends while a member is still away (#429)', () => {
  it('shifts by the union (159 h), not pause + away', () => {
    const tasks = { t1: { id: 't1', name: 'Bins', freq: 'weekly', person: 'Bo', lastDone: LAST } };
    const afterResume = apply(tasks, computeResumePatch(pause, tasks, { Bo: bo() }, SAT));
    const final = apply(afterResume, computeReturnPatch(bo(), afterResume, AEND));
    expect(final.t1.lastDone - LAST).toBe((AEND - MON));
  });
  it('a chore done the day before the away is shifted by the union too', () => {
    const tasks = { t1: { id: 't1', name: 'Bins', freq: 'weekly', person: 'Bo', lastDone: SUN_BEFORE } };
    const afterResume = apply(tasks, computeResumePatch(pause, tasks, { Bo: bo() }, SAT));
    const final = apply(afterResume, computeReturnPatch(bo(), afterResume, AEND));
    expect(final.t1.lastDone - SUN_BEFORE).toBe(AEND - MON);
  });
  it('streak date shifts by the union, not by the pause and then the away (away began before the pause)', () => {
    const m = bo({ lastStreakDate: '2026-10-11' });
    const resume = computeResumePatch(pause, {}, { Bo: m }, SAT);
    expect(resume['members/Bo/lastStreakDate']).toBeUndefined();
    const ret = computeReturnPatch({ ...m }, {}, AEND);
    expect(ret['members/Bo/lastStreakDate']).toBe('2026-10-18');
  });
  it('streak date still reaches the union when the away began during the pause', () => {
    const m = bo({ awaySince: WED, lastStreakDate: '2026-10-10' });
    const resume = computeResumePatch(pause, {}, { Bo: m }, SAT);
    expect(resume['members/Bo/lastStreakDate']).toBe('2026-10-11'); // only the pause time before the away began
    const ret = computeReturnPatch({ ...m, lastStreakDate: resume['members/Bo/lastStreakDate'] }, {}, AEND);
    expect(ret['members/Bo/lastStreakDate']).toBe('2026-10-16');
  });
  it('another member\'s chore still shifts by the whole pause', () => {
    const tasks = { t2: { id: 't2', name: 'Dish', freq: 'weekly', person: 'Cy', lastDone: LAST } };
    const patch = computeResumePatch(pause, tasks, { Bo: bo(), Cy: { name: 'Cy' } }, SAT);
    expect(patch['tasks/t2/lastDone'] - LAST).toBe(SAT - TUE);
  });
  it('Back now during an active pause does not let the resume shift the same time twice', async () => {
    state.pause = pause; vi.setSystemTime(WED);
    state.members = { Bo: bo() };
    state.tasks = { t1: { id: 't1', name: 'Bins', freq: 'weekly', person: 'Bo', lastDone: LAST } };
    await clearAway('Bo', () => true);
    const retPatch = fb.patchPaths.mock.calls[0][0];
    const afterReturn = apply(state.tasks, retPatch);
    const afterResume = apply(afterReturn, computeResumePatch(pause, afterReturn, { Bo: { name: 'Bo' } }, SAT));
    expect(afterResume.t1.lastDone - LAST).toBe(SAT - MON);
  });
});
