import { describe, it, expect, vi, beforeEach } from 'vitest';
import { state } from '../src/state.js';
import { removeMember, renameMember } from '../src/members.js';

vi.mock('../src/firebase.js', () => ({
  patchPaths: vi.fn().mockResolvedValue(undefined),
  patchMember: vi.fn().mockResolvedValue(undefined),
  releaseStock: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import { patchPaths } from '../src/firebase.js';

const admin = () => true, notAdmin = () => false;

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('confirm', vi.fn(() => true));
  state.members = {
    Ann: { name: 'Ann', role: 'admin' },
    Kid: { name: 'Kid', role: 'member' },
  };
  state.tasks = {};
  state.history = [];
  state.redemptions = {};
  state.claims = {};
  state.rewardIdeas = {
    ri1: { id: 'ri1', member: 'Kid', name: 'Movie night', at: 1 },
    ri2: { id: 'ri2', member: 'Kid', name: 'Ice cream', at: 2 },
    ri3: { id: 'ri3', member: 'Ann', name: 'Spa', at: 3 },
  };
});

describe('reward ideas follow rename/remove (#464)', () => {
  it('rename moves the member\'s open ideas to the new name in the same update', async () => {
    await renameMember('Kid', 'Kiddo', admin);
    expect(patchPaths).toHaveBeenCalledTimes(1);
    const p = patchPaths.mock.calls[0][0];
    expect(p['rewardIdeas/ri1/member']).toBe('Kiddo');
    expect(p['rewardIdeas/ri2/member']).toBe('Kiddo');
    expect(p).not.toHaveProperty('rewardIdeas/ri3/member');
  });
  it('remove deletes the member\'s open ideas in the same update and locally', async () => {
    await removeMember('Kid', admin);
    expect(patchPaths).toHaveBeenCalledTimes(1);
    const p = patchPaths.mock.calls[0][0];
    expect(p['rewardIdeas/ri1']).toBeNull();
    expect(p['rewardIdeas/ri2']).toBeNull();
    expect(p).not.toHaveProperty('rewardIdeas/ri3');
    expect(Object.keys(state.rewardIdeas)).toEqual(['ri3']);
  });
  it('guards unchanged: non-admin writes nothing and keeps ideas', async () => {
    await removeMember('Kid', notAdmin);
    await renameMember('Kid', 'Kiddo', notAdmin);
    expect(patchPaths).not.toHaveBeenCalled();
    expect(Object.keys(state.rewardIdeas)).toHaveLength(3);
  });
});
