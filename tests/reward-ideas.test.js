import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { state } from '../src/state.js';

vi.mock('../src/config.js', async (orig) => ({ ...(await orig()), get READONLY() { return globalThis.__RO === true; } }));
vi.mock('../src/firebase.js', () => ({ patchRoot: vi.fn().mockResolvedValue(undefined), patchMember: vi.fn() }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import { patchRoot } from '../src/firebase.js';
import { showToast } from '../src/ui.js';
import * as I from '../src/rewardideas.js';
import * as R from '../src/rewards.js';

const html = readFileSync(resolve(__dirname, '../src/index.html'), 'utf8');
const admin = () => true, notAdmin = () => false;
const idea = (id, member, at, o = {}) => ({ id, member, name: 'Idea ' + id, at, ...o });
const text = id => document.getElementById(id).textContent;

beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 9, 14, 12, 0));
  globalThis.__RO = false;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  document.body.innerHTML = doc.getElementById('rewards-modal').outerHTML;
  state.members = { Mum: { name: 'Mum', role: 'admin', points: 0 }, Kid: { name: 'Kid', role: 'member', points: 5 }, Sis: { name: 'Sis', role: 'member', points: 5 } };
  state.rewards = {}; state.redemptions = {}; state.claims = {}; state.rewardIdeas = {};
});
afterEach(() => { vi.useRealTimers(); globalThis.__RO = false; });

describe('member sends a suggestion (#441)', () => {
  it('validates name (<=40, required) and optional note (<=100)', () => {
    expect(I.validateIdea('', 'x').error).toBeTruthy();
    expect(I.validateIdea('   ', '').error).toBeTruthy();
    const v = I.validateIdea('  Trip   to the zoo ' + 'x'.repeat(60), 'n'.repeat(150));
    expect(v.idea.name.length).toBeLessThanOrEqual(I.IDEA_NAME_MAX);
    expect(v.idea.name.startsWith('Trip to the zoo')).toBe(true);
    expect(v.idea.note.length).toBe(I.IDEA_NOTE_MAX);
    expect(I.validateIdea('Zoo', '').idea).toEqual({ name: 'Zoo' });
  });
  it('stores state/rewardIdeas/<id> = { id, member, name, note?, at }', async () => {
    expect(await I.suggestIdea('Zoo trip', 'big cats', () => 'Kid')).toBe(true);
    const [[fields]] = patchRoot.mock.calls;
    const [[path, entry]] = Object.entries(fields);
    expect(path).toBe('rewardIdeas/' + entry.id);
    expect(entry).toEqual({ id: entry.id, member: 'Kid', name: 'Zoo trip', note: 'big cats', at: Date.now() });
    expect(state.rewardIdeas[entry.id]).toEqual(entry);
  });
  it('needs a current member', async () => {
    expect(await I.suggestIdea('Zoo', '', () => '')).toBe(false);
    expect(await I.suggestIdea('Zoo', '', () => 'Nobody')).toBe(false);
    expect(patchRoot).not.toHaveBeenCalled();
  });
  it('caps: 5 open per member', async () => {
    for (let i = 0; i < 5; i++) state.rewardIdeas['k' + i] = idea('k' + i, 'Kid', i);
    expect(await I.suggestIdea('One more', '', () => 'Kid')).toBe(false);
    expect(patchRoot).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining('5'));
    expect(await I.suggestIdea('Sis idea', '', () => 'Sis')).toBe(true);
  });
  it('caps: 30 open in total', async () => {
    for (let i = 0; i < 30; i++) state.rewardIdeas['x' + i] = idea('x' + i, 'm' + (i % 10), i);
    expect(await I.suggestIdea('Late idea', '', () => 'Kid')).toBe(false);
    expect(patchRoot).not.toHaveBeenCalled();
  });
  it('READONLY writes nothing', async () => {
    globalThis.__RO = true;
    expect(await I.suggestIdea('Zoo', '', () => 'Kid')).toBe(false);
    expect(patchRoot).not.toHaveBeenCalled();
  });
  it('a failed write toasts and keeps nothing locally', async () => {
    patchRoot.mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'PERMISSION_DENIED' }));
    expect(await I.suggestIdea('Zoo', '', () => 'Kid')).toBe(false);
    expect(Object.keys(state.rewardIdeas)).toEqual([]);
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining('PERMISSION_DENIED'));
  });
});

describe('what each person sees in the Rewards modal (#441)', () => {
  beforeEach(() => {
    state.rewardIdeas = { a: idea('a', 'Kid', 1, { note: 'so fun' }), b: idea('b', 'Sis', 2) };
  });
  it('admin sees every idea with Add and Dismiss; the suggest form stays hidden for a signed-out parent', () => {
    R.openRewards(admin, () => '');
    const t = text('ideas-section');
    expect(t).toContain('2 reward ideas');
    expect(t).toContain('Kid — Idea a');
    expect(t).toContain('Sis — Idea b');
    expect(document.querySelector('button[aria-label="Add Idea a as a reward"]')).not.toBeNull();
    expect(document.querySelector('button[aria-label="Dismiss idea Idea b from Sis"]')).not.toBeNull();
    expect(document.getElementById('idea-form').classList.contains('hidden')).toBe(true);
  });
  it('a member sees the form and only their own ideas, with no Add or Dismiss', () => {
    R.openRewards(notAdmin, () => 'Kid');
    expect(document.getElementById('idea-form').classList.contains('hidden')).toBe(false);
    const t = text('ideas-section');
    expect(t).toContain('Idea a');
    expect(t).not.toContain('Idea b');
    expect(document.querySelector('#ideas-section button')).toBeNull();
  });
  it('READONLY / TV view shows nothing and hides the form', () => {
    globalThis.__RO = true;
    R.openRewards(admin, () => 'Kid');
    expect(text('ideas-section')).toBe('');
    expect(document.getElementById('idea-form').classList.contains('hidden')).toBe(true);
  });
  it('escapes names and notes', () => {
    state.rewardIdeas = { a: idea('a', '<b>Kid</b>', 1, { name: '<img src=x onerror=alert(1)>', note: '<script>x</script>' }) };
    R.openRewards(admin, () => '');
    const sec = document.getElementById('ideas-section');
    expect(sec.querySelector('img, script, b')).toBeNull();
    expect(sec.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(sec.textContent).toContain('<script>x</script>');
  });
  it('a quote in an idea id cannot break out of the onclick', () => {
    const html2 = I.ideasAdminHTML([idea("a'b", 'Kid', 1)]);
    expect(html2).not.toContain("addIdeaAsReward('a'b')");
    expect(html2).toContain('addIdeaAsReward(');
  });
});

describe('dismiss is admin only (#441)', () => {
  beforeEach(() => { state.rewardIdeas = { a: idea('a', 'Kid', 1) }; });
  it('admin deletes the entry', async () => {
    expect(await I.dismissIdea('a', admin)).toBe(true);
    expect(patchRoot).toHaveBeenCalledWith({ 'rewardIdeas/a': null });
    expect(state.rewardIdeas.a).toBeUndefined();
  });
  it('a member cannot dismiss their own or anyone else’s idea', async () => {
    expect(await I.dismissIdea('a', notAdmin)).toBe(false);
    expect(patchRoot).not.toHaveBeenCalled();
    expect(state.rewardIdeas.a).toBeDefined();
  });
  it('READONLY writes nothing', async () => {
    globalThis.__RO = true;
    expect(await I.dismissIdea('a', admin)).toBe(false);
    expect(patchRoot).not.toHaveBeenCalled();
  });
});

describe('Add opens the new-reward form pre-filled (#441)', () => {
  beforeEach(() => { state.rewardIdeas = { a: idea('a', 'Kid', 1, { name: 'Zoo trip' }) }; });
  it('pre-fills the name and leaves the idea until the reward is saved', () => {
    R.addFromIdea('a', admin);
    expect(document.getElementById('reward-name').value).toBe('Zoo trip');
    expect(patchRoot).not.toHaveBeenCalled();
    expect(state.rewardIdeas.a).toBeDefined();
  });
  it('saving the reward removes the idea in the same write', async () => {
    R.addFromIdea('a', admin);
    document.getElementById('reward-cost').value = '40';
    await R.saveReward(admin);
    const fields = patchRoot.mock.calls[0][0];
    expect(fields['rewardIdeas/a']).toBeNull();
    expect(Object.keys(fields).filter(k => k.startsWith('rewards/'))).toHaveLength(1);
    expect(state.rewardIdeas.a).toBeUndefined();
  });
  it('cancelling keeps the idea; a later plain reward does not remove it', async () => {
    R.addFromIdea('a', admin);
    R.cancelRewardEdit();
    document.getElementById('reward-name').value = 'Other';
    document.getElementById('reward-cost').value = '10';
    await R.saveReward(admin);
    expect(patchRoot.mock.calls[0][0]['rewardIdeas/a']).toBeUndefined();
    expect(state.rewardIdeas.a).toBeDefined();
  });
  it('non-admin and READONLY cannot pre-fill', () => {
    R.addFromIdea('a', notAdmin);
    globalThis.__RO = true;
    R.addFromIdea('a', admin);
    expect(document.getElementById('reward-name').value).toBe('');
  });
});
