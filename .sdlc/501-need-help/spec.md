# Spec: #501

## Behaviour
- Member sees a 🙋 button on their own or an "Anyone" pending chore (not on the TV). Tap -> `tasks/<id>/helpAsked = { by, at }` via `patchTask`. One request per chore (button hidden once set).
- Admin: the To check modal lists help requests (member, escaped chore name, time) with an OK button -> `helpAsked: null`. The header count = parent checks + help requests. The daily "to check" notification still counts parent checks only.
- Cleared in the same write when the chore is ticked (`taskUpdate.helpAsked = null`), reset (`checkTaskResets` patch) or reassigned in the editor (`saveTask` multi-path).
- Read-time guard (`helpOpen`): a request is ignored if the chore is done or its person is another member than the asker (covers reassign by swap/share-out/claim).
- TV: small 🙋 tag on the card only; no buttons.

## Data shape
New optional field `tasks/<id>/helpAsked = { by, at }`. No existing data is changed. Documented in CLAUDE.md.

## Security / RBAC
Writes start with `if (READONLY) return`; asking requires `currentMember` to be an existing member and the chore to be theirs or Anyone; clearing needs `isAdminFn()`. All user text in HTML goes through `esc()`/`jsq()`.

## Cost guardrails
One small field per chore (bounded by chore count), no new reads, no services or deps.

## Concerns
Firebase rules are open (`state` .write true) so RBAC is client-side like the rest of the app; nothing changes in rules.
