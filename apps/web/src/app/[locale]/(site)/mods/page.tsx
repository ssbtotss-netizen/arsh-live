import { MODS, ROADMAP_MODS } from '@batoot/shared';
import { StoreGrid } from '@/components/store';
import { Badge, Card, Notice, PageHero, Section } from '@/components/ui';
import { tr, type Locale } from '@/i18n';

export const metadata = { title: 'المودات | Mods' };

export default async function ModsPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  return (
    <>
      <PageHero
        eyebrow={t('المودات', 'Mods')}
        title={<>{t('هدايا البث داخل ', 'Stream gifts inside ')}<span className="grad-text">{t('ألعابك المفضلة', 'your favorite games')}</span></>}
        subtitle={t('برنامج بطوط قيمنق يكتشف الألعاب المثبتة، يتحقق من الإصدار والتوافق، ويثبّت المود بضغطة مع نسخة احتياطية واستعادة وإصلاح وكشف التعارضات.', 'The Batoot Gaming app detects installed games, checks version compatibility, and installs mods in one click with backup, restore, repair and conflict detection.')}
      />
      <Section>
        <StoreGrid products={MODS} locale={locale} />
      </Section>
      <Section eyebrow={t('مدير المودات', 'Mod manager')} title={t('آمن قبل أي شيء', 'Safety first')}>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [t('نسخ احتياطي تلقائي', 'Automatic backup'), t('قبل أي تعديل تُحفظ نسخة من كل ملف سيُستبدل، والإزالة تعيد الملفات الأصلية كما كانت.', 'Every file that will be replaced is backed up first; uninstall restores the originals exactly.')],
            [t('كشف التعارضات', 'Conflict detection'), t('يمنع تثبيت مودين يكتبان نفس الملف، ويقرأ قائمة التعارضات المعلنة في ملف الإضافة.', 'Blocks two mods writing the same file and honors declared conflicts in the manifest.')],
            [t('إصلاح بضغطة', 'One-click repair'), t('يتحقق من بصمة كل ملف مثبت (SHA-256) ويعيد ما تلف أو حُذف.', 'Verifies each installed file (SHA-256) and restores anything missing or corrupted.')],
          ].map(([h, d]) => (
            <Card key={h}>
              <div className="font-display text-lg font-extrabold">{h}</div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
            </Card>
          ))}
        </div>
        <Notice tone="gold" className="mt-6">
          {t('لا نستخدم المودات في أطوار اللعب الجماعي التي تمنعها (مثل GTA Online)، ولا نتجاوز أي نظام لمكافحة الغش. التكاملات تعمل فقط عبر واجهات تعديل مسموحة.', 'Mods are never used in multiplayer modes that forbid them (e.g. GTA Online), and no anti-cheat is ever bypassed. Integrations only use allowed modding interfaces.')}
        </Notice>
      </Section>
      <Section eyebrow={t('خارطة الطريق', 'Roadmap')} title={t('تكاملات قادمة', 'Upcoming integrations')}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ROADMAP_MODS.map((m) => (
            <Card key={m.name.en}>
              <div className="flex items-center justify-between">
                <div className="font-display font-extrabold">{tr(locale, m.name)}</div>
                <Badge tone="muted">{t('مخطط', 'Planned')}</Badge>
              </div>
              <p className="mt-2 text-sm text-muted">{tr(locale, m.note)}</p>
            </Card>
          ))}
        </div>
      </Section>
    </>
  );
}
