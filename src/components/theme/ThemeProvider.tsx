'use client';

import {createContext,useContext,useMemo,useState,type ReactNode} from 'react';
import {THEME_COOKIE,type Theme} from '@/lib/theme';

const ThemeContext = createContext<{theme:Theme;setTheme:(theme:Theme)=>void} | null>(null);

export function ThemeProvider({initialTheme,children}:{initialTheme:Theme;children:ReactNode}) {
  const [theme,change] = useState(initialTheme);
  const value = useMemo(() => ({theme,setTheme:(next:Theme) => {
    document.documentElement.dataset.theme = next;
    document.cookie = `${THEME_COOKIE}=${next}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
    change(next);
  }}), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme requires ThemeProvider');
  return context;
}
