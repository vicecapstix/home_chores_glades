# Intent: #444 High-contrast theme option for tablets and the TV

Source: GitHub issue #444 (type:feature, priority:low).

**Problem**
Some screens (older TVs, tablets in sunlight) wash out the soft colours; there's no high-contrast option.

**Outcome / acceptance criteria**
- [ ] Theme setting cycles Auto → Light → Dark → High contrast (device-local, `fc_theme`)
- [ ] High contrast: near-black/white backgrounds, ≥7:1 text contrast, visible focus rings, status colours still distinguishable
- [ ] `?theme=contrast` URL param works on the TV like `?text=large`
