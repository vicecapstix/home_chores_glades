import { adjustBonus, BONUS_MAX, BONUS_REASON_MAX } from './bonus.js';
import './style.css';

import { onValue, ref } from 'firebase/database';
import { watchConnection, markSynced, isDisconnected, setPendingCount, setLastUpdated } from './connection.js';
import { setPendingHandler, retrySync } from './pending.js';
import { updateSyncChip, retryAllSync } from './syncchip.js';

import { FB_URL, READONLY } from './config.js';
import { state, getMembers, applySnapshot, migrateLegacyMembers } from './state.js';
import { esc, jsq, avatarPrefix, AVATARS } from './utils.js';
import { initFirebase, initAuth, describeAuthFailure, setWritesEnabled, setAuthChangeHandler, parentSignIn, parentSignOut } from './firebase.js';
import { initModalBackButton, openModal, closeModal, anyModalOpen } from './modals.js';
import { initDialogA11y, initCardArrowNav } from './a11y.js';
import { popUndo } from './undo.js';
import { initTextSize, cycleTextSize } from './textsize.js';
import { openStarter, closeStarter, toggleStarterCat, addSelectedStarter } from './starter.js';

import {
  showToast, toggleTheme, syncThemeButton,
  openLeaderboard, setLbTab,
  openStats, setStatsTab, exportCSV,
  openTemplates, saveTemplate, applyTemplate, deleteTemplate,
  closeSummary, summaryLetsGo, maybeShowDailySummary,
  openSetPin, closeSetPin, setPinKey, setPinDel,
} from './ui.js';

import {
  currentMember, isAdmin, handleFirstLoad, checkSession, completeParentLogin,
  memberSelect, memberPinKey, memberPinDel, memberPinBack,
  switchUser,
} from './auth.js';

import {
  checkTaskResets,
  addTask, editTask, saveTask, monthDayOptions, approveCheck, sendBackCheck,
  toggleTask, deleteTask, duplicateTask,
  toggleSubtasks, toggleSubtask, addSubtask, removeSubtask,
  claimTask, moveTask, skipTask, clearDoneOnes,
} from './tasks.js';

import { setAway, clearAway, checkAwayExpiry, awayAdminHTML } from './away.js';
import { setTeamGoal, clearTeamGoal, teamGoalAdminHTML } from './teamgoal.js';
import { setPocketMoney, clearPocketMoney, markPaid, pocketMoneyAdminHTML, markPaidButtonHTML } from './pocketmoney.js';
import { setDoublePoints, clearDoublePoints, doublePointsAdminHTML } from './doublepoints.js';
import { setBirthday, birthdayAdminHTML } from './birthday.js';
import { setBonusChore, clearBonusChore, bonusChoreAdminHTML } from './bonuschore.js';
import { checkOffExpiry, switchOnNow } from './seasonal.js';
import { checkPauseExpiry, renderPauseBanner, setPause, clearPause, pauseAdminHTML } from './pause.js';
import { addMember, backfillColors, removeMember, toggleRole, toggleRoleInPanel, setAvatar, renameMember } from './members.js';

import {
  initRender, render, cardHTML,
  setFilter, setCatFilter, setSearch, clearSearch, syncViewToMember,
  toggleSelectMode, toggleSelect,
  bulkAssign, bulkDelete,
  initMemberChipClicks,
} from './render.js';

import { bulkSetFields } from './bulkfields.js';
import { initNotifications, enableNotifications } from './notifications.js';
import { toggleQuietHours } from './quiethours.js';
import { chooseMorning } from './morning.js';
import { chooseEvening } from './evening.js';
import { cycleHeadsUp } from './headsup.js';

// ── Bound session helpers ─────────────────────────────────────────────────────
const _isAdmin       = () => isAdmin();
const _currentMember = () => currentMember();

// ── Init render with session helpers ──────────────────────────────────────────
initRender(_isAdmin, _currentMember);
initHistory(_isAdmin);

// ── READONLY mode setup ───────────────────────────────────────────────────────
if (READONLY) {
  document.getElementById('pin-screen').classList.add('hidden');
  document.body.setAttribute('data-role', 'member');
  document.body.setAttribute('data-readonly', '1');
  document.getElementById('readonly-banner').classList.remove('hidden');
}

import { initTvMode, initTvCycle, refreshTvCycle } from './tv.js';
import { initTvScroll } from './tvscroll.js';
import { leaderboardHTML } from './ui.js';
import { startRollover } from './rollover.js';
import { registerServiceWorker, watchForUpdates, reloadWhenIdle } from './pwa.js';
import { initInstall, installApp, dismissIosHint } from './install.js';
import { downloadBackup } from './backup.js';
import { downloadChores, prepareChoreUpload, cancelChoreUpload, confirmChoreUpload } from './chorefile.js';
import { prepareRestore, onRestoreInput, cancelRestore, confirmRestore } from './restore.js';
import { printChart } from './printchart.js';
import { saveSnapshot, loadSnapshot, clearSnapshot, setCacheBanner } from './cache.js';
import { openHistory, setHistoryFilter, historyFilterClick, historyOptChange, initHistory } from './history.js';
import { cheerClick, hideCheer } from './cheer.js';
import { openProgress } from './progress.js';
import { progCalNav, progCalPick } from './progresscal.js';
import { openFairness } from './fairness.js';
import { initTickNote, saveTickNote, hideTickNote } from './ticknote.js';
import { openShareOut, confirmShareOut } from './shareout.js';
import { openDataSize } from './datasize.js';
import { openWeek, stepWeek } from './week.js';
import { hideMyDone } from './mydone.js';
import { dismissBackupReminder } from './backupreminder.js';
import { downloadWeekIcs } from './weekics.js';
import { openToCheck } from './tocheck.js';
import { requestReward, decideRequest, markGiven } from './redemptions.js';
import { submitClaim, decideClaim } from './claims.js';
import { suggestIdea, dismissIdea } from './rewardideas.js';
import { acceptSwap, declineSwap, openSwapPicker, submitSwapPicker } from './swaps.js';
import { sendNudge, dismissNudge } from './nudges.js';
import { askHelp, clearHelp } from './help.js';
import { rewardsHTML, openRewards, saveReward, editReward, addFromIdea, deleteReward, cancelRewardEdit, refreshRewards, setGoalFor, pickGoalTarget } from './rewards.js';
registerServiceWorker().then(reg => watchForUpdates({ // new version (#312): TV reloads itself when idle, phones get a banner
  reg,
  onUpdate: tag => READONLY
    ? reloadWhenIdle(tag, { busy: anyModalOpen, reload: () => location.reload() })
    : document.getElementById('update-banner')?.classList.remove('hidden'),
}));
window.refreshApp = function() { location.reload(); };
initInstall();
initTvMode();
initTvScroll(); // TV: slow auto-scroll of sections that don't fit (#400)
initTvCycle(name => name === 'leaderboard'
  ? '<h3>This week</h3>' + leaderboardHTML('week') + '<h3>Last week</h3>' + leaderboardHTML('lastweek')
  : rewardsHTML(state.rewards, false));
startRollover(render);

// ── Theme sync on load ────────────────────────────────────────────────────────
syncThemeButton();
initTextSize();

// ── Modal back-button support ─────────────────────────────────────────────────
initModalBackButton();
initDialogA11y();
initCardArrowNav();

// ── Bootstrap: auth → Firebase listener ──────────────────────────────────────
(async () => {
  const { app, db } = initFirebase();
  // Show last-known data immediately (read-only) until the first live snapshot arrives
  const cached = loadSnapshot();
  if (cached) {
    setWritesEnabled(false);
    applySnapshot({ ...cached, members: migrateLegacyMembers(cached.members) });
    setCacheBanner(true, document, cached.savedAt);
    setLastUpdated(cached.savedAt);
    render();
    renderPauseBanner();
  }
  const authRes = await initAuth(); // wait for the token before listening
  if (!authRes.ok) showToast(describeAuthFailure(authRes));
  let firstLoad = true;
  watchConnection(db, { onValue, ref });
  setPendingHandler(n => { setPendingCount(n); updateSyncChip(n); render(); });
  // /admins {uid: name}: readable when signed in, never client-writable (#97)
  onValue(ref(db, 'admins'), snap => { state.admins = snap.val() || null; render(); },
    () => { state.admins = null; });
  setAuthChangeHandler(() => render());

  onValue(ref(db, 'state'), snap => {
    const val = snap.val() || {};
    applySnapshot({
      members:   migrateLegacyMembers(val.members),
      tasks:     val.tasks     || {},
      history:   val.history   || [],
      nextId:    val.nextId    || 1,
      templates: val.templates || {},
      rewards:   val.rewards   || {},
      redemptions: val.redemptions || {},
      claims: val.claims || {},
      swaps: val.swaps || {},
      nudges: val.nudges || {},
      rewardIdeas: val.rewardIdeas || {},
      pause: val.pause || null,
      teamGoal: val.teamGoal || null,
      doublePoints: val.doublePoints || null,
      bonusChore: val.bonusChore || null,
      pocketMoney: val.pocketMoney || null,
    });

    setWritesEnabled(true);
    setCacheBanner(false);
    // Local-write echoes while offline are not server data: keep the cache savedAt (#310).
    if (!isDisconnected()) saveSnapshot(state);
    checkPauseExpiry();
    checkAwayExpiry();
    checkOffExpiry();
    checkTaskResets();
    render();
    renderPauseBanner();
    refreshRewards(_isAdmin);
    refreshTvCycle();
    markSynced();

    if (firstLoad) {
      firstLoad = false;
      if (!READONLY) {
        handleFirstLoad(() => {
          syncViewToMember();
          initNotifications(_currentMember);
          maybeShowDailySummary();
          render(); // re-render with correct role
          backfillColors(_isAdmin);
        });
      }
    } else if (checkSession(showToast)) {
      render();
    }
  }, err => {
    showToast(/permission/i.test(err.code || err.message || '') && !authRes.ok
      ? describeAuthFailure(authRes)
      : 'DB error: ' + (err.code || err.message));
    console.error('Firebase read error:', err);
  });
})();

// ── DOM event listeners ───────────────────────────────────────────────────────
document.getElementById('new-freq').addEventListener('change', e => { document.getElementById('new-days').classList.toggle('hidden', e.target.value !== 'weekdays'); document.getElementById('new-everyweeks').classList.toggle('hidden', e.target.value !== 'weekdays'); document.getElementById('new-interval').classList.toggle('hidden', e.target.value !== 'interval'); document.getElementById('new-monthday').classList.toggle('hidden', e.target.value !== 'monthly'); });
document.getElementById('new-monthday').innerHTML = monthDayOptions('');
document.getElementById('new-task').addEventListener('keydown', e => { if (e.key === 'Enter') addTask(_isAdmin); });
document.getElementById('new-member').addEventListener('keydown', e => { if (e.key === 'Enter') addMember(_isAdmin); });

initMemberChipClicks(name => removeMember(name, _isAdmin, _currentMember, () => window.switchUser()));

// Filter events from summary "Let's go" button
// Keyboard entry for the PIN pads (digits + Backspace)
document.addEventListener('keydown', e => {
  const vis = id => { const el = document.getElementById(id); return !!el && !el.classList.contains('hidden'); };
  if (vis('pin-member-pin')) {
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); window.memberPinKey(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); window.memberPinDel(); }
  } else if (vis('setpin-modal')) {
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); window.setPinKey(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); window.setPinDel(); }
  }
});
window.addEventListener('fc:setfilter', e => setFilter(e.detail));


// ── window handlers (called from inline onclick in HTML strings) ───────────────

// Auth / member login
window.memberSelect  = name  => memberSelect(name);
window.memberPinKey  = digit => memberPinKey(digit);
window.memberPinDel  = ()    => memberPinDel();
window.memberPinBack = ()    => memberPinBack();
window.switchUser    = ()    => { hideTickNote(); switchUser(window._fcLoginCallback); };

// Theme & misc
window.installApp     = ()    => installApp();
window.dismissIosHint = ()   => dismissIosHint();
window.toggleTheme   = ()    => toggleTheme();
window.cycleTextSize = ()    => cycleTextSize();
window.toggleNewNote = function() {
  const ta = document.getElementById('new-notes');
  ta.style.display = ta.style.display === 'none' ? '' : 'none';
  if (ta.style.display !== 'none') ta.focus();
};

// Tasks
window.enableNotifications = () => enableNotifications();
window.chooseMorning = () => chooseMorning();
window.chooseEvening = () => chooseEvening();
window.cycleHeadsUp = () => cycleHeadsUp();
window.toggleQuietHours = () => toggleQuietHours();
window.addTask       = ()         => addTask(_isAdmin);
window.approveCheck  = id         => approveCheck(id, _isAdmin, _currentMember);
window.sendBackCheck = id         => { const r = window.prompt('Why not yet? (optional, up to 100 characters)', ''); if (r !== null) sendBackCheck(id, r, _isAdmin); };
window.editTask      = id         => editTask(id, _isAdmin);
window.saveTask      = id         => saveTask(id, _isAdmin);
window.cancelEdit    = function(id) {
  const t    = state.tasks[id];
  const card = document.getElementById('tc-' + id);
  if (t && card) card.outerHTML = cardHTML(t);
};
window.retrySync = id => retrySync(id);
window.retryAllSync = () => retryAllSync();
window.toggleTask    = id         => toggleTask(id, _currentMember, _isAdmin);
window.deleteTask    = id         => deleteTask(id, _isAdmin);
window.duplicateTask = id         => duplicateTask(id, _isAdmin);
window.moveTask      = (id, dir)  => moveTask(id, dir, _isAdmin);
window.clearDoneOnes = ()         => clearDoneOnes(_isAdmin);
window.switchOnNow  = id         => switchOnNow(id, _isAdmin);
window.skipTask      = id         => skipTask(id, _isAdmin);
window.toggleReorder = ()         => {
  const on = document.body.toggleAttribute('data-reorder');
  document.getElementById('btn-reorder')?.setAttribute('aria-pressed', String(on));
};
window.toggleSubtasks = id        => toggleSubtasks(id);
window.toggleSubtask  = (tid,sid) => toggleSubtask(tid, sid, _currentMember, _isAdmin);
window.addSubtask     = id        => addSubtask(id, _isAdmin);
window.removeSubtask  = (tid,sid) => removeSubtask(tid, sid, _isAdmin);
window.claimTask      = id        => claimTask(id, _currentMember);

// Undo
window.popUndo        = ()        => popUndo();

// Filters
window.setFilter     = f          => setFilter(f);
window.setCatFilter  = c          => setCatFilter(c);
window.setSearch     = q          => setSearch(q);
window.clearSearch   = ()         => clearSearch();

// Select / Bulk
window.toggleSelectMode = ()      => toggleSelectMode();
window.toggleSelect     = id      => toggleSelect(id);
window.bulkAssign       = ()      => bulkAssign();
window.bulkDelete       = ()      => bulkDelete();
window.bulkSetFields    = ()      => bulkSetFields(_isAdmin);

// Members
window.addMember     = ()         => addMember(_isAdmin);
window.removeMember  = name       => removeMember(name, _isAdmin, _currentMember, () => window.switchUser());
window.toggleRole    = name       => toggleRole(name, _isAdmin, _currentMember);
window.toggleRoleInPanel = name   => toggleRoleInPanel(name, _isAdmin, _currentMember, () => window.openAdminPanel(), () => window.closeAdminPanel());
window.setAvatar     = (name, a)  => setAvatar(name, a, _isAdmin);
window.renameMember  = async name => {
  if (READONLY || !_isAdmin()) return;
  const n = prompt('Rename ' + name + ' to (points, PIN and history are kept):', name);
  if (n !== null && await renameMember(name, n, _isAdmin)) window.openAdminPanel();
};

// Admin panel
window.openAdminPanel = function() {
  if (READONLY || !_isAdmin()) return;
  document.getElementById('admin-panel-name').textContent = _currentMember() || 'Admin';
  const members = getMembers();
  document.getElementById('admin-member-list').innerHTML = members.map(m => {
    const role = state.members[m]?.role || 'member';
    const isAdm = role === 'admin';
    return '<div class="admin-member-row">' +
      '<span class="admin-member-name">' + esc(avatarPrefix(state.members[m])) + esc(m) + '</span>' +
      '<select class="admin-avatar" aria-label="Avatar for ' + esc(m) + '" onchange="window.setAvatar(\'' + jsq(m) + '\', this.value)">' +
        '<option value="">No avatar</option>' +
        AVATARS.map(a => '<option value="' + a + '"' + (state.members[m]?.avatar === a ? ' selected' : '') + '>' + a + '</option>').join('') +
      '</select>' +
      birthdayAdminHTML(m) +
      '<span class="admin-member-role' + (isAdm ? ' is-admin' : '') + '">' + (isAdm ? '👑 Admin' : 'Member') + '</span>' +
      '<button class="btn-sm" onclick="window.toggleRoleInPanel(\'' + jsq(m) + '\')">Toggle</button>' +
      '<button class="btn-sm" aria-label="Rename ' + esc(m) + '" onclick="window.renameMember(\'' + jsq(m) + '\')">Rename</button>' +
      '<button class="btn-sm" onclick="window.closeAdminPanel();window.openSetPin(\'' + jsq(m) + '\')">Set PIN</button>' +
      '<button class="btn-sm" aria-label="Progress for ' + esc(m) + '" onclick="window.closeAdminPanel();window.openProgress(\'' + jsq(m) + '\')">Progress</button>' +
      '<button class="btn-sm" aria-label="Adjust points for ' + esc(m) + '" onclick="window.adjustBonus(\'' + jsq(m) + '\')">± Points</button>' + markPaidButtonHTML(m) +
      '</div>';
  }).join('') + pauseAdminHTML() + awayAdminHTML() + teamGoalAdminHTML() + doublePointsAdminHTML() + bonusChoreAdminHTML() + pocketMoneyAdminHTML();
  document.getElementById('admin-parent-in').classList.toggle('hidden', !!state.parentEmail);
  document.getElementById('admin-parent-out').classList.toggle('hidden', !state.parentEmail);
  openModal('admin-panel-modal');
};
window.setBirthday = (name, v) => setBirthday(name, v, _isAdmin);
window.setPause = () => { const el = document.getElementById('pause-until'); return setPause(el && el.value, _isAdmin, _currentMember).then(() => window.openAdminPanel()); };
window.setAway = () => setAway(document.getElementById('away-member')?.value, document.getElementById('away-until')?.value, _isAdmin).then(ok => ok && window.openAdminPanel());
window.clearAway = name => clearAway(name, _isAdmin).then(ok => ok && window.openAdminPanel());
window.setTeamGoal = () => setTeamGoal(document.getElementById('tg-points')?.value, document.getElementById('tg-reward')?.value, _isAdmin).then(ok => ok && window.openAdminPanel());
window.clearTeamGoal = () => clearTeamGoal(_isAdmin).then(ok => ok && window.openAdminPanel());
window.setDoublePoints = () => setDoublePoints(document.getElementById('dp-date')?.value, document.getElementById('dp-mult')?.value, _isAdmin).then(ok => ok && window.openAdminPanel());
window.setPocketMoney = () => setPocketMoney(document.getElementById('pm-pts')?.value, document.getElementById('pm-amount')?.value, _isAdmin).then(ok => ok && window.openAdminPanel());
window.clearPocketMoney = () => clearPocketMoney(_isAdmin).then(ok => ok && window.openAdminPanel());
window.markPaid = name => markPaid(name, _isAdmin, _currentMember).then(ok => ok && window.openAdminPanel());
window.clearDoublePoints = () => clearDoublePoints(_isAdmin).then(ok => ok && window.openAdminPanel());
window.setBonusChore = () => setBonusChore(document.getElementById('bc-task')?.value, document.getElementById('bc-extra')?.value, _isAdmin).then(ok => ok && window.openAdminPanel());
window.clearBonusChore = () => clearBonusChore(_isAdmin).then(ok => ok && window.openAdminPanel());
window.clearPause = () => clearPause(_isAdmin).then(() => window.openAdminPanel());
// Parent sign in (#97)
window.openParentSignIn = function() {
  if (READONLY) return;
  document.getElementById('parent-error').textContent = '';
  openModal('parent-modal');
  const em = document.getElementById('parent-email'); if (em) em.focus();
};
window.closeParentSignIn = function() {
  document.getElementById('parent-password').value = '';
  closeModal('parent-modal');
};
window.submitParentSignIn = async function() {
  if (READONLY) return;
  const res = await parentSignIn(document.getElementById('parent-email').value, document.getElementById('parent-password').value);
  if (!res.ok) { document.getElementById('parent-error').textContent = res.message; showToast(res.message); return; }
  document.getElementById('parent-email').value = '';
  window.closeParentSignIn();
  const wasLogin = !document.getElementById('pin-screen').classList.contains('hidden');
  window.closeAdminPanel();
  showToast('Signed in as parent');
  if (wasLogin) {
    // uid arrives via onAuthStateChanged; wait a tick so state.uid is set
    setTimeout(() => completeParentLogin(), 0);
  }
};
window.parentSignOut = async function() {
  if (READONLY) return;
  const res = await parentSignOut();
  showToast(res.ok ? 'Signed out' : (res.message || 'Could not sign out'));
  window.closeAdminPanel();
};
window.closeAdminPanel = function() {
  closeModal('admin-panel-modal');
};
window.clearSavedData = function() {
  clearSnapshot();
  showToast('Saved data cleared on this device');
};
window.downloadBackup = function() { downloadBackup(_isAdmin); };
window.dismissBackupReminder = function() { dismissBackupReminder(); };
window.pickRestoreFile = function() { if (READONLY || !_isAdmin()) return; document.getElementById('restore-file').click(); };
window.onRestoreFile = function(inp) { const f = inp.files && inp.files[0]; inp.value = ''; return prepareRestore(f, _isAdmin); };
window.downloadChores = function() { downloadChores(_isAdmin); };
window.pickChoresFile = function() { if (READONLY || !_isAdmin()) return; document.getElementById('chores-file').click(); };
window.onChoresFile = function(inp) { const f = inp.files && inp.files[0]; inp.value = ''; return prepareChoreUpload(f, _isAdmin); };
window.cancelChoreUpload = cancelChoreUpload;
window.confirmChoreUpload = () => confirmChoreUpload(_isAdmin);
window.onRestoreInput = v => onRestoreInput(v);
window.cancelRestore = cancelRestore;
window.confirmRestore = () => confirmRestore(document.getElementById('restore-confirm').value, _isAdmin);
window.printChart = function() { printChart(_isAdmin); };
window.adminPanelSwitchUser = function() {
  window.closeAdminPanel();
  window.switchUser();
};

// Starter chore list (#233)
window.openStarter        = () => openStarter(_isAdmin);
window.closeStarter       = () => closeStarter();
window.toggleStarterCat   = cat => toggleStarterCat(cat);
window.addSelectedStarter = () => addSelectedStarter(_isAdmin);

// Modals
window.closeModal    = id         => closeModal(id);

// Bonus / deduction points
window.adjustBonus = async function(name) {
  if (READONLY || !_isAdmin()) return;
  const a = (prompt('Points for ' + name + ' (-' + BONUS_MAX + ' to +' + BONUS_MAX + '):') || '').trim();
  if (!a) return;
  const reason = prompt('Reason (max ' + BONUS_REASON_MAX + ' characters):');
  if (reason === null) return;
  await adjustBonus(name, Number(a), reason, _isAdmin, _currentMember);
};

// Set PIN
window.openSetPin    = function(name) { if (READONLY || !_isAdmin()) return; openSetPin(name); };
window.closeSetPin   = ()         => closeSetPin();
window.setPinKey     = digit      => setPinKey(digit);
window.setPinDel     = ()         => setPinDel();

// Leaderboard
window.openLeaderboard = ()       => openLeaderboard();
window.setLbTab        = (tab,btn)=> setLbTab(tab, btn);

// Stats
window.openStats     = ()         => openStats();
window.setStatsTab   = (tab,btn)  => setStatsTab(tab, btn);
window.exportCSV     = (f,t)      => exportCSV(f, t);

// Activity history (read-only)
window.openHistory      = ()      => openHistory();
window.setHistoryFilter = m       => setHistoryFilter(m);
window.historyFilterClick = e    => historyFilterClick(e);
window.cheerClick = e => cheerClick(e, _isAdmin, _currentMember);
window.hideCheer = () => hideCheer();
window.historyOptChange = el     => historyOptChange(el);

// My progress (read-only; members see their own, admins anyone's — enforced in progress.js)
window.openFairness = () => openFairness(_isAdmin);
initTickNote(_currentMember);
window.saveTickNote = () => saveTickNote();
window.hideTickNote = hideTickNote;
window.openShareOut = () => openShareOut(_isAdmin);
window.confirmShareOut = () => confirmShareOut(_isAdmin);
window.openDataSize = () => openDataSize(_isAdmin);
window.openProgress = name => openProgress(name || _currentMember(), _isAdmin, _currentMember);
window.progCalNav = d => progCalNav(d);
window.progCalPick = d => progCalPick(d);
// Week planner (read-only)
window.openWeek = () => openWeek();
window.stepWeek = d => stepWeek(d);
window.hideMyDone = () => hideMyDone();
window.downloadWeekIcs = () => downloadWeekIcs();
window.openSwap = id => openSwapPicker(id, _currentMember);
window.submitSwap = () => submitSwapPicker(_currentMember);
window.acceptSwap = id => acceptSwap(id, _currentMember);
window.declineSwap = id => declineSwap(id, _currentMember);
window.nudgeTask = id => sendNudge(id, _isAdmin, _currentMember);
window.dismissNudge = id => dismissNudge(id, _currentMember);
window.askHelp = id => askHelp(id, _currentMember);
window.clearHelp = id => clearHelp(id, _isAdmin);
window.openToCheck = () => openToCheck(_isAdmin);

// Rewards catalog (everyone can browse; admin-only edits are guarded in rewards.js)
window.openRewards       = ()     => openRewards(_isAdmin, _currentMember);
window.requestReward     = id     => requestReward(id, _currentMember, document.getElementById('reward-note')?.value);
window.approveRedemption = id     => decideRequest(id, 'approved', _isAdmin, _currentMember);
window.denyRedemption    = id     => decideRequest(id, 'denied', _isAdmin, _currentMember);
window.markRewardGiven   = id     => markGiven(id, _isAdmin, _currentMember);
window.submitClaim       = async  () => {
  const n = document.getElementById('claim-name'), p = document.getElementById('claim-points');
  if (await submitClaim(n.value, p.value, _currentMember)) { n.value = ''; p.value = ''; refreshRewards(_isAdmin); }
};
window.approveClaim      = async id => { await decideClaim(id, 'approved', document.getElementById('claim-pts-' + id)?.value, _isAdmin, _currentMember); refreshRewards(_isAdmin); };
window.denyClaim         = async id => { await decideClaim(id, 'denied', undefined, _isAdmin, _currentMember); refreshRewards(_isAdmin); };
window.suggestIdea       = async  () => {
  const n = document.getElementById('idea-name'), t = document.getElementById('idea-note');
  if (await suggestIdea(n.value, t.value, _currentMember)) { n.value = ''; t.value = ''; refreshRewards(_isAdmin); }
};
window.dismissIdea       = async id => { if (await dismissIdea(id, _isAdmin)) refreshRewards(_isAdmin); };
window.addIdeaAsReward   = id     => addFromIdea(id, _isAdmin);
window.saveReward        = ()     => saveReward(_isAdmin);
window.editReward        = id     => editReward(id, _isAdmin);
window.deleteReward      = id     => deleteReward(id, _isAdmin);
window.cancelRewardEdit  = ()     => cancelRewardEdit();
window.setGoal           = id     => setGoalFor(id, _isAdmin, _currentMember);
window.pickGoalTarget    = name   => pickGoalTarget(name);

// Templates
window.openTemplates  = ()        => openTemplates();
window.saveTemplate   = ()        => saveTemplate();
window.applyTemplate  = id        => applyTemplate(id);
window.deleteTemplate = id        => deleteTemplate(id);

// Summary
window.closeSummary   = ()        => closeSummary();
window.summaryLetsGo  = ()        => summaryLetsGo();
