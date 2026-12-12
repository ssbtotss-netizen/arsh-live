import { Btn, Card, Notice, PageHero, Section } from '@/components/ui';
import { tr, type Locale } from '@/i18n';

export const metadata = { title: 'تحميل البرنامج | Download' };

export default async function DownloadPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  const url = process.env.NEXT_PUBLIC_DOWNLOAD_URL;
  const features = [
    t('ربط حسابات البث', 'Streaming account linking'), t('مكتبة الألعاب والمودات', 'Games & mods library'), t('إعدادات الهدايا والفريقين', 'Gift & team settings'),
    t('محاكي البث واختبار الضغط', 'Live simulator & stress test'), t('إدارة التنبيهات والأوفرلاي', 'Alerts & overlays manager'), t('مراقبة الأداء CPU/GPU/RAM', 'Performance monitor CPU/GPU/RAM'),
    t('سجل الأحداث للمراجعة', 'Auditable event log'), t('متجر الإضافات', 'Add-on store'), t('تحديثات تلقائية موقّعة', 'Signed auto-updates'),
    t('حفظ الإعدادات تلقائياً', 'Auto-saved settings'), t('العمل في الخلفية', 'Runs in the background'), t('التحكم من الجوال عبر QR', 'Phone control via QR'),
  ];
  return (
    <>
      <PageHero
        eyebrow={t('برنامج Windows', 'Windows app')}
        title={<>{t('بطوط قيمنق ', 'Batoot Gaming ')}<span className="grad-text">{t('للكمبيوتر', 'for desktop')}</span></>}
        subtitle={t('البرنامج يشغّل محرك الأحداث محلياً بأقل زمن استجابة، ويقدم روابط المصادر لبرامج البث، ويدير المودات، ويبقى يعمل في الخلفية أثناء البث.', 'The app runs the event engine locally with the lowest latency, serves source links to your broadcast software, manages mods, and keeps running in the background while you stream.')}
      >
        {url ? (
          <Btn href={url} size="lg">⬇ {t('تحميل لـ Windows 10/11 (64-bit)', 'Download for Windows 10/11 (64-bit)')}</Btn>
        ) : (
          <div className="max-w-2xl">
            <Btn size="lg" disabled>⬇ {t('تحميل لـ Windows 10/11', 'Download for Windows 10/11')}</Btn>
            <Notice tone="gold" className="mt-4">
              {t('رابط التحميل العام يُفعَّل بعد نشر أول إصدار موقّع رقمياً على خادم التحديثات (المتغير NEXT_PUBLIC_DOWNLOAD_URL). حالياً يمكن بناء المثبت من المصدر بالأمر:', 'The public download link activates after the first digitally-signed release is published (NEXT_PUBLIC_DOWNLOAD_URL). For now, build the installer from source with:')}
              <code className="mt-2 block rounded-lg bg-black/50 px-3 py-2 font-tech text-neon" dir="ltr">pnpm install &amp;&amp; pnpm desktop:dist:win</code>
            </Notice>
          </div>
        )}
      </PageHero>
      <Section title={t('ماذا يحتوي البرنامج؟', 'What’s inside?')}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f} className="glass rounded-xl px-4 py-3 font-bold">
              <span className="me-2 text-neon">✓</span>
              {f}
            </div>
          ))}
        </div>
      </Section>
      <Section title={t('المتطلبات والتثبيت', 'Requirements & install')}>
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <div className="font-display text-lg font-extrabold">{t('متطلبات النظام', 'System requirements')}</div>
            <ul className="mt-3 space-y-1.5 text-sm text-muted">
              <li>• Windows 10 / 11 — 64-bit</li>
              <li>• {t('معالج رباعي النواة أو أفضل', 'Quad-core CPU or better')}</li>
              <li>• {t('ذاكرة 4GB (8GB موصى بها مع OBS)', '4GB RAM (8GB recommended with OBS)')}</li>
              <li>• {t('مساحة 500MB', '500MB disk space')}</li>
              <li>• {t('اتصال إنترنت مستقر للبث', 'Stable internet for streaming')}</li>
            </ul>
          </Card>
          <Card>
            <div className="font-display text-lg font-extrabold">{t('خطوات التثبيت', 'Install steps')}</div>
            <ol className="mt-3 list-inside list-decimal space-y-1.5 text-sm text-muted">
              <li>{t('شغّل ملف Setup.exe واختر مجلد التثبيت.', 'Run Setup.exe and choose the install folder.')}</li>
              <li>{t('سجّل الدخول بحسابك في بطوط قيمنق.', 'Sign in with your Batoot Gaming account.')}</li>
              <li>{t('اربط منصة البث من «الاتصالات».', 'Link your platform from “Connections”.')}</li>
              <li>{t('اختر لعبة وانسخ رابط المصدر إلى OBS أو TikTok LIVE Studio.', 'Pick a game and copy its source link into OBS or TikTok LIVE Studio.')}</li>
            </ol>
          </Card>
        </div>
        <Notice className="mt-6">
          {t('إذا ظهرت رسالة Windows SmartScreen فهذا يعني أن الإصدار غير موقّع بعد بشهادة توقيع رقمي (Code Signing). الإصدارات الرسمية تُوقّع عند توفر الشهادة، والتحديثات التلقائية تتحقق من بصمة SHA-512 لكل ملف قبل التثبيت.', 'If Windows SmartScreen appears, the build is not yet signed with a code-signing certificate. Official releases are signed once the certificate is available, and auto-updates verify each file’s SHA-512 before installing.')}
        </Notice>
      </Section>
    </>
  );
}
