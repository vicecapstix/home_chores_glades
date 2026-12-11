import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../src/firebase.js', () => ({
  noteHistoryEntry: vi.fn().mockResolvedValue({ ok: true, noted: true }),
  noteCheckPending: vi.fn().mockResolvedValue({ ok: true, noted: true }),
}));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import { noteHistoryEntry, noteCheckPending } from '../src/firebase.js';
import { showToast } from '../src/ui.js';
import { cleanNote, NOTE_MAX, NOTE_WINDOW_MS, initTickNote, offerTickNote, saveTickNote, hideTickNote } from '../src/ticknote.js';
import { historyHTML } from '../src/history.js';
import { toCheckHTML } from '../src/tocheck.js';

const T0 = new Date(2026, 9, 14, 12).getTime();
const info = (o = {}) => ({ kind: 'history', taskId: 't1', taskName: 'Dishes', person: 'Bo', at: T0, ...o });
const bar = () => document.getElementById('ticknote-bar');

beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers(); vi.setSystemTime(T0);
  document.body.innerHTML = '<div id="ticknote-bar" class="hidden"><label id="ticknote-label"></label><input id="ticknote-input"></div>';
  initTickNote(() => 'Bo');
});
afterEach(() => { hideTickNote(); vi.useRealTimers(); });

describe('cleanNote (#476)', () => {
  it('trims and collapses whitespace', () => { expect(cleanNote('  ran   out\nof soap ')).toBe('ran out of soap'); });
  it('accepts exactly 100 characters and rejects 101', () => {
    expect(cleanNote('a'.repeat(NOTE_MAX))).toHaveLength(NOTE_MAX);
    expect(cleanNote('a'.repeat(NOTE_MAX + 1))).toBe('');
  });
  it('rejects non-strings and blanks', () => { expect(cleanNote(null)).toBe(''); expect(cleanNote(5)).toBe(''); expect(cleanNote('   ')).toBe(''); });
});

describe('offer and save (#476)', () => {
  it('shows the bar only for the member who ticked', () => {
    offerTickNote(info({ person: 'Al' }));
    expect(bar().classList.contains('hidden')).toBe(true);
    offerTickNote(info());
    expect(bar().classList.contains('hidden')).toBe(false);
  });
  it('saves on the history entry for that tick', async () => {
    offerTickNote(info());
    expect(await saveTickNote('ran out of soap')).toBe(true);
    expect(noteHistoryEntry).toHaveBeenCalledWith({ taskId: 't1', person: 'Bo', completedAt: T0 }, 'ran out of soap');
    expect(bar().classList.contains('hidden')).toBe(true);
  });
  it('a chore waiting for a parent check saves on the request', async () => {
    offerTickNote(info({ kind: 'check' }));
    await saveTickNote('wet floor');
    expect(noteCheckPending).toHaveBeenCalledWith('t1', 'Bo', T0, 'wet floor');
    expect(noteHistoryEntry).not.toHaveBeenCalled();
  });
  it('refuses a note over 100 characters or an empty one', async () => {
    offerTickNote(info());
    expect(await saveTickNote('a'.repeat(101))).toBe(false);
    expect(await saveTickNote('  ')).toBe(false);
    expect(noteHistoryEntry).not.toHaveBeenCalled();
  });
  it('refuses after 10 minutes', async () => {
    offerTickNote(info());
    expect(await saveTickNote('late', T0 + NOTE_WINDOW_MS + 1)).toBe(false);
    expect(noteHistoryEntry).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalled();
  });
  it('the bar hides itself after 10 minutes', () => {
    offerTickNote(info());
    vi.advanceTimersByTime(NOTE_WINDOW_MS);
    expect(bar().classList.contains('hidden')).toBe(true);
  });
  it('another member cannot save a note that is not theirs', async () => {
    offerTickNote(info());
    initTickNote(() => 'Al');
    expect(await saveTickNote('hi')).toBe(false);
    expect(noteHistoryEntry).not.toHaveBeenCalled();
  });
  it('a refused transaction (entry gone or already noted) says so', async () => {
    noteHistoryEntry.mockResolvedValueOnce({ ok: true, noted: false });
    offerTickNote(info());
    expect(await saveTickNote('x')).toBe(false);
    expect(showToast).toHaveBeenCalledWith('Could not save the note');
  });
  it('a failed write shows a toast', async () => {
    noteHistoryEntry.mockRejectedValueOnce(new Error('offline'));
    offerTickNote(info());
    expect(await saveTickNote('x')).toBe(false);
    expect(showToast).toHaveBeenCalled();
  });
});

describe('display escapes the note (#476)', () => {
  const evil = '<img src=x onerror=alert(1)>';
  it('History', () => {
    const html = historyHTML([{ taskId: 't1', taskName: 'Dishes', person: 'Bo', completedAt: T0, points: 1, note: evil }], ['Bo'], '', []);
    expect(html).toContain('&lt;img');
    expect(html).not.toContain('<img');
  });
  it('History ignores a stored note longer than 100 characters', () => {
    const html = historyHTML([{ taskId: 't1', taskName: 'Dishes', person: 'Bo', completedAt: T0, points: 1, note: 'z'.repeat(101) }], ['Bo'], '', []);
    expect(html).not.toContain('zzzz');
  });
  it('To check', async () => {
    const { state } = await import('../src/state.js');
    state.members = { Bo: { name: 'Bo', role: 'member' } };
    state.tasks = { t1: { id: 't1', name: 'Dishes', freq: 'daily', done: false, needsCheck: true, checkPending: { by: 'Bo', at: T0, note: evil } } };
    const html = toCheckHTML(state.tasks);
    expect(html).toContain('&lt;img');
    expect(html).not.toContain('<img');
    expect(html).toContain('tc-note');
  });
});

describe('note on a parent-approved completion (#476)', () => {
  it('approving writes the pending note onto the history entry', async () => {
    vi.resetModules();
    const appendHistory = vi.fn().mockResolvedValue({ ok: true });
    vi.doMock('../src/firebase.js', () => ({
      appendHistory, patchTask: vi.fn().mockResolvedValue(undefined), patchMember: vi.fn().mockResolvedValue(undefined),
      adjustMemberPoints: vi.fn().mockResolvedValue({ ok: true }),
      takeCheckPending: vi.fn().mockResolvedValue({ by: 'Bo', at: T0, bonus: 0, mult: 1, note: 'wet floor' }),
      writeState: vi.fn(), resetTasks: vi.fn(), removeTask: vi.fn(), restoreTask: vi.fn(), patchSubtask: vi.fn(), patchPaths: vi.fn(),
      removeHistoryEntry: vi.fn().mockResolvedValue({ ok: true }), noteHistoryEntry: vi.fn(), noteCheckPending: vi.fn(),
    }));
    vi.doMock('../src/ui.js', () => ({ showToast: vi.fn(), pColor: vi.fn(() => null) }));
    vi.doMock('../src/undo.js', () => ({ pushUndo: vi.fn() }));
    const { state } = await import('../src/state.js');
    const { approveCheck } = await import('../src/tasks.js');
    state.members = { Bo: { name: 'Bo', role: 'member' }, Al: { name: 'Al', role: 'admin' } };
    state.tasks = { t1: { id: 't1', name: 'Dishes', freq: 'daily', done: false, needsCheck: true, lastDone: T0 - 3 * 864e5, checkPending: { by: 'Bo', at: T0, note: 'wet floor' } } };
    await approveCheck('t1', () => true, () => 'Al');
    expect(appendHistory).toHaveBeenCalledTimes(1);
    expect(appendHistory.mock.calls[0][0]).toMatchObject({ taskId: 't1', person: 'Bo', checkedBy: 'Al', note: 'wet floor' });
  });
});
