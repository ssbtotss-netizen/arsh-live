import { CHANGELOG } from '@batoot/shared';
import { Badge, PageHero, Section } from '@/components/ui';
import { tr, type Locale } from '@/i18n';

export const metadata = { title: 'سجل التحديثات | Changelog' };

export default async function ChangelogPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  return (
    <>
      <PageHero eyebrow={t('سجل التحديثات', 'Changelog')} title={t('ماذا بنينا؟', 'What we shipped')} subtitle={t('كل إصدار يُوثّق هنا بما أُنجز فعلياً.', 'Every release is documented here with what actually shipped.')} />
      <Section className="pt-10">
        <div className="relative space-y-8 border-s border-white/10 ps-8">
          {CHANGELOG.map((r) => (
            <div key={r.version} className="relative">
              <span className="absolute -start-[41px] top-1 h-4 w-4 rounded-full grad-bg shadow-[0_0_20px_#39FF88]" />
              <div className="flex items-center gap-3">
                <span className="font-tech text-2xl font-bold">v{r.version}</span>
                <Badge tone="muted">{r.date}</Badge>
              </div>
              <ul className="mt-4 space-y-2">
                {r.items.map((i) => (
                  <li key={i.en} className="glass rounded-xl px-4 py-3 text-sm">{tr(locale, i)}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
