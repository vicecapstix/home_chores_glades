// #428: away, pause and switch-off expiry must not write from a possibly stale offline copy.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { state } from '../src/state.js';

const fb = vi.hoisted(() => ({ patchPaths: vi.fn().mockResolvedValue(undefined), patchRoot: vi.fn().mockResolvedValue(undefined), patchMember: vi.fn().mockResolvedValue(undefined) }));
vi.mock('../src/config.js', async orig => ({ ...(await orig()), READONLY: false }));
vi.mock('../src/firebase.js', () => fb);
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import { setConnection, _resetForTests } from '../src/connection.js';
import { checkAwayExpiry } from '../src/away.js';
import { checkPauseExpiry } from '../src/pause.js';
import { checkOffExpiry } from '../src/seasonal.js';

const L = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();
const NOW = L(2026, 6, 10);
const task = { id: 'a', name: 'A', freq: 'weekly', person: 'Bo', difficulty: 'easy', done: false, lastDone: L(2026, 5, 1), subtasks: {} };

function seed(kind) {
  state.pause = null;
  state.members = { Bo: { name: 'Bo', role: 'member' } };
  state.tasks = { a: { ...task } };
  if (kind === 'away') state.members.Bo = { name: 'Bo', role: 'member', awayUntil: '2026-06-08', awaySince: L(2026, 6, 1) };
  if (kind === 'pause') state.pause = { until: '2026-06-08', by: 'x', since: L(2026, 6, 1) };
  if (kind === 'off') state.tasks.a.offUntil = '2026-06-08';
}
const run = { away: checkAwayExpiry, pause: checkPauseExpiry, off: checkOffExpiry };
const writes = () => fb.patchPaths.mock.calls.length + fb.patchRoot.mock.calls.length + fb.patchMember.mock.calls.length;

beforeEach(() => { vi.clearAllMocks(); _resetForTests(); });

describe.each(['away', 'pause', 'off'])('%s expiry while offline (#428)', kind => {
  it('writes nothing while disconnected', () => {
    seed(kind); setConnection(false);
    run[kind](NOW);
    expect(writes()).toBe(0);
  });
  it('still writes once connected', () => {
    seed(kind); setConnection(true);
    run[kind](NOW);
    expect(writes()).toBeGreaterThan(0);
  });
});
