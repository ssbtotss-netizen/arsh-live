import { Badge, Btn, Card, PageHero, Section } from '@/components/ui';
import { href, tr, type Locale } from '@/i18n';

export const metadata = { title: 'منصة المطورين | Developers' };

const MANIFEST = `{
  "$schema": "https://batoot.gg/schemas/batoot-gaming.schema.json",
  "id": "com.example.storm-pack",
  "name": { "ar": "حزمة العاصفة", "en": "Storm Pack" },
  "version": "1.0.0",
  "developer": { "name": "Example Studio", "email": "dev@example.com" },
  "kind": "effects",
  "game": "neon-rush",
  "engine": ">=0.1.0 <1.0.0",
  "entry": "dist/index.js",
  "permissions": ["overlay", "audio"],
  "events": ["gift", "like", "follow", "comment"],
  "effects": [
    { "id": "lightning", "name": { "ar": "صاعقة", "en": "Lightning" },
      "team": "saboteurs", "defaultDurationMs": 3000 }
  ],
  "requirements": { "os": ["windows"], "minRamMb": 4096 }
}`;

const CODE = `import { definePlugin } from '@batoot/sdk';

export default definePlugin({
  effects: {
    lightning: async (cmd, api) => {
      api.overlay.flash('#7FD8FF', cmd.durationMs);
      api.audio.play('zap');
      api.log(\`\${cmd.by[0]?.name} أطلق صاعقة بقوة \${cmd.strength}\`);
    },
  },
  onEvent(e, api) {
    if (e.type === 'comment' && e.text === '!storm') api.trigger('lightning', { strength: 1 });
  },
});`;

export default async function DevelopersPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  const fields = [
    ['id', t('معرّف فريد بصيغة النطاق العكسي', 'Unique reverse-domain id')],
    ['name / version', t('الاسم بالعربي والإنجليزي + إصدار SemVer', 'Arabic & English name + SemVer version')],
    ['developer', t('اسم المطور وبريده', 'Developer name & email')],
    ['kind / game', t('نوع الإضافة (game, mod, effects, overlay, alert) واللعبة المدعومة', 'Add-on type (game, mod, effects, overlay, alert) and supported game')],
    ['permissions', t('الصلاحيات المطلوبة فقط: network, overlay, audio, rcon, game-files, process', 'Only needed permissions: network, overlay, audio, rcon, game-files, process')],
    ['events', t('الأحداث المدعومة: gift, like, comment, follow, subscribe, share, donation, join, raid', 'Supported events: gift, like, comment, follow, subscribe, share, donation, join, raid')],
    ['effects', t('التأثيرات التي توفرها الإضافة مع فريقها ومدتها', 'Effects the add-on provides with team and duration')],
    ['requirements / engine', t('متطلبات التشغيل وتوافق إصدارات المحرك', 'Runtime requirements and engine version range')],
  ];
  return (
    <>
      <PageHero
        eyebrow={t('منصة المطورين', 'Developer platform')}
        title={<>{t('ابنِ ألعاباً ومودات ', 'Build games, mods ')}<span className="grad-text">{t('وتأثيرات لبطوط قيمنق', '& effects for Batoot Gaming')}</span></>}
        subtitle={t('SDK بلغة TypeScript، ملف تعريف واحد batoot-gaming.json، محاكي للمطورين، مراجعة أمنية قبل النشر، وتقسيم أرباح عند البيع في المتجر.', 'A TypeScript SDK, a single batoot-gaming.json manifest, a developer simulator, security review before publishing, and revenue share when selling in the store.')}
      >
        <div className="flex flex-wrap gap-3">
          <Btn href={href(locale, '/dashboard#developer')}>{t('أرسل إضافتك للمراجعة', 'Submit your add-on')}</Btn>
          <Btn href={href(locale, '/studio')} variant="ghost">{t('محاكي المطورين', 'Developer simulator')}</Btn>
        </div>
      </PageHero>
      <Section title={t('ملف التعريف batoot-gaming.json', 'The batoot-gaming.json manifest')}>
        <div className="grid gap-6 lg:grid-cols-2">
          <pre dir="ltr" className="glass overflow-x-auto rounded-2xl p-5 font-tech text-[13px] leading-relaxed text-[#C9F7DA]">{MANIFEST}</pre>
          <div className="space-y-2">
            {fields.map(([k, d]) => (
              <div key={k} className="glass flex gap-4 rounded-xl px-4 py-3">
                <code dir="ltr" className="w-44 shrink-0 font-tech text-sm font-bold text-neon">{k}</code>
                <span className="text-sm text-muted">{d}</span>
              </div>
            ))}
          </div>
        </div>
      </Section>
      <Section title={t('مثال برمجي', 'Code example')}>
        <pre dir="ltr" className="glass overflow-x-auto rounded-2xl p-5 font-tech text-[13px] leading-relaxed text-[#E6D6FF]">{CODE}</pre>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <Card>
            <Badge tone="cyan">CLI</Badge>
            <p className="mt-3 text-sm text-muted">{t('تحقق من ملف التعريف قبل الإرسال:', 'Validate your manifest before submitting:')}</p>
            <code dir="ltr" className="mt-2 block rounded-lg bg-black/50 px-3 py-2 font-tech text-sm text-neon">pnpm sdk validate ./batoot-gaming.json</code>
          </Card>
          <Card>
            <Badge tone="violet">{t('المحاكي', 'Simulator')}</Badge>
            <p className="mt-3 text-sm text-muted">{t('شغّل إضافتك على أحداث محاكاة واطّلع على التأثيرات الناتجة:', 'Run your add-on against simulated events and inspect the effects:')}</p>
            <code dir="ltr" className="mt-2 block rounded-lg bg-black/50 px-3 py-2 font-tech text-sm text-neon">pnpm sdk simulate ./my-plugin</code>
          </Card>
          <Card>
            <Badge tone="gold">{t('المراجعة', 'Review')}</Badge>
            <p className="mt-3 text-sm text-muted">{t('فحص آلي للصلاحيات والأنماط الخطرة (eval، تشغيل عمليات، شبكة غير معلنة) ثم مراجعة بشرية قبل النشر. يمكن للإدارة إيقاف أي إضافة غير آمنة فوراً.', 'Automated checks for permissions and risky patterns (eval, process spawning, undeclared network), then human review before publishing. Admins can disable any unsafe add-on instantly.')}</p>
          </Card>
        </div>
      </Section>
    </>
  );
}
