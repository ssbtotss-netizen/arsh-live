import { GAMES, ROADMAP_GAMES } from '@batoot/shared';
import { StoreGrid } from '@/components/store';
import { Badge, Btn, PageHero, Section } from '@/components/ui';
import { href, tr, type Locale } from '@/i18n';

export const metadata = { title: 'الألعاب | Games' };

export default async function GamesPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  return (
    <>
      <PageHero
        eyebrow={t('مكتبة الألعاب', 'Game library')}
        title={<>{t('ألعاب أصلية ', 'Original games ')}<span className="grad-text">{t('يتحكم فيها جمهورك', 'your audience controls')}</span></>}
        subtitle={t('كل لعبة فيها نقاط ومستويات ومؤثرات صوتية وأسماء وصور المشاهدين ولوحة ترتيب وإحصائيات وصعوبة قابلة للتعديل، وتدعم البث الطولي والعرضي والكيبورد ويد التحكم.', 'Every game has scoring, levels, sound effects, viewer names & avatars, leaderboards, stats and difficulty settings — portrait & landscape, keyboard & gamepad.')}
      >
        <div className="flex flex-wrap gap-3">
          <Btn href={href(locale, '/play?g=neon-rush')}>▶ {t('العب الآن', 'Play now')}</Btn>
          <Btn href={href(locale, '/studio')} variant="ghost">{t('اختبر التأثيرات في الاستوديو', 'Test effects in the studio')}</Btn>
        </div>
      </PageHero>
      <Section>
        <StoreGrid products={GAMES} locale={locale} />
      </Section>
      <Section eyebrow={t('خارطة الطريق', 'Roadmap')} title={t('ألعاب قادمة', 'Coming next')} subtitle={t('نضيف الألعاب تدريجياً. لا تُعرض أي لعبة كجاهزة قبل أن تكون قابلة للعب فعلياً.', 'Games are added gradually. None is listed as ready until it is actually playable.')}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {ROADMAP_GAMES.map((g, i) => (
            <div key={g.en} className="glass rounded-xl p-4">
              <div className="font-tech text-xs text-muted">#{String(i + 4).padStart(2, '0')}</div>
              <div className="mt-1 font-display font-bold">{tr(locale, g)}</div>
              <Badge tone="muted" className="mt-3">{t('مخطط', 'Planned')}</Badge>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
