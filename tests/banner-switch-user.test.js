import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../src/firebase.js', () => ({ cheerHistoryEntry: vi.fn() }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
vi.mock('../src/history.js', () => ({ renderHistory: vi.fn() }));
import { renderCheerBanner } from '../src/cheer.js';
import { renderMyDone, _resetMyDone } from '../src/mydone.js';

const NOW = new Date(2026, 9, 14, 12, 0, 0).getTime();
const mk = (id, person, done) => ({ id, name: 'C' + id, freq: 'daily', person, done, lastDone: done ? NOW - 1000 : NOW - 36 * 3600000 });
const member = () => false;
const cheer = () => document.getElementById('cheer-banner');
const myDone = () => document.getElementById('my-done');
const hist = [{ taskId: 't1', taskName: 'Bins', person: 'Bo', completedAt: 5, points: 2, cheer: 'Mum' }];

beforeEach(() => {
  localStorage.clear(); _resetMyDone();
  document.body.innerHTML = '<div id="cheer-banner" class="hidden"><span id="cheer-banner-text"></span></div>' +
    '<div id="my-done" class="hidden"><span id="my-done-text"></span></div>';
});

describe('banners after Switch user (#431)', () => {
  it('hides the cheer banner when the next member has nothing fresh', () => {
    renderCheerBanner(hist, 'Bo');
    expect(cheer().classList.contains('hidden')).toBe(false);
    renderCheerBanner(hist, 'Al');
    expect(cheer().classList.contains('hidden')).toBe(true);
  });
  it('keeps the cheer banner for the same member across re-renders', () => {
    renderCheerBanner(hist, 'Bo');
    renderCheerBanner(hist, 'Bo');
    expect(cheer().classList.contains('hidden')).toBe(false);
  });
  it('hides the all-done banner when the member changes, even if the new member is also complete', () => {
    const open = { a: mk('a', 'Bo', false), b: mk('b', 'Al', true) };
    const shut = { a: mk('a', 'Bo', true), b: mk('b', 'Al', true) };
    renderMyDone(open, 'Bo', member, NOW);
    renderMyDone(shut, 'Bo', member, NOW);
    expect(myDone().classList.contains('hidden')).toBe(false);
    renderMyDone(shut, 'Al', member, NOW);
    expect(myDone().classList.contains('hidden')).toBe(true);
  });
  it('keeps the all-done banner for the same member across re-renders', () => {
    const open = { a: mk('a', 'Bo', false) }, shut = { a: mk('a', 'Bo', true) };
    renderMyDone(open, 'Bo', member, NOW);
    renderMyDone(shut, 'Bo', member, NOW);
    renderMyDone(shut, 'Bo', member, NOW);
    expect(myDone().classList.contains('hidden')).toBe(false);
  });
});
