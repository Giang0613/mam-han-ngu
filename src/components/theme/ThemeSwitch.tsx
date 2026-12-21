'use client';

import {Moon,Sun} from 'lucide-react';
import {useLocale} from '@/components/i18n/LocaleProvider';
import {useTheme} from './ThemeProvider';

export function ThemeSwitch() {
  const {theme,setTheme} = useTheme(), {t} = useLocale();
  const dark = theme === 'dark', Icon = dark ? Moon : Sun;

  return <button type="button" className="theme-switch" role="switch"
    aria-label={t('Chế độ tối')} aria-checked={dark}
    title={t(dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối')}
    onClick={() => setTheme(dark ? 'light' : 'dark')}>
    <Icon size={16} aria-hidden="true"/>
    <span className="theme-switch-label">{t(dark ? 'Tối' : 'Sáng')}</span>
  </button>;
}
