# Spec: #444

## Behaviour
- Theme setting cycles Auto -> Light -> Dark -> High contrast -> Auto (`src/theme.js`), device-local in localStorage `fc_theme` ('contrast').
- `?theme=contrast` (any case) is applied instead of the stored setting and never stored (TV, like `?text=large`). Other values are ignored.
- High contrast = `data-theme="contrast"`: white page, black text, dark accent/warn/soon colours (text pairs >= 7:1, verified in a test), solid black borders, 3px focus ring, bordered tags so status is not colour-only. Status colours stay distinct (green / red / brown).
- First-paint inline script in `src/index.html` applies it before render; meta theme-color `#00401F`.

## UI states
Admin/member: the existing theme button gains a 4th step ("Theme: High contrast"). TV (?readonly=1): `?theme=contrast` in the URL; no button needed.

## Data shape
None (no /state change; localStorage only).

## Security / RBAC
No writes. URL value compared to a fixed string, never injected into HTML.

## Cost guardrails
CSS and a few lines of JS; no network, services or deps.

## Concerns
Existing test `theme-auto.test.js` asserted the 3-step cycle; updated to the 4-step cycle (spec-mandated). `[data-theme="dark"]`-only overrides do not apply in contrast; the white palette reuses the light theme's rules.
