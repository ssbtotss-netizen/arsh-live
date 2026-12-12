'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { NAV, href, tr, type Locale } from '@/i18n';
import { api, type Me } from '@/lib/api';
import { Logo } from './logo';
import { Btn, cx } from './ui';

export function SiteHeader({ locale }: { locale: Locale }) {
  const path = usePathname() || `/${locale}/`;
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const other: Locale = locale === 'ar' ? 'en' : 'ar';
  const switchHref = path.replace(/^\/(ar|en)(?=\/|$)/, `/${other}`);

  useEffect(() => {
    const ctl = new AbortController();
    api<Me>('/auth/me', { signal: ctl.signal })
      .then(setMe)
      .catch(() => setMe(null));
    return () => ctl.abort();
  }, []);
  useEffect(() => setOpen(false), [path]);

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-ink/75 backdrop-blur-xl">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href={href(locale)} aria-label="Batoot Gaming" className="shrink-0">
          <Logo locale={locale} size={38} />
        </Link>
        <nav className="ms-6 hidden items-center gap-1 lg:flex">
          {NAV.map((n) => {
            const active = path.startsWith(`/${locale}${n.path}`);
            return (
              <Link key={n.path} href={href(locale, n.path)} className={cx('rounded-lg px-3 py-2 text-[15px] font-bold transition', active ? 'bg-white/5 text-neon' : 'text-muted hover:text-white')}>
                {tr(locale, n.label)}
              </Link>
            );
          })}
        </nav>
        <div className="ms-auto flex items-center gap-2">
          <Link href={switchHref} className="rounded-lg px-2.5 py-2 font-tech text-sm font-bold text-muted hover:text-white" onClick={() => localStorage.setItem('batoot.locale', other)}>
            {other === 'en' ? 'EN' : 'ع'}
          </Link>
          <Link href={href(locale, '/studio')} className="hidden rounded-lg px-3 py-2 text-sm font-bold text-violet hover:text-white sm:block">
            {tr(locale, { ar: 'الاستوديو', en: 'Studio' })}
          </Link>
          {me ? (
            <Btn href={href(locale, '/dashboard')} size="sm" variant="ghost">
              {me.displayName}
            </Btn>
          ) : (
            <Btn href={href(locale, '/login')} size="sm" variant="ghost" className="hidden sm:inline-flex">
              {tr(locale, { ar: 'دخول', en: 'Log in' })}
            </Btn>
          )}
          <Btn href={href(locale, '/download')} size="sm" className="hidden sm:inline-flex">
            {tr(locale, { ar: 'حمّل البرنامج', en: 'Download' })}
          </Btn>
          <button aria-label="menu" aria-expanded={open} className="grid h-10 w-10 place-items-center rounded-xl bg-white/5 lg:hidden" onClick={() => setOpen((v) => !v)}>
            <span className="relative block h-3.5 w-5">
              <span className={cx('absolute inset-x-0 top-0 h-0.5 rounded bg-white transition', open && 'top-1.5 rotate-45')} />
              <span className={cx('absolute inset-x-0 top-1.5 h-0.5 rounded bg-white transition', open && 'opacity-0')} />
              <span className={cx('absolute inset-x-0 top-3 h-0.5 rounded bg-white transition', open && 'top-1.5 -rotate-45')} />
            </span>
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-white/5 bg-ink/95 px-4 pb-6 pt-2 lg:hidden">
          {[...NAV, { path: '/studio', label: { ar: 'الاستوديو والمحاكي', en: 'Studio & simulator' } }, { path: '/download', label: { ar: 'تحميل البرنامج', en: 'Download' } }, { path: me ? '/dashboard' : '/login', label: me ? { ar: 'لوحة التحكم', en: 'Dashboard' } : { ar: 'تسجيل الدخول', en: 'Log in' } }].map((n) => (
            <Link key={n.path} href={href(locale, n.path)} className="block rounded-xl px-3 py-3 text-lg font-bold text-text hover:bg-white/5">
              {tr(locale, n.label)}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
