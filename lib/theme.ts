export type AppTheme = 'light' | 'dark';

export function getStoredTheme(): AppTheme {
  return 'light';
}

export function applyGlobalTheme(_theme?: AppTheme) {
  if (typeof window === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('dark');
  root.classList.add('light');
  root.setAttribute('data-theme', 'light');
  try {
    localStorage.setItem('theme', 'light');
    localStorage.setItem('portal_theme', 'light');
  } catch {}
}

export function toggleGlobalTheme(_currentTheme?: AppTheme): AppTheme {
  applyGlobalTheme('light');
  return 'light';
}
