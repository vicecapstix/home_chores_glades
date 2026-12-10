import { describe, it, expect, beforeEach } from 'vitest';
import { state } from '../src/state.js';
import { setPauseUntil, setAwayMembers, CHORE_ICONS } from '../src/utils.js';
import { tvNextHTML } from '../src/tv.js';

const at = (h, m = 0) => new Date(2026, 9, 14, h, m, 0).getTime();
const task = icon => ({ id: 'a', name: 'Feed the dog', person: 'Bo', dueTime: '19:00', icon, done: false, lastDone: new Date(2026, 9, 13, 12).getTime(), subtasks: {}, freq: 'daily' });

beforeEach(() => {
  setPauseUntil(''); setAwayMembers({});
  state.members = { Bo: { name: 'Bo', role: 'member' } };
});

describe('TV Next up icon whitelist (#467)', () => {
  it('renders an icon from CHORE_ICONS', () => {
    state.tasks = { a: task(CHORE_ICONS[4]) };
    expect(tvNextHTML(state.tasks, at(10))).toContain(CHORE_ICONS[4] + ' Feed the dog');
  });
  it('does not render a stored icon that is not in the list', () => {
    state.tasks = { a: task('FREE ROBUX') };
    const html = tvNextHTML(state.tasks, at(10));
    expect(html).toContain('Feed the dog');
    expect(html).not.toContain('FREE ROBUX');
  });
});
