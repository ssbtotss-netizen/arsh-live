import { StatusBoard } from '@/components/status-board';
import { PageHero, Section } from '@/components/ui';
import { tr, type Locale } from '@/i18n';

export const metadata = { title: 'حالة السيرفرات | Status' };

export default async function StatusPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return (
    <>
      <PageHero eyebrow={tr(locale, { ar: 'حالة السيرفرات', en: 'Server status' })} title={tr(locale, { ar: 'حالة الخدمات الآن', en: 'Live service status' })} subtitle={tr(locale, { ar: 'فحص مباشر من متصفحك لخادم المنصة وقاعدة البيانات وخدمة الأحداث — بدون أرقام مصطنعة.', en: 'Checked live from your browser against the API, database and event service — no made-up numbers.' })} />
      <Section className="pt-10">
        <StatusBoard locale={locale} />
      </Section>
    </>
  );
}
