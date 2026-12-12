'use client';
import { useEffect, useState } from 'react';
import { GAME_MODULES } from '@batoot/games';
import { SIM_GIFTS, type HubState } from '@batoot/shared';
import { connectHub, type HubClient } from '@/lib/hub';
import { tr, type Locale } from '@/i18n';
import { GiftIcon } from './gift-icon';
import { LogoMark } from './logo';
import { cx } from './ui';

/**
 * لوحة الجوال: تُفتح بمسح رمز QR من البرنامج. الرمز مؤقت ولاستخدام واحد ويُستبدل بجلسة محلية،
 * والاتصال مباشر مع الكمبيوتر داخل نفس الشبكة.
 */
export function RemoteClient({ locale }: { locale: Locale }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const [hub, setHub] = useState<HubClient | null>(null);
  const [state, setState] = useState<HubState | null>(null);
  const [status, setStatus] = useState<'pairing' | 'connected' | 'preview' | 'failed'>('pairing');
  const [err, setErr] = useState('');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const code = q.get('pair');
    let saved = sessionStorage.getItem('batoot.remote.token');
    const go = (token: string) => {
      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const h = connectHub({ mode: 'ws', url: `${proto}://${window.location.host}/ws`, role: 'remote', token });
      h.on((m) => {
        if (m.t === 'state') {
          setState(m.s);
          setStatus('connected');
        }
        if (m.t === 'error') setErr(m.message);
      });
      setHub(h);
    };
    if (code) {
      fetch('/pair', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((j: { token: string }) => {
          sessionStorage.setItem('batoot.remote.token', j.token);
          history.replaceState(null, '', window.location.pathname);
          go(j.token);
        })
        .catch(() => {
          setStatus('failed');
          setErr(L('الرمز منتهي أو مستخدم. أنشئ رمزاً جديداً من البرنامج.', 'Code expired or used. Create a new one in the app.'));
        });
    } else if (saved) go(saved);
    else setStatus('preview');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = (a: string, v?: unknown) => hub?.send({ t: 'control', a: a as never, v });
  const game = state?.activeGame ? GAME_MODULES[state.activeGame] : undefined;
  const disabled = status !== 'connected';
  const totals = state ? (state.live.totals.gifts + state.live.totals.likes > 0 ? state.live.totals : state.test.totals) : null;

  return (
    <div className="mx-auto min-h-dvh max-w-md px-4 pb-10 pt-5">
      <div className="mb-4 flex items-center gap-3">
        <LogoMark size={36} />
        <div>
          <div className="font-display text-lg font-black">{L('التحكم من الجوال', 'Phone control')}</div>
          <div className="text-xs">
            {status === 'connected' && <span className="text-neon">● {L('متصل بالكمبيوتر', 'Connected to PC')}</span>}
            {status === 'pairing' && <span className="text-gold">{L('جارٍ الاقتران…', 'Pairing…')}</span>}
            {status === 'preview' && <span className="text-muted">{L('معاينة — امسح رمز QR من البرنامج للتحكم', 'Preview — scan the QR in the app to control')}</span>}
            {status === 'failed' && <span className="text-danger">{err}</span>}
          </div>
        </div>
      </div>

      <button disabled={disabled} onClick={() => send(state?.paused ? 'resume' : 'panic')} className={cx('mb-4 h-20 w-full rounded-2xl font-display text-2xl font-black transition active:scale-[0.98] disabled:opacity-40', state?.paused ? 'grad-bg text-ink' : 'bg-danger text-white shadow-[0_10px_40px_-10px_#FF4D6D]')}>
        {state?.paused ? `▶ ${L('استئناف التأثيرات', 'Resume effects')}` : `⛔ ${L('إيقاف طوارئ', 'Emergency stop')}`}
      </button>

      <div className="mb-4 grid grid-cols-3 gap-2">
        {[
          ['game.start', L('تشغيل', 'Start'), '▶'],
          ['game.stop', L('إيقاف', 'Stop'), '⏸'],
          ['game.reset', L('إعادة', 'Reset'), '↺'],
        ].map(([a, l, i]) => (
          <button key={a} disabled={disabled} onClick={() => send(a)} className="glass rounded-xl py-3 font-bold disabled:opacity-40">{i} {l}</button>
        ))}
      </div>

      <div className="glass mb-4 rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between text-sm font-bold">
          <span>{L('اختبار الهدايا', 'Test gifts')}</span>
          <span className="text-xs text-gold">{L('تجريبي', 'test')}</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {SIM_GIFTS.map((g) => (
            <button key={g.id} disabled={disabled} onClick={() => send('gift.test', { gift: g.id, count: 1 })} className="flex flex-col items-center rounded-xl bg-black/30 p-2 disabled:opacity-40">
              <GiftIcon icon={g.icon} size={30} />
              <span className="text-[10px] font-bold">{g.name[locale]}</span>
            </button>
          ))}
        </div>
      </div>

      {game && (
        <div className="glass mb-4 rounded-2xl p-3">
          <div className="mb-2 text-sm font-bold">{L('تفعيل التأثيرات', 'Trigger effects')} — {tr(locale, game.meta.name)}</div>
          <div className="flex flex-wrap gap-1.5">
            {game.meta.effects.map((e) => (
              <button key={e.id} disabled={disabled} onClick={() => send('effect.test', { effect: e.id, strength: 1 })} className={cx('rounded-lg px-2.5 py-1.5 text-xs font-bold disabled:opacity-40', e.team === 'helpers' ? 'bg-neon/10 text-neon' : e.team === 'saboteurs' ? 'bg-danger/10 text-danger' : 'bg-violet/10 text-violet')}>{tr(locale, e.name)}</button>
            ))}
          </div>
        </div>
      )}

      <div className="glass mb-4 space-y-3 rounded-2xl p-3">
        <div className="flex gap-2">
          <button disabled={disabled} onClick={() => send(state?.alertsMuted ? 'alerts.unmute' : 'alerts.mute')} className="flex-1 rounded-xl bg-white/5 py-2.5 text-sm font-bold disabled:opacity-40">{state?.alertsMuted ? `🔔 ${L('تشغيل التنبيهات', 'Unmute alerts')}` : `🔕 ${L('إيقاف التنبيهات', 'Mute alerts')}`}</button>
          <button disabled={disabled} onClick={() => send('alerts.skip')} className="flex-1 rounded-xl bg-white/5 py-2.5 text-sm font-bold disabled:opacity-40">⏭ {L('تخطي التنبيه', 'Skip alert')}</button>
        </div>
        <label className="flex items-center gap-3 text-sm">
          🔊
          <input type="range" min={0} max={1} step={0.05} disabled={disabled} defaultValue={state?.volume ?? 0.8} onChange={(e) => send('volume', Number(e.target.value))} className="flex-1" />
        </label>
        <div className="grid grid-cols-3 gap-2 text-xs">
          {(['economy', 'balanced', 'pro'] as const).map((p) => (
            <button key={p} disabled={disabled} onClick={() => send('perf.mode', p)} className={cx('rounded-lg py-2 font-bold disabled:opacity-40', state?.perfMode === p ? 'grad-bg text-ink' : 'bg-white/5')}>{p === 'economy' ? L('اقتصادي', 'Economy') : p === 'balanced' ? L('متوازن', 'Balanced') : L('احترافي', 'Pro')}</button>
          ))}
        </div>
      </div>

      <div className="glass rounded-2xl p-3">
        <div className="mb-2 text-sm font-bold">{L('الاتصال والإحصائيات', 'Connection & stats')}</div>
        <div className="space-y-1 text-sm">
          {!state && <div className="text-xs text-muted">{L('غير متصل بالبرنامج بعد — امسح رمز QR من «التحكم من الجوال» داخل برنامج الكمبيوتر.', 'Not connected yet — scan the QR from “Phone control” in the desktop app.')}</div>}
          {(state?.connections ?? []).map((c) => (
            <div key={c.platform} className="flex justify-between"><span className="font-tech">{c.platform}</span><span className={c.state === 'connected' ? 'text-neon' : 'text-gold'}>{c.state}</span></div>
          ))}
          {totals && (
            <div className="grid grid-cols-3 gap-2 pt-2 text-center font-tech">
              <div className="rounded-lg bg-black/30 py-2"><div className="text-lg font-bold">{totals.gifts}</div><div className="text-[10px] text-muted">{L('هدايا', 'gifts')}</div></div>
              <div className="rounded-lg bg-black/30 py-2"><div className="text-lg font-bold">{totals.likes}</div><div className="text-[10px] text-muted">{L('تكبيس', 'taps')}</div></div>
              <div className="rounded-lg bg-black/30 py-2"><div className="text-lg font-bold">{state?.metrics.latencyP95}ms</div><div className="text-[10px] text-muted">p95</div></div>
            </div>
          )}
          {state?.game && <div className="pt-1 text-xs text-muted">{state.game.levelName} • {state.game.score.toLocaleString('en')} • ❤ {state.game.hp ?? '-'}</div>}
        </div>
      </div>
    </div>
  );
}
