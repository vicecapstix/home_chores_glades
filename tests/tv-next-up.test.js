import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { state } from '../src/state.js';
import { setPauseUntil, setAwayMembers } from '../src/utils.js';
import { nextUpTask, tvNextHTML, renderTvNext } from '../src/tv.js';

// Wed 14 Oct 2026
const at = (h, m = 0) => new Date(2026, 9, 14, h, m, 0).getTime();
const base = { done: false, lastDone: new Date(2026, 9, 13, 12).getTime(), subtasks: {}, freq: 'daily' };

beforeEach(() => {
  setPauseUntil('');
  state.members = { Bo: { name: 'Bo', role: 'member', avatar: '🦊' }, Al: { name: 'Al', role: 'member' } };
  state.tasks = {
    a: { ...base, id: 'a', name: 'Feed the dog', person: 'Bo', dueTime: '19:00', icon: '🐕' },
    b: { ...base, id: 'b', name: 'Homework', person: 'Al', dueTime: '17:30' },
    c: { ...base, id: 'c', name: 'No time chore', person: 'Al' },
  };
});
afterEach(() => { vi.restoreAllMocks(); setPauseUntil(''); setAwayMembers({}); });

describe('TV Next up strip (#438)', () => {
  it('shows the earliest chore with a due time still ahead, with time, who and countdown', () => {
    const html = tvNextHTML(state.tasks, at(16, 45));
    expect(html).toContain('Next up');
    expect(html).toContain('<b>5:30 pm</b>');
    expect(html).toContain('Homework');
    expect(html).toContain('Al');
    expect(html).toContain('in 45 min');
    expect(html).not.toContain('Feed the dog');
  });
  it('skips chores whose time has passed and moves on to the next', () => {
    const html = tvNextHTML(state.tasks, at(17, 31));
    expect(html).toContain('Feed the dog');
    expect(html).toContain('🦊 Bo');
    expect(html).toContain('in 1 h 29 min');
  });
  it('skips done, paused, switched-off, away and waiting-for-check chores', () => {
    state.tasks.b.done = true;
    state.tasks.a.checkPending = { by: 'Bo', at: 1 };
    expect(nextUpTask(state.tasks, at(10))).toBeNull();
    state.tasks.a.checkPending = null;
    state.tasks.a.offUntil = '2026-10-20';
    expect(nextUpTask(state.tasks, at(10))).toBeNull();
    delete state.tasks.a.offUntil;
    expect(nextUpTask(state.tasks, at(10)).task.id).toBe('a');
    setPauseUntil('2026-10-15');
    expect(nextUpTask(state.tasks, at(10))).toBeNull();
    setPauseUntil('');
    setAwayMembers({ Bo: { name: 'Bo', awayUntil: '2026-10-20' } });
    expect(nextUpTask(state.tasks, at(10))).toBeNull();
  });
  it('ignores chores not due today', () => {
    state.tasks = { w: { ...base, id: 'w', name: 'Thu only', freq: 'weekdays', days: [4], person: 'Bo', dueTime: '18:00', lastDone: 0 } };
    expect(nextUpTask(state.tasks, at(10))).toBeNull();
  });
  it('is empty when nothing is left today', () => {
    expect(tvNextHTML(state.tasks, at(20))).toBe('');
    expect(tvNextHTML({}, at(10))).toBe('');
  });
  it('escapes chore and member names', () => {
    state.tasks.b.name = '<img src=x onerror=alert(1)>';
    state.tasks.b.person = '<b>Al</b>';
    const html = tvNextHTML(state.tasks, at(16));
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<b>Al</b>');
    expect(html).toContain('&lt;img');
  });
});

describe('renderTvNext off the TV', () => {
  it('does nothing when not readonly (members and admin keep the element empty)', () => {
    document.body.innerHTML = '<div id="tv-next"></div>';
    renderTvNext(at(16));
    expect(document.getElementById('tv-next').innerHTML).toBe('');
  });
  it('the element exists in the HTML shell and is hidden by default in CSS', () => {
    expect(readFileSync('src/index.html', 'utf8')).toContain('id="tv-next"');
    expect(readFileSync('src/style.css', 'utf8')).toMatch(/#tv-next[^{]*\{ display: none; \}/);
  });
});
