import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { LOCALES, isLocale } from '@/i18n';

export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const ar = locale === 'ar';
  return {
    title: { default: ar ? 'بطوط قيمنق | Batoot Gaming' : 'Batoot Gaming | بطوط قيمنق', template: ar ? '%s | بطوط قيمنق' : '%s | Batoot Gaming' },
    description: ar
      ? 'منصة سعودية للبث التفاعلي: ألعاب أصلية تتحكم فيها هدايا المشاهدين، مودات، أوفرلاي، وتنبيهات متحركة لـ TikTok LIVE وYouTube وTwitch وKick.'
      : 'Saudi interactive streaming platform: original games driven by viewer gifts, mods, overlays and animated alerts for TikTok LIVE, YouTube, Twitch and Kick.',
    icons: { icon: '/favicon.svg' },
    alternates: { languages: { ar: '/ar/', en: '/en/' } },
  };
}

export const viewport: Viewport = { themeColor: '#06070B', width: 'device-width', initialScale: 1 };

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
