export type Theme = 'light' | 'dark';
export const THEME_COOKIE = 'mam_theme';

export function readTheme(value: string | undefined): Theme {
  return value === 'dark' ? 'dark' : 'light';
}
