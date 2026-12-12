'use client';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { overlayStyleSchema, type Board, type HubState, type OverlayStyle, type SupporterEntry } from '@batoot/shared';
import { tr, type Locale } from '@/i18n';
import { GiftIcon } from './gift-icon';

const FONTS: Record<OverlayStyle['font'], string> = {
  alexandria: '"Alexandria Variable", sans-serif',
  plex: '"IBM Plex Sans Arabic", sans-serif',
  chakra: '"Chakra Petch", "Alexandria Variable", sans-serif',
};

export const OVERLAY_TYPES = [
  'gift-commands', 'helpers-list', 'saboteurs-list', 'top-supporters', 'player-ranking', 'challenge-goals', 'game-stage',
  'score-counter', 'health-bar', 'time-left', 'last-supporter', 'last-follower', 'best-player', 'win-loss',
] as const;

const emptyBoard = (): Board => ({
  totals: { likes: 0, gifts: 0, giftValue: 0, follows: 0, comments: 0, shares: 0, subs: 0 },
  topSupporters: [],
  topTappers: [],
  teams: { helpers: { score: 0, members: [] }, saboteurs: { score: 0, members: [] } },
});

/** بيانات المعاينة في المتجر — تظهر دائماً بوسم «معاينة» ولا تُعرض كبيانات حقيقية */
export function sampleState(): HubState {
  const sup = (name: string, value: number, team?: 'helpers' | 'saboteurs'): SupporterEntry => ({ id: name, name, value, gifts: Math.round(value / 5), likes: value * 3, team });
  const b: Board = {
    ...emptyBoard(),
    topSupporters: [sup('نوره', 1200), sup('سلطان', 860), sup('Majed', 540), sup('ريم', 300), sup('تركي', 120)],
    teams: {
      helpers: { score: 2140, members: [sup('نوره', 1200, 'helpers'), sup('ريم', 300, 'helpers'), sup('جود', 90, 'helpers')] },
      saboteurs: { score: 1510, members: [sup('سلطان', 860, 'saboteurs'), sup('Majed', 540, 'saboteurs'), sup('تركي', 120, 'saboteurs')] },
    },
    lastSupporter: { ...sup('نوره', 1200), gift: 'Lion ×1' },
    lastFollower: { id: 'f', name: 'هيا', at: 0 },
  };
  return {
    connections: [],
    live: emptyBoard(),
    test: b,
    commands: [
      { ruleId: '1', trigger: 'Rose', effect: 'ظهور عائق', team: 'saboteurs', giftIcon: 'rose', lastFiredAt: performance.now() },
      { ruleId: '2', trigger: 'Heart', effect: 'إصلاح', team: 'helpers', giftIcon: 'heart' },
      { ruleId: '3', trigger: '10 × Rose', effect: 'نيترو', team: 'helpers', giftIcon: 'rose' },
      { ruleId: '4', trigger: 'Rocket', effect: 'شاحنة الزعيم', team: 'saboteurs', giftIcon: 'rocket' },
      { ruleId: '5', trigger: 'Lion', effect: 'عاصفة نيازك', team: 'any', giftIcon: 'lion' },
    ],
    game: {
      gameId: 'neon-rush', running: true, level: 4, levelName: 'الطريق الجليدي', score: 18450, hp: 72, maxHp: 100, timeLeftMs: 95_000, wins: 7, losses: 3,
      bestPlayer: { name: 'نوره', points: 620 },
      goals: [{ label: 'المسافة (م)', current: 4300, target: 12000 }, { label: 'تجاوزات قريبة', current: 31, target: 50 }],
      players: [{ name: 'نوره', points: 620 }, { name: 'سلطان', points: 410 }, { name: 'Majed', points: 250 }, { name: 'ريم', points: 120 }],
    },
    paused: false, alertsMuted: false, volume: 0.8, perfMode: 'balanced',
    metrics: { received: 0, processed: 0, duplicates: 0, stale: 0, dropped: 0, merged: 0, executed: 0, failed: 0, expired: 0, queueDepth: 0, latencyP50: 0, latencyP95: 0, latencyMax: 0, heldWaitP95: 0, eventsPerSec: 0, effectsPerSec: 0 },
  };
}

function hasData(b: Board) {
  return b.topSupporters.length + b.topTappers.length + b.totals.follows + b.totals.likes > 0 || !!b.lastFollower;
}

function Avatar({ s, size = 36 }: { s: { name: string; avatarUrl?: string }; size?: number }) {
  const hue = [...s.name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0) % 360;
  if (s.avatarUrl) return <img src={s.avatarUrl} alt="" referrerPolicy="no-referrer" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  return (
    <span className="grid shrink-0 place-items-center rounded-full font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.45, background: `linear-gradient(135deg,hsl(${hue} 80% 55%),hsl(${(hue + 60) % 360} 80% 35%))` }}>
      {[...s.name.trim()][0] ?? '?'}
    </span>
  );
}

function useCount(target: number) {
  const [v, setV] = useState(target);
  const ref = useRef(target);
  useEffect(() => {
    const from = ref.current;
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 600);
      setV(Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
      else ref.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return v;
}

export function OverlayView({ type, style: rawStyle, state, locale, preview }: { type: string; style?: Partial<OverlayStyle>; state: HubState | null; locale: Locale; preview?: boolean }) {
  const style = overlayStyleSchema.parse(rawStyle ?? {});
  const s = state ?? (preview ? sampleState() : null);
  const useTest = !!s && !hasData(s.live) && hasData(s.test);
  const board = s ? (useTest ? s.test : s.live) : emptyBoard();
  const game = s?.game;
  const vars = {
    '--p': style.primary,
    '--s': style.secondary,
    '--t': style.text,
    '--bg': style.background,
    fontFamily: FONTS[style.font],
    color: style.text,
    direction: style.direction,
    transform: `scale(${style.scale})`,
    transformOrigin: style.direction === 'rtl' ? 'top right' : 'top left',
  } as CSSProperties;
  const panel: CSSProperties = { background: `color-mix(in srgb, ${style.background} ${Math.round(style.opacity * 100)}%, transparent)`, border: `1px solid ${style.primary}55`, boxShadow: `0 0 24px -8px ${style.primary}88` };
  const anim = style.animation === 'none' ? '' : style.animation === 'pop' ? 'ov-pop' : style.animation === 'glow' ? 'ov-glow' : 'ov-slide';
  const title = (fallback: { ar: string; en: string }) => style.title || tr(locale, fallback);
  const badge = (preview && !state) || useTest ? <span className="ms-2 rounded bg-black/50 px-1.5 py-0.5 text-[10px] font-bold" style={{ color: '#FFC94D' }}>{preview && !state ? tr(locale, { ar: 'معاينة', en: 'Preview' }) : tr(locale, { ar: 'تجريبي', en: 'Test' })}</span> : null;

  const Box = ({ children, t }: { children: ReactNode; t?: ReactNode }) => (
    <div className="inline-block min-w-[260px] rounded-2xl p-3" style={panel}>
      {t && (
        <div className="mb-2 flex items-center text-sm font-extrabold" style={{ color: style.primary }}>
          {t}
          {badge}
        </div>
      )}
      {children}
    </div>
  );

  const List = ({ rows, valueKey = 'value' }: { rows: SupporterEntry[]; valueKey?: 'value' | 'likes' }) => (
    <div className={style.layout === 'row' ? 'flex flex-wrap gap-2' : style.layout === 'grid' ? 'grid grid-cols-2 gap-2' : 'space-y-1.5'}>
      {rows.length === 0 && <div className="text-sm opacity-60">{tr(locale, { ar: 'بانتظار الداعمين…', en: 'Waiting for supporters…' })}</div>}
      {rows.slice(0, style.maxItems).map((r, i) => (
        <div key={r.id} className={`${anim} flex items-center gap-2 rounded-xl px-2 py-1.5`} style={{ background: i === 0 ? `${style.primary}22` : 'rgba(255,255,255,0.04)', animationDelay: `${i * 60}ms` }}>
          <span className="w-5 text-center text-sm font-black" style={{ color: i === 0 ? '#FFC94D' : style.secondary }}>{i + 1}</span>
          <Avatar s={r} size={30} />
          <span className="max-w-[140px] truncate text-sm font-bold">{r.name}</span>
          <span className="ms-auto ps-3 font-tech text-sm font-bold" style={{ color: style.primary }}>{Math.round(r[valueKey]).toLocaleString('en')}</span>
        </div>
      ))}
    </div>
  );

  let body: ReactNode;
  switch (type) {
    case 'gift-commands': {
      const cmds = s?.commands ?? [];
      const now = performance.now();
      body = (
        <Box t={title({ ar: 'أرسل هدية وشاهد التأثير', en: 'Send a gift, see the effect' })}>
          <div className={style.layout === 'row' ? 'flex flex-wrap gap-2' : style.layout === 'grid' ? 'grid grid-cols-2 gap-2' : 'space-y-1.5'}>
            {cmds.length === 0 && <div className="text-sm opacity-60">{tr(locale, { ar: 'لا توجد قواعد مفعلة', en: 'No active rules' })}</div>}
            {cmds.slice(0, style.maxItems + 3).map((c) => {
              const hot = c.lastFiredAt !== undefined && now - c.lastFiredAt < 2500;
              const tc = c.team === 'helpers' ? '#39FF88' : c.team === 'saboteurs' ? '#FF4D6D' : style.secondary;
              return (
                <div key={c.ruleId} className={`flex items-center gap-2 rounded-xl px-2 py-1.5 transition ${hot ? 'ov-glow scale-[1.03]' : ''}`} style={{ background: hot ? `${style.primary}33` : 'rgba(255,255,255,0.04)', borderInlineStart: `3px solid ${tc}` }}>
                  {c.giftImage ? <img src={c.giftImage} alt="" className="h-7 w-7" /> : <GiftIcon icon={c.giftIcon ?? 'gift'} size={28} />}
                  <span className="text-xs font-bold opacity-80">{c.trigger}</span>
                  <span className="opacity-50">←</span>
                  <span className="text-sm font-extrabold" style={{ color: tc }}>{c.effect}</span>
                </div>
              );
            })}
          </div>
        </Box>
      );
      break;
    }
    case 'helpers-list':
    case 'saboteurs-list': {
      const team = type === 'helpers-list' ? 'helpers' : 'saboteurs';
      const t = board.teams[team];
      body = (
        <Box t={<>{title(team === 'helpers' ? { ar: '🛡️ المساعدون', en: '🛡️ Helpers' } : { ar: '💣 المخربون', en: '💣 Saboteurs' })}<span className="ms-auto ps-3 font-tech">{t.score.toLocaleString('en')}</span></>}>
          <List rows={t.members} />
        </Box>
      );
      break;
    }
    case 'top-supporters':
      body = <Box t={title({ ar: '👑 أقوى الداعمين', en: '👑 Top supporters' })}><List rows={board.topSupporters} /></Box>;
      break;
    case 'player-ranking':
      body = (
        <Box t={title({ ar: '🏁 ترتيب اللاعبين', en: '🏁 Player ranking' })}>
          <List rows={(game?.players ?? []).map((p, i) => ({ id: `${i}${p.name}`, name: p.name, avatarUrl: p.avatarUrl, value: p.points, gifts: 0, likes: 0 }))} />
        </Box>
      );
      break;
    case 'challenge-goals':
      body = (
        <Box t={title({ ar: '🎯 أهداف التحدي', en: '🎯 Challenge goals' })}>
          <div className="space-y-2">
            {(game?.goals ?? []).map((g) => (
              <div key={g.label}>
                <div className="flex justify-between text-xs font-bold"><span>{g.label}</span><span className="font-tech">{g.current.toLocaleString('en')} / {g.target.toLocaleString('en')}</span></div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, (g.current / Math.max(1, g.target)) * 100)}%`, background: `linear-gradient(90deg, ${style.primary}, ${style.secondary})` }} /></div>
              </div>
            ))}
            {!game?.goals?.length && <div className="text-sm opacity-60">{tr(locale, { ar: 'شغّل لعبة لعرض الأهداف', en: 'Start a game to show goals' })}</div>}
          </div>
        </Box>
      );
      break;
    case 'game-stage':
      body = <Box t={title({ ar: 'المرحلة', en: 'Stage' })}><div className="text-3xl font-black" style={{ color: style.primary }}>{game ? `${game.level}` : '—'}</div><div className="text-sm font-bold opacity-80">{game?.levelName ?? ''}</div></Box>;
      break;
    case 'score-counter':
      body = <ScoreBox value={game?.score ?? 0} label={title({ ar: 'النقاط', en: 'Score' })} panel={panel} color={style.primary} badge={badge} />;
      break;
    case 'health-bar': {
      const hp = game?.hp ?? 0;
      const max = game?.maxHp ?? 100;
      body = (
        <Box t={title({ ar: '❤️ الصحة', en: '❤️ Health' })}>
          <div className="h-6 w-72 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${(hp / max) * 100}%`, background: hp / max > 0.35 ? `linear-gradient(90deg, ${style.primary}, #fff)` : 'linear-gradient(90deg,#FF4D6D,#ffb3c1)' }} /></div>
          <div className="mt-1 text-center font-tech text-sm font-bold">{hp} / {max}</div>
        </Box>
      );
      break;
    }
    case 'time-left': {
      const ms = game?.timeLeftMs;
      body = <Box t={title({ ar: '⏱️ الوقت المتبقي', en: '⏱️ Time left' })}><div className="font-tech text-4xl font-bold" style={{ color: style.primary }}>{ms === undefined ? '--:--' : `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`}</div></Box>;
      break;
    }
    case 'last-supporter': {
      const l = board.lastSupporter;
      body = <Box t={title({ ar: 'آخر داعم', en: 'Last supporter' })}>{l ? <div key={l.name + l.value} className={`${anim} flex items-center gap-3`}><Avatar s={l} size={44} /><div><div className="font-extrabold">{l.name}</div><div className="text-sm opacity-80">{l.gift}</div></div></div> : <div className="text-sm opacity-60">—</div>}</Box>;
      break;
    }
    case 'last-follower': {
      const l = board.lastFollower;
      body = <Box t={title({ ar: 'آخر متابع', en: 'Last follower' })}>{l ? <div key={l.name + l.at} className={`${anim} flex items-center gap-3`}><Avatar s={l} size={44} /><div className="font-extrabold">{l.name}</div></div> : <div className="text-sm opacity-60">—</div>}</Box>;
      break;
    }
    case 'best-player': {
      const b = game?.bestPlayer;
      body = <Box t={title({ ar: '🏆 أفضل لاعب', en: '🏆 Best player' })}>{b ? <div className="flex items-center gap-3"><Avatar s={b} size={48} /><div><div className="text-lg font-black">{b.name}</div><div className="font-tech text-sm" style={{ color: style.primary }}>{b.points.toLocaleString('en')}</div></div></div> : <div className="text-sm opacity-60">—</div>}</Box>;
      break;
    }
    case 'win-loss':
      body = (
        <Box t={title({ ar: 'الفوز والخسارة', en: 'Wins / Losses' })}>
          <div className="flex items-center gap-6 font-tech text-3xl font-bold">
            <span style={{ color: '#39FF88' }}>W {game?.wins ?? 0}</span>
            <span style={{ color: '#FF4D6D' }}>L {game?.losses ?? 0}</span>
          </div>
        </Box>
      );
      break;
    default:
      body = <Box t="?">{type}</Box>;
  }
  return (
    <div style={vars} className="ov-root">
      <style>{`.ov-slide{animation:ovs .45s cubic-bezier(.2,.8,.2,1) both}.ov-pop{animation:ovp .4s cubic-bezier(.2,1.4,.3,1) both}.ov-glow{animation:ovg 1.2s ease-in-out infinite}@keyframes ovs{from{opacity:0;transform:translateX(${style.direction === 'rtl' ? '' : '-'}24px)}to{opacity:1;transform:none}}@keyframes ovp{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}@keyframes ovg{50%{box-shadow:0 0 22px ${style.primary}}}`}</style>
      {body}
    </div>
  );
}

function ScoreBox({ value, label, panel, color, badge }: { value: number; label: string; panel: CSSProperties; color: string; badge: ReactNode }) {
  const v = useCount(value);
  return (
    <div className="inline-block rounded-2xl px-5 py-3" style={panel}>
      <div className="text-sm font-bold opacity-80">{label}{badge}</div>
      <div className="font-tech text-5xl font-bold" style={{ color }}>{v.toLocaleString('en')}</div>
    </div>
  );
}
