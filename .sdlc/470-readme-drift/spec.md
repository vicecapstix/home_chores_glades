# Spec: README drift (#470)

**Behaviour:** README.md "Features" lists the features merged 30 Nov to 10 Dec that it missed.
Docs only: no `src/` change, no stored-data change, no Firebase rules/auth/PIN/dependency/CI change.

**Added bullets** (each checked against the code):
- History This month / Last month filter (`src/history.js` periodFilter, #443)
- TV Next up strip (`src/tv.js`, #438)
- "N more points" on rewards (`src/rewards.js`, #439)
- Leaderboard This month tab (`src/ui.js`, #473)
- Last 10 times in the chore edit view (`src/chorelast.js`, #471)
- Share out (`src/shareout.js`, #475)
- Tick note (`src/ticknote.js`, #476)
- Heads-up before due time (`src/headsup.js`, #474)

Already present, so unchanged: reward weekdays (#440), ‹ › next week in This week (#472).

**UI states:** none (documentation). **RBAC:** none. **Cost guardrails:** unaffected.
