import { Btn, Card, Notice, PageHero, Section } from '@/components/ui';
import { href, tr, type Locale } from '@/i18n';

export const metadata = { title: 'مجتمع صناع المحتوى | Community' };

export default async function CommunityPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  return (
    <>
      <PageHero
        eyebrow={t('المجتمع', 'Community')}
        title={<>{t('مجتمع ', 'A community of ')}<span className="grad-text">{t('صناع المحتوى', 'creators')}</span></>}
        subtitle={t('مكان لتبادل الإعدادات الجاهزة وأفكار التحديات وطلب ألعاب ومودات جديدة والتواصل مع فريق بطوط قيمنق.', 'A place to share presets and challenge ideas, request new games and mods, and talk to the Batoot Gaming team.')}
      />
      <Section>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [t('شارك إعداداتك', 'Share your presets'), t('صدّر إعدادات ربط الهدايا من الاستوديو كملف JSON وشاركها مع غيرك ليستوردها بضغطة.', 'Export your gift mapping from the studio as JSON and share it — others import it in one click.')],
            [t('اطلب لعبة أو مود', 'Request a game or mod'), t('أرسل فكرتك عبر الدعم الفني بتصنيف «اقتراح»، وتُضاف الأفكار المعتمدة لخارطة الطريق.', 'Send your idea via support; approved ideas join the public roadmap.')],
            [t('قواعد المجتمع', 'Community rules'), t('احترام الجميع، لا محتوى مسيء، لا مشاركة لبيانات حسابات أو مفاتيح، ولا ترويج لأدوات تخالف شروط المنصات.', 'Respect everyone, no abusive content, never share account data or keys, no promotion of tools that break platform terms.')],
          ].map(([h, d]) => (
            <Card key={h}>
              <div className="font-display text-lg font-extrabold">{h}</div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
            </Card>
          ))}
        </div>
        <Notice tone="gold" className="mt-6">
          {t('قنوات المجتمع (Discord وغيرها) ستُفتح قريباً ولن نضع روابط قبل أن تكون فعّالة. حتى ذلك الحين تواصل معنا عبر الدعم الفني.', 'Community channels (Discord and others) open soon — no links until they are live. Until then, reach us through support.')}
        </Notice>
        <div className="mt-6 flex gap-3">
          <Btn href={href(locale, '/support')}>{t('تواصل مع الفريق', 'Contact the team')}</Btn>
          <Btn href={href(locale, '/developers')} variant="ghost">{t('ابنِ إضافة', 'Build an add-on')}</Btn>
        </div>
      </Section>
    </>
  );
}
