# CLAUDE.md — FamilyFlow

## Project overview
A real-time family chore tracker (named **FamilyFlow**) hosted on GitHub Pages. Built with vanilla JS modules bundled by Vite into a single self-contained `index.html` via `vite-plugin-singlefile`. Open `dist/index.html` directly in a browser after `npm run build`, or merge to `main` and GitHub Pages serves the root `index.html` that the deploy workflow commits.

## Tech stack
- Vanilla HTML/CSS/JS (ES modules)
- Firebase Realtime Database (SDK ^10.12.2, installed via npm)
- Firebase Anonymous Auth (optional — gracefully degrades if not enabled)
- Vite 5 + vite-plugin-singlefile (bundles everything into one `dist/index.html`)
- No UI framework

## File structure
```
src/
  index.html       — HTML shell; minimal JS (only theme-restore inline script)
  style.css        — all CSS (imported in main.js)
  main.js          — entry point: bootstrap, window.* handlers, event listeners
  config.js        — constants: FB_URL, PCOLS, CATEGORIES, BADGES, READONLY
  state.js         — central mutable state object; applySnapshot, migrateLegacyMembers
  firebase.js      — Firebase init + all write helpers (patchTask, patchPaths, …)
  auth.js          — login/session flow, member PIN, isAdmin, currentMember
  utils.js         — pure helpers: esc, sha256, dueStatus, taskPoints, freqDays, …
  ui.js            — showToast, toggleTheme, leaderboard, stats, templates, modals
  tasks.js         — task CRUD, duplicate ("Copy" in the edit view), toggle (check/uncheck), subtasks, claim, skip, move up/down reorder
  members.js       — member add/remove/toggleRole
  render.js        — DOM rendering: render(), cardHTML(), filters, select/bulk mode
  modals.js        — modal stack manager + browser back-button support
  notifications.js — overdue browser notifications (30-min interval check)
  quiethours.js    — device-local quiet hours (default 21:00-07:00, localStorage ff_quiet): holds notifications back, one summary when it ends; header 🔕 toggle
  morning.js       — device-local morning reminder time (localStorage ff_morning, off by default) + 🌅 header button; notifications.js sends one 'Good morning Bo - N chores today' per day (no Firebase)
  evening.js       — device-local evening reminder time (localStorage ff_evening, off by default) + 🌇 header button; notifications.js sends one 'Bo - N chores still to do today' per day (no Firebase)
  headsup.js       — device-local heads-up before a chore's due time (localStorage ff_headsup: off/15/30 min, off by default) + ⏰ header button; notifications.js sends one local 'X is due at HH:MM' per chore per day (no Firebase)
  pending.js       — in-memory tracker of unsynced task writes (not-synced tag, retry)
  undo.js          — command-pattern undo stack (max 20, 5s toast window)
  a11y.js          — dialog accessibility: Esc to close, focus restore, Tab trap
  savings.js       — member saving goal: pin a reward, progress bar on chip and TV
  backup.js        — admin JSON backup download
  backupreminder.js — admin banner after 30 days without a backup download on this device; Later = 7 days (localStorage, display only)
  chorelast.js     — 'Last 10 times' list in the chore edit view: latest completions of one chore by taskId from history (display only)
  chorestreak.js   — per-chore streak tag '🔁 N in a row' on cards and TV: computed at render time from history completions (display only)
  chorefile.js     — admin download/upload of the chore list only (preview, skips duplicates, one multi-path add)
  bonus.js         — admin ± Points: bonus/deduction with history entry + undo
  bulkfields.js    — select mode: set difficulty/category on all selected chores, one patchPaths + undo (#500)
  cache.js         — device-local snapshot cache (localStorage) for offline start
  connection.js    — online/offline indicator (Firebase .info/connected)
  goal.js          — family daily goal bar + celebration (display only)
  mydone.js        — member's own "All done for today" banner, once per day per device (display only)
  install.js       — "Install app" button + iOS Add-to-Home-Screen hint
  history.js       — activity history modal
  cheer.js         — parent cheer: admin 👏 on a History completion (state/history/<i>/cheer, transaction), member banner once per device
  pause.js         — holiday/pause mode
  fairness.js      — admin fairness report: points/completions per member, last 28 days (display only)
  datasize.js      — admin data size readout: bytes of /state (no PIN hashes), counts, rough monthly download (display only)
  progress.js      — "My progress" modal: last 4 weeks of points/completions + "Rewards you got" (approved redemptions, max 10)
  progresscal.js   — month calendar in My progress: days with a completion shaded, ‹ › previous months, tap shows count (history only, display only)
  printchart.js    — admin printable Mon–Sun weekly chart (browser print)
  pwa.js           — service worker registration
  week.js          — "This week" planner modal with ‹ › to look at next week (projected, display only)
  weekics.js       — "Download calendar (.ics)" for the This week planner: built in the browser, no network, no writes
  syncchip.js      — header chip '⏳ N' while task writes are unsynced + Retry all (in-memory pending.js counts, hidden on the TV, no Firebase) (#498)
  help.js          — member 🙋 Need help on a chore (tasks/<id>/helpAsked {by, at}), admin OK in the To check list; cleared on tick/reset/reassign (#501)
  tocheck.js       — admin "To check" list + header count for parent checks; daily local notification (#239)
  redemptions.js   — reward requests: request, approve/deny, refund
  claims.js        — extra job claims: member logs an unlisted job, admin approves points (state/claims)
  swaps.js         — chore swaps: offer own pending chore to a sibling, accept/decline, 24 h expiry (state/swaps)
  nudges.js        — parent nudge: admin 🔔 on a member's overdue chore, banner + one local notification on their device (state/nudges)
  rewards.js       — rewards catalog UI
  ticknote.js      — optional note (<=100 chars) after a member ticks their own chore, within 10 min: saved on that history entry (or checkPending.note while a parent check is waiting), shown in History and To check (#476)
  shareout.js      — admin 'Share out chores': spread today's unassigned due chores round-robin from the member with the fewest points this week; one multi-path write of tasks/<id>/person, undo (#475)
  rewardideas.js   — member reward suggestions: suggest (max 5 open each, 30 total), admin Add (pre-fills the new-reward form) or Dismiss (state/rewardIdeas)
  rollover.js      — local timer so open screens roll over resets/due status
  seasonal.js      — chore "Switch off until" (task.offUntil): checkOffExpiry switches it back on
  away.js          — per-member away mode (members/<name>/awayUntil), expiry + return patch
  restore.js       — admin restore from JSON backup (validate, caps, keeps PINs)
  theme.js         — Auto/Light/Dark/High contrast theme setting (follows prefers-color-scheme; ?theme=contrast)
  textsize.js      — Normal/Large/Extra large text size (html.ts-* class), device-local; ?text=large on the TV
  teamgoal.js      — family weekly points goal (state/teamGoal), bar + admin form
  birthday.js      — member birthday (members/<name>/birthday 'MM-DD'): admin field in the Admin Panel, '🎂 Happy birthday' banner on that local date (display only)
  doublepoints.js  — double-points day (state/doublePoints {date, mult}), banner + admin form
  bonuschore.js    — bonus chore of the day (state/bonusChore {date, taskId, extra}): +1..20 points on one chore for one local date, tag on card/TV, admin form
  pocketmoney.js   — pocket money: display-only rate (state/pocketMoney {pts, amount}), owed on chips/TV, admin Mark paid + undo
  tv.js            — TV dashboard helpers for ?readonly=1
  tvscroll.js      — TV: slowly auto-scroll a chore section taller than its slot; '+N more' under reduced motion; held at night (display only)
  appbadge.js      — installed-app icon badge: my chores still due today (Badging API, display only)
  starter.js       — built-in starter chore list + "Add from list" modal (static code, survives a wipe)
  public/          — sw.js, manifest.webmanifest, icons (copied to dist/ by Vite)
tests/             — Vitest unit tests (Firebase mocked; never touch a live DB)
rules-tests/       — Firebase rules tests (emulator; `npm run test:rules`)
.github/workflows/ci.yml — tests, build, rules tests
.github/workflows/deploy-root.yml — after a merge to main, rebuilds and commits the root deployed files (bot)
index.html, sw.js, manifest.webmanifest, icon*.{svg,png} — DEPLOYED root files (generated by build:pages; committed to main by deploy-root.yml)
dist/              — Vite build output (git-ignored, not committed)
firebase-rules.json — draft tighter rules (not applied automatically)
vitest.config.js, vitest.rules.config.js, vite.config.js, package.json
RESET.md           — forgotten-PIN / reset instructions
CLAUDE.md          — this file
README.md          — user-facing docs
```

## Development workflow

```bash
npm install          # install deps (Vite + firebase + vite-plugin-singlefile)
npm run dev          # Vite dev server at http://localhost:5173 (hot reload)
npm run build        # bundle → dist/index.html (git-ignored build output)
npm run build:pages  # build, then copy dist/index.html → ./index.html (the deployed file)
npm run preview      # serve the built dist/ locally
```

GitHub Pages is configured to serve from `main` / `/ (root)`. The deployed files are the **root** `index.html`, `sw.js`, `manifest.webmanifest` and the icons; `dist/` is git-ignored. Rule: PRs change `src/` only and do **not** need to commit the root files. After each merge to `main`, `.github/workflows/deploy-root.yml` runs `npm run build:pages` and commits the updated root files as `github-actions[bot]` (no CI-skip tag, so GitHub Pages publishes it), which is what GitHub Pages serves. CI (`.github/workflows/ci.yml`) runs tests + build on every PR. Run `git pull` before pushing, because `main` receives those bot commits.

## Key constants / configuration

| Thing | File | Notes |
|---|---|---|
| Firebase DB URL | `src/config.js` line 1 | `FB_URL` constant |
| Member colours | `src/config.js` lines 3–10 | `PCOLS` array — 6 colour pairs that cycle |
| Categories | `src/config.js` line 12 | `CATEGORIES` array |
| Badges | `src/config.js` lines 14–19 | `BADGES` — id, label, icon, check function |
| READONLY flag | `src/config.js` line 21 | set by `?readonly=1` URL param |

## Firebase setup
Database path: `/state`
```
/state
  members:   { "Alice": { name, role, pinHash, points, weekPoints, weekStart,
                           streak, lastStreakDate, completedCount, badges }, … }
  tasks:     { "t<timestamp>": { id, name, freq, person, done, lastDone, … } }
  history:   [ { taskId, taskName, person, completedAt, points, checkedBy?, cheer?, note? }, … ]  ← max 500; chore completions
             also: { type:'bonus', taskName:'Bonus: <reason>', person, points (±), reason, by, completedAt } (admin ± Points, claims)
             and:  { type:'swap', taskId, taskName:'Swap: …', person (taker), from, points:0, completedAt }
  nextId:    <number>
  templates: { "tpl<timestamp>": { id, name, tasks: [{name,freq,difficulty, days?, everyWeeks?, intervalDays?, category?, notes?,
                                                     dueTime?, needsCheck?, icon?, pointsOverride?, minutes?, timeOfDay?, subtasks?: [names]}] } }
  rewards:   { "<id>": { id, name, cost, icon, perWeek?, stock?, days? } }  ← stock optional whole 1-99 = copies left (absent = unlimited); a pending request reserves one (transaction on rewards/<id>/stock), deny/undo returns it; days optional number[] 0-6 (Sun=0, Mon-first order, never all 7): reward can only be requested on those local days (validRewardDays/rewardOpenOn in src/utils.js, #440)
  rewardIdeas: { "ri<timestamp>": { id, member, name, note?, at } }  ← member reward suggestions, max 5 open per member and 30 in total; removed on Dismiss or when the admin saves the reward made from it
  teamGoal:  { points, reward }  ← weekly family goal; progress computed from history
  claims:    { "cl<timestamp>": { id, member, name, points, requestedAt } }  ← pending only, max 20 per member
  swaps:     { "sw<timestamp>": { id, taskId, taskName, from, to, offeredAt, lastDone } }  ← open chore-swap offers, max 50; expire after 24 h or when the chore is done/reset/reassigned
  nudges:    { "nd<timestamp>": { id, taskId, taskName, to, by, at } }  ← open parent nudges, max 20, 1 per chore; expire after 24 h or when the chore is done/reassigned
  redemptions: { "<id>": { id, rewardId, rewardName, cost, member, requestedAt, status, note?, …, givenAt?, givenBy? } }
  pause:     { until, by, since }  ← house pause (holiday mode); absent when not paused
  doublePoints: { date, mult }  ← double-points day (x2/x3 on one local date); absent when off
  bonusChore: { date, taskId, extra }  ← bonus chore of the day (+1..20 extra points on one chore, one local date); absent when off
  pocketMoney: { pts, amount }  ← display-only points-to-cash rate (pts 1-1000, amount 0.01-1000); absent when off
```

Required rules (Firebase Console → Realtime Database → Rules):
```json
{
  "rules": {
    "state": {
      ".read": true,
      ".write": true,
      ".validate": "newData.hasChild('nextId')"
    }
  }
}
```
> The validate rule checks `nextId` (always present), NOT `members` or `tasks` — Firebase drops empty arrays/objects as null, which causes validation failures when either list is empty.

Firebase Anonymous Auth is initialized in `src/firebase.js:initAuth()` and gracefully degrades if not enabled in the Firebase Console.

## Architecture overview

### Data flow
1. `main.js` bootstraps Firebase, attaches an `onValue` listener on `/state`
2. Every snapshot triggers `applySnapshot()` (updates the shared `state` object) then `render()`
3. All writes go through helpers in `firebase.js`; the `onValue` listener reflects the change back automatically
4. The shared `state` object in `src/state.js` is mutated in place — all modules import and read it directly

### Module dependency graph (simplified)
Core modules only — the file-structure list above is the complete module list. Later feature modules (savings, bonus, redemptions, claims, swaps, week, away, …) follow the same pattern: they import `state`, `config`, `firebase`, `ui` and `utils` as needed and are wired up through `window.*` handlers in `main.js`.

```
main.js
 ├── config.js         (no local imports)
 ├── state.js          (no local imports)
 ├── utils.js          (no local imports)
 ├── firebase.js       → config, state
 ├── modals.js         (no local imports)
 ├── undo.js           (lazy-imports ui.js)
 ├── auth.js           → state, config, utils
 ├── ui.js             → state, config, modals, firebase, utils, auth
 ├── tasks.js          → state, config, firebase, ui, undo, utils
 ├── members.js        → state, config, firebase, ui
 ├── render.js         → state, config, utils, ui
 └── notifications.js  → state, utils
```

### Window handlers
All functions called from inline `onclick` HTML attributes are exposed as `window.*` in `main.js`. This is intentional — Vite bundles the modules so inline handlers cannot reach them otherwise.

### Modal system (`src/modals.js`)
Modals are managed via a stack. `openModal(id)` / `closeModal(id)` toggle the `.hidden` class and push/pop from the stack. The browser back button closes the topmost modal via a `popstate` listener.

### Undo system (`src/undo.js`)
Command pattern — each undoable action calls `pushUndo({ label, undo })` where `undo` is an async function. The undo toast auto-expires after 5 s and clears all pending entries (the undo window has closed); the stack keeps at most 20.

## Coding standards

### Always read before editing
Read the relevant section of a `src/` file before making any change. Never guess at line numbers or existing code structure.

### CSS rules — never inline display
Modal visibility is controlled exclusively via the `.hidden` CSS class + a matching `#id { display:flex }` / `#id.hidden { display:none }` rule pair in `src/style.css`. **Never put `display:flex/block` in an inline `style=""` attribute on a modal** — it overrides `.hidden { display:none }` due to CSS specificity and breaks show/hide.

### Modal pattern
Every new modal must follow this exact pattern:

```html
<!-- src/index.html: start hidden -->
<div id="foo-modal" class="hidden" onclick="window.closeFoo()">
  <div class="lb-card" onclick="event.stopPropagation()">...</div>
</div>
```
```css
/* src/style.css: layout rule + hidden override */
#foo-modal { position: fixed; inset: 0; background: rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; z-index: 998; }
#foo-modal.hidden { display: none; }
```
```js
// src/ui.js or src/main.js: use the modal manager
import { openModal, closeModal } from './modals.js';
window.openFoo  = function() { openModal('foo-modal'); };
window.closeFoo = function() { closeModal('foo-modal'); };
```

### JS guards — always check READONLY and isAdmin()
- Any function that writes data must start with `if (READONLY) return;`
- Any function that is admin-only must start with `if (READONLY || !isAdminFn()) return;`
- `isAdmin()` (in `src/auth.js`) returns `true` when there are zero members (setup mode) — do not break this
- Task and member write functions receive `isAdminFn` as a parameter (bound in `main.js`) rather than importing `isAdmin` directly — this avoids circular imports

### XSS — always use esc()
Every piece of user-supplied data injected into `innerHTML` or an `onclick` string attribute must be wrapped in `esc()` from `src/utils.js`. This includes task names, member names, category names, notes previews, template names, and subtask names.

### Firebase writes
- Use granular patch helpers for single-field changes:
  - `patchTask(id, fields)` — updates `state/tasks/<id>`
  - `patchMember(name, fields)` — updates `state/members/<name>`
  - `patchRoot(fields)` — updates `state` directly (e.g. `history`)
  - `patchSubtask(taskId, subId, fields)` — updates a single subtask field
- Use `patchPaths({ 'tasks/<id>': …, nextId: … })` (one multi-path update) when several top-level fields change at once (e.g. adding a task also increments `nextId`). Never `set` the whole of `/state`: it deletes every key not listed
- Every Firebase call must be wrapped in try/catch with `showToast()` for errors

### Task data shape
```js
{
  id,            // 't' + Date.now() — alphanumeric, safe in HTML id attrs
  name,
  freq,          // 'daily'|'weekdays'|'weekly'|'fortnightly'|'monthly'|'once'|'interval'
  intervalDays,  // whole days between resets, only used when freq === 'interval' ("Every N days")
  monthDay,      // 1-28 or 'last', only used when freq === 'monthly' (set day of the month; omitted = a month after last done)
  days,          // number[] 0-6 (Sun=0), only used when freq === 'weekdays'
  everyWeeks,    // 2-4: weekdays chore repeats every N weeks (omitted = every week); off-weeks are never due and don't reset (weekIsOn() in src/utils.js)
  weekAnchor,    // Monday YYYY-MM-DD of an "on" week, set when saved with everyWeeks >= 2 (omitted otherwise)
  dueDate,       // YYYY-MM-DD string, only used when freq === 'once'
  dueTime,       // 'HH:MM' optional due time (omitted when unset)
  person,        // member name string, or '' for "Anyone"
  done,          // boolean
  lastDone,      // timestamp ms
  lastDoneBy,    // member name — set on check, cleared on uncheck (prevents point farming)
  lastDonePoints,// points awarded — set on check, cleared on uncheck
  lastDoneBadges,// badge ids that check awarded (null when none) — uncheck takes back those whose check now fails, then clears it
  lastDoneAt,    // tick time (ms), set on check and cleared on uncheck; unlike lastDone it is never shifted by a pause/away resume, so uncheck finds its history row (#389)
  notes,         // string, max 300 chars
  needsCheck,    // true when a parent must check the job before points are given (omitted otherwise)
  checkPending,  // { by, at, note? } while a member's tick waits for a parent check (no points yet)
  helpAsked,     // { by, at } while a member has asked a parent for help (one per chore); cleared on tick, reset or reassign; admin OK clears it (src/help.js, omitted when unset)
  checkNote,     // optional reason (<=100 chars) from "Not yet"; cleared on the next tick
  difficulty,    // 'easy'|'medium'|'hard'
  category,      // one of CATEGORIES or ''
  icon,          // optional emoji from CHORE_ICONS (src/utils.js); anything else is ignored (omitted when unset)
  subtasks,      // { 's<timestamp>': { id, name, done } }
  offUntil,      // YYYY-MM-DD inclusive: chore switched off for the season (never due, no resets); removed by checkOffExpiry (omitted when unset)
  pointsOverride,// whole number 1-50 replacing the freq x difficulty points (omitted when unset); validPoints()/taskPoints() in src/utils.js
  minutes,       // whole number 1-180: optional "about N min" estimate, display only (card tag, This week totals); omitted when unset; validMinutes() in src/utils.js
  timeOfDay,     // 'morning'|'afternoon'|'evening' (After school) — optional label; anything else is ignored (omitted when unset)
  order,         // number used for move up/down ordering
  rotation,      // string[] of 2+ member names; person advances on each reset (omitted when off)
  skippedAt,     // timestamp ms of the last "Skip this time" (equals lastDone while skipped)
  prevLastDone,  // lastDone before the current check, restored on uncheck (null when unchecked)
  lastDoneWeek,  // YYYY-MM-DD week start the points were counted in, so uncheck reverses the right week
  prevStreak,    // completer's streak before this check, restored on uncheck
  prevStreakDate,// completer's lastStreakDate before this check, restored on uncheck
  prevFreezes,   // completer's streak freezes before this check, restored on uncheck
}
```

### Member data shape
```js
{
  name,
  role,           // 'admin'|'member'
  pinHash,        // SHA-256 of 4-digit PIN, or '' if no PIN set
  points,         // all-time points total
  weekPoints,     // points earned in current week
  weekStart,      // YYYY-MM-DD of the Monday that started the current week
  streak,         // consecutive days with at least one completion
  lastStreakDate, // YYYY-MM-DD of last completion (for streak tracking)
  freezes,        // streak freezes held (0-2): +1 per 7-day streak, one spent to bridge a single missed day
  completedCount, // all-time task completions
  badges,         // string[] — badge ids from BADGES: 'first', 'getting_started', 'tenacious', 'half_century',
                  //   'century', 'consistent', 'on_fire', 'dedicated'
  colorIdx,       // index into PCOLS, assigned once so colours stay stable
  avatar,         // optional emoji avatar (one of AVATARS)
  birthday,       // optional 'MM-DD' (month and day only, no year); banner on that local date
  awayUntil,      // YYYY-MM-DD inclusive, only while away (away mode)
  awaySince,      // timestamp ms the away period started
  goalRewardId,   // reward id the member is saving towards (saving goal)
  payouts,        // { 'p<at>': { at, by, points, earned? } } pocket-money payouts, newest 52; points = all-time points at payout, earned = points + spent (absent on older payouts)
  spent,          // net points spent on rewards (spend minus refunds, never < 0); pocket money adds it back to points so a spend is not a loss (#347)
}
```

### Legacy member migration
Old state stored members as `["Alice", "Bob"]`. `migrateLegacyMembers()` in `src/state.js` handles the array→object conversion transparently on every `onValue` snapshot.

### Points system
`taskPoints(t)` in `src/utils.js` computes points as `baseByFreq × difficultyMultiplier`:
- Frequency base: daily=1, weekly/weekdays=3, fortnightly=5, monthly/once=8
- Difficulty multiplier: easy=1, medium=2, hard=3

Points are reversed (subtracted) when a task is unchecked, using `lastDoneBy` / `lastDonePoints` to identify who earned them and how many.

### Branch and commits
- Development branches follow the pattern `claude/<description>-<id>`
- Never push to `main` directly
- Commit message format: one concise subject line + bullet-point body listing each changed behaviour + session URL on the final line

---

## Changing the house PIN
The house-level PIN was removed in the current version — login is now per-member only. Each member can have an optional 4-digit PIN set by an admin via the Admin Panel → "Set PIN".

To set a member PIN hash manually (browser console):
```js
crypto.subtle.digest('SHA-256', new TextEncoder().encode('1234'))
  .then(b => Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2,'0')).join(''))
  .then(hash => console.log(hash));
// Then PATCH /state/members/<name>/pinHash with the hash via Firebase REST API
```
