'use client';
import { useEffect, useRef, useState } from 'react';
import { GAME_MODULES, type Difficulty, type GameHost } from '@batoot/games';
import type { PerfMode } from '@batoot/shared';
import { tr, type Locale } from '@/i18n';
import { sourceParams } from '@/lib/hub';
import { GamePlayer } from '../game-player';
import { Badge, Btn, Notice, cx } from '../ui';
import { DesktopPanel } from './desktop-panel';
import { AlertsPanel, ConnectSetup, OverlaysPanel } from './media-panels';
import { ConnectionsList, EngineSettingsPanel, LogPanel, MetricsGrid, SimulatorPanel } from './panels';
import { RulesEditor } from './rules-editor';
import { useStudio } from './store';

type Tab = 'sim' | 'rules' | 'alerts' | 'overlays' | 'log' | 'connections' | 'perf' | 'remote' | 'desktop';

export function Studio({ locale }: { locale: Locale }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const { data, setData, hub, state, events, audit, stress, sim } = useStudio(locale);
  const [tab, setTab] = useState<Tab>('sim');
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [perf, setPerf] = useState<PerfMode>('balanced');
  const [initialOverlay, setInitialOverlay] = useState<string>();
  const host = useRef<GameHost | null>(null);
  const [fps, setFps] = useState({ fps: 0, scale: 1, applied: 0 });
  const [desktop, setDesktop] = useState<{ version: string } | null>(null);
  const [pairing, setPairing] = useState<{ url: string; qr: string; expiresAt: number } | null>(null);
  const [sysMetrics, setSysMetrics] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const h = window.location.hash.slice(1) as Tab;
    if (['sim', 'rules', 'alerts', 'overlays', 'log', 'connections', 'perf', 'remote'].includes(h)) setTab(h);
    if (q.get('overlay')) {
      setInitialOverlay(q.get('overlay')!);
      setTab('overlays');
    }
    if (window.batootDesktop) setDesktop({ version: window.batootDesktop.version });
  }, []);

  useEffect(() => {
    if (!data) return;
    const q = new URLSearchParams(window.location.search);
    const preset = q.get('preset');
    const alert = q.get('alert');
    if (preset && GAME_MODULES[preset] && data.gameId !== preset) setData({ ...data, gameId: preset, rulesByGame: { ...data.rulesByGame, [preset]: GAME_MODULES[preset].meta.presets[0].rules } });
    if (alert && !data.alertRules.some((r) => r.design === alert)) {
      setData({ ...data, alertRules: [...data.alertRules, { id: `al-${alert}`, trigger: { kind: 'gift', minValue: 1, every: 1, scope: 'global' }, design: alert, title: '{name} أرسل {gift}', durationMs: alert.endsWith('-scene') ? 10000 : 5000, priority: 6 }] });
      setTab('alerts');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data === null]);

  useEffect(() => {
    const iv = setInterval(async () => {
      const h = host.current;
      if (h) setFps({ fps: h.stats.fps, scale: h.stats.renderScale, applied: h.stats.effectsApplied });
      if (window.batootDesktop && tab === 'perf') setSysMetrics((await window.batootDesktop.invoke('metrics').catch(() => null)) as Record<string, unknown> | null);
    }, 1000);
    return () => clearInterval(iv);
  }, [tab]);

  if (!data) return <div className="p-10 text-center text-muted">…</div>;
  const game = GAME_MODULES[data.gameId];
  const set = (patch: Partial<typeof data>) => setData({ ...data, ...patch });
  const tabs: [Tab, string][] = [
    ['sim', L('المحاكي', 'Simulator')], ['rules', L('ربط الهدايا', 'Gift rules')], ['alerts', L('التنبيهات', 'Alerts')], ['overlays', L('الأوفرلاي', 'Overlays')],
    ['log', L('سجل الأحداث', 'Event log')], ['connections', L('الاتصالات', 'Connections')], ['perf', L('الأداء', 'Performance')], ['remote', L('الجوال', 'Phone')],
    ...(desktop ? ([['desktop', L('البرنامج والمودات', 'App & mods')]] as [Tab, string][]) : []),
  ];

  return (
    <div className="mx-auto max-w-[1600px] px-3 pb-16 pt-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-black">{L('الاستوديو', 'Studio')}</h1>
        <Badge tone={hub?.mode === 'ws' ? 'cyan' : 'violet'}>{hub?.mode === 'ws' ? L(`محور البرنامج المكتبي ${desktop?.version ?? ''}`, `Desktop hub ${desktop?.version ?? ''}`) : L('محرك داخل المتصفح (Web Worker)', 'In-browser engine (Web Worker)')}</Badge>
        <select value={data.gameId} onChange={(e) => set({ gameId: e.target.value })} className="h-10 rounded-xl border border-white/10 bg-black/40 px-3 font-bold">
          {Object.values(GAME_MODULES).map((m) => <option key={m.meta.id} value={m.meta.id}>{tr(locale, m.meta.name)}</option>)}
        </select>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <select value={perf} onChange={(e) => { const v = e.target.value as PerfMode; setPerf(v); hub?.send({ t: 'control', a: 'perf.mode', v }); }} className="h-10 rounded-xl border border-white/10 bg-black/40 px-3 text-sm">
            <option value="economy">{L('اقتصادي', 'Economy')}</option>
            <option value="balanced">{L('متوازن', 'Balanced')}</option>
            <option value="pro">{L('احترافي', 'Pro')}</option>
          </select>
          <input type="range" min={0} max={1} step={0.05} defaultValue={0.8} title={L('الصوت', 'Volume')} onChange={(e) => hub?.send({ t: 'control', a: 'volume', v: Number(e.target.value) })} />
          {state?.paused ? (
            <Btn variant="primary" onClick={() => hub?.send({ t: 'control', a: 'resume' })}>▶ {L('استئناف التأثيرات', 'Resume effects')}</Btn>
          ) : (
            <Btn variant="danger" onClick={() => hub?.send({ t: 'control', a: 'panic' })}>⛔ {L('إيقاف طوارئ', 'Emergency stop')}</Btn>
          )}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <div className={cx('neon-frame overflow-hidden rounded-2xl border border-white/5 bg-black', orientation === 'portrait' ? 'mx-auto aspect-[9/16] max-h-[78vh]' : 'aspect-video')}>
            <GamePlayer gameId={data.gameId} locale={locale} hub={hub} orientation={orientation} difficulty={difficulty} perf={perf} onHost={(h) => {
              host.current = h;
              hub?.send({ t: 'cmd', c: 'consumers', n: h ? 1 : 0 });
            }} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Btn size="sm" variant="soft" onClick={() => setOrientation(orientation === 'landscape' ? 'portrait' : 'landscape')}>{orientation === 'landscape' ? L('طولي 9:16', 'Portrait 9:16') : L('عرضي 16:9', 'Landscape 16:9')}</Btn>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)} className="h-9 rounded-lg border border-white/10 bg-black/40 px-2 text-sm">
              <option value="easy">{L('سهل', 'Easy')}</option><option value="normal">{L('عادي', 'Normal')}</option><option value="hard">{L('صعب', 'Hard')}</option><option value="extreme">{L('خارق', 'Extreme')}</option>
            </select>
            <Btn size="sm" variant="soft" onClick={() => hub?.send({ t: 'control', a: 'game.reset' })}>↺ {L('إعادة التحدي', 'Reset challenge')}</Btn>
            <Btn size="sm" variant="soft" onClick={() => host.current?.toggleFullscreen()}>⛶ {L('ملء الشاشة', 'Fullscreen')}</Btn>
            {host.current?.game.actions?.map((a) => <Btn key={a.id} size="sm" variant="soft" onClick={() => a.run()}>{tr(locale, a.name)}</Btn>)}
            <a href={`/${locale}/play/?g=${data.gameId}${sourceParams()}`} target="_blank" className="ms-auto text-sm font-bold text-neon underline">{L('افتح كمصدر متصفح ↗', 'Open as browser source ↗')}</a>
          </div>
          <div className="glass rounded-xl p-3">
            <div className="mb-2 text-xs font-bold text-muted">{L('اختبار كل التأثيرات بدون بث', 'Test every effect without going live')}</div>
            <div className="flex flex-wrap gap-1.5">
              {game?.meta.effects.map((e) => (
                <button key={e.id} onClick={() => hub?.send({ t: 'control', a: 'effect.test', v: { effect: e.id, strength: 1, durationMs: e.defaultDurationMs || 5000 } })} className={cx('rounded-lg px-2.5 py-1.5 text-xs font-bold transition hover:-translate-y-0.5', e.team === 'helpers' ? 'bg-neon/10 text-neon' : e.team === 'saboteurs' ? 'bg-danger/10 text-danger' : 'bg-violet/10 text-violet')}>
                  {tr(locale, e.name)}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">{tr(locale, game?.meta.controls ?? { ar: '', en: '' })}</p>
          </div>
          <MetricsGrid m={state?.metrics} locale={locale} />
        </div>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap gap-1.5">
            {tabs.map(([k, l]) => (
              <button key={k} onClick={() => { setTab(k); history.replaceState(null, '', `#${k}`); }} className={cx('rounded-xl px-3.5 py-2 text-sm font-bold transition', tab === k ? 'grad-bg text-ink' : 'bg-white/5 text-muted hover:text-white')}>{l}</button>
            ))}
          </div>
          <div id={tab}>
            {tab === 'sim' && <SimulatorPanel locale={locale} hub={hub} sim={sim} stress={stress} />}
            {tab === 'rules' && (
              <RulesEditor
                locale={locale}
                gameId={data.gameId}
                rules={data.rulesByGame[data.gameId] ?? []}
                teams={data.teamsByGame[data.gameId] ?? {}}
                hub={hub}
                onRules={(r) => set({ rulesByGame: { ...data.rulesByGame, [data.gameId]: r } })}
                onTeams={(t) => set({ teamsByGame: { ...data.teamsByGame, [data.gameId]: t } })}
              />
            )}
            {tab === 'alerts' && <AlertsPanel locale={locale} rules={data.alertRules} onChange={(r) => set({ alertRules: r })} hub={hub} />}
            {tab === 'overlays' && <OverlaysPanel locale={locale} items={data.overlays} onChange={(o) => set({ overlays: o })} state={state} hub={hub} initialType={initialOverlay} />}
            {tab === 'log' && <LogPanel locale={locale} events={events} audit={audit} hub={hub} />}
            {tab === 'connections' && (
              <div className="space-y-5">
                <ConnectionsList state={state} locale={locale} />
                {hub?.mode === 'ws' && desktop ? <><ConnectSetup locale={locale} hub={hub} /><Notice tone="neon">{L('الاتصالات تُدار من برنامج الكمبيوتر (الإعدادات ← الاتصالات) وتعمل حتى لو أُغلقت هذه النافذة.', 'Connections are managed by the desktop app and keep running even if this window closes.')}</Notice></> : <ConnectSetup locale={locale} hub={hub} />}
              </div>
            )}
            {tab === 'perf' && (
              <div className="space-y-5">
                <div className="grid grid-cols-3 gap-2 font-tech">
                  <div className="glass rounded-xl p-3"><div className="text-xs text-muted">FPS</div><div className="text-2xl font-bold text-neon">{fps.fps}</div></div>
                  <div className="glass rounded-xl p-3"><div className="text-xs text-muted">{L('دقة الرسم', 'Render scale')}</div><div className="text-2xl font-bold">{fps.scale}x</div></div>
                  <div className="glass rounded-xl p-3"><div className="text-xs text-muted">{L('تأثيرات مطبقة', 'Effects applied')}</div><div className="text-2xl font-bold">{fps.applied}</div></div>
                </div>
                {sysMetrics ? (
                  <pre dir="ltr" className="glass overflow-auto rounded-xl p-3 font-tech text-xs">{JSON.stringify(sysMetrics, null, 2)}</pre>
                ) : (
                  <Notice>{L('مراقبة CPU وGPU وRAM تعمل داخل برنامج الكمبيوتر. في المتصفح نعرض FPS ودقة الرسم التكيفية وزمن استجابة المحرك.', 'CPU/GPU/RAM monitoring runs inside the desktop app. In the browser we show FPS, adaptive render scale and engine latency.')}</Notice>
                )}
                <EngineSettingsPanel locale={locale} value={data.engine} onChange={(e) => set({ engine: e })} />
                <Notice>{L('الأوضاع: اقتصادي (30 إطار، جسيمات أقل، بدون توهج) • متوازن • احترافي (دقة عالية وجسيمات كاملة). العرض التكيفي يخفض الدقة تلقائياً إذا انخفض معدل الإطارات.', 'Modes: Economy (30fps, fewer particles, no glow) • Balanced • Pro (high resolution, full particles). Adaptive rendering lowers resolution automatically if frame rate drops.')}</Notice>
              </div>
            )}
            {tab === 'desktop' && <DesktopPanel locale={locale} />}
            {tab === 'remote' && (
              <div className="space-y-4">
                {desktop ? (
                  <>
                    <Btn onClick={async () => setPairing((await window.batootDesktop!.invoke('pairing.create')) as never)}>{L('إنشاء رمز QR مؤقت', 'Create temporary QR')}</Btn>
                    {pairing && (
                      <div className="glass inline-block rounded-2xl p-5 text-center">
                        <img src={pairing.qr} alt="QR" className="mx-auto h-56 w-56 rounded-xl bg-white p-2" />
                        <div className="mt-3 text-sm text-muted">{L('صالح لمدة دقيقتين ولاستخدام واحد', 'Valid for 2 minutes, single use')}</div>
                        <code dir="ltr" className="mt-2 block font-tech text-xs text-neon">{pairing.url}</code>
                      </div>
                    )}
                  </>
                ) : (
                  <Notice tone="gold">{L('التحكم من الجوال يتطلب برنامج الكمبيوتر: الجوال يتصل به مباشرة عبر شبكة الواي فاي المنزلية برمز QR مؤقت وآمن، فلا تمر الأوامر عبر الإنترنت.', 'Phone control requires the desktop app: your phone connects to it directly over home Wi-Fi using a secure temporary QR code, so commands never leave your network.')}</Notice>
                )}
                <a href={`/${locale}/remote/`} target="_blank" className="text-sm font-bold text-neon underline">{L('معاينة واجهة الجوال ↗', 'Preview phone UI ↗')}</a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
