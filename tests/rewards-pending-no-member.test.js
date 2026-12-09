import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { state } from '../src/state.js';

vi.mock('../src/firebase.js', () => ({ patchRoot: vi.fn().mockResolvedValue(undefined), patchMember: vi.fn() }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import * as R from '../src/rewards.js';

const html = readFileSync(resolve(__dirname, '../src/index.html'), 'utf8');
const pendingText = () => document.getElementById('rewards-pending').textContent;

beforeEach(() => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  document.body.innerHTML = doc.getElementById('rewards-modal').outerHTML;
  state.members = {
    Mum: { name: 'Mum', role: 'admin', points: 0 },
    Kid: { name: 'Kid', role: 'member', points: 60 },
    Sis: { name: 'Sis', role: 'member', points: 60 },
  };
  state.rewards = { r1: { id: 'r1', name: 'Movie', cost: 50, icon: '🎬' } };
  const now = Date.now();
  state.redemptions = {
    a: { id: 'a', rewardId: 'r1', rewardName: 'Movie', cost: 50, member: 'Kid', status: 'pending', requestedAt: now },
    b: { id: 'b', rewardId: 'r1', rewardName: 'Movie', cost: 50, member: 'Sis', status: 'pending', requestedAt: now - 1 },
  };
  state.claims = {};
});

describe('Rewards modal: "Your pending requests" with no current member (#432)', () => {
  it('is not shown for an admin signed in without a member name', () => {
    R.openRewards(() => true, () => '');
    expect(pendingText()).not.toContain('Your pending requests');
    // the admin approval list still shows both requests
    expect(pendingText()).toContain('2 requests awaiting approval');
  });
  it('is not shown when the member name is null', () => {
    R.openRewards(() => true, () => null);
    expect(pendingText()).not.toContain('Your pending requests');
  });
  it('a member still sees only their own requests', () => {
    R.openRewards(() => false, () => 'Kid');
    const t = pendingText();
    expect(t).toContain('Your pending requests');
    expect(t).toContain('Movie');
    expect(t.match(/Movie/g).length).toBe(1);
  });
});
