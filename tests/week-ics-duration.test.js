import { describe, it, expect, vi, beforeEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import { buildWeekIcs } from '../src/weekics.js';

// Wed 14 Oct 2026
const NOW = new Date(2026, 9, 14, 12, 0, 0).getTime();
const base = { done: false, lastDone: new Date(2026, 9, 13, 12).getTime(), freq: 'weekdays', days: [1], person: 'Ben', dueTime: '07:30' };
const ics = tasks => { state.tasks = tasks; return buildWeekIcs(state.tasks, '', NOW); };

beforeEach(() => { state.members = { Ben: { name: 'Ben', role: 'member' } }; });

describe('.ics timed event duration (#434)', () => {
  it('uses the chore minutes estimate when set', () => {
    expect(ics({ a: { ...base, id: 'a', name: 'Walk', minutes: 45 } })).toContain('DURATION:PT45M');
    expect(ics({ a: { ...base, id: 'a', name: 'Walk', minutes: 180 } })).toContain('DURATION:PT180M');
  });
  it('falls back to 30 minutes when unset, invalid or out of range', () => {
    for (const minutes of [undefined, 0, 181, 'abc', 2.5]) {
      expect(ics({ a: { ...base, id: 'a', name: 'Walk', minutes } })).toContain('DURATION:PT30M');
    }
  });
});
