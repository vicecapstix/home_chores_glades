import { describe, it, expect, beforeEach } from 'vitest';
import { state } from '../src/state.js';
import { rewardsGotHTML, openProgress } from '../src/progress.js';

const at = (mo, day, h = 12) => new Date(2026, mo, day, h, 0, 0).getTime();
const NOW = at(9, 14); // Wed 14 Oct 2026; the window starts Mon 21 Sep
const rd = (id, o = {}) => ({ id, rewardId: 'r1', rewardName: 'Ice cream', cost: 20, member: 'Bo', requestedAt: at(9, 10), status: 'approved', decidedAt: at(9, 10), ...o });
const rewards = { r1: { id: 'r1', name: 'Ice cream', icon: '🍦' } };

describe('Rewards you got (#502)', () => {
  it('lists only this member\'s approved rewards with icon, name, cost and date', () => {
    const h = rewardsGotHTML({ a: rd('a'), b: rd('b', { member: 'Al' }) }, rewards, 'Bo', NOW);
    expect(h).toContain('Rewards you got');
    expect(h).toContain('🍦 Ice cream');
    expect(h).toContain('20 pts');
    expect(h.match(/<li/g)).toHaveLength(1);
  });
  it('excludes pending and denied requests', () => {
    const h = rewardsGotHTML({ a: rd('a', { status: 'pending' }), b: rd('b', { status: 'denied' }) }, rewards, 'Bo', NOW);
    expect(h).not.toContain('<li');
  });
  it('only the last 4 weeks: older ones are left out (given date wins)', () => {
    const old = rd('old', { decidedAt: at(8, 20) }), edge = rd('edge', { rewardName: 'Edge', decidedAt: at(8, 21, 0) });
    const late = rd('late', { rewardName: 'Late', decidedAt: at(8, 1), givenAt: at(9, 12) });
    const h = rewardsGotHTML({ old, edge, late }, rewards, 'Bo', NOW);
    expect(h).toContain('Edge'); expect(h).toContain('Late');
    expect(h.match(/<li/g)).toHaveLength(2);
  });
  it('newest first, capped at 10', () => {
    const all = {};
    for (let i = 0; i < 12; i++) all['k' + i] = rd('k' + i, { rewardName: 'R' + i, decidedAt: at(9, 1) + i * 3600000 });
    const h = rewardsGotHTML(all, rewards, 'Bo', NOW);
    expect(h.match(/<li/g)).toHaveLength(10);
    expect(h.indexOf('R11')).toBeLessThan(h.indexOf('R10'));
    expect(h).not.toContain('R1<'); expect(h).not.toContain('R0<');
  });
  it('escapes reward names and icons', () => {
    const h = rewardsGotHTML({ a: rd('a', { rewardName: '<img src=x onerror=1>', rewardId: 'x' }) }, { x: { icon: '<b>' } }, 'Bo', NOW);
    expect(h).not.toContain('<img'); expect(h).not.toContain('<b>');
    expect(h).toContain('&lt;img');
  });
  it('empty state', () => {
    expect(rewardsGotHTML({}, rewards, 'Bo', NOW)).toContain('No rewards yet - keep going!');
    expect(rewardsGotHTML(undefined, undefined, 'Bo', NOW)).toContain('No rewards yet - keep going!');
  });
  it('openProgress shows it for the member and for an admin viewing them; a member cannot view another', () => {
    document.body.innerHTML = '<div id="progress-title"></div><div id="progress-list"></div><div id="progress-cal"></div><div id="progress-modal" class="hidden"></div>';
    state.members = { Bo: { name: 'Bo', role: 'member' }, Ann: { name: 'Ann', role: 'admin' } };
    state.history = []; state.rewards = rewards;
    state.redemptions = { a: { ...rd('a'), requestedAt: Date.now(), decidedAt: Date.now() } };
    openProgress('Bo', () => false, () => 'Bo');
    expect(document.getElementById('progress-list').innerHTML).toContain('Ice cream');
    document.getElementById('progress-list').innerHTML = '';
    openProgress('Bo', () => true, () => 'Ann');
    expect(document.getElementById('progress-list').innerHTML).toContain('Ice cream');
    document.getElementById('progress-list').innerHTML = '';
    openProgress('Bo', () => false, () => 'Al');
    expect(document.getElementById('progress-list').innerHTML).toBe('');
  });
});
