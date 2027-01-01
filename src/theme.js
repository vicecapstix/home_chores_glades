// Theme setting: Auto (follow the device) -> Light -> Dark -> High contrast. Stored per device in
// localStorage 'fc_theme' ('light' | 'dark' | 'contrast' | 'auto'; a missing/unknown value means Auto,
// so older saved 'light'/'dark' choices keep working). The TV can use ?theme=contrast (applied, not stored) (#444).

const KEY = 'fc_theme';
const ORDER = ['auto', 'light', 'dark', 'contrast'];
const ICON = { auto: '🌓', light: '☀️', dark: '🌙', contrast: '◐' };
const LABEL = { auto: 'Auto', light: 'Light', dark: 'Dark', contrast: 'High contrast' };
const META = { light: '#2D6A4F', dark: '#1A1A18', contrast: '#00401F' };

export function getThemeSetting() {
  let v = null;
  try { v = localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
  return v === 'light' || v === 'dark' || v === 'contrast' ? v : 'auto';
}

// ?theme=contrast on the URL (the TV has no tap): used instead of the stored setting, never stored.
export function urlTheme(search = location.search) {
  return String(new URLSearchParams(search).get('theme') || '').toLowerCase() === 'contrast' ? 'contrast' : null;
}

const effectiveSetting = () => urlTheme() || getThemeSetting();

function systemDark() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveTheme(setting, prefersDark) {
  if (setting === 'contrast') return 'contrast';
  return setting === 'dark' || (setting !== 'light' && prefersDark) ? 'dark' : 'light';
}

export function nextThemeSetting(setting) {
  return ORDER[(ORDER.indexOf(setting) + 1) % ORDER.length];
}

export function applyTheme() {
  const setting = effectiveSetting();
  const theme = resolveTheme(setting, systemDark());
  const html = document.documentElement;
  if (theme === 'dark' || theme === 'contrast') html.setAttribute('data-theme', theme);
  else html.removeAttribute('data-theme');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', META[theme]);
  const btn = document.getElementById('theme-btn');
  if (btn) {
    btn.textContent = ICON[setting];
    const text = 'Theme: ' + LABEL[setting] + '. Tap for ' + LABEL[nextThemeSetting(setting)];
    btn.title = text;
    btn.setAttribute('aria-label', text);
  }
  return theme;
}

export function cycleTheme() {
  const next = nextThemeSetting(effectiveSetting());
  try { localStorage.setItem(KEY, next); } catch (e) { /* storage blocked */ }
  return { setting: next, theme: applyTheme() };
}

// Apply now and re-apply when the device switches (only matters in Auto).
export function initTheme() {
  applyTheme();
  if (typeof window.matchMedia !== 'function') return;
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const onChange = () => { if (effectiveSetting() === 'auto') applyTheme(); };
  if (mq.addEventListener) mq.addEventListener('change', onChange);
  else if (mq.addListener) mq.addListener(onChange);
}
