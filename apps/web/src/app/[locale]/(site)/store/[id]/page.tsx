import { notFound } from 'next/navigation';
import { ALL_PRODUCTS, DEFAULT_PLANS, findProduct } from '@batoot/shared';
import { ProductActions } from '@/components/product-actions';
import { ProductPreview } from '@/components/store';
import { ACCESS_LABEL, STATUS_LABEL, COMPAT_LABEL } from '@/lib/labels';
import { Badge, Card, Section } from '@/components/ui';
import { tr, type Locale } from '@/i18n';

export const dynamicParams = false;
export function generateStaticParams() {
  return ALL_PRODUCTS.map((p) => ({ id: p.id }));
}

export default async function ProductPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: l, id } = await params;
  const locale = l as Locale;
  const p = findProduct(id);
  if (!p) notFound();
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  const plan = DEFAULT_PLANS.find((x) => x.id === p.minPlan);
  const kindLabel = { game: t('لعبة', 'Game'), mod: t('مود', 'Mod'), animation: t('تنبيه متحرك', 'Animated alert'), video: t('مشهد فيديو', 'Video scene'), overlay: t('أوفرلاي', 'Overlay'), preset: t('إعدادات جاهزة', 'Preset'), sound: t('أصوات', 'Sounds') }[p.kind];
  return (
    <Section className="pt-10">
      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="neon-frame overflow-hidden rounded-3xl p-2 glass">
            <ProductPreview p={p} locale={locale} big />
          </div>
          <Card className="mt-6">
            <h2 className="font-display text-xl font-extrabold">{t('سجل التحديثات', 'Changelog')}</h2>
            <ul className="mt-3 space-y-3">
              {p.changelog.map((c) => (
                <li key={c.version} className="flex gap-4">
                  <span className="font-tech text-sm font-bold text-neon">v{c.version}</span>
                  <span className="font-tech text-sm text-muted">{c.date}</span>
                  <span className="text-sm">{tr(locale, c.notes)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="muted">{kindLabel}</Badge>
            <Badge tone={p.access === 'free' ? 'neon' : p.access === 'subscription' ? 'violet' : 'gold'}>{tr(locale, ACCESS_LABEL[p.access])}</Badge>
            <Badge tone={p.status === 'available' ? 'cyan' : 'gold'}>{tr(locale, STATUS_LABEL[p.status])}</Badge>
          </div>
          <h1 className="mt-4 text-4xl font-black">{tr(locale, p.name)}</h1>
          <p className="mt-4 text-lg leading-relaxed text-muted">{tr(locale, p.summary)}</p>
          <ProductActions p={p} locale={locale} />
          <Card className="mt-6 space-y-4 text-sm">
            <Row k={t('الإصدار', 'Version')} v={<span className="font-tech">v{p.version}</span>} />
            <Row k={t('الوصول', 'Access')} v={p.access === 'free' ? t('مجاني للجميع', 'Free for everyone') : `${t('باقة', 'Plan')} ${plan ? plan.name[locale] : ''} ${t('أو أعلى', 'or higher')}`} />
            <Row k={t('التوافق', 'Compatibility')} v={<div className="flex flex-wrap justify-end gap-1">{p.compatibility.map((c) => <Badge key={c} tone="muted">{COMPAT_LABEL[c] ? t(COMPAT_LABEL[c].ar, COMPAT_LABEL[c].en) : c}</Badge>)}</div>} />
            <div>
              <div className="font-bold text-text">{t('متطلبات التشغيل', 'Requirements')}</div>
              <p className="mt-1 leading-relaxed text-muted">{tr(locale, p.requirements)}</p>
            </div>
          </Card>
        </div>
      </div>
    </Section>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="font-bold text-text">{k}</span>
      <span className="text-end text-muted">{v}</span>
    </div>
  );
}
