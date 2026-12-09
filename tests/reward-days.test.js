import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { state } from '../src/state.js';

vi.mock('../src/config.js', async (orig) => ({ ...(await orig()), get READONLY() { return globalThis.__RO === true; } }));
vi.mock('../src/firebase.js', () => ({
  patchRoot: vi.fn().mockResolvedValue(undefined),
  spendPoints: vi.fn().mockResolvedValue(true),
  refundPoints: vi.fn().mockResolvedValue(undefined),
  reserveStock: vi.fn().mockResolvedValue(true), releaseStock: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
import { patchRoot, spendPoints } from '../src/firebase.js';
import { showToast } from '../src/ui.js';
import * as D from '../src/redemptions.js';
import * as R from '../src/rewards.js';
import { validRewardDays, rewardOpenOn, rewardDaysText } from '../src/utils.js';

const WED = new Date(2026, 9, 14, 12, 0); // Wed 14 Oct 2026
const FRI = new Date(2026, 9, 16, 12, 0);
const admin = () => true, notAdmin = () => false;
const html = readFileSync(resolve(__dirname, '../src/index.html'), 'utf8');
const rowOf = (h, name) => h.split('<div class="reward-row">').find(r => r.includes(name));
const boxes = () => Array.from(document.querySelectorAll('#reward-days input'));
const tick = (...vals) => boxes().forEach(b => { b.checked = vals.includes(Number(b.value)); });

beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers(); vi.setSystemTime(WED);
  globalThis.__RO = false;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  document.body.innerHTML = doc.getElementById('rewards-modal').outerHTML;
  state.members = { Alice: { name: 'Alice', role: 'member', points: 100 } };
  state.rewards = { r1: { id: 'r1', name: 'Screen time', cost: 20, icon: '📺', days: [5, 6] } };
  state.redemptions = {};
});
afterEach(() => { vi.useRealTimers(); globalThis.__RO = false; });

describe('validation on save (#440)', () => {
  it('accepts whole numbers 0-6, dedupes and sorts Mon-first', () => {
    expect(validRewardDays([6, 5, 5, '0'])).toEqual([5, 6, 0]);
    expect(R.validateReward('x', 5, '', '', '', [6, 5, 6]).reward.days).toEqual([5, 6]);
  });
  it('rejects out-of-range, fractional and junk entries', () => {
    for (const bad of [[7], [-1], [1.5], ['x'], [null]]) expect(R.validateReward('x', 5, '', '', '', bad).error).toMatch(/Days/);
  });
  it('none or all seven days = no limit, field omitted', () => {
    expect(R.validateReward('x', 5, '', '', '', []).reward).not.toHaveProperty('days');
    expect(R.validateReward('x', 5, '', '', '', [0, 1, 2, 3, 4, 5, 6]).reward).not.toHaveProperty('days');
    expect(R.validateReward('x', 5, '').reward).not.toHaveProperty('days');
  });
});

describe('admin form saves and edits days (#440)', () => {
  beforeEach(() => { state.rewards = {}; });
  it('saves ticked days on a new reward', async () => {
    document.getElementById('reward-name').value = 'Extra screen time';
    document.getElementById('reward-cost').value = '20';
    tick(6, 5);
    await R.saveReward(admin);
    expect(Object.values(patchRoot.mock.calls[0][0])[0].days).toEqual([5, 6]);
  });
  it('saves nothing for days when none are ticked', async () => {
    document.getElementById('reward-name').value = 'Movie';
    document.getElementById('reward-cost').value = '20';
    await R.saveReward(admin);
    expect(Object.values(patchRoot.mock.calls[0][0])[0]).not.toHaveProperty('days');
  });
  it('edit loads the days and unticking all removes the limit', async () => {
    state.rewards = { r1: { id: 'r1', name: 'Screen', cost: 20, icon: '📺', days: [5, 6] } };
    R.editReward('r1', admin);
    expect(boxes().filter(b => b.checked).map(b => b.value).sort()).toEqual(['5', '6']);
    tick();
    await R.saveReward(admin);
    expect(patchRoot.mock.calls[0][0]['rewards/r1/days']).toBeNull();
  });
  it('non-admin and READONLY write nothing', async () => {
    document.getElementById('reward-name').value = 'Movie';
    document.getElementById('reward-cost').value = '20';
    tick(5);
    await R.saveReward(notAdmin);
    globalThis.__RO = true;
    await R.saveReward(admin);
    expect(patchRoot).not.toHaveBeenCalled();
  });
});

describe('off-day display and request refusal (#440)', () => {
  it('shows "Fri, Sat only" and disables Request on another day', () => {
    const row = rowOf(R.rewardsHTML(state.rewards, false, { me: 'Alice', points: 100 }), 'Screen time');
    expect(row).toContain('Fri, Sat only');
    expect(row).toMatch(/aria-label="Request Screen time" disabled/);
  });
  it('enables Request on an allowed day, still showing the label', () => {
    vi.setSystemTime(FRI);
    const row = rowOf(R.rewardsHTML(state.rewards, false, { me: 'Alice', points: 100 }), 'Screen time');
    expect(row).toContain('Fri, Sat only');
    expect(row).not.toMatch(/aria-label="Request Screen time" disabled/);
  });
  it('label also shows for the TV / signed-out view (no member)', () => {
    expect(R.rewardsHTML(state.rewards, false)).toContain('Fri, Sat only');
  });
  it('requestReward refuses on an off day: no points spent, nothing written', async () => {
    await D.requestReward('r1', () => 'Alice');
    expect(spendPoints).not.toHaveBeenCalled();
    expect(patchRoot).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining('Fri, Sat only'));
  });
  it('requestReward goes through on an allowed day', async () => {
    vi.setSystemTime(FRI);
    await D.requestReward('r1', () => 'Alice');
    expect(spendPoints).toHaveBeenCalledWith('Alice', 20);
    expect(patchRoot).toHaveBeenCalled();
  });
  it('READONLY requests nothing', async () => {
    vi.setSystemTime(FRI);
    globalThis.__RO = true;
    await D.requestReward('r1', () => 'Alice');
    expect(spendPoints).not.toHaveBeenCalled();
  });
});

describe('rewards without days behave as before (#440)', () => {
  it('open every day, no label, Request enabled', () => {
    const r = { id: 'r2', name: 'Movie', cost: 20, icon: '🎬' };
    expect(rewardOpenOn(r, WED)).toBe(true);
    expect(rewardDaysText(r)).toBe('');
    const row = rowOf(R.rewardsHTML({ r2: r }, false, { me: 'Alice', points: 100 }), 'Movie');
    expect(row).not.toContain('only');
    expect(row).not.toMatch(/aria-label="Request Movie" disabled/);
  });
  it('a stored value that is not valid is ignored rather than locking the reward', () => {
    expect(rewardOpenOn({ days: [9] }, WED)).toBe(true);
    expect(rewardDaysText({ days: 'bad' })).toBe('');
  });
});
