'use client';
import { useState } from 'react';
import { SIM_GIFTS, TIER_COLORS, type EngineMetrics, type EngineSettings, type HubState, type LiveEvent } from '@batoot/shared';
import type { HubClient } from '@/lib/hub';
import { tr, type Locale } from '@/i18n';
import { GiftIcon } from '../gift-icon';
import { Badge, Btn, Notice, cx } from '../ui';

const inp = 'h-9 rounded-lg border border-white/10 bg-black/40 px-2.5 text-sm outline-none focus:border-neon/60';

export function SimulatorPanel({ locale, hub, sim, stress }: { locale: Locale; hub: HubClient | null; sim: { offline: boolean; backlog: number }; stress: { p: number; report?: any } | null }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const [count, setCount] = useState(1);
  const [streak, setStreak] = useState(false);
  const [name, setName] = useState('');
  const [text, setText] = useState('!help');
  const [eps, setEps] = useState(500);
  const [dur, setDur] = useState(10);
  const send = (action: string, args: Record<string, unknown> = {}) => hub?.send({ t: 'cmd', c: 'sim', action: action as never, args: { ...args, ...(name ? { name } : {}) } });
  return (
    <div className="space-y-5">
      <Notice tone="gold">{L('كل أحداث المحاكي معلّمة «تجريبي» وتُحتسب في لوحة منفصلة — لا تدخل إحصائيات البث الحقيقية.', 'All simulator events are flagged “test” and counted on a separate board — never in real stream stats.')}</Notice>
      <div className="flex flex-wrap items-center gap-2">
        <input className={cx(inp, 'w-40')} placeholder={L('اسم المشاهد (اختياري)', 'Viewer name (optional)')} value={name} onChange={(e) => setName(e.target.value)} />
        <span className="text-sm text-muted">{L('العدد', 'Count')}</span>
        {[1, 5, 10, 50].map((n) => (
          <button key={n} onClick={() => setCount(n)} className={cx('rounded-lg px-3 py-1.5 font-tech text-sm font-bold', count === n ? 'grad-bg text-ink' : 'bg-white/5 text-muted')}>×{n}</button>
        ))}
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" className="accent-[#39FF88]" checked={streak} onChange={(e) => setStreak(e.target.checked)} />{L('كسلسلة متكررة (combo)', 'As a combo streak')}</label>
      </div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {SIM_GIFTS.map((g) => (
          <button key={g.id} onClick={() => send(streak ? 'streak' : 'gift', { gift: g.id, count })} className="flex flex-col items-center gap-1 rounded-xl border border-white/5 bg-black/30 p-2 transition hover:-translate-y-0.5 hover:border-white/20 active:scale-95">
            <GiftIcon icon={g.icon} size={34} />
            <span className="text-[11px] font-bold" style={{ color: TIER_COLORS[g.tier] }}>{g.name[locale]}</span>
            <span className="font-tech text-[10px] text-muted">{g.value}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Btn size="sm" variant="soft" onClick={() => send('likes', { count: 100 * count })}>👆 {L('تكبيس', 'Taps')} ×{100 * count}</Btn>
        <Btn size="sm" variant="soft" onClick={() => send('follow')}>➕ {L('متابعة', 'Follow')}</Btn>
        <Btn size="sm" variant="soft" onClick={() => send('share')}>↗ {L('مشاركة', 'Share')}</Btn>
        <Btn size="sm" variant="soft" onClick={() => send('subscribe')}>⭐ {L('اشتراك', 'Subscribe')}</Btn>
        <Btn size="sm" variant="soft" onClick={() => send('donation', { amount: 10 * count, currency: 'SAR', text: L('دعم من المحاكي', 'Simulator donation') })}>💰 {L('دونيشن', 'Donation')} {10 * count} SAR</Btn>
        <Btn size="sm" variant="soft" onClick={() => send('join')}>🚪 {L('دخول مشاهد', 'Viewer joins')}</Btn>
        <Btn size="sm" variant="soft" onClick={() => send('multi')}>🎁 {L('هدايا مختلفة معاً', 'Mixed gifts at once')}</Btn>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input className={cx(inp, 'w-48')} value={text} onChange={(e) => setText(e.target.value)} />
        <Btn size="sm" variant="soft" onClick={() => send('comment', { text })}>💬 {L('أرسل تعليق', 'Send comment')}</Btn>
        <span className="text-xs text-muted">{L('جرّب: !help ، مخرب ، !join ، جدف ، !نيترو', 'Try: !help, مخرب, !join, جدف, !نيترو')}</span>
      </div>
      <div className="glass rounded-xl p-4">
        <div className="mb-3 font-bold">{L('محاكاة الشبكة', 'Network simulation')}</div>
        <div className="flex flex-wrap items-center gap-2">
          <Btn size="sm" variant={sim.offline ? 'danger' : 'soft'} onClick={() => send(sim.offline ? 'reconnect' : 'disconnect', { delayMs: 30000 })}>
            {sim.offline ? `🔌 ${L('إعادة الاتصال', 'Reconnect')} (${sim.backlog})` : `✂ ${L('قطع الاتصال', 'Disconnect')}`}
          </Btn>
          <span className="text-sm text-muted">{sim.offline ? L('الأحداث تتراكم الآن — عند العودة ستصل متأخرة 30 ثانية ويطبق عليها نظام الأحداث المتأخرة.', 'Events are piling up — on reconnect they arrive 30s late and the late-event policy applies.') : L('اقطع الاتصال ثم أرسل هدايا لاختبار سلوك العودة.', 'Disconnect, send gifts, then reconnect to test recovery.')}</span>
        </div>
      </div>
      <div className="glass rounded-xl p-4">
        <div className="mb-3 font-bold">{L('اختبار الضغط (Stress Test)', 'Stress test')}</div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-muted">{L('حدث/ثانية', 'events/sec')}<input type="number" className={cx(inp, 'w-28')} value={eps} min={10} max={20000} onChange={(e) => setEps(Number(e.target.value))} /></label>
          <label className="flex flex-col gap-1 text-xs text-muted">{L('المدة (ث)', 'seconds')}<input type="number" className={cx(inp, 'w-24')} value={dur} min={1} max={600} onChange={(e) => setDur(Number(e.target.value))} /></label>
          <Btn size="sm" disabled={!!stress && stress.p < 1} onClick={() => hub?.send({ t: 'cmd', c: 'stress', eventsPerSecond: eps, durationMs: dur * 1000 })}>⚡ {L('ابدأ الاختبار', 'Run')}</Btn>
          {stress && stress.p < 1 && <div className="h-2 w-48 overflow-hidden rounded-full bg-white/10"><div className="h-full grad-bg" style={{ width: `${stress.p * 100}%` }} /></div>}
        </div>
        {stress?.report && (
          <div className="mt-4 grid gap-2 text-sm sm:grid-cols-4">
            <Stat k={L('مرسل', 'Sent')} v={stress.report.sent} />
            <Stat k={L('تكرار مُدخل', 'Dups injected')} v={stress.report.duplicatesInjected} />
            <Stat k={L('تكرار مكتشف', 'Dups caught')} v={stress.report.after.duplicates - stress.report.before.duplicates} />
            <Stat k="p95" v={`${stress.report.after.latencyP95}ms`} />
            <div className="sm:col-span-4"><Badge tone={stress.report.passed ? 'neon' : 'danger'}>{stress.report.passed ? L('اجتاز', 'Passed') : L('يحتاج مراجعة', 'Needs review')}</Badge> <span className="text-muted">{stress.report.notes.join(' • ')}</span></div>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ k, v, tone }: { k: string; v: string | number; tone?: string }) {
  return (
    <div className="rounded-lg bg-black/30 px-3 py-2">
      <div className="text-[11px] text-muted">{k}</div>
      <div className="font-tech text-lg font-bold" style={{ color: tone }}>{v}</div>
    </div>
  );
}

export function MetricsGrid({ m, locale }: { m: EngineMetrics | undefined; locale: Locale }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  if (!m) return null;
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      <Stat k={L('مستلم', 'Received')} v={m.received} />
      <Stat k={L('معالج', 'Processed')} v={m.processed} />
      <Stat k={L('مكرر', 'Duplicates')} v={m.duplicates} tone="#FFC94D" />
      <Stat k={L('متأخر', 'Late')} v={m.stale} tone="#FFC94D" />
      <Stat k={L('مدموج', 'Merged')} v={m.merged} tone="#B46BFF" />
      <Stat k={L('منفّذ', 'Executed')} v={m.executed} tone="#39FF88" />
      <Stat k={L('فاشل', 'Failed')} v={m.failed} tone="#FF4D6D" />
      <Stat k={L('منتهي', 'Expired')} v={m.expired} />
      <Stat k={L('محذوف', 'Dropped')} v={m.dropped} />
      <Stat k={L('الطابور', 'Queue')} v={m.queueDepth} />
      <Stat k="p50" v={`${m.latencyP50}ms`} />
      <Stat k="p95" v={`${m.latencyP95}ms`} tone={m.latencyP95 > 100 ? '#FF4D6D' : '#39FF88'} />
      <Stat k="max" v={`${m.latencyMax}ms`} />
      <Stat k={L('انتظار مقصود p95', 'Cooldown wait p95')} v={`${(m.heldWaitP95 / 1000).toFixed(1)}s`} tone="#8B90A6" />
      <Stat k={L('حدث/ث', 'Events/s')} v={m.eventsPerSec} />
      <Stat k={L('تأثير/ث', 'Effects/s')} v={m.effectsPerSec} />
    </div>
  );
}

export function EngineSettingsPanel({ locale, value, onChange }: { locale: Locale; value: Partial<EngineSettings>; onChange: (v: Partial<EngineSettings>) => void }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const n = (k: keyof EngineSettings, label: string, def: number, min: number, max: number) => (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {label}
      <input type="number" className={cx(inp, 'w-32')} value={(value[k] as number | undefined) ?? def} min={min} max={max} onChange={(e) => onChange({ ...value, [k]: Math.min(max, Math.max(min, Number(e.target.value))) })} />
    </label>
  );
  return (
    <div className="flex flex-wrap items-end gap-3">
      {n('maxEffectsPerSecond', L('أقصى تأثير/ثانية', 'Max effects/sec'), 8, 0.5, 200)}
      {n('maxQueue', L('حجم الطابور', 'Queue size'), 400, 10, 100000)}
      {n('maxEventAgeMs', L('عمر الحدث الأقصى (ms)', 'Max event age (ms)'), 20000, 1000, 600000)}
      {n('effectTtlMs', L('صلاحية التأثير (ms)', 'Effect TTL (ms)'), 30000, 1000, 600000)}
      {n('maxMergedStrength', L('أقصى قوة بعد الدمج', 'Max merged strength'), 10, 1, 100)}
      <label className="flex flex-col gap-1 text-xs text-muted">
        {L('الأحداث المتأخرة بعد الانقطاع', 'Late events after outage')}
        <select className={inp} value={value.staleEffects ?? 'merge'} onChange={(e) => onChange({ ...value, staleEffects: e.target.value as EngineSettings['staleEffects'] })}>
          <option value="merge">{L('دمجها في تأثير واحد', 'Merge into one effect')}</option>
          <option value="drop">{L('احتسابها بدون تأثير', 'Count without effects')}</option>
          <option value="play">{L('تشغيلها (غير موصى)', 'Play them (not advised)')}</option>
        </select>
      </label>
    </div>
  );
}

export function LogPanel({ locale, events, audit, hub }: { locale: Locale; events: LiveEvent[]; audit: { at: number; kind: string; detail: string }[]; hub: HubClient | null }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const [tab, setTab] = useState<'events' | 'audit'>('events');
  return (
    <div>
      <div className="mb-3 flex gap-2">
        <button onClick={() => setTab('events')} className={cx('rounded-lg px-3 py-1.5 text-sm font-bold', tab === 'events' ? 'bg-white/10' : 'text-muted')}>{L('الأحداث', 'Events')} ({events.length})</button>
        <button onClick={() => { setTab('audit'); hub?.send({ t: 'cmd', c: 'audit' }); }} className={cx('rounded-lg px-3 py-1.5 text-sm font-bold', tab === 'audit' ? 'bg-white/10' : 'text-muted')}>{L('سجل المراجعة (مكرر/متأخر/محذوف)', 'Audit (dup/late/dropped)')}</button>
      </div>
      <div className="max-h-[420px] overflow-auto rounded-xl bg-black/30 font-tech text-xs">
        {tab === 'events' ? (
          <table className="w-full">
            <tbody>
              {events.map((e) => (
                <tr key={e.id} className="border-b border-white/5">
                  <td className="px-2 py-1.5 text-muted">{e.platform}</td>
                  <td className="px-2 py-1.5">{e.type}</td>
                  <td className="px-2 py-1.5 font-sans font-bold">{e.user.name}</td>
                  <td className="px-2 py-1.5 font-sans">{e.gift ? `${e.gift.name} ×${e.gift.count}` : e.likes ? `👆${e.likes}` : e.text ?? (e.amount ? `${e.amount.value} ${e.amount.currency}` : '')}</td>
                  <td className="px-2 py-1.5">{e.team && <Badge tone={e.team === 'helpers' ? 'neon' : 'danger'}>{e.team}</Badge>}</td>
                  <td className="px-2 py-1.5">{e.test && <Badge tone="gold">test</Badge>} {e.replayed && <Badge tone="violet">late</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <ul>
            {audit.length === 0 && <li className="p-3 text-muted">{L('لا يوجد شيء للمراجعة', 'Nothing to review')}</li>}
            {audit.map((a, i) => (
              <li key={i} className="flex gap-3 border-b border-white/5 px-2 py-1.5">
                <Badge tone={a.kind === 'duplicate' ? 'gold' : a.kind === 'stale' ? 'violet' : a.kind === 'panic' ? 'danger' : 'muted'}>{a.kind}</Badge>
                <span className="font-sans">{a.detail}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function ConnectionsList({ state, locale }: { state: HubState | null; locale: Locale }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const list = state?.connections ?? [];
  const label: Record<string, string> = { connected: L('متصل', 'Connected'), connecting: L('يتصل…', 'Connecting…'), reconnecting: L('يعيد الاتصال…', 'Reconnecting…'), error: L('خطأ', 'Error'), needs_config: L('يحتاج إعداد', 'Needs setup'), disconnected: L('غير متصل', 'Disconnected'), disabled: L('معطل', 'Disabled') };
  if (!list.length) return <div className="text-sm text-muted">{L('لا توجد منصات مربوطة في هذا المحور بعد.', 'No platforms linked to this hub yet.')}</div>;
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {list.map((c) => (
        <div key={c.platform} className="glass flex items-center gap-3 rounded-xl px-3 py-2.5">
          <span className={cx('h-2.5 w-2.5 rounded-full', c.state === 'connected' ? 'bg-neon shadow-[0_0_10px_#39FF88]' : c.state === 'needs_config' || c.state === 'disconnected' ? 'bg-muted' : 'bg-gold animate-pulse')} />
          <span className="font-tech font-bold">{c.platform}</span>
          <span className="text-sm">{label[c.state]}</span>
          <span className="ms-auto truncate text-xs text-muted">{c.detail}</span>
        </div>
      ))}
    </div>
  );
}
