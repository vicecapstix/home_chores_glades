import { describe, it, expect, vi, beforeEach } from 'vitest';
import { state } from '../src/state.js';

vi.mock('../src/firebase.js', () => ({ patchMember: vi.fn(), patchPaths: vi.fn() }));
vi.mock('../src/ui.js', () => ({ showToast: vi.fn() }));
import { renderBirthdayBanner } from '../src/birthday.js';

const day = new Date(2026, 10, 27, 12, 0, 0);
const text = () => document.getElementById('birthday-banner').textContent;
const withBirthdays = (...names) => {
  state.members = {};
  names.forEach(n => { state.members[n] = { name: n, role: 'member', birthday: '11-27' }; });
};

beforeEach(() => {
  document.body.innerHTML = '<div id="birthday-banner" class="hidden" role="status"></div>';
});

describe('birthday banner joins names in plain English (#435)', () => {
  it('one name', () => {
    withBirthdays('Amy');
    renderBirthdayBanner(state.members, day);
    expect(text()).toBe('🎂 Happy birthday, Amy!');
  });
  it('two names: "A and B"', () => {
    withBirthdays('Amy', 'Bo');
    renderBirthdayBanner(state.members, day);
    expect(text()).toBe('🎂 Happy birthday, Amy and Bo!');
  });
  it('three names: "A, B and C"', () => {
    withBirthdays('Amy', 'Bo', 'Cy');
    renderBirthdayBanner(state.members, day);
    expect(text()).toBe('🎂 Happy birthday, Amy, Bo and Cy!');
  });
  it('four names: "A, B, C and D"', () => {
    withBirthdays('Amy', 'Bo', 'Cy', 'Di');
    renderBirthdayBanner(state.members, day);
    expect(text()).toBe('🎂 Happy birthday, Amy, Bo, Cy and Di!');
  });
});
