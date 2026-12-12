import { DEFAULT_PLANS, GAMES, SIM_GIFTS } from '@batoot/shared';
import { GiftIcon } from '@/components/gift-icon';
import { LiveDemo } from '@/components/live-demo';
import { ProductCard } from '@/components/store';
import { Badge, Btn, Card, Section } from '@/components/ui';
import { href, tr, type Locale } from '@/i18n';

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = (ar: string, en: string) => tr(locale, { ar, en });

  const features = [
    { i: '🎮', c: '#39FF88', t: t('ألعاب أصلية تعمل فوراً', 'Original games, instantly'), d: t('ثلاث ألعاب مكتملة الآن تعمل في المتصفح والبرنامج، بنقاط ومستويات وأصوات ولوحات ترتيب.', 'Three complete games today running in browser and app, with scores, levels, sound and leaderboards.') },
    { i: '🎁', c: '#FFC94D', t: t('اربط أي هدية بأي تأثير', 'Map any gift to any effect'), d: t('قوة، تكرار، مدة، انتظار، أولوية، دمج… بدون سطر برمجة، مع استيراد وتصدير الإعدادات.', 'Strength, repeats, duration, cooldown, priority, merging… no code, with import/export.') },
    { i: '⚔️', c: '#FF4D6D', t: t('المساعدون ضد المخربين', 'Helpers vs Saboteurs'), d: t('المشاهد يختار فريقه بتعليق، فيساعدك أو يصعّب التحدي — ولكل فريق لوحة ونقاط.', 'Viewers pick a side by comment to help you or make it harder — each team gets its own board.') },
    { i: '🧩', c: '#5BD45B', t: t('مودات لألعابك', 'Mods for your games'), d: t('مدير مودات بتثبيت وإزالة ونسخ احتياطي وإصلاح، وأول جسر فعلي لماينكرافت.', 'Mod manager with install, remove, backup and repair, plus a working Minecraft bridge.') },
    { i: '🖥️', c: '#4FD1FF', t: t('14 أوفرلاي حي', '14 live overlays'), d: t('روابط مصدر متصفح لـ OBS وStreamlabs وTikTok LIVE Studio تتحدث فوراً عند التعديل.', 'Browser-source links for OBS, Streamlabs and TikTok LIVE Studio that update instantly.') },
    { i: '✨', c: '#B46BFF', t: t('تنبيهات ومشاهد متحركة', 'Animated alerts & scenes'), d: t('15 تنبيهاً أصلياً ومشهدان باسم المشاهد وصورته، مع طابور يمنع تداخل الأصوات.', '15 original alerts and 2 scenes with viewer name & avatar, queued so sounds never overlap.') },
    { i: '📱', c: '#7CE6D9', t: t('تحكم من الجوال', 'Phone control'), d: t('امسح رمز QR مؤقت وتحكم بالألعاب والتأثيرات والصوت، مع زر طوارئ يوقف كل شيء فوراً.', 'Scan a temporary QR to control games, effects and volume — with an instant emergency stop.') },
    { i: '⚡', c: '#FF8A3D', t: t('بلا تقطيع', 'No stutter'), d: t('محرك أحداث منفصل بطابور وأولويات ومنع تكرار وضغط عكسي وساعة monotonic.', 'Separate event engine with queueing, priorities, dedup, backpressure and a monotonic clock.') },
  ];

  const platforms = [
    { n: 'TikTok LIVE', s: t('عبر مصدر أحداث مصرّح — يتطلب مفتاح مزوّد', 'Via an authorized event source — provider key required'), tone: 'gold' as const },
    { n: 'YouTube Live', s: t('واجهة YouTube الرسمية (OAuth)', 'Official YouTube API (OAuth)'), tone: 'cyan' as const },
    { n: 'Twitch', s: t('EventSub الرسمي عبر WebSocket', 'Official EventSub over WebSocket'), tone: 'violet' as const },
    { n: 'Kick', s: t('Webhooks الرسمية مع تحقق التوقيع', 'Official webhooks with signature verification'), tone: 'neon' as const },
  ];

  const faq = [
    [t('هل أحتاج لتسجيل حساب لتجربة المنصة؟', 'Do I need an account to try it?'), t('لا. جرّب اللعبة في الأعلى أو افتح الاستوديو والمحاكي مباشرة. التسجيل مطلوب لحفظ الإعدادات سحابياً والاشتراك.', 'No. Try the game above or open the studio and simulator. An account is needed for cloud settings and subscriptions.')],
    [t('هل تطلبون كلمة مرور حسابي في TikTok أو غيره؟', 'Do you ask for my platform password?'), t('أبداً. نستخدم فقط وسائل الربط الرسمية أو المصرّح بها (OAuth، Webhooks، مفاتيح المزوّد) ولا نخزن كلمات المرور.', 'Never. We only use official or authorized methods (OAuth, webhooks, provider keys) and never store passwords.')],
    [t('هل تعمل مع OBS وTikTok LIVE Studio؟', 'Does it work with OBS and TikTok LIVE Studio?'), t('نعم. كل لعبة وأوفرلاي وتنبيه له رابط مصدر متصفح مستقل يعمل في OBS وStreamlabs وTikTok LIVE Studio.', 'Yes. Every game, overlay and alert has its own browser-source link for OBS, Streamlabs and TikTok LIVE Studio.')],
    [t('ماذا يحدث إذا انقطع الإنترنت أثناء البث؟', 'What if my connection drops?'), t('يعيد البرنامج الاتصال تلقائياً، ولا تُشغَّل الأحداث القديمة بسرعة عشوائية: تُحتسب في الإحصائيات وتُدمج تأثيراتها أو تُتجاهل حسب سياستك.', 'It reconnects automatically. Old events are never replayed in a burst: they count in stats and their effects are merged or skipped per your policy.')],
    [t('هل أحتاج لامتلاك اللعبة لاستخدام المود؟', 'Do I need to own the game for a mod?'), t('نعم، المودات تعمل على نسخة اللعبة المثبتة لديك، وفي الأطوار التي تسمح بالتعديل فقط.', 'Yes, mods run on your installed copy of the game, and only in modes that allow modding.')],
  ];

  return (
    <>
      {/* البطل */}
      <section className="noise relative overflow-hidden">
        <div className="grid-floor" />
        <div className="pointer-events-none absolute -top-48 start-[10%] h-[520px] w-[520px] rounded-full bg-neon/15 blur-[140px]" />
        <div className="pointer-events-none absolute -top-24 end-[5%] h-[480px] w-[480px] rounded-full bg-violet/25 blur-[140px]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-24 pt-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-24">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-neon/30 bg-neon/10 px-3 py-1 text-sm font-bold text-neon">
              <span className="h-2 w-2 animate-pulse-glow rounded-full bg-neon" /> {t('صُنعت في السعودية لصناع المحتوى', 'Made in Saudi for creators')}
            </div>
            <h1 className="text-5xl font-black leading-[1.08] sm:text-7xl">
              {t('خلّ جمهورك', 'Let your audience')}
              <br />
              <span className="grad-text">{t('يلعب معك.', 'play with you.')}</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
              {t(
                'كل هدية وتكبيسة وتعليق تتحول لتأثير داخل اللعبة: عوائق، نيترو، زعماء، حلفاء بأسماء المشاهدين. ألعاب أصلية، مودات، أوفرلاي وتنبيهات — بمنصة واحدة عربية.',
                'Every gift, tap and comment becomes an in-game effect: obstacles, nitro, bosses, allies named after viewers. Original games, mods, overlays and alerts — one Arabic-first platform.',
              )}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Btn href="#demo" size="lg">
                ▶ {t('جرّب مجاناً الآن', 'Try it free now')}
              </Btn>
              <Btn href={href(locale, '/download')} size="lg" variant="ghost">
                ⬇ {t('برنامج Windows', 'Windows app')}
              </Btn>
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              {['TikTok LIVE', 'YouTube', 'Twitch', 'Kick', 'OBS', 'TikTok LIVE Studio'].map((p) => (
                <span key={p} className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1 font-tech text-xs font-bold text-muted">
                  {p}
                </span>
              ))}
            </div>
          </div>
          <div className="relative hidden h-[460px] lg:block" style={{ perspective: '1000px' }}>
            <div className="absolute inset-0 grid place-items-center" style={{ transform: 'rotateY(-14deg) rotateX(8deg)', transformStyle: 'preserve-3d' }}>
              <div className="glass neon-frame relative h-[360px] w-[300px] rounded-[28px] p-5 shadow-[0_40px_120px_-30px_rgba(180,107,255,0.6)]" style={{ transform: 'translateZ(40px)' }}>
                <div className="font-tech text-xs font-bold tracking-widest text-neon">LIVE • GIFT ENGINE</div>
                <div className="mt-4 space-y-3">
                  {SIM_GIFTS.slice(0, 5).map((g, i) => (
                    <div key={g.id} className="flex items-center gap-3 rounded-xl bg-black/40 px-3 py-2" style={{ transform: `translateZ(${20 + i * 6}px)` }}>
                      <GiftIcon icon={g.icon} size={30} />
                      <span className="text-sm font-bold">{g.name[locale]}</span>
                      <span className="ms-auto text-xs font-bold text-muted">→</span>
                      <span className="text-xs font-bold" style={{ color: i % 2 ? '#39FF88' : '#FF4D6D' }}>
                        {[t('عائق', 'Obstacle'), t('إصلاح', 'Repair'), t('درع', 'Shield'), t('زيت', 'Oil'), t('زعيم', 'Boss')][i]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              {SIM_GIFTS.slice(4).map((g, i) => (
                <div key={g.id} className="absolute animate-floaty" style={{ insetInlineStart: `${[4, 78, 10, 82][i]}%`, top: `${[6, 12, 78, 70][i]}%`, animationDelay: `${i * 0.7}s`, transform: `translateZ(${80 + i * 20}px)` }}>
                  <div className="glass grid h-20 w-20 place-items-center rounded-2xl">
                    <GiftIcon icon={g.icon} size={48} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Section id="demo" eyebrow={t('تجربة حية', 'Live demo')} title={<>{t('أرسل هدية… وشوف وش يصير', 'Send a gift… see what happens')}</>} subtitle={t('هذه نفس اللعبة ونفس محرك الأحداث الذي يعمل في البث. الأحداث هنا تجريبية ولا تُحتسب في أي إحصائيات.', 'This is the same game and event engine used live. Events here are test events and never counted in stats.')}>
        <LiveDemo locale={locale} />
      </Section>

      <Section eyebrow={t('ثلاث خطوات', 'Three steps')} title={t('من التثبيت إلى البث في دقائق', 'From install to live in minutes')}>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            [t('اربط حسابك', 'Connect'), t('اربط حساب البث بالطريقة الرسمية المتاحة لكل منصة، دون مشاركة كلمة المرور.', 'Link your streaming account with each platform’s official method — no password sharing.')],
            [t('اختر واضبط', 'Pick & tune'), t('اختر لعبة أو مود، واربط كل هدية بتأثير، وجرّب كل شيء في المحاكي قبل البث.', 'Pick a game or mod, map each gift to an effect, and test it all in the simulator first.')],
            [t('ابدأ البث', 'Go live'), t('أضف رابط المصدر في OBS أو TikTok LIVE Studio. البرنامج يعيد الاتصال تلقائياً عند الانقطاع.', 'Add the source link to OBS or TikTok LIVE Studio. The app reconnects automatically after drops.')],
          ].map(([h, d], i) => (
            <Card key={i} className="relative overflow-hidden">
              <div className="font-tech text-6xl font-bold text-white/5">0{i + 1}</div>
              <div className="-mt-6 font-display text-2xl font-extrabold">{h}</div>
              <p className="mt-2 leading-relaxed text-muted">{d}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section eyebrow={t('كل ما يحتاجه صانع المحتوى', 'Everything a creator needs')} title={t('منصة واحدة. تفاعل حقيقي.', 'One platform. Real interaction.')}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.t} className="glass neon-frame card-tilt rounded-2xl p-5">
              <div className="grid h-12 w-12 place-items-center rounded-xl text-2xl" style={{ background: `${f.c}18`, boxShadow: `0 0 30px -10px ${f.c}` }}>
                {f.i}
              </div>
              <div className="mt-4 font-display text-lg font-extrabold">{f.t}</div>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.d}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section eyebrow={t('مكتبة الألعاب', 'Game library')} title={t('ألعاب أصلية قابلة للعب الآن', 'Original games, playable now')} subtitle={t('معاينات حية حقيقية — ليست فيديوهات مسجلة. 17 لعبة أخرى في خارطة الطريق.', 'Real live previews — not recorded videos. 17 more games on the roadmap.')}>
        <div className="grid gap-5 md:grid-cols-3">
          {GAMES.map((g) => (
            <ProductCard key={g.id} p={g} locale={locale} />
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <Btn href={href(locale, '/games')} variant="ghost">
            {t('كل الألعاب وخارطة الطريق', 'All games & roadmap')} ←
          </Btn>
        </div>
      </Section>

      <Section eyebrow={t('المنصات', 'Platforms')} title={t('ربط رسمي وشفاف', 'Official, transparent connections')} subtitle={t('طبقة تكامل مستقلة لكل منصة: تعطل منصة لا يوقف الباقي، مع حالة اتصال مباشرة وإعادة اتصال تلقائية.', 'An isolated integration layer per platform: one failing never stops the rest, with live status and auto-reconnect.')}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {platforms.map((p) => (
            <Card key={p.n}>
              <div className="font-tech text-xl font-bold">{p.n}</div>
              <div className="mt-3">
                <Badge tone={p.tone}>{p.s}</Badge>
              </div>
            </Card>
          ))}
        </div>
      </Section>

      <Section eyebrow={t('الاشتراكات', 'Pricing')} title={t('ابدأ مجاناً، وكبّر متى ما احتجت', 'Start free, scale when you need')}>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {DEFAULT_PLANS.map((p) => (
            <Card key={p.id} glow={p.highlight} className={p.highlight ? 'ring-1 ring-neon/40' : ''}>
              <div className="flex items-center justify-between">
                <div className="font-display text-xl font-extrabold">{p.name[locale]}</div>
                {p.highlight && <Badge>{t('الأكثر طلباً', 'Popular')}</Badge>}
              </div>
              <div className="mt-3 font-tech text-4xl font-bold">
                {p.priceMonthly}
                <span className="ms-1 text-base text-muted">{t('ر.س / شهر', 'SAR / mo')}</span>
              </div>
              <ul className="mt-4 space-y-1.5 text-sm text-muted">
                {p.features[locale].map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <Btn href={href(locale, '/pricing')}>{t('قارن الباقات واشترك', 'Compare plans & subscribe')}</Btn>
        </div>
      </Section>

      <Section eyebrow="FAQ" title={t('أسئلة شائعة', 'Frequently asked')}>
        <div className="mx-auto max-w-3xl space-y-3">
          {faq.map(([q, a]) => (
            <details key={q} className="glass group rounded-2xl p-5 open:border-neon/30">
              <summary className="flex items-center justify-between font-display text-lg font-bold">
                {q}
                <span className="text-neon transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </Section>

      <section className="relative mx-auto mb-10 max-w-7xl px-4 sm:px-6">
        <div className="noise neon-frame relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#0f2a1d] via-[#0b0c14] to-[#24123a] px-6 py-16 text-center">
          <div className="grid-floor opacity-40" />
          <h2 className="relative text-4xl font-black sm:text-5xl">{t('جاهز تخلي بثك لعبة؟', 'Ready to turn your stream into a game?')}</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg text-muted">{t('ابدأ بالباقة المجانية، وجرّب كل شيء بالمحاكي قبل أول بث.', 'Start on the free plan and test everything in the simulator before going live.')}</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Btn href={href(locale, '/register')} size="lg">
              {t('أنشئ حسابك', 'Create your account')}
            </Btn>
            <Btn href={href(locale, '/studio')} size="lg" variant="ghost">
              {t('افتح الاستوديو', 'Open the studio')}
            </Btn>
          </div>
        </div>
      </section>
    </>
  );
}
