import { state } from './state.js';
import { READONLY } from './config.js';
import { patchRoot } from './firebase.js';
import { showToast } from './ui.js';
import { esc, jsq } from './utils.js';
import { writeBlocked } from './writegate.js';

// Reward ideas (#441): a member suggests a reward, a parent adds it to the catalog or dismisses it.
// Stored at state/rewardIdeas/<id> = { id, member, name, note?, at }. Bounded: max 5 open per member, 30 in total.
// Dismissing (or adding it as a reward) deletes the entry, so the data never grows past MAX_TOTAL small rows.
export const IDEA_NAME_MAX = 40;
export const IDEA_NOTE_MAX = 100;
export const MAX_PER_MEMBER = 5;
export const MAX_TOTAL = 30;
let submitting = false;

const squash = (s, max) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, max).trim() : '');

// Returns { idea: { name, note? } } or { error }.
export function validateIdea(name, note) {
  const n = squash(name, IDEA_NAME_MAX);
  if (!n) return { error: 'Say what the reward is' };
  const t = squash(note, IDEA_NOTE_MAX);
  return { idea: { name: n, ...(t ? { note: t } : {}) } };
}

// Oldest first; pass '' for everyone's ideas.
export function openIdeas(member) {
  return Object.values(state.rewardIdeas || {})
    .filter(i => i && i.id && i.name && (!member || i.member === member))
    .sort((a, b) => (a.at || 0) - (b.at || 0));
}

export async function suggestIdea(name, note, currentMemberFn) {
  if (READONLY) return false;
  if (writeBlocked(showToast)) return false;
  const me = currentMemberFn();
  if (!me || !state.members[me]) { showToast('Select a member first'); return false; }
  const v = validateIdea(name, note);
  if (v.error) { showToast(v.error); return false; }
  if (openIdeas(me).length >= MAX_PER_MEMBER) { showToast('You already have ' + MAX_PER_MEMBER + ' ideas waiting'); return false; }
  if (openIdeas('').length >= MAX_TOTAL) { showToast('Too many ideas waiting - ask a parent to clear some'); return false; }
  if (submitting) return false;
  submitting = true;
  const at = Date.now(), id = 'ri' + at;
  const entry = { id, member: me, ...v.idea, at };
  try { await patchRoot({ ['rewardIdeas/' + id]: entry }); }
  catch (err) { showToast('Could not send: ' + (err.code || err.message)); return false; }
  finally { submitting = false; }
  if (!state.rewardIdeas) state.rewardIdeas = {};
  state.rewardIdeas[id] = entry;
  showToast('Idea sent to a parent');
  return true;
}

// Admin only: delete one idea.
export async function dismissIdea(id, isAdminFn) {
  if (READONLY || !isAdminFn()) return false;
  if (writeBlocked(showToast)) return false;
  if (!state.rewardIdeas?.[id]) return false;
  try { await patchRoot({ ['rewardIdeas/' + id]: null }); }
  catch (err) { showToast('Dismiss failed: ' + (err.code || err.message)); return false; }
  delete state.rewardIdeas[id];
  return true;
}

const noteText = i => i.note ? ' — “' + esc(i.note) + '”' : '';

export function ideasAdminHTML(list) {
  if (!list.length) return '';
  return '<div class="reward-pending-h">' + list.length + ' reward idea' + (list.length === 1 ? '' : 's') + '</div>' +
    list.map(i => '<div class="reward-row"><span class="reward-name">' + esc(i.member) + ' — ' + esc(i.name) + noteText(i) + '</span>' +
      '<button class="btn-sm btn-accent" aria-label="Add ' + esc(i.name) + ' as a reward" onclick="window.addIdeaAsReward(\'' + jsq(i.id) + '\')">Add</button>' +
      '<button class="btn-sm" aria-label="Dismiss idea ' + esc(i.name) + ' from ' + esc(i.member) + '" onclick="window.dismissIdea(\'' + jsq(i.id) + '\')">Dismiss</button></div>').join('');
}

export function ideasMineHTML(list) {
  if (!list.length) return '';
  return '<div class="reward-pending-h">Your reward ideas waiting for a parent</div>' +
    list.map(i => '<div class="reward-row"><span class="reward-name">' + esc(i.name) + noteText(i) + '</span></div>').join('');
}

// Fills #ideas-section and shows the member form. Called from renderRewards.
export function renderIdeas(isAdminFn, me) {
  const form = document.getElementById('idea-form');
  const sec = document.getElementById('ideas-section');
  form?.classList.toggle('hidden', READONLY || !me || !state.members[me]);
  if (!sec) return;
  const admin = !READONLY && isAdminFn();
  sec.innerHTML = READONLY ? '' : admin ? ideasAdminHTML(openIdeas('')) : ideasMineHTML(me ? openIdeas(me) : []);
}
