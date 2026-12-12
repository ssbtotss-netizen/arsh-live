'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, apiBase, errorText } from '@/lib/api';
import { tr, type Locale } from '@/i18n';
import { Badge, Btn, Field, Notice } from '../ui';

type Detected = { id: string; name: string; installDir: string; version?: string; source: string; support: string };

/** إعدادات خاصة ببرنامج الكمبيوتر: الحساب السحابي، المودات وجسر Minecraft، التحديثات */
export function DesktopPanel({ locale }: { locale: Locale }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const d = typeof window !== 'undefined' ? window.batootDesktop : undefined;
  const [msg, setMsg] = useState<{ tone: 'neon' | 'danger' | 'gold'; text: string } | null>(null);
  const [cloud, setCloud] = useState({ apiUrl: apiBase(), email: '', password: '' });
  const [games, setGames] = useState<Detected[] | null>(null);
  const [mods, setMods] = useState<{ installed: { id: string; version: string; root: string }[]; bridge: { serverDir: string; port: number; version?: string } | null; connected: boolean } | null>(null);
  const [server, setServer] = useState({ dir: '', version: '1.21.4', port: 25575 });
  const run = useCallback(async (fn: () => Promise<unknown>, ok?: string) => {
    setMsg(null);
    try {
      const r = await fn();
      if (ok) setMsg({ tone: 'neon', text: ok });
      return r;
    } catch (e) {
      setMsg({ tone: 'danger', text: e instanceof Error ? e.message : errorText(e, locale === 'ar') });
    }
  }, [locale]);
  const refresh = useCallback(() => d?.invoke('mods.list').then((r) => setMods(r as never)), [d]);
  useEffect(() => void refresh(), [refresh]);
  if (!d) return <Notice>{L('هذه الإعدادات متاحة داخل برنامج الكمبيوتر فقط.', 'These settings are available in the desktop app only.')}</Notice>;

  return (
    <div className="space-y-5">
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <div className="glass space-y-3 rounded-xl p-4">
        <div className="font-bold">{L('حساب بطوط قيمنق (لأحداث Kick وTikTok والأوفرلاي السحابي)', 'Batoot account (Kick/TikTok events & cloud overlays)')}</div>
        <div className="grid gap-2 sm:grid-cols-3">
          <Field label={L('عنوان الخادم', 'Server URL')} dir="ltr" value={cloud.apiUrl} onChange={(e) => setCloud({ ...cloud, apiUrl: e.target.value })} />
          <Field label={L('البريد', 'Email')} dir="ltr" value={cloud.email} onChange={(e) => setCloud({ ...cloud, email: e.target.value })} />
          <Field label={L('كلمة المرور', 'Password')} type="password" dir="ltr" value={cloud.password} onChange={(e) => setCloud({ ...cloud, password: e.target.value })} />
        </div>
        <Btn size="sm" onClick={() => run(async () => {
          const r = await fetch(`${cloud.apiUrl}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: cloud.email, password: cloud.password }) });
          const j = await r.json();
          if (!r.ok) throw new Error(j.message ?? 'login failed');
          await d.invoke('connectors.set', { cloud: { apiUrl: cloud.apiUrl, token: j.token } });
          setCloud({ ...cloud, password: '' });
        }, L('تم الربط بحسابك — يُحفظ الرمز مشفراً في جهازك', 'Linked — the token is stored encrypted on this device'))}>{L('ربط الحساب', 'Link account')}</Btn>
      </div>

      <div className="glass space-y-3 rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div className="font-bold">{L('المودات: اكتشاف الألعاب المثبتة', 'Mods: detect installed games')}</div>
          <Btn size="sm" variant="soft" onClick={() => run(async () => setGames((await d.invoke('mods.detect', { minecraftServers: server.dir ? [server.dir] : [] })) as Detected[]))}>{L('فحص الجهاز', 'Scan PC')}</Btn>
        </div>
        {games && (games.length ? (
          <ul className="space-y-1 text-sm">{games.map((g, i) => <li key={i} className="flex flex-wrap items-center gap-2 rounded-lg bg-black/30 px-3 py-2"><span className="font-bold">{g.name}</span><Badge tone={g.support === 'beta' ? 'neon' : 'muted'}>{g.support}</Badge><span className="font-tech text-xs text-muted">{g.version}</span><span dir="ltr" className="ms-auto truncate font-tech text-xs text-muted">{g.installDir}</span></li>)}</ul>
        ) : <div className="text-sm text-muted">{L('لم يُعثر على ألعاب مدعومة', 'No supported games found')}</div>)}
      </div>

      <div className="glass space-y-3 rounded-xl p-4">
        <div className="flex items-center gap-2 font-bold">{L('جسر Minecraft Java (داتاباك + RCON)', 'Minecraft Java bridge (datapack + RCON)')} <Badge tone={mods?.connected ? 'neon' : 'muted'}>{mods?.connected ? L('متصل', 'connected') : L('غير متصل', 'offline')}</Badge></div>
        <Notice tone="gold">{L('يُستخدم على خادمك المحلي أو خادم خاص يسمح بذلك فقط. يحفظ البرنامج نسخة من server.properties ويعيدها عند الإزالة.', 'Use only on your local server or a private one that allows it. server.properties is backed up and restored on removal.')}</Notice>
        {mods?.bridge ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span dir="ltr" className="font-tech text-xs text-muted">{mods.bridge.serverDir} • RCON :{mods.bridge.port} • {mods.bridge.version}</span>
            <Btn size="sm" onClick={() => run(() => d.invoke('mods.connectBridge').then(refresh), L('تم الاتصال بالخادم عبر RCON', 'Connected via RCON'))}>{L('اتصال', 'Connect')}</Btn>
            <Btn size="sm" variant="soft" onClick={() => run(async () => setMsg({ tone: 'neon', text: JSON.stringify(await d.invoke('mods.verify', { id: 'gg.batoot.minecraft-bridge' })) }))}>{L('فحص الملفات', 'Verify')}</Btn>
            <Btn size="sm" variant="soft" onClick={() => run(() => d.invoke('mods.repair', { id: 'gg.batoot.minecraft-bridge' }), L('تم الإصلاح', 'Repaired'))}>{L('إصلاح', 'Repair')}</Btn>
            <Btn size="sm" variant="danger" onClick={() => run(() => d.invoke('mods.uninstallBridge').then(refresh), L('تمت الإزالة واستعادة الملفات الأصلية', 'Removed and originals restored'))}>{L('إزالة', 'Uninstall')}</Btn>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-[1fr_120px_110px_auto] sm:items-end">
            <Field label={L('مجلد خادم Minecraft', 'Minecraft server folder')} dir="ltr" placeholder="C:\\mc-server" value={server.dir} onChange={(e) => setServer({ ...server, dir: e.target.value })} />
            <Field label={L('الإصدار', 'Version')} dir="ltr" value={server.version} onChange={(e) => setServer({ ...server, version: e.target.value })} />
            <Field label="RCON port" dir="ltr" type="number" value={server.port} onChange={(e) => setServer({ ...server, port: Number(e.target.value) })} />
            <Btn onClick={() => run(() => d.invoke('mods.installBridge', { serverDir: server.dir, version: server.version, port: server.port }).then(refresh), L('تم التثبيت. أعد تشغيل الخادم ثم اضغط اتصال.', 'Installed. Restart the server, then press Connect.'))}>{L('تثبيت بضغطة', 'One-click install')}</Btn>
          </div>
        )}
      </div>

      <div className="glass flex flex-wrap items-center gap-3 rounded-xl p-4">
        <div className="font-bold">{L('التحديثات', 'Updates')}</div>
        <span className="font-tech text-sm text-muted">v{d.version}</span>
        <Btn size="sm" variant="soft" onClick={() => run(async () => { const r = (await d.invoke('updates.check')) as { configured: boolean; message?: string }; setMsg({ tone: r.configured ? 'neon' : 'gold', text: r.configured ? L('جارٍ التحقق من التحديثات…', 'Checking for updates…') : r.message ?? '' }); })}>{L('تحقق الآن', 'Check now')}</Btn>
        <label className="ms-auto flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#39FF88]" defaultChecked onChange={(e) => d.invoke('settings.set', { closeToTray: e.target.checked })} />{L('الاستمرار في الخلفية عند إغلاق النافذة', 'Keep running in background when closed')}</label>
      </div>
      <p className="text-xs text-muted">{L('تجربة الاتصال بالخادم:', 'Server test:')} <button className="text-neon underline" onClick={() => run(async () => setMsg({ tone: 'neon', text: JSON.stringify(await api('/health')) }))}>/health</button></p>
    </div>
  );
}
