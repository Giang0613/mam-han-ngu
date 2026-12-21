'use client';

import {Localize,useLocale} from '@/components/i18n/LocaleProvider';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Sprout, GraduationCap, BookOpen, BookA, BookMarked, Brain, Layers, Mic, Headphones, MessagesSquare, BarChart3, Settings, Menu, X, Flame, LogIn, UserCheck, Check } from 'lucide-react';
import { useStudyStore } from '@/store/useStudyStore';
import { derive } from '@/lib/study-engine';
import { BrandMark } from './Brand';
import {LanguageSwitch} from '@/components/i18n/LanguageSwitch';
import {ThemeSwitch} from '@/components/theme/ThemeSwitch';
import {ChillControl} from '@/components/chill/ChillControl';
import {streakText} from '@/lib/i18n/counts';

const navGroups = [
  {
    label: 'Hành trình chính',
    items: [
      { name: 'Học hôm nay', href: '/', icon: Sprout, tone: 'mint' },
      { name: 'Lộ trình HSK 3.0', href: '/hsk', icon: GraduationCap, tone: 'mint' },
    ],
  },
  {
    label: 'Luyện & Ôn tập',
    items: [
      { name: 'Ôn tập', href: '/learn', icon: Brain, tone: 'mint' },
      { name: 'Flashcards', href: '/flashcards', icon: Layers, tone: 'mint' },
      { name: 'Luyện kỹ năng', href: '/practice', icon: Mic, tone: 'mint' },
      { name: 'Shadowing', href: '/shadowing', icon: Headphones, tone: 'mint' },
      { name: 'Hội thoại', href: '/conversation', icon: MessagesSquare, tone: 'mint' },
    ],
  },
  {
    label: 'Tra cứu & Tiến độ',
    items: [
      { name: 'Từ điển', href: '/dictionary', icon: BookA, tone: 'mint' },
      { name: 'Kho ngữ pháp', href: '/grammar', icon: BookOpen, tone: 'mint' },
      { name: 'Đọc khám phá', href: '/reading', icon: BookMarked, tone: 'mint' },
      { name: 'Tiến độ của tôi', href: '/progress', icon: BarChart3, tone: 'mint' },
    ],
  },
];

const allNavigation = navGroups.flatMap((g) => g.items);

export function AppSidebar() {
  const {locale}=useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const { data, ready, loading, error, notice, load, announce } = useStudyStore();
  const stats = derive(data);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => announce(''), 5500);
    return () => clearTimeout(timer);
  }, [notice, announce]);
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = requestAnimationFrame(() => {
      const firstLink = sidebarRef.current?.querySelector<HTMLElement>('a[href], button:not([disabled])');
      firstLink?.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        menu.current?.focus();
        return;
      }
      if (event.key !== 'Tab' || !sidebarRef.current) return;
      const focusables = [
        ...(menu.current ? [menu.current] : []),
        ...Array.from(sidebarRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')),
      ].filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
  const isActive = (href: string) => href === '/'
    ? pathname === '/' || pathname.startsWith('/lesson/') || pathname.startsWith('/curriculum/') || pathname === '/placement'
    : pathname.startsWith(href);
  const breadcrumbLabel =
    allNavigation.find((n) => isActive(n.href))?.name ||
    (pathname.startsWith('/login')
      ? 'Tài khoản học tập'
      : pathname.startsWith('/settings')
        ? 'Cài đặt hồ sơ'
        : 'Hành trình học tiếng Trung');

  return <Localize>{<>
    <div className="mobile-bar">
      <Link href="/" className="brand"><span className="brand-mark"><BrandMark /></span><span>Mầm <span className="brand-light">Hán Ngữ</span></span></Link>
      <div className="row"><ChillControl compact/><ThemeSwitch/><LanguageSwitch/><button ref={menu} aria-label={open ? 'Đóng menu' : 'Mở menu'} aria-controls="study-navigation" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button></div>
    </div>
    {open && <div className="nav-shade" aria-hidden="true" onClick={() => { setOpen(false); menu.current?.focus(); }} />}
    <aside ref={sidebarRef} className={`app-sidebar ${open ? 'is-open' : ''}`}>
      <Link className="brand" href="/" onClick={() => setOpen(false)}><span className="brand-mark"><BrandMark /></span><span>Mầm <span className="brand-light">Hán Ngữ</span><small>MỖI NGÀY, MỘT MẦM MỚI</small></span></Link>
      <nav id="study-navigation" aria-label="Không gian học tập">
        {navGroups.map((group) => (
          <div className="nav-group" key={group.label}>
            <span className="nav-group-label">{group.label}</span>
            {group.items.map((item) => (
              <Link onClick={() => setOpen(false)} href={item.href} key={item.href} data-tone={item.tone} aria-current={isActive(item.href) ? 'page' : undefined} className={`nav-item ${isActive(item.href) ? 'active' : ''}`}>
                <item.icon size={20} />
                <span>{item.name}</span>
                {item.href === '/learn' && stats.due.length > 0 && <span className="nav-count">{stats.due.length}</span>}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-footer">
        {ready && !data.account && (
          <Link href="/login" onClick={() => setOpen(false)} className="sidebar-auth-cta">
            <LogIn size={16} aria-hidden="true" />
            <span>Đăng nhập · Giữ tiến độ</span>
          </Link>
        )}
        <Link href="/settings" onClick={() => setOpen(false)} className="profile-link">
          <span className="avatar">{data.profile.name.slice(0, 1).toUpperCase()}</span>
          <span>
            <strong translate="no">{locale==="en"&&data.profile.name==="Học viên"?"Learner":data.profile.name}</strong>
            {data.account
              ? <small translate="no">{data.account.email}</small>
              : <small>{ready ? `${stats.xp} XP · Hồ sơ khách` : 'Đang kết nối hồ sơ…'}</small>}
          </span>
          <Settings size={18} />
        </Link>
      </div>
    </aside>
    <div className="topbar">
      <div className="topbar-breadcrumb"><span className="topbar-dot"/><span>{breadcrumbLabel}</span></div>
      <div className="topbar-right">
        <ChillControl/>
        <ThemeSwitch/>
        <LanguageSwitch/>
        <span className="streak"><Flame size={18} />{streakText(stats.streak||0,locale)}</span>
        <Link href={data.account ? '/settings' : '/login'} className={`topbar-auth ${data.account ? 'is-signed-in' : ''}`}>
          {data.account
            ? <><UserCheck size={15} aria-hidden="true"/><span translate="no">{data.account.email}</span></>
            : <><LogIn size={15} aria-hidden="true"/><span>Đăng nhập</span></>}
        </Link>
      </div>
    </div>
    {error && <div className="global-alert" role="alert">{error}<button disabled={loading} onClick={() => void load()}>Thử kết nối lại</button></div>}
    {notice && <div className="toast" role="status"><Check size={18} />{notice}<button aria-label="Đóng thông báo" onClick={() => announce('')}><X size={16} /></button></div>}
  </>}</Localize>;
}
