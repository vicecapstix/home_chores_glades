// #298 review gap: slot ordering must also apply outside the Available section.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/config.js', async orig => ({ ...(await orig()), READONLY: true }));
vi.mock('../src/firebase.js', () => ({ writeState: vi.fn(), patchTask: vi.fn(), patchMember: vi.fn(), patchRoot: vi.fn() }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn(), pColor: vi.fn(() => null) }));
import { initRender, render, setFilter } from '../src/render.js';

const NOW = new Date(2026, 9, 14, 7).getTime();
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('time-of-day ordering for assigned and done chores (#298)', () => {
  it.each([['assigned', false], ['done', true]])('orders %s chores by slot, not by their order field', (_, done) => {
    vi.useFakeTimers(); vi.setSystemTime(NOW);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    initRender(() => false, () => '');
    state.members = { Al: { name: 'Al', role: 'admin' } };
    const mk = (id, name, order, timeOfDay) => ({ id, name, freq: 'daily', person: 'Al', difficulty: 'easy', order,
      done, ...(done ? { lastDone: NOW } : {}), ...(timeOfDay ? { timeOfDay } : {}) });
    state.tasks = {
      a: mk('a', 'NoTime', 1), b: mk('b', 'EveningJob', 2, 'evening'),
      c: mk('c', 'AfterJob', 3, 'afternoon'), d: mk('d', 'MorningJob', 4, 'morning'),
    };
    document.body.innerHTML = '<div id="filters"></div><div id="task-list"></div><div id="member-chips"></div><select id="new-person"></select>' +
      '<i id="h-total"></i><i id="h-done"></i><i id="h-overdue"></i><i id="h-pct"></i><div id="prog"></div><div id="double-banner" class="hidden"></div>';
    render();
    setFilter('all');
    expect(document.querySelectorAll('#task-list .section').length).toBe(1);
    const text = document.getElementById('task-list').textContent;
    const names = ['NoTime', 'EveningJob', 'AfterJob', 'MorningJob'];
    names.forEach(n => expect(text).toContain(n));
    expect(names.sort((x, y) => text.indexOf(x) - text.indexOf(y))).toEqual(['MorningJob', 'AfterJob', 'EveningJob', 'NoTime']);
  });
});
