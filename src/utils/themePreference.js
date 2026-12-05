export const THEME_STORAGE_KEY = 'nexhire_theme_preference';
export const THEME_CHANGE_EVENT = 'nexhire:theme-change';
export const DEFAULT_THEME_PREFERENCE = 'default';
export const THEME_OPTIONS = [DEFAULT_THEME_PREFERENCE, 'light', 'dark', 'system'];

export function getStoredThemePreference() {
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  return THEME_OPTIONS.includes(stored) ? stored : DEFAULT_THEME_PREFERENCE;
}

export function getEffectiveTheme(preference = getStoredThemePreference()) {
  if (preference === 'system') {
    return DEFAULT_THEME_PREFERENCE;
  }

  if (preference === 'dark') return 'dark';
  if (preference === 'light') return 'light';

  return DEFAULT_THEME_PREFERENCE;
}

export function applyThemePreference(preference = getStoredThemePreference()) {
  const effectiveTheme = getEffectiveTheme(preference);

  document.documentElement.dataset.theme = effectiveTheme;
  document.documentElement.dataset.themePreference = preference;
  document.documentElement.style.colorScheme = effectiveTheme === 'dark' ? 'dark' : 'light';

  return effectiveTheme;
}

export function saveThemePreference(preference) {
  const nextPreference = THEME_OPTIONS.includes(preference) ? preference : DEFAULT_THEME_PREFERENCE;
  localStorage.setItem(THEME_STORAGE_KEY, nextPreference);
  applyThemePreference(nextPreference);
  window.dispatchEvent(
    new CustomEvent(THEME_CHANGE_EVENT, {
      detail: { preference: nextPreference },
    }),
  );

  return nextPreference;
}
