import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getThemeSetting, resolveTheme, nextThemeSetting, applyTheme, cycleTheme, urlTheme } from '../src/theme.js';

// High-contrast theme (#444): fourth step of the theme cycle, ?theme=contrast for the TV, WCAG >= 7:1 text pairs.
const read = f => readFileSync(resolve(__dirname, '../src', f), 'utf8');
const css = read('style.css');
const lum = hex => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const tokens = block => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
const light = tokens(css.match(/:root\s*\{([^}]*)\}/)[1]);
const hc = { ...light, ...tokens(css.match(/\[data-theme="contrast"\]\s*\{([^}]*)\}/)[1]) };

const attr = () => document.documentElement.getAttribute('data-theme');
const setSearch = q => window.history.replaceState({}, '', '/' + q);

beforeEach(() => {
  localStorage.clear(); setSearch('');
  document.documentElement.removeAttribute('data-theme');
  document.head.innerHTML = '<meta name="theme-color" content="#2D6A4F">';
  document.body.innerHTML = '<button id="theme-btn"></button>';
  window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: () => {} }));
});

describe('theme setting cycle (#444)', () => {
  it('cycles Auto -> Light -> Dark -> High contrast -> Auto and stores fc_theme', () => {
    expect(['auto', 'light', 'dark', 'contrast'].map(nextThemeSetting)).toEqual(['light', 'dark', 'contrast', 'auto']);
    cycleTheme(); cycleTheme();
    expect(cycleTheme().setting).toBe('contrast');
    expect(localStorage.getItem('fc_theme')).toBe('contrast');
    expect(attr()).toBe('contrast');
    expect(document.querySelector('meta[name="theme-color"]').getAttribute('content')).toBe('#00401F');
    expect(document.getElementById('theme-btn').getAttribute('aria-label')).toBe('Theme: High contrast. Tap for Auto');
    expect(cycleTheme().setting).toBe('auto');
    expect(attr()).toBeNull();
  });
  it('contrast ignores the device preference; stored value is read back', () => {
    expect(resolveTheme('contrast', true)).toBe('contrast');
    localStorage.setItem('fc_theme', 'contrast');
    expect(getThemeSetting()).toBe('contrast');
  });
});

describe('?theme=contrast (#444)', () => {
  it('is read from the URL, case-insensitively; other values are ignored', () => {
    expect(urlTheme('?theme=contrast')).toBe('contrast');
    expect(urlTheme('?theme=CONTRAST&readonly=1')).toBe('contrast');
    expect(urlTheme('?theme=dark')).toBeNull();
    expect(urlTheme('')).toBeNull();
  });
  it('applies on the TV without storing anything, even over a stored Dark', () => {
    localStorage.setItem('fc_theme', 'dark');
    setSearch('?readonly=1&theme=contrast');
    applyTheme();
    expect(attr()).toBe('contrast');
    expect(localStorage.getItem('fc_theme')).toBe('dark');
  });
  it('the inline first-paint script applies it, from the URL or the stored setting', () => {
    const html = read('index.html');
    const run = () => new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1])();
    setSearch('?theme=contrast'); run();
    expect(attr()).toBe('contrast');
    document.documentElement.removeAttribute('data-theme'); setSearch('');
    localStorage.setItem('fc_theme', 'contrast'); run();
    expect(attr()).toBe('contrast');
    expect(document.querySelector('meta[name="theme-color"]').getAttribute('content')).toBe('#00401F');
  });
});

describe('high-contrast colours (#444)', () => {
  it('body, muted and every status text colour reach 7:1 on its background', () => {
    [['text', 'bg'], ['text', 'surface'], ['muted', 'bg'], ['muted', 'surface'], ['accent', 'bg'], ['accent-fg', 'accent-light'],
      ['warn', 'bg'], ['warn', 'warn-light'], ['soon', 'bg'], ['soon', 'soon-light'], ['accent', 'accent-light']]
      .forEach(([f, b]) => expect(ratio(hc[f], hc[b]), f + ' on ' + b).toBeGreaterThanOrEqual(7));
  });
  it('white on the accent (buttons) is 7:1 and the status colours stay distinct', () => {
    expect(ratio('#FFFFFF', hc.accent)).toBeGreaterThanOrEqual(7);
    expect(new Set([hc.accent, hc.warn, hc.soon]).size).toBe(3);
  });
  it('has a visible, thick focus ring', () => {
    expect(css).toMatch(/\[data-theme="contrast"\] :focus-visible\s*\{[^}]*outline:\s*3px solid #000 !important/);
  });
  it('keeps the progress track light and text/icons at full opacity (7:1)', () => {
    for (const track of ['progress-bar', 'prog-bar', 'goal-track']) {
      expect(css).toMatch(new RegExp('\\[data-theme="contrast"\\] \\.' + track + '[^{]*\\{[^}]*background:\\s*#CCCCCC'));
    }
    expect(ratio(hc.warn, '#CCCCCC')).toBeGreaterThanOrEqual(3); // bar fill vs track: graphics need 3:1
    expect(ratio(hc.accent, '#CCCCCC')).toBeGreaterThanOrEqual(7);
    expect(css).toMatch(/\[data-theme="contrast"\] \.task-card\.done[^{]*\{[^}]*opacity:\s*1 !important/);
    expect(css).toMatch(/\[data-theme="contrast"\] \.swap-btn[^{]*\{[^}]*opacity:\s*1 !important/);
  });
  it('resets the remaining faded text and rings the weekday chip (#444 review)', () => {
    expect(css).toMatch(/\[data-theme="contrast"\] \.chip-pts[^{]*\{[^}]*opacity:\s*1 !important/);
    expect(css).toMatch(/\[data-theme="contrast"\] \.reward-limit[^{]*\{[^}]*opacity:\s*1 !important/);
    expect(css).toMatch(/\[data-theme="contrast"\] \.rot-label[^{]*\{[^}]*opacity:\s*1 !important/);
    expect(css).toMatch(/\[data-theme="contrast"\] \.reward-status\.approved\s*\{[^}]*color:\s*var\(--accent\)/);
    expect(css).toMatch(/\[data-theme="contrast"\] \.day-chip input:focus-visible \+ span\s*\{[^}]*outline:\s*3px solid #000 !important/);
    expect(readFileSync('src/render.js', 'utf8')).not.toMatch(/style="opacity:0\.55/);
  });
});
