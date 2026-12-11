import { describe, it, expect, vi } from 'vitest';
vi.mock('../src/config.js', async (orig) => ({ ...(await orig()), READONLY: true }));
vi.mock('../src/firebase.js', () => ({ patchPaths: vi.fn() }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
vi.mock('../src/modals.js', () => ({ openModal: vi.fn(), closeModal: vi.fn() }));
import { patchPaths } from '../src/firebase.js';
import { openModal } from '../src/modals.js';
import { openShareOut, confirmShareOut } from '../src/shareout.js';

describe('share out on the TV (READONLY, #475)', () => {
  it('never opens or writes, even for an admin', async () => {
    openShareOut(() => true);
    expect(await confirmShareOut(() => true)).toBe(false);
    expect(openModal).not.toHaveBeenCalled();
    expect(patchPaths).not.toHaveBeenCalled();
  });
});
