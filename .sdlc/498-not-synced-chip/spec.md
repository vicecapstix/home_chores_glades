# Spec: #498 header chip "N not synced" + Retry all
Behaviour: header button `#btn-sync` shows "⏳ N" and aria-label "N changes not synced. Tap to retry" while pendingCount() > 0, hidden at 0. Tap calls retryAll(): retrySync for every failed entry (new failedIds() in pending.js), one toast with the result; if nothing has failed yet (writes still in flight) the toast says so.
UI: admin and member same; hidden in READONLY/TV (updateSyncChip returns early, button starts `.hidden`).
Data: none; in-memory only, no new Firebase paths or reads. RBAC: it only replays writes this device already attempted via the existing retry closures. Cost: none. No concerns.
