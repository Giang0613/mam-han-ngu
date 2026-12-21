import type { Metadata } from "next";
import localFont from 'next/font/local';
import "./globals.css";
import './study-theme.css';
import './garden-theme.css';
import './color-theme.css';
import './sprout-course.css';
import './passage-cloze.css';
import './chill-motion.css';
import {cookies} from 'next/headers';
import { AppSidebar } from "@/components/layout/AppSidebar";
import {LocaleProvider} from '@/components/i18n/LocaleProvider';
import {getLocale} from '@/lib/i18n/server';
import {translate} from '@/lib/i18n/translate';
import {ThemeProvider} from '@/components/theme/ThemeProvider';
import {readTheme,THEME_COOKIE} from '@/lib/theme';
import {ChillAtmosphere} from '@/components/chill/ChillAtmosphere';
import {PageTransition} from '@/components/chill/PageTransition';

const manrope = localFont({ src: '../../public/fonts/Manrope-Variable.ttf', variable: '--font-manrope', weight: '200 800', display: 'swap' });
const newsreader = localFont({
  src: [
    { path: '../../public/fonts/Newsreader-Variable.ttf', style: 'normal', weight: '300 700' },
    { path: '../../public/fonts/Newsreader-Italic-Variable.ttf', style: 'italic', weight: '300 700' },
  ],
  variable: '--font-serif',
  display: 'swap',
});

export async function generateMetadata():Promise<Metadata>{
 const locale=await getLocale();
 return {title:translate('Mầm Hán Ngữ · Tiếng Trung mỗi ngày',locale),description:translate('Học tiếng Trung bằng tiếng Việt: bài học, ngữ pháp, nghe nói, tập viết và ôn tập cá nhân.',locale),icons:{icon:'/icon.svg'}};
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale=await getLocale();
  const theme=readTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html lang={locale} data-theme={theme} className={`${manrope.variable} ${newsreader.variable}`}>
      <body>
        <ThemeProvider initialTheme={theme}>
        <LocaleProvider initialLocale={locale}>
        <a href="#main-content" className="skip-link">{translate('Đến nội dung học',locale)}</a>
        <ChillAtmosphere />
        <div className="app-shell">
          <AppSidebar />
          <div className="app-content" id="main-content" tabIndex={-1}>
            <PageTransition>{children}</PageTransition>
          </div>
        </div>
        </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
