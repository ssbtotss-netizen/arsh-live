import Link from 'next/link';
import { FOOTER, href, tr, type Locale } from '@/i18n';
import { Logo } from './logo';

export function SiteFooter({ locale }: { locale: Locale }) {
  return (
    <footer className="relative mt-10 border-t border-white/5 bg-[#05060A]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div>
          <Logo locale={locale} size={44} />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            {tr(locale, {
              ar: 'منصة سعودية للبث التفاعلي: ألعاب ومودات وأوفرلاي وتنبيهات يتحكم فيها جمهورك مباشرة.',
              en: 'A Saudi interactive streaming platform: games, mods, overlays and alerts your audience controls live.',
            })}
          </p>
          <p className="mt-4 text-xs leading-relaxed text-muted/70">
            {tr(locale, {
              ar: 'بطوط قيمنق منصة مستقلة وغير تابعة لـ TikTok أو YouTube أو Twitch أو Kick. جميع العلامات التجارية مملوكة لأصحابها.',
              en: 'Batoot Gaming is independent and not affiliated with TikTok, YouTube, Twitch or Kick. All trademarks belong to their owners.',
            })}
          </p>
        </div>
        {FOOTER.map((col) => (
          <div key={col.title.en}>
            <div className="mb-3 font-display text-sm font-extrabold text-white">{tr(locale, col.title)}</div>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l.path}>
                  <Link href={href(locale, l.path)} className="text-sm text-muted transition hover:text-neon">
                    {tr(locale, l.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/5 py-5 text-center font-tech text-xs text-muted/70">© 2026 Batoot Gaming · v0.1.0</div>
    </footer>
  );
}
