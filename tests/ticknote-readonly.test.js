import { describe, it, expect, vi } from 'vitest';
vi.mock('../src/config.js', async (orig) => ({ ...(await orig()), READONLY: true }));
vi.mock('../src/firebase.js', () => ({ noteHistoryEntry: vi.fn(), noteCheckPending: vi.fn() }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import { noteHistoryEntry } from '../src/firebase.js';
import { initTickNote, offerTickNote, saveTickNote } from '../src/ticknote.js';

describe('tick note on the TV (READONLY, #476)', () => {
  it('never shows the bar or writes', async () => {
    document.body.innerHTML = '<div id="ticknote-bar" class="hidden"><label id="ticknote-label"></label><input id="ticknote-input"></div>';
    initTickNote(() => 'Bo');
    offerTickNote({ kind: 'history', taskId: 't1', taskName: 'Dishes', person: 'Bo', at: Date.now() });
    expect(document.getElementById('ticknote-bar').classList.contains('hidden')).toBe(true);
    expect(await saveTickNote('x')).toBe(false);
    expect(noteHistoryEntry).not.toHaveBeenCalled();
  });
});
