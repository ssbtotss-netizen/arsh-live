import { ANIMATIONS } from '@batoot/shared';
import { StoreGrid } from '@/components/store';
import { Card, PageHero, Section } from '@/components/ui';
import { tr, type Locale } from '@/i18n';

export const metadata = { title: 'متجر الأنيميشن | Animation store' };

export default async function AnimationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  return (
    <>
      <PageHero
        eyebrow={t('متجر الأنيميشن', 'Animation store')}
        title={<>{t('تنبيهات متحركة ', 'Animated alerts ')}<span className="grad-text">{t('باسم المشاهد وصورته', 'with the viewer’s name & avatar')}</span></>}
        subtitle={t('15 تصميماً أصلياً في 15 فئة: النيون، النار، البرق، الجليد، الفضاء، التتويج، الملوك، التنانين، السيارات، الانتصار، الخسارة، الدعم القوي، المتابعون، الاشتراكات، والدونيشن. مرّر على أي تنبيه لمعاينته.', '15 original designs across 15 categories: neon, fire, lightning, ice, space, coronation, royalty, dragons, cars, victory, defeat, big support, followers, subscriptions and donations. Hover any alert to preview it.')}
      />
      <Section>
        <StoreGrid products={ANIMATIONS} locale={locale} />
      </Section>
      <Section title={t('تحكم كامل', 'Full control')}>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [t('ارفع ملفاتك', 'Upload your files'), t('MP4 وWebM وGIF وPNG وملفات الصوت الخاصة بك تعمل كتنبيهات في البرنامج والاستوديو.', 'Your own MP4, WebM, GIF, PNG and audio files work as alerts in the app and studio.')],
            [t('مدة وصوت وأولوية', 'Duration, volume, priority'), t('لكل تنبيه مدة ومستوى صوت وأولوية وتكرار ومحفّز (هدية محددة، نطاق قيمة، أعلى داعم، متابعة، تكبيس…).', 'Each alert has duration, volume, priority, repeats and a trigger (specific gift, value range, top gifter, follow, taps…).')],
            [t('بدون تداخل', 'Never overlapping'), t('طابور بأولوية يشغّل تنبيهاً واحداً في كل مرة بفاصل قصير، فلا تتراكب الأصوات ولا يتشوه البث.', 'A priority queue plays one alert at a time with a short gap, so sounds never stack or distort the stream.')],
          ].map(([h, d]) => (
            <Card key={h}>
              <div className="font-display text-lg font-extrabold">{h}</div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
            </Card>
          ))}
        </div>
      </Section>
    </>
  );
}
