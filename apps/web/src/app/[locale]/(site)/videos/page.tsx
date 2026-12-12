import { VIDEOS } from '@batoot/shared';
import { StoreGrid } from '@/components/store';
import { Notice, PageHero, Section } from '@/components/ui';
import { tr, type Locale } from '@/i18n';

export const metadata = { title: 'متجر الفيديوهات | Video store' };

export default async function VideosPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  return (
    <>
      <PageHero
        eyebrow={t('متجر الفيديوهات', 'Video store')}
        title={<>{t('مشاهد سينمائية ', 'Cinematic scenes ')}<span className="grad-text">{t('لأكبر الداعمين', 'for your biggest supporters')}</span></>}
        subtitle={t('مشاهد متحركة أطول من التنبيهات العادية مع صوت كامل، تعرض اسم الداعم وصورته أثناء التشغيل.', 'Animated scenes longer than regular alerts, with full audio, showing the supporter’s name and avatar while playing.')}
      />
      <Section>
        <StoreGrid products={VIDEOS} locale={locale} />
        <Notice className="mt-8">{t('المشاهد تُرسم مباشرة في المتصفح (وليست ملفات فيديو مسجلة) لذلك تبقى حادة بأي دقة وبخلفية شفافة. مشاهد إضافية تُضاف تدريجياً.', 'Scenes are rendered live in the browser (not recorded files), so they stay sharp at any resolution with a transparent background. More scenes are added over time.')}</Notice>
      </Section>
    </>
  );
}
