'use client';
import { useEffect, useState } from 'react';
import { GAME_MODULES, type Difficulty, type GameHost } from '@batoot/games';
import type { PerfMode } from '@batoot/shared';
import { connectHub, detectHub, type HubClient } from '@/lib/hub';
import { tr, type Locale } from '@/i18n';
import { GamePlayer } from './game-player';

/** صفحة اللعبة: تعمل كمصدر متصفح أو بملء الشاشة، وتستقبل التأثيرات من المحور */
export function PlayClient({ locale }: { locale: Locale }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const [cfg, setCfg] = useState<{ g: string; o: 'auto' | 'portrait' | 'landscape'; d: Difficulty; perf: PerfMode; obs: boolean } | null>(null);
  const [hub, setHub] = useState<HubClient | null>(null);
  const [host, setHost] = useState<GameHost | null>(null);
  const [linked, setLinked] = useState(false);
  const [panel, setPanel] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const g = q.get('g') ?? 'neon-rush';
    setCfg({ g: GAME_MODULES[g] ? g : 'neon-rush', o: (q.get('o') as 'auto') ?? 'auto', d: (q.get('d') as Difficulty) ?? 'normal', perf: (q.get('perf') as PerfMode) ?? 'balanced', obs: q.get('obs') === '1' });
    const d = detectHub();
    const h = connectHub({ mode: d.mode, url: d.url, token: d.token, role: 'game' });
    const off = h.on((m) => {
      if (m.t === 'state' || m.t === 'effect' || m.t === 'welcome') setLinked(true);
    });
    setHub(h);
    return () => {
      off();
      h.close();
    };
  }, []);

  if (!cfg) return null;
  const meta = GAME_MODULES[cfg.g].meta;
  return (
    <div className="fixed inset-0 bg-black">
      <GamePlayer gameId={cfg.g} locale={locale} hub={hub} orientation={cfg.o} difficulty={cfg.d} perf={cfg.perf} onHost={setHost} className="absolute inset-0" />
      {!cfg.obs && (
        <>
          <button onClick={() => setPanel((v) => !v)} className="absolute bottom-3 end-3 z-10 rounded-full bg-black/70 px-3 py-1.5 text-xs font-bold text-white backdrop-blur hover:bg-black/90">
            ⚙ {L('اختبار وتحكم', 'Test & controls')}
          </button>
          <div className="absolute bottom-3 start-3 z-10 rounded-full bg-black/70 px-3 py-1.5 text-xs font-bold backdrop-blur">
            {linked ? <span className="text-neon">● {L('مرتبط بالمحور', 'Linked to hub')}</span> : <span className="text-gold">○ {L('افتح الاستوديو أو البرنامج لاستقبال الهدايا', 'Open the studio or app to receive gifts')}</span>}
          </div>
          {panel && (
            <div className="glass absolute bottom-14 end-3 z-10 max-h-[70vh] w-72 overflow-auto rounded-2xl p-3">
              <div className="mb-2 text-xs font-bold text-muted">{L('اختبار التأثيرات محلياً', 'Test effects locally')}</div>
              <div className="flex flex-wrap gap-1.5">
                {meta.effects.map((e) => (
                  <button key={e.id} onClick={() => host?.testEffect(e.id, 1)} className="rounded-lg bg-white/5 px-2 py-1 text-xs font-bold hover:bg-white/15">{tr(locale, e.name)}</button>
                ))}
                {host?.game.actions?.map((a) => <button key={a.id} onClick={() => a.run()} className="rounded-lg bg-violet/20 px-2 py-1 text-xs font-bold">{tr(locale, a.name)}</button>)}
              </div>
              <div className="mt-3 text-[11px] leading-relaxed text-muted">{tr(locale, meta.controls)}</div>
              <div className="mt-2 text-[11px] text-muted">{L('أضف ?obs=1 للرابط لإخفاء هذه الأزرار في البث.', 'Add ?obs=1 to the link to hide these buttons on stream.')}</div>
              <button onClick={() => host?.toggleFullscreen()} className="mt-2 w-full rounded-lg bg-white/10 py-1.5 text-xs font-bold">⛶ {L('ملء الشاشة', 'Fullscreen')}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
