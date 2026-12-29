import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'fs';

vi.mock('../src/firebase.js', () => ({
  noteHistoryEntry: vi.fn().mockResolvedValue({ ok: true, noted: true }),
  noteCheckPending: vi.fn().mockResolvedValue({ ok: true, noted: true }),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import { initTickNote, offerTickNote, saveTickNote, hideTickNote } from '../src/ticknote.js';

const T0 = new Date(2026, 9, 14, 12).getTime();
const bar = () => document.getElementById('ticknote-bar');
let me = 'Bo';

beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(T0); me = 'Bo';
  document.body.innerHTML = '<div id="ticknote-bar" class="hidden"><label id="ticknote-label"></label><input id="ticknote-input" value="x"></div>';
  initTickNote(() => me);
});
afterEach(() => { hideTickNote(); vi.useRealTimers(); });

describe('tick-note bar and Switch user (#493)', () => {
  it('Save by another member hides the bar instead of doing nothing', async () => {
    offerTickNote({ kind: 'history', taskId: 't1', taskName: 'Dishes', person: 'Bo', at: T0 });
    me = 'Al';
    expect(await saveTickNote('hi')).toBe(false);
    expect(bar().classList.contains('hidden')).toBe(true);
  });

  it('Switch user hides the bar', () => {
    const main = readFileSync('src/main.js', 'utf8');
    expect(main).toMatch(/window\.switchUser\s*=\s*\(\)\s*=>\s*\{\s*hideTickNote\(\)/);
  });

  it('on phones the toasts sit above the note bar', () => {
    const css = readFileSync('src/style.css', 'utf8');
    const z = css.match(/#ticknote-bar \{[^}]*z-index:\s*(\d+)/)[1];
    const mobile = css.slice(css.indexOf('/* stack the two toasts'));
    const tz = mobile.match(/\.toast,\s*#undo-toast\s*\{[^}]*z-index:\s*(\d+)/);
    expect(tz && Number(tz[1])).toBeGreaterThan(Number(z));
  });
});
