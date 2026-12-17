export type ThemePreference = 'light' | 'dark' | 'system';
const storageKey = 'search-service-theme';

function parsePreference(value: string | null | undefined): ThemePreference {
  return value === 'light' || value === 'dark' ? value : 'system';
}

export function getThemePreference(): ThemePreference {
  return parsePreference(document.documentElement.dataset.themePreference);
}

function applyPreference(preference: ThemePreference) {
  document.documentElement.dataset.themePreference = preference;
  document.documentElement.dataset.theme = preference === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : preference;
}

export function setThemePreference(preference: ThemePreference) {
  applyPreference(preference);
  try { localStorage.setItem(storageKey, preference); } catch { /* Keep the preference for this page when storage is unavailable. */ }
  window.dispatchEvent(new Event('theme-preference-change'));
}

export function subscribeThemePreference(onChange: () => void) {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const onSystemChange = () => {
    if (getThemePreference() === 'system') applyPreference('system');
    onChange();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) {
      applyPreference(parsePreference(event.newValue));
      onChange();
    }
  };
  media.addEventListener('change', onSystemChange);
  window.addEventListener('storage', onStorage);
  window.addEventListener('theme-preference-change', onChange);
  return () => {
    media.removeEventListener('change', onSystemChange);
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('theme-preference-change', onChange);
  };
}

// Runs before the page is painted to avoid flashing the opposite theme.
export const themeInitializationScript = `(() => {
  let preference = 'system';
  try { const saved = localStorage.getItem('${storageKey}'); if (saved === 'light' || saved === 'dark') preference = saved; } catch {}
  const root = document.documentElement;
  root.dataset.themePreference = preference;
  root.dataset.theme = preference === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : preference;
})();`;
