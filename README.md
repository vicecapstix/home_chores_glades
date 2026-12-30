# FamilyFlow

A real-time chore tracker for families — assign tasks, track progress, earn points, and stay on top of what needs doing. Live across all devices via Firebase.

## Features

- **Real-time sync** — changes appear instantly on every device
- **Family members** — colour-coded chips with points, streaks, and badges
- **Per-member login** — each member selects their name and enters their own 4-digit PIN
- **Roles** — first member is admin (can add/edit/delete); other members can tick off, claim and uncheck chores, use **My chores**, and request rewards, but cannot add, edit or delete
- **TV / readonly view** — append `?readonly=1` to the URL for a display-only TV dashboard (no writes, no login)
- **TV auto-cycle** — use `?readonly=1&cycle=1` to rotate the TV between chores, the leaderboard and rewards every 30 s
- **Installable (PWA)** — add to your home screen; an offline indicator shows when the connection drops
- **Parent check** — a chore can be set to need a parent check: a tick waits for a parent's **Looks good** (points are given then) or **Not yet** with a reason; admins see the waiting jobs in the ✅ To check list
- **Extra jobs** — a member logs an unlisted job with the points they think it deserves (1–20); a parent approves it before the points are added
- **Double-points day** — admins pick one date and a ×2 or ×3 multiplier; a banner shows while it runs
- **Fairness report** — admins see points and completions per member over the last 4 weeks
- **Rewards** — admins define a rewards catalog; members spend points on requests, admins approve or deny them
- **Reward limits** — an optional cap of N requests per week per member, shown as "n/N this week"
- **To give** — approved rewards wait in a To give list until an admin taps Given ✓
- **Reward stock** — a reward can have a limited number of copies (1-99); a pending request reserves one, a denied or undone request returns it, and it shows Sold out at zero
- **Reward days** — a reward can be limited to certain weekdays (e.g. extra screen time on Fri/Sat); on other days it shows "Fri, Sat only" and cannot be requested
- **Points still needed** — a reward a member cannot afford yet shows "N more points"
- **Reward ideas** — a member can suggest a reward (name and short note, up to 5 waiting each); a parent adds it to the catalog (pre-fills the form) or dismisses it
- **Activity history** — recent completions, bonuses, reward requests and refunds, filterable by member
- **History by month** — the History filter also has This month and Last month, next to This week and Last week
- **My chores** — filter to the chores assigned to you; reorder with the move up/down buttons
- **Chore search** — type in the search box to narrow the chore list by name; Esc clears it
- **Theme** — Auto (follows the device), Light or Dark, from the header button
- **Text size** — Normal, Large or Extra large from the header button, saved on that device only. On the TV add `?text=large` (or `xl`) to the URL
- **Chore frequencies** — daily, specific weekdays, weekly, fortnightly, monthly (optionally on a set day: the 1st to 28th, or the last day), **Every N days**, or a one-off task with a due date; optional due time
- **Time of day** — an optional Morning, After school or Evening label on a chore, shown as a tag on its card
- **Chore minutes** — an optional "about N min" estimate (1-180) on a chore, shown as a tag on its card and totalled in This week. Display only: it never changes points
- **Switch off until** — admins can switch a chore off for the season: it is never due and does not reset until the date passes, then it switches back on by itself
- **Rotate assignee** — a chore can rotate between two or more members each time it resets
- **Skip this time** — admins can skip one occurrence of a recurring chore (no points, no streak change)
- **Pause** — admins can pause the whole house until a date (holidays): nothing goes overdue and streaks survive
- **Away mode** — admins can mark one member away until a date: their chores aren't due, rotations skip them, their streak survives
- **Add from list** — pick chores from a built-in starter list
- **Difficulty levels** — easy, medium, hard (affects points earned)
- **Subtasks** — break a chore into smaller steps
- **Notes** — attach a note to any task or chore
- **Status tracking** — Available (unassigned) / Overdue / Due soon / Upcoming / Done sections; earlier finished one-offs fold into a collapsed Done list
- **Inline editing** — edit a task's name, frequency, assignee, or difficulty without deleting it
- **Points & leaderboard** — members earn points for completing chores (shown on each chore card); see all-time, weekly and last-week rankings, where ties share a rank
- **Leaderboard This month** — a This month tab ranks members by points earned since the 1st (worked out from History, so very old months may be incomplete)
- **± Points** — admins can give a bonus or a deduction with a reason (recorded in history, undoable)
- **Saving goal** — a member pins a reward to save towards; a progress bar shows on their chip and the TV
- **Family goal** — a shared weekly points target with a reward, shown as a progress bar
- **Bonus chore** — an admin picks one chore and +1 to +20 extra points for today only; it shows as a tag on the card and the TV, and ends by itself after that day
- **This week / My progress** — a Mon–Sun planner of what's due (‹ › also shows next week, projected from today), and each member's last 4 weeks of points
- **Calendar download** — the This week planner can download a member's chores as an `.ics` calendar file (built in the browser, nothing is sent anywhere)
- **Pocket money** — admins can set a points-to-cash rate; the amount owed shows on member chips and the TV, and admins can mark it paid (undoable). Display only, points never change
- **TV tomorrow** — from 18:00 the TV shows a Tomorrow panel with the chores due the next day
- **TV next up** — the TV shows a "Next up" strip with the earliest chore that still has a due time to come today
- **Chore swaps** — a member can offer one of their pending chores to a sibling, who accepts or declines; offers expire after 24 hours
- **Parent nudge** — a parent taps 🔔 on a child's overdue chore; the child's device shows "🔔 Mum: please do Bins" (OK dismisses) and, if notifications are allowed and quiet hours are off, one notification. Expires after 24 hours or when the chore is done
- **Avatars & rename** — admins can give members an emoji avatar or rename them (points and PIN are kept)
- **Birthday** — admins can set a member's birthday (month and day only, no year) in the Admin Panel; a 🎂 Happy birthday banner shows on that day. Display only
- **Chore streak** — a chore done 3 or more periods in a row shows a "🔁 N in a row" tag on its card and the TV. Worked out from History, nothing extra is stored
- **Parent cheer** — admins can tap 👏 on a completion in History; that member sees a cheer banner once on their device
- **Quiet hours** — the 🔕 header button holds chore notifications back between 21:00 and 07:00 (on by default, tap again to turn off); one summary is sent when it ends. Saved on that device only
- **Morning reminder** — the 🌅 header button (shown once notifications are allowed) sets a time on that device, e.g. 07:30. Once a day from then, if you have chores due today, one notification says "Good morning Bo - 3 chores today". Off by default; quiet hours hold it back; saved on that device only
- **Copy a chore** — admins can tap Copy in a chore's edit view to add a fresh copy with the same settings (not done, subtasks reset)
- **Last 10 times** — a chore's edit view lists its latest completions (who and when). Display only
- **Share out** — an admin taps Share out to spread today's unassigned due chores between members, starting with whoever has the fewest points this week (undoable)
- **Tick note** — after ticking their own chore a member can add a short note (up to 100 characters) within 10 minutes, e.g. "ran out of soap"; it shows in History and the To check list
- **Reward note** — a member can add an optional short note (up to 60 characters) to a reward request, shown to the admin
- **Chore icons** — admins can pick an optional emoji for a chore (fixed list); it shows on cards, the TV and the This week planner, and is kept in templates and chore files
- **Streak freezes** — a member earns 1 freeze per 7-day streak (max 2); one is spent automatically to bridge a single missed day (not during a house pause). Shown as ❄️N next to the streak
- **Badges** — First Chore (1), Getting Started (10), Tenacious (25), Fifty Strong (50), Century (100 completions); Consistent (3-day streak), On Fire (7), Dedicated (30)
- **Templates** — save the current task list as a reusable template
- **Backup, restore & print** — admins can download a JSON backup (no PINs), restore from one (PINs kept), or print a Mon–Sun chart. Admins can also download just the chore list as a file and upload it again later (new chores only; names that already exist are skipped).
- **Backup reminder** — admins see a banner after 30 days without a backup download on that device; Later hides it for 7 days
- **Data size** — admins can see how big the stored data is and a rough monthly download, to stay inside the free Spark plan
- **Stats** — completion charts by week, month, or all time; export to CSV
- **Browser notifications** — get an alert when a chore goes overdue (requires permission)
- **Due-time reminders** — the assignee gets one notification per chore per day once its due time passes
- **Heads-up** — the ⏰ header button (shown once notifications are allowed) asks for a notification 15 or 30 minutes before a chore's due time, once per chore per day. Off by default; saved on that device only
- **Bulk actions** — select multiple tasks to bulk-assign or bulk-delete
- **Daily summary** — on first visit each day, shows what's overdue or due soon
- **PIN protection** — optional 4-digit PIN per member (see [RESET.md](RESET.md) if one is forgotten)
- **Progress header** — live count of total, done, overdue, and completion %

## Setup

### 1. Firebase Realtime Database

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project
2. Enable **Realtime Database** (Asia Southeast or your preferred region)
3. Copy the database URL and update `FB_URL` on line 1 of `src/config.js`:
   ```js
   export const FB_URL = 'https://your-project-default-rtdb.region.firebasedatabase.app';
   ```
   then merge to `main`; `.github/workflows/deploy-root.yml` rebuilds the root files for you (or run `npm run build:pages`, see [Development](#development)).
4. Set the database rules (**Realtime Database → Rules**). Start with the open rules below so the app works immediately:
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

#### Optional: require sign-in (tighter rules)

Proposed tighter rules are tracked in issue #41. `firebase-rules.json` in this repo is a **draft** that only lets signed-in clients read or write `/state` and checks the shape of members, tasks, history, rewards and redemptions. Nothing applies it automatically; you paste it yourself:

1. Firebase Console → **Authentication → Sign-in method** → enable **Anonymous**. (Free on the Spark plan. Until it is on, the app shows a toast saying so.)
2. Reload the app once so every device gets a token.
3. **Realtime Database → Rules**: paste the contents of `firebase-rules.json`, test a read and a write in the **Rules Playground** (authenticated), then **Publish**.
4. To roll back, paste the open rules from step 4 above and publish again.

#### Parent sign in (#97)

The login screen and Admin Panel have a **Parent sign in** (email + password; the app never stores the password). Until `/admins` exists in the database the app keeps using each member's `role`, so this is safe to deploy first. To switch to real parent accounts, do these in the Firebase Console (free on Spark):

1. **Authentication → Sign-in method**: enable **Email/Password**.
2. **Authentication → Users**: add one account per parent and copy each UID.
3. **Realtime Database → Data**: add `admins/<uid>` = the parent's member name (e.g. `Alice`). The rules above make `/admins` readable by signed-in users and not writable by any client, so only you can edit it in the Console.
4. Re-publish the rules from `firebase-rules.json`. To roll back, delete the `admins` node and the app falls back to roles.

Limit: anyone who opens the site gets an anonymous token, so PIN hashes stay readable from inside the app. These rules block raw REST/bot access without a token and malformed writes. After 5 wrong PINs a member's PIN pad locks for 5 minutes on that device (client-side only).

### 2. GitHub Pages

1. Merge to `main`. The deployed files are the **root** `index.html`, `sw.js`, `manifest.webmanifest` and the icons (generated by `npm run build:pages`; `dist/` is git-ignored)
2. Go to **Settings → Pages** and set source to `main` / `/ (root)`
3. Your app will be live at `https://<username>.github.io/<repo>/`

### 3. Setting per-member PINs

Each member can have an optional 4-digit PIN. An admin sets or changes it in the app: **Admin Panel → Set PIN** next to the member's name. If a member has no PIN set (`pinHash` is empty), they log in by just tapping their name. Forgotten PIN? See [RESET.md](RESET.md).

## Usage

| Action | How |
|---|---|
| Add a family member | Type name in the members bar → **+ Add** (or Enter) |
| Remove a member | Click **×** on their chip (admin only) |
| Add a chore | Fill in the add bar → **+ Add chore** (admin only) |
| Edit a chore | Tap/hover the card → click **✎** (admin only) |
| Mark done | Click the checkbox on the left |
| Uncheck a task | Click the checkbox again — points are reversed automatically |
| Delete a chore | Tap/hover the card → click **×** (admin only) |
| Filter tasks | Use the pill buttons (Mine / All / Pending / Overdue / Done; Mine only when signed in) and "Now" (this part of the day's chores plus those with no time of day) and the category pills — they combine |
| Bulk actions | Click **Select** in the header, pick tasks, then assign or delete |
| Leaderboard | Click **🏆** in the header |
| Stats & export | Click **📊** in the header |
| Templates | Click **📋** in the header |
| Theme | Click the theme button in the header (Auto → Light → Dark) |
| Readonly view | Add `?readonly=1` to the URL |
| Close any modal | Tap ×, tap outside, or press the browser back button |

## Tech

- Vanilla HTML/CSS/JS (ES modules) — no UI framework
- [Vite](https://vitejs.dev/) bundles `src/` into a single self-contained `index.html`
- [Firebase Realtime Database](https://firebase.google.com/docs/database) for live sync
- Hosted on GitHub Pages (free)

## Development

```bash
npm ci               # install dependencies
npm run dev          # Vite dev server at http://localhost:5173
npm test             # unit tests (Vitest, Firebase mocked)
npm run build        # bundle to dist/index.html (git-ignored)
npm run build:pages  # build and copy the deployed files to the repo root
npm run preview      # serve the built dist/ locally
```

You do not need to commit the root files in a PR: after each merge to `main`, `.github/workflows/deploy-root.yml` runs `npm run build:pages` and commits them, and merging deploys. See `CLAUDE.md` for architecture and coding rules.

## Testing the security rules (emulator)

`npm run test:rules` runs `rules-tests/` against `firebase-rules.json` on the local Firebase Realtime Database emulator (project `demo-familyflow`, no real project or network to production). It needs Java 11+ for the emulator; the normal `npm test` does not. CI runs it as the `rules-tests` job.
