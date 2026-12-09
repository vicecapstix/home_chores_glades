import { describe, it, expect, vi, beforeEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/firebase.js', () => ({ patchRoot: vi.fn() }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import { rewardsHTML } from '../src/rewards.js';

const rewards = {
  a: { id: 'a', name: 'Sticker', cost: 5, icon: '⭐' },
  b: { id: 'b', name: 'Movie night', cost: 30, icon: '🎬' },
  c: { id: 'c', name: 'Pizza', cost: 21, icon: '🍕' },
};
const rowOf = (html, name) => html.split('<div class="reward-row">').find(r => r.includes(name));
beforeEach(() => { state.redemptions = {}; });

describe('"N more points" on rewards a member cannot afford yet (#439)', () => {
  it('shows the shortfall on unaffordable rewards only', () => {
    const html = rewardsHTML(rewards, false, { me: 'Bo', points: 18 });
    expect(rowOf(html, 'Movie night')).toContain('12 more points');
    expect(rowOf(html, 'Pizza')).toContain('3 more points');
    expect(rowOf(html, 'Sticker')).not.toContain('more point');
  });
  it('uses the same points figure as the Request check: disabled exactly when a shortfall shows', () => {
    const html = rewardsHTML(rewards, false, { me: 'Bo', points: 21 });
    expect(rowOf(html, 'Pizza')).not.toContain('more point');
    expect(rowOf(html, 'Pizza')).not.toContain(' disabled');
    expect(rowOf(html, 'Movie night')).toContain('9 more points');
    expect(rowOf(html, 'Movie night')).toContain(' disabled');
  });
  it('says "1 more point" in the singular', () => {
    expect(rewardsHTML(rewards, false, { me: 'Bo', points: 20 })).toContain('1 more point<');
  });
  it('shows nothing on the TV or when nobody is signed in (no opts.me)', () => {
    expect(rewardsHTML(rewards, false, {})).not.toContain('more point');
    expect(rewardsHTML(rewards, true, {})).not.toContain('more point');
  });
});

describe('rendered Rewards panel (#439)', () => {
  async function renderAs(readonly) {
    vi.resetModules();
    vi.doMock('../src/config.js', async orig => ({ ...(await orig()), READONLY: readonly }));
    const st = (await import('../src/state.js')).state;
    const R = await import('../src/rewards.js');
    st.members = { Bo: { name: 'Bo', role: 'member', points: 0 } };
    st.rewards = rewards; st.redemptions = {};
    document.body.innerHTML = '<div id="rewards-modal" class="hidden"></div><div id="rewards-list"></div><div id="rewards-pending"></div>';
    R.openRewards(() => false, () => 'Bo');
    return document.getElementById('rewards-list').innerHTML;
  }
  it('shows the label for a signed-in member (control: the render path reaches the label)', async () => {
    const html = await renderAs(false);
    expect(rowOf(html, 'Movie night')).toContain('30 more points');
  });
  it('renderRewards never adds the label when READONLY, even with a signed-in member', async () => {
    const html = await renderAs(true);
    expect(html).toContain('Movie night');
    expect(html).not.toContain('more point');
  });
});
