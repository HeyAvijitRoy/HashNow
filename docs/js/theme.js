// Light/dark mode. Loaded in <head> to avoid a flash of the wrong colors.
// Follows the system until the visitor picks the other one; picking the
// system's own setting again goes back to following it.
(() => {
  const KEY = 'hashnow-theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const systemTheme = () => (system.matches ? 'dark' : 'light');
  const root = document.documentElement;

  // Storage can be blocked by browser settings; the switch still works then,
  // but the choice is not remembered.
  let choice = null;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') choice = saved;
  } catch { /* not remembered */ }

  function apply() {
    const theme = choice || systemTheme();
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#14211e' : '#ffffff';
    const button = document.getElementById('themeButton');
    if (button) button.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
  }

  apply();
  system.addEventListener('change', apply);

  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.getElementById('themeButton').addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      choice = next === systemTheme() ? null : next;
      try {
        if (choice) localStorage.setItem(KEY, choice);
        else localStorage.removeItem(KEY);
      } catch { /* not remembered */ }
      apply();
    });
  });
})();
