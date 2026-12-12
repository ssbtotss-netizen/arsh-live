'use client';
import { useEffect, useRef, useState } from 'react';
import { ALERT_DESIGNS } from '@batoot/games';
import { ANIMATIONS, VIDEOS, type AlertRule, type HubState, type OverlayStyle, type Trigger } from '@batoot/shared';
import { CloudRelayConnector, TwitchConnector, YouTubeConnector } from '@batoot/connectors';
import { api, errorText, type Me, wsUrl } from '@/lib/api';
import { sourceParams, type HubClient } from '@/lib/hub';
import { tr, type Locale } from '@/i18n';
import { AlertStage, sampleAlert, type AlertStageHandle } from '../alert-stage';
import { OVERLAY_TYPES, OverlayView } from '../overlay-view';
import { Badge, Btn, Notice, cx } from '../ui';
import { TriggerEditor } from './rules-editor';
import type { OverlayItem } from './store';

const inp = 'h-9 rounded-lg border border-white/10 bg-black/40 px-2.5 text-sm outline-none focus:border-neon/60';
const designName = (id: string, locale: Locale) => {
  const p = [...ANIMATIONS, ...VIDEOS].find((x) => x.id === id);
  return p ? tr(locale, p.name) : id;
};
export const b64 = (o: unknown) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function Copy({ text, locale }: { text: string; locale: Locale }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <code dir="ltr" className="flex-1 truncate rounded-lg bg-black/50 px-3 py-2 font-tech text-xs text-neon">{text}</code>
      <Btn size="sm" variant="soft" onClick={() => navigator.clipboard?.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1500); })}>{ok ? '✓' : tr(locale, { ar: 'نسخ', en: 'Copy' })}</Btn>
    </div>
  );
}

export function AlertsPanel({ locale, rules, onChange, hub }: { locale: Locale; rules: Partial<AlertRule>[]; onChange: (r: Partial<AlertRule>[]) => void; hub: HubClient | null }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const stage = useRef<AlertStageHandle>(null);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    if (!hub) return;
    return hub.on((m) => {
      if (m.t === 'alert') stage.current?.play(m.a);
      if (m.t === 'control' && m.a === 'alerts.skip') stage.current?.skip();
    });
  }, [hub]);
  const upd = (i: number, r: Partial<AlertRule>) => onChange(rules.map((x, k) => (k === i ? r : x)));
  const upload = (i: number, kind: 'media' | 'sound', f: File) => {
    const url = URL.createObjectURL(f);
    const r = rules[i];
    if (kind === 'media') upd(i, { ...r, design: r.design ?? 'neon-pulse', media: { url, kind: f.type.startsWith('video') ? 'video' : 'image' } });
    else upd(i, { ...r, soundUrl: url });
  };
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_420px]">
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Btn size="sm" onClick={() => onChange([...rules, { id: `al-${Date.now().toString(36)}`, trigger: { kind: 'follow' }, design: 'neon-pulse', title: '{name}', durationMs: 5000, volume: 0.8, priority: 5 }])}>+ {L('تنبيه جديد', 'New alert')}</Btn>
          <Btn size="sm" variant="soft" onClick={() => hub?.send({ t: 'control', a: 'alerts.skip' })}>⏭ {L('تخطي الحالي', 'Skip current')}</Btn>
          <Btn size="sm" variant={muted ? 'danger' : 'soft'} onClick={() => { setMuted(!muted); hub?.send({ t: 'control', a: muted ? 'alerts.unmute' : 'alerts.mute' }); }}>{muted ? '🔇' : '🔊'} {muted ? L('التنبيهات موقوفة', 'Alerts muted') : L('إيقاف التنبيهات', 'Mute alerts')}</Btn>
        </div>
        {rules.map((r, i) => (
          <div key={r.id} className="glass space-y-2.5 rounded-xl p-3">
            <div className="flex flex-wrap items-center gap-2">
              <input type="checkbox" className="accent-[#39FF88]" checked={r.enabled !== false} onChange={(e) => upd(i, { ...r, enabled: e.target.checked })} />
              <TriggerEditor t={(r.trigger ?? { kind: 'follow' }) as Trigger} locale={locale} onChange={(t) => upd(i, { ...r, trigger: t })} />
              <button className="ms-auto rounded-lg bg-white/5 px-2 py-1 text-xs text-danger" onClick={() => onChange(rules.filter((_, k) => k !== i))}>✕</button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select className={inp} value={r.design} onChange={(e) => upd(i, { ...r, design: e.target.value })}>
                {Object.keys(ALERT_DESIGNS).map((d) => <option key={d} value={d}>{designName(d, locale)}</option>)}
              </select>
              <input className={cx(inp, 'w-56')} value={r.title ?? ''} onChange={(e) => upd(i, { ...r, title: e.target.value })} placeholder="{name} {gift} {count} {amount}" />
              <label className="text-xs text-muted">{L('المدة', 'sec')}</label>
              <input type="number" className={cx(inp, 'w-16')} min={1} max={60} value={(r.durationMs ?? 5000) / 1000} onChange={(e) => upd(i, { ...r, durationMs: Math.max(1, Math.min(60, Number(e.target.value))) * 1000 })} />
              <label className="text-xs text-muted">🔊</label>
              <input type="range" min={0} max={1} step={0.05} value={r.volume ?? 0.8} onChange={(e) => upd(i, { ...r, volume: Number(e.target.value) })} />
              <label className="text-xs text-muted">{L('أولوية', 'prio')}</label>
              <input type="number" className={cx(inp, 'w-14')} min={1} max={10} value={r.priority ?? 5} onChange={(e) => upd(i, { ...r, priority: Number(e.target.value) })} />
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" className="accent-[#39FF88]" checked={!!r.topGifterOnly} onChange={(e) => upd(i, { ...r, topGifterOnly: e.target.checked })} />{L('لأعلى داعم فقط', 'Top gifter only')}</label>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="cursor-pointer rounded-lg bg-white/5 px-2.5 py-1.5 hover:bg-white/10">🎞 {r.media ? L('تغيير الملف', 'Change file') : 'MP4 / WebM / GIF / PNG'}<input type="file" hidden accept="video/mp4,video/webm,image/gif,image/png" onChange={(e) => e.target.files?.[0] && upload(i, 'media', e.target.files[0])} /></label>
              <label className="cursor-pointer rounded-lg bg-white/5 px-2.5 py-1.5 hover:bg-white/10">🎵 {r.soundUrl ? L('تغيير الصوت', 'Change sound') : L('ملف صوت', 'Sound file')}<input type="file" hidden accept="audio/*" onChange={(e) => e.target.files?.[0] && upload(i, 'sound', e.target.files[0])} /></label>
              {(r.media || r.soundUrl) && <button className="text-danger" onClick={() => upd(i, { ...r, media: undefined, soundUrl: undefined })}>{L('إزالة الملفات', 'Remove files')}</button>}
              <Btn size="sm" variant="soft" onClick={() => stage.current?.play({ ...sampleAlert(r.design ?? 'neon-pulse', locale), title: (r.title ?? '{name}').replace('{name}', 'نوره').replace('{gift}', 'Lion').replace('{count}', '1').replace('{amount}', '50 SAR'), durationMs: r.durationMs ?? 5000, volume: r.volume ?? 0.8, media: r.media, soundUrl: r.soundUrl })}>▶ {L('معاينة', 'Preview')}</Btn>
            </div>
          </div>
        ))}
        <Notice>{L('الملفات المرفوعة هنا تبقى في هذا المتصفح فقط. في برنامج الكمبيوتر تُنسخ للمجلد المحلي وتعمل كمصدر متصفح في OBS.', 'Files uploaded here stay in this browser only. In the desktop app they are copied locally and work as an OBS browser source.')}</Notice>
      </div>
      <div className="space-y-3">
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[repeating-conic-gradient(#111_0%_25%,#191919_0%_50%)] bg-[length:24px_24px]">
          <AlertStage ref={stage} locale={locale} />
        </div>
        <div className="text-xs text-muted">{L('رابط صندوق التنبيهات (مصدر متصفح):', 'Alert box link (browser source):')}</div>
        <Copy text={`${origin}/${locale}/alert-box/?x=1${sourceParams()}`} locale={locale} />
      </div>
    </div>
  );
}

const COLORS: (keyof OverlayStyle)[] = ['primary', 'secondary', 'text', 'background'];

export function OverlaysPanel({ locale, items, onChange, state, hub, initialType }: { locale: Locale; items: OverlayItem[]; onChange: (i: OverlayItem[]) => void; state: HubState | null; hub: HubClient | null; initialType?: string }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const [sel, setSel] = useState(items[0]?.id);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (initialType && !items.some((x) => x.type === initialType)) {
      const it = { id: `ov-${Date.now().toString(36)}`, type: initialType, name: initialType, style: {} };
      onChange([...items, it]);
      setSel(it.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialType]);
  const cur = items.find((x) => x.id === sel) ?? items[0];
  const update = (patch: Partial<OverlayItem>) => {
    if (!cur) return;
    const next = { ...cur, ...patch };
    onChange(items.map((x) => (x.id === cur.id ? next : x)));
    // التحديث الفوري للمصادر المفتوحة بدون إعادة إضافة الرابط
    hub?.send({ t: 'overlayConfig', id: next.id, config: { type: next.type, name: next.name, style: next.style as OverlayStyle } });
    if (next.cloud) api(`/overlays/${next.cloud.id}`, { method: 'PATCH', body: { name: next.name, style: next.style } }).catch(() => undefined);
  };
  const saveCloud = async () => {
    if (!cur) return;
    setMsg('');
    try {
      await api<Me>('/auth/me');
      const r = await api<{ id: string; token: string }>('/overlays', { body: { type: cur.type, name: cur.name, style: cur.style } });
      update({ cloud: r });
    } catch (e) {
      setMsg(errorText(e, locale === 'ar'));
    }
  };
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const isDesktop = typeof window !== 'undefined' && (!!window.batootDesktop || window.location.port === '47821');
  const localUrl = cur ? `${origin}/${locale}/overlay/?type=${cur.type}&id=${cur.id}&s=${b64(cur.style)}${sourceParams()}` : '';
  const cloudUrl = cur?.cloud ? `${origin}/${locale}/overlay/?id=${cur.cloud.id}&k=${cur.cloud.token}&cloud=1` : '';
  const st = cur?.style ?? {};
  return (
    <div className="grid gap-5 xl:grid-cols-[260px_1fr_1fr]">
      <div className="space-y-2">
        <select className={cx(inp, 'w-full')} defaultValue="" onChange={(e) => {
          if (!e.target.value) return;
          const it = { id: `ov-${Date.now().toString(36)}`, type: e.target.value, name: e.target.selectedOptions[0].text, style: {} };
          onChange([...items, it]);
          setSel(it.id);
          e.target.value = '';
        }}>
          <option value="">+ {L('أوفرلاي جديد…', 'New overlay…')}</option>
          {OVERLAY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        {items.map((x) => (
          <button key={x.id} onClick={() => setSel(x.id)} className={cx('flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-sm', x.id === cur?.id ? 'bg-neon/10 text-neon' : 'bg-white/5 hover:bg-white/10')}>
            <span className="truncate font-bold">{x.name}</span>
            {x.cloud && <Badge tone="cyan">cloud</Badge>}
          </button>
        ))}
      </div>
      {cur && (
        <div className="space-y-3">
          <input className={cx(inp, 'w-full')} value={cur.name} onChange={(e) => update({ name: e.target.value })} />
          <div className="flex flex-wrap gap-3">
            {COLORS.map((k) => (
              <label key={k} className="flex flex-col items-center gap-1 text-xs text-muted">
                {k}
                <input type="color" value={(st[k] as string) ?? { primary: '#39FF88', secondary: '#B46BFF', text: '#FFFFFF', background: '#0B0C12' }[k as string]} onChange={(e) => update({ style: { ...st, [k]: e.target.value.toUpperCase() } })} className="h-9 w-12 cursor-pointer rounded border-0 bg-transparent" />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs text-muted">
            <label className="flex flex-col gap-1">{L('الشفافية', 'Opacity')}<input type="range" min={0} max={1} step={0.05} value={st.opacity ?? 0.85} onChange={(e) => update({ style: { ...st, opacity: Number(e.target.value) } })} /></label>
            <label className="flex flex-col gap-1">{L('الحجم', 'Size')}<input type="range" min={0.5} max={2.5} step={0.05} value={st.scale ?? 1} onChange={(e) => update({ style: { ...st, scale: Number(e.target.value) } })} /></label>
            <label className="flex flex-col gap-1">{L('الخط', 'Font')}<select className={inp} value={st.font ?? 'alexandria'} onChange={(e) => update({ style: { ...st, font: e.target.value as OverlayStyle['font'] } })}><option value="alexandria">Alexandria</option><option value="plex">IBM Plex Arabic</option><option value="chakra">Chakra Petch</option></select></label>
            <label className="flex flex-col gap-1">{L('الاتجاه', 'Direction')}<select className={inp} value={st.direction ?? 'rtl'} onChange={(e) => update({ style: { ...st, direction: e.target.value as 'rtl' } })}><option value="rtl">RTL</option><option value="ltr">LTR</option></select></label>
            <label className="flex flex-col gap-1">{L('التخطيط', 'Layout')}<select className={inp} value={st.layout ?? 'column'} onChange={(e) => update({ style: { ...st, layout: e.target.value as 'column' } })}><option value="column">{L('عمود', 'Column')}</option><option value="row">{L('صف', 'Row')}</option><option value="grid">{L('شبكة', 'Grid')}</option></select></label>
            <label className="flex flex-col gap-1">{L('الحركة', 'Animation')}<select className={inp} value={st.animation ?? 'slide'} onChange={(e) => update({ style: { ...st, animation: e.target.value as 'slide' } })}><option value="slide">slide</option><option value="pop">pop</option><option value="glow">glow</option><option value="none">none</option></select></label>
            <label className="flex flex-col gap-1">{L('عدد العناصر', 'Items')}<input type="number" min={1} max={20} className={inp} value={st.maxItems ?? 5} onChange={(e) => update({ style: { ...st, maxItems: Number(e.target.value) } })} /></label>
            <label className="flex flex-col gap-1">{L('العنوان', 'Title')}<input className={inp} value={st.title ?? ''} onChange={(e) => update({ style: { ...st, title: e.target.value } })} /></label>
          </div>
          <div className="space-y-2 pt-2">
            <div className="text-xs font-bold text-muted">{isDesktop ? L('رابط مصدر المتصفح (من البرنامج):', 'Browser source link (from the app):') : L('رابط المعاينة في هذا المتصفح:', 'Preview link in this browser:')}</div>
            <Copy text={localUrl} locale={locale} />
            {cloudUrl ? (
              <>
                <div className="text-xs font-bold text-muted">{L('الرابط السحابي (يعمل من أي جهاز):', 'Cloud link (works from any device):')}</div>
                <Copy text={cloudUrl} locale={locale} />
              </>
            ) : (
              <Btn size="sm" variant="soft" onClick={saveCloud}>☁ {L('احفظ سحابياً واحصل على رابط دائم', 'Save to cloud for a permanent link')}</Btn>
            )}
            {msg && <Notice tone="danger">{msg}</Notice>}
          </div>
          <button className="text-xs text-danger" onClick={() => onChange(items.filter((x) => x.id !== cur.id))}>{L('حذف الأوفرلاي', 'Delete overlay')}</button>
        </div>
      )}
      {cur && (
        <div className="grid min-h-[320px] place-items-center overflow-auto rounded-2xl border border-white/10 bg-[repeating-conic-gradient(#111_0%_25%,#191919_0%_50%)] bg-[length:24px_24px] p-6">
          <OverlayView type={cur.type} style={cur.style} state={state} locale={locale} preview={!state} />
        </div>
      )}
    </div>
  );
}

/** ربط المنصات من المتصفح: Twitch وYouTube رسمياً عبر OAuth، وKick/TikTok عبر خادم المنصة */
export function ConnectSetup({ locale, hub }: { locale: Locale; hub: HubClient | null }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const [twitchId, setTwitchId] = useState('');
  const [googleId, setGoogleId] = useState('');
  const [log, setLog] = useState<string[]>([]);
  const running = useRef<{ stop(): void }[]>([]);
  const ingest = (e: unknown) => hub?.send({ t: 'cmd', c: 'ingest', event: e });
  const status = (s: never) => hub?.send({ t: 'cmd', c: 'connection', status: s });
  useEffect(() => {
    setTwitchId(localStorage.getItem('batoot.twitch.client') ?? '');
    setGoogleId(localStorage.getItem('batoot.google.client') ?? '');
    const h = new URLSearchParams(window.location.hash.slice(1));
    const tok = h.get('access_token');
    const state = h.get('state');
    if (tok && state) {
      sessionStorage.setItem(`batoot.token.${state}`, tok);
      history.replaceState(null, '', window.location.pathname + window.location.search);
      // داخل البرنامج: نسلم الرمز للبرنامج ليحفظه مشفراً ويشغّل الاتصال في الخلفية
      if (window.batootDesktop) {
        const cfg = state === 'twitch' ? { twitch: { clientId: localStorage.getItem('batoot.twitch.client') ?? '', token: tok } } : { youtube: { token: tok } };
        window.batootDesktop.invoke('connectors.set', cfg).then(() => setLog((l) => [`${state}: saved to desktop app`, ...l]));
      }
    }
    return () => running.current.forEach((c) => c.stop());
  }, []);
  const redirect = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const startTwitch = () => {
    const tok = sessionStorage.getItem('batoot.token.twitch');
    if (!tok) {
      localStorage.setItem('batoot.twitch.client', twitchId);
      window.location.href = `https://id.twitch.tv/oauth2/authorize?${new URLSearchParams({ client_id: twitchId, redirect_uri: redirect, response_type: 'token', scope: 'moderator:read:followers channel:read:subscriptions bits:read user:read:chat', state: 'twitch' })}`;
      return;
    }
    const c = new TwitchConnector({ clientId: twitchId, accessToken: tok }, ingest, (s) => { status(s as never); setLog((l) => [`twitch: ${s.state} ${s.detail ?? ''}`, ...l].slice(0, 8)); });
    running.current.push(c);
    c.start();
  };
  const startYouTube = () => {
    const tok = sessionStorage.getItem('batoot.token.youtube');
    if (!tok) {
      localStorage.setItem('batoot.google.client', googleId);
      window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: googleId, redirect_uri: redirect, response_type: 'token', scope: 'https://www.googleapis.com/auth/youtube.readonly', state: 'youtube' })}`;
      return;
    }
    const c = new YouTubeConnector({ accessToken: tok, minIntervalMs: 3000 }, ingest, (s) => { status(s as never); setLog((l) => [`youtube: ${s.state} ${s.detail ?? ''}`, ...l].slice(0, 8)); });
    running.current.push(c);
    c.start();
  };
  const startCloud = () => {
    const url = wsUrl();
    const c = new CloudRelayConnector({ url, token: 'cookie' }, ingest, (s) => { status(s as never); setLog((l) => [`${s.platform}: ${s.state} ${s.detail ?? ''}`, ...l].slice(0, 8)); });
    running.current.push(c);
    c.start();
  };
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="glass space-y-2 rounded-xl p-4">
        <div className="flex items-center justify-between"><span className="font-tech text-lg font-bold">Twitch</span><Badge tone="violet">EventSub</Badge></div>
        <p className="text-xs text-muted">{L('أنشئ تطبيقاً في dev.twitch.tv وأضف رابط هذه الصفحة كـ Redirect URL ثم الصق Client ID.', 'Create an app at dev.twitch.tv, add this page as Redirect URL, then paste the Client ID.')}</p>
        <div className="flex gap-2"><input dir="ltr" className={cx(inp, 'flex-1')} placeholder="Client ID" value={twitchId} onChange={(e) => setTwitchId(e.target.value)} /><Btn size="sm" disabled={!twitchId} onClick={startTwitch}>{L('اتصال', 'Connect')}</Btn></div>
      </div>
      <div className="glass space-y-2 rounded-xl p-4">
        <div className="flex items-center justify-between"><span className="font-tech text-lg font-bold">YouTube Live</span><Badge tone="cyan">Data API v3</Badge></div>
        <p className="text-xs text-muted">{L('أنشئ OAuth Client (Web) في Google Cloud مع صلاحية youtube.readonly وأضف هذه الصفحة كرابط إعادة توجيه.', 'Create a Web OAuth client in Google Cloud with youtube.readonly and add this page as redirect URI.')}</p>
        <div className="flex gap-2"><input dir="ltr" className={cx(inp, 'flex-1')} placeholder="Google OAuth Client ID" value={googleId} onChange={(e) => setGoogleId(e.target.value)} /><Btn size="sm" disabled={!googleId} onClick={startYouTube}>{L('اتصال', 'Connect')}</Btn></div>
      </div>
      <div className="glass space-y-2 rounded-xl p-4 lg:col-span-2">
        <div className="flex items-center justify-between"><span className="font-tech text-lg font-bold">Kick + TikTok LIVE</span><Badge tone="gold">{L('عبر خادم المنصة', 'Via platform server')}</Badge></div>
        <p className="text-xs leading-relaxed text-muted">
          {L('Kick: اربط قناتك من لوحة التحكم (OAuth الرسمي) لتصل الأحداث عبر Webhooks موقّعة. TikTok: لا توجد واجهة رسمية عامة لقراءة أحداث البث، لذلك تستقبل المنصة أحداث TikTok فقط من مصدر مصرّح (مزوّد مرخّص أو وصول رسمي) عبر مفتاح المصدر من لوحة التحكم.', 'Kick: link your channel from the dashboard (official OAuth) to receive signed webhooks. TikTok: there is no public official API for LIVE events, so the platform only accepts TikTok events from an authorized source (licensed provider or official access) using your relay key from the dashboard.')}
        </p>
        <Btn size="sm" onClick={startCloud}>{L('استقبال الأحداث من الخادم', 'Receive events from server')}</Btn>
      </div>
      {log.length > 0 && <ul className="font-tech text-xs text-muted lg:col-span-2">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>}
    </div>
  );
}
