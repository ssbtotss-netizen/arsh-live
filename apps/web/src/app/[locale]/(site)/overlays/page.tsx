import { OVERLAYS } from '@batoot/shared';
import { StoreGrid } from '@/components/store';
import { Btn, Card, PageHero, Section } from '@/components/ui';
import { href, tr, type Locale } from '@/i18n';

export const metadata = { title: 'أوفرلاي البث | Overlays' };

export default async function OverlaysPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  return (
    <>
      <PageHero
        eyebrow={t('أوفرلاي البث', 'Stream overlays')}
        title={<>{t('أوفرلاي يتحدّث ', 'Overlays that update ')}<span className="grad-text">{t('لحظياً', 'in real time')}</span></>}
        subtitle={t('قائمة الهدايا وتأثيراتها، المساعدون والمخربون، أقوى الداعمين، النقاط والصحة والوقت والمراحل… كل أوفرلاي برابط مستقل، وأي تعديل يظهر في البث فوراً دون إعادة إضافة الرابط.', 'Gift commands, helpers & saboteurs, top supporters, score, health, timer and stages… each overlay has its own link, and edits appear live without re-adding it.')}
      >
        <Btn href={href(locale, '/studio#overlays')}>{t('صمّم أوفرلاي في الاستوديو', 'Design an overlay in the studio')}</Btn>
      </PageHero>
      <Section>
        <StoreGrid products={OVERLAYS} locale={locale} />
      </Section>
      <Section eyebrow={t('طريقة الإضافة', 'How to add')} title={t('ثلاث برامج بث، نفس الرابط', 'Three broadcast apps, one link')}>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ['OBS Studio', t('المصادر ← + ← مصدر متصفح (Browser) ← الصق الرابط واضبط المقاس 1920×1080.', 'Sources → + → Browser → paste the link, set 1920×1080.')],
            ['Streamlabs', t('Add Source ← Browser Source ← الصق الرابط. الخلفية شفافة تلقائياً.', 'Add Source → Browser Source → paste the link. Background is transparent.')],
            ['TikTok LIVE Studio', t('إضافة مصدر ← رابط (Link) ← الصق الرابط.', 'Add source → Link → paste the link.')],
          ].map(([h, d]) => (
            <Card key={h}>
              <div className="font-tech text-lg font-bold">{h}</div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
            </Card>
          ))}
        </div>
      </Section>
    </>
  );
}
