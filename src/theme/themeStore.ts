import type { ThemeMode } from '@/data/types';

export const THEME_STORAGE_KEY = 'dioks_theme_mode';

const THEME_META_COLOR: Record<ThemeMode, string> = {
  light: '#F8F7F2',
  dark: '#0E212B',
};

export function resolveThemeMode(value: unknown): ThemeMode {
  return value === 'dark' ? 'dark' : 'light';
}

export function getStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    return resolveThemeMode(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'light';
  }
}

export function applyDocumentTheme(mode: ThemeMode, persistLocal = true): void {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.classList.toggle('dark', mode === 'dark');
    root.dataset.theme = mode;

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_META_COLOR[mode]);
    }
  }

  if (persistLocal && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Ignore storage quota / private mode failures
    }
  }
}
