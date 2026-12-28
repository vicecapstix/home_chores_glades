import { state } from './state.js';
import { dueStatus, currentSlot } from './utils.js';
import { checkTaskResets } from './tasks.js';
import { checkPauseExpiry } from './pause.js';
import { checkOffExpiry } from './seasonal.js';
import { checkAwayExpiry } from './away.js';
import { runDueTimeCheck, runHeadsUpCheck, runMorningCheck, runEveningCheck } from './notifications.js';
import { runNudgeNotify } from './nudges.js';
import { updateTvNight, renderTvTomorrow, renderTvNext } from './tv.js';

// Local rollover: screens left open keep recomputing resets and due status
// without waiting for a Firebase snapshot (#88). No reads, no listeners.

function signature() {
  return currentSlot() + '|' + Object.values(state.tasks || {}) // slot change re-renders the "Now" filter (#298)
    .map(t => t.id + ':' + (t.done ? 1 : 0) + ':' + dueStatus(t))
    .join('|');
}

// Re-render only when a task's done flag or due status differs from the last
// tick, so inline edits (#34) are not wiped by a needless full render.
export function startRollover(render, intervalMs = 60000) {
  let last = signature();
  const tick = () => {
    checkPauseExpiry(); // end an expired house pause / away period, as a snapshot would (#249)
    checkAwayExpiry();
    checkOffExpiry(); // switch seasonal chores back on (#300)
    checkTaskResets(); // writes via patchRoot unless READONLY
    runDueTimeCheck(); // local due-time reminder (#150); no-op on the TV
    runHeadsUpCheck(); // optional local heads-up before a due time (#474); off by default
    runNudgeNotify(); // a nudge held back by quiet hours goes out when they end (#436)
    runMorningCheck(); // once-a-day 'N chores today' on this device (#437)
    runEveningCheck(); // once-a-day 'N chores still to do today' on this device (#497)
    renderTvTomorrow(); // TV 'Tomorrow' panel appears at 18:00 (#355); no-op off the TV
    renderTvNext(); // TV 'Next up' countdown (#438); no-op off the TV
    updateTvNight(); // TV night mode boundaries (#315); a no-op class toggle off the TV
    const sig = signature();
    if (sig !== last) { last = sig; render(); }
  };
  const onVisible = () => { if (document.visibilityState === 'visible') tick(); };
  const id = setInterval(tick, intervalMs);
  document.addEventListener('visibilitychange', onVisible);
  return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVisible); };
}
