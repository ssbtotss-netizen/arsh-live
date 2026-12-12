'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { effectNames, neonRush } from '@batoot/games';
import { SIM_GIFTS, TIER_COLORS, type AnyHubMessage, type EngineMetrics, type LiveEvent } from '@batoot/shared';
import { connectHub, type HubClient } from '@/lib/hub';
import { tr, type Locale } from '@/i18n';
import { GamePlayer } from './game-player';
import { GiftIcon } from './gift-icon';
import { cx } from './ui';

/** تجربة حية في الصفحة الرئيسية: الزائر يرسل هدايا تجريبية ويرى تأثيرها قبل التسجيل */
export function LiveDemo({ locale }: { locale: Locale }) {
  const [hub, setHub] = useState<HubClient | null>(null);
  const [feed, setFeed] = useState<LiveEvent[]>([]);
  const [metrics, setMetrics] = useState<EngineMetrics | null>(null);
  const [portrait, setPortrait] = useState(false);
  const [started, setStarted] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!started) return;
    const h = connectHub({ mode: 'worker', role: 'control' });
    const preset = neonRush.meta.presets[0];
    h.send({ t: 'cmd', c: 'setRules', rules: preset.rules });
    h.send({ t: 'cmd', c: 'setGame', gameId: 'neon-rush', effectNames: effectNames('neon-rush', locale) });
    h.send({ t: 'cmd', c: 'consumers', n: 1 });
    const off = h.on((m: AnyHubMessage) => {
      if (m.t === 'event') setFeed((f) => [m.e, ...f].slice(0, 6));
      if (m.t === 'state') setMetrics(m.s.metrics);
    });
    setHub(h);
    return () => {
      off();
      h.close();
      setHub(null);
    };
  }, [started, locale]);

  const send = (action: string, args?: Record<string, unknown>) => hub?.send({ t: 'cmd', c: 'sim', action: action as never, args });
  const rules = useMemo(() => neonRush.meta.presets[0].rules, []);
  const effOf = (gift: string) => {
    const r = rules.find((x) => x.trigger.kind === 'gift' && x.trigger.gift === gift && (x.trigger.every ?? 1) === 1);
    const e = neonRush.meta.effects.find((x) => x.id === r?.effect.id);
    return e ? tr(locale, e.name) : '';
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
      <div className="neon-frame relative overflow-hidden rounded-3xl border border-white/5 bg-black shadow-[0_30px_120px_-40px_rgba(57,255,136,0.45)]">
        <div ref={boxRef} className={cx('relative mx-auto w-full transition-all', portrait ? 'aspect-[9/16] max-h-[640px] max-w-[360px]' : 'aspect-video')}>
          {started ? (
            <GamePlayer gameId="neon-rush" locale={locale} hub={hub} orientation={portrait ? 'portrait' : 'landscape'} />
          ) : (
            <button onClick={() => setStarted(true)} className="group absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,#1a2a22,#06070b_70%)]">
              <div className="text-center">
                <div className="mx-auto grid h-24 w-24 place-items-center rounded-full grad-bg text-4xl text-ink shadow-[0_0_60px_rgba(57,255,136,0.6)] transition group-hover:scale-110">▶</div>
                <div className="mt-5 font-display text-2xl font-extrabold">{tr(locale, { ar: 'جرّب سباق النيون الآن', en: 'Try Neon Rush now' })}</div>
                <div className="mt-2 text-sm text-muted">{tr(locale, { ar: 'بدون تسجيل — أرسل هدايا تجريبية وشاهد تأثيرها', en: 'No signup — send test gifts and watch them hit the game' })}</div>
              </div>
            </button>
          )}
        </div>
        <div className="pointer-events-none absolute bottom-3 start-3 z-10 flex gap-2">
          <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-gold">{tr(locale, { ar: 'وضع تجريبي — لا يُحتسب في الإحصائيات', en: 'Test mode — not counted in stats' })}</span>
        </div>
      </div>

      <div className="glass flex flex-col gap-4 rounded-3xl p-4">
        <div className="flex items-center justify-between">
          <div className="font-display font-extrabold">{tr(locale, { ar: 'أرسل هدية', en: 'Send a gift' })}</div>
          <button onClick={() => setPortrait((v) => !v)} className="rounded-lg bg-white/5 px-2.5 py-1 text-xs font-bold text-muted hover:text-white">
            {portrait ? tr(locale, { ar: 'عرضي 16:9', en: 'Landscape' }) : tr(locale, { ar: 'طولي 9:16', en: 'Portrait' })}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {SIM_GIFTS.map((g) => (
            <button
              key={g.id}
              disabled={!started}
              onClick={() => send('gift', { gift: g.id, count: 1 })}
              title={effOf(g.id)}
              className="group flex flex-col items-center gap-1 rounded-xl border border-white/5 bg-black/30 p-2 transition hover:-translate-y-0.5 hover:border-white/20 disabled:opacity-40"
            >
              <span className="transition group-hover:scale-110 group-active:scale-90">
                <GiftIcon icon={g.icon} size={34} />
              </span>
              <span className="text-[11px] font-bold" style={{ color: TIER_COLORS[g.tier] }}>
                {g.name[locale]}
              </span>
              <span className="line-clamp-1 text-[10px] text-muted">{effOf(g.id)}</span>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <button disabled={!started} onClick={() => send('streak', { gift: 'Rose', count: 10 })} className="rounded-xl bg-white/5 px-3 py-2 font-bold hover:bg-white/10 disabled:opacity-40">
            🌹 ×10 → {tr(locale, { ar: 'نيترو', en: 'Nitro' })}
          </button>
          <button disabled={!started} onClick={() => send('likes', { count: 250 })} className="rounded-xl bg-white/5 px-3 py-2 font-bold hover:bg-white/10 disabled:opacity-40">
            👆 ×250 {tr(locale, { ar: 'تكبيس', en: 'taps' })}
          </button>
          <button disabled={!started} onClick={() => send('follow')} className="rounded-xl bg-white/5 px-3 py-2 font-bold hover:bg-white/10 disabled:opacity-40">
            ➕ {tr(locale, { ar: 'متابعة → حليف', en: 'Follow → ally' })}
          </button>
          <button disabled={!started} onClick={() => send('comment', { text: '!نيترو' })} className="rounded-xl bg-white/5 px-3 py-2 font-bold hover:bg-white/10 disabled:opacity-40">
            💬 !نيترو
          </button>
        </div>
        <div className="min-h-[140px] flex-1 rounded-xl bg-black/30 p-3">
          <div className="mb-2 text-xs font-bold text-muted">{tr(locale, { ar: 'سجل الأحداث', en: 'Event log' })}</div>
          {feed.length === 0 && <div className="text-xs text-muted/70">{tr(locale, { ar: 'لا أحداث بعد', en: 'No events yet' })}</div>}
          <ul className="space-y-1">
            {feed.map((e) => (
              <li key={e.id} className="flex justify-between gap-2 text-xs">
                <span className="truncate text-text">{e.user.name}</span>
                <span className="shrink-0 text-muted">
                  {e.type === 'gift' ? `${e.gift?.name} ×${e.gift?.count}` : e.type === 'like' ? `👆 ${e.likes}` : e.type === 'comment' ? e.text : e.type}
                </span>
              </li>
            ))}
          </ul>
        </div>
        {metrics && (
          <div className="grid grid-cols-3 gap-2 text-center font-tech text-xs">
            <div className="rounded-lg bg-black/30 py-2">
              <div className="text-base font-bold text-neon">{metrics.latencyP95}ms</div>
              <div className="text-muted">p95</div>
            </div>
            <div className="rounded-lg bg-black/30 py-2">
              <div className="text-base font-bold text-white">{metrics.executed}</div>
              <div className="text-muted">{tr(locale, { ar: 'منفّذ', en: 'executed' })}</div>
            </div>
            <div className="rounded-lg bg-black/30 py-2">
              <div className="text-base font-bold text-violet">{metrics.merged}</div>
              <div className="text-muted">{tr(locale, { ar: 'مدموج', en: 'merged' })}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
