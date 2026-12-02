import { describe, it, expect, beforeEach, vi } from 'vitest';
vi.mock('../src/config.js', async orig => ({ ...(await orig()), READONLY: true }));
import { state } from '../src/state.js';
import { renderTvNext } from '../src/tv.js';

const at = (h, m = 0) => new Date(2026, 9, 14, h, m).getTime();
beforeEach(() => {
  document.body.innerHTML = '<div id="tv-next"></div>';
  state.members = {};
  state.tasks = { d: { id: 'd', name: 'Feed the dog', freq: 'daily', person: '', done: false, lastDone: new Date(2026, 9, 13, 12).getTime(), dueTime: '19:00', subtasks: {} } };
});

describe('TV Next up strip on ?readonly=1 (#438)', () => {
  it('fills the strip, updates the countdown on each tick and clears when nothing is left', () => {
    const el = () => document.getElementById('tv-next');
    renderTvNext(at(18, 15));
    expect(el().textContent).toContain('Feed the dog');
    expect(el().textContent).toContain('in 45 min');
    renderTvNext(at(18, 30));
    expect(el().textContent).toContain('in 30 min');
    expect(el().textContent).toContain('Anyone');
    renderTvNext(at(19, 5));
    expect(el().innerHTML).toBe('');
  });
});
