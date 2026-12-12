import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import type { Locale } from '@/i18n';

export default async function SiteLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  return (
    <>
      <SiteHeader locale={locale} />
      <main className="min-h-[60vh]">{children}</main>
      <SiteFooter locale={locale} />
    </>
  );
}
