# Spec: evening reminder (#497)
- Behaviour: device-local time in localStorage `ff_evening` (off by default), set from a 🌇 header button next to 🌅 via a prompt (HH:MM, empty = off). `runEveningCheck` (src/notifications.js, called from the rollover tick) shows one local notification "Bo - 2 chores still to do today" once per local day, from the set time up to 180 minutes later (`EVENING_WINDOW`), using `remainingToday` (same count as the morning reminder and app badge). Nothing sent when the count is 0.
- Held by quiet hours (`inQuietHours`, not marked sent), not sent in READONLY/TV, without notification permission or without a current member.
- UI states: admin and member see the button only when notification permission is granted; readonly TV: button hidden, no notification.
- Data: none in /state. localStorage only (`ff_evening`, `ff_evening_sent`). No Firebase reads or writes.
- Security/RBAC: no write path; text uses the member's own name in a local Notification body (not HTML).
- Cost guardrails: no network, services, keys or dependencies.
- Concerns: quiet hours default 21:00-07:00, so an evening time at or after 21:00 never fires unless the user changes quiet hours.
