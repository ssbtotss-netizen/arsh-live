'use client';
import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_PLANS } from '@batoot/shared';
import { api, ApiError, errorText, type Me } from '@/lib/api';
import { href, tr, type Locale } from '@/i18n';
import { Badge, Btn, Card, Field, Notice } from './ui';

interface Order { id: string; plan_id: string; period: string; method: string; status: string; amount: number; reference: string; invoice_no: string | null; created_at: string }
interface Agency { agency: { id: string; name: string; seats: number; role: string } | null; members?: { id: string; name: string; email: string; role: string }[]; invites?: { email: string; role: string }[] }

export function Dashboard({ locale }: { locale: Locale }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const [me, setMe] = useState<Me | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'offline'>('loading');
  const [orders, setOrders] = useState<Order[]>([]);
  const [notice, setNotice] = useState<{ tone: 'neon' | 'danger' | 'gold'; text: string } | null>(null);
  const [relayKey, setRelayKey] = useState('');
  const [agency, setAgency] = useState<Agency | null>(null);
  const [agencyName, setAgencyName] = useState('');
  const [invite, setInvite] = useState({ email: '', role: 'viewer', link: '' });
  const [manifest, setManifest] = useState('');
  const [devResult, setDevResult] = useState<{ status: string; issues?: { path: string; message: string; severity: string }[] } | null>(null);
  const [plugins, setPlugins] = useState<{ id: string; plugin_id: string; version: string; status: string }[]>([]);
  const [invoice, setInvoice] = useState<Record<string, any> | null>(null);

  const load = useCallback(async () => {
    try {
      const m = await api<Me>('/auth/me');
      setMe(m);
      setState('ok');
      setOrders(await api<Order[]>('/billing/orders'));
      setAgency(await api<Agency>('/agency'));
      setPlugins(await api('/developer/plugins'));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) window.location.href = href(locale, '/login?next=/dashboard');
      else setState('offline');
    }
  }, [locale]);

  useEffect(() => {
    load();
    const q = new URLSearchParams(window.location.search);
    const order = q.get('order');
    if (order)
      api<{ status: string; reason?: string }>(`/billing/orders/${encodeURIComponent(order)}/verify`, { method: 'POST' })
        .then((r) => {
          setNotice(r.status === 'paid' ? { tone: 'neon', text: L('تم تأكيد الدفع من بوابة الدفع وتفعيل اشتراكك ✓', 'Payment confirmed by the gateway — your plan is active ✓') } : { tone: 'gold', text: L('لم يتأكد الدفع بعد. إذا دفعت للتو فانتظر قليلاً ثم حدّث الصفحة.', 'Payment not confirmed yet. If you just paid, wait a moment and refresh.') });
          load();
        })
        .catch((e) => setNotice({ tone: 'danger', text: errorText(e, locale === 'ar') }));
    const kick = q.get('kick');
    if (kick) setNotice(kick === 'connected' ? { tone: 'neon', text: L('تم ربط قناة Kick ✓', 'Kick channel linked ✓') } : { tone: 'danger', text: L('فشل ربط Kick', 'Kick linking failed') });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const act = async (fn: () => Promise<unknown>, ok?: string) => {
    setNotice(null);
    try {
      await fn();
      if (ok) setNotice({ tone: 'neon', text: ok });
      await load();
    } catch (e) {
      setNotice({ tone: 'danger', text: errorText(e, locale === 'ar') });
    }
  };

  if (state === 'loading') return <div className="p-16 text-center text-muted">…</div>;
  if (state === 'offline')
    return (
      <div className="mx-auto max-w-xl p-10">
        <Notice tone="gold">{L('لوحة التحكم تحتاج اتصالاً بخادم المنصة. شغّل الخادم محلياً بالأمر pnpm dev:server ثم حدّث الصفحة.', 'The dashboard needs the platform server. Start it locally with pnpm dev:server and refresh.')}</Notice>
      </div>
    );
  if (!me) return null;
  const plan = DEFAULT_PLANS.find((p) => p.id === me.plan);
  const statusL: Record<string, string> = { paid: L('مدفوع', 'Paid'), pending: L('بانتظار الدفع', 'Pending'), awaiting_transfer: L('بانتظار التحويل', 'Awaiting transfer'), canceled: L('ملغي', 'Canceled'), failed: L('فشل', 'Failed') };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-black">{L('أهلاً', 'Hi')} {me.displayName}</h1>
        <Badge tone={me.plan === 'free' ? 'muted' : 'neon'}>{plan?.name[locale] ?? me.plan}</Badge>
        {me.role === 'admin' && <Btn size="sm" variant="ghost" href={href(locale, '/admin')}>{L('لوحة الإدارة', 'Admin')}</Btn>}
        <Btn size="sm" variant="soft" className="ms-auto" onClick={() => act(() => api('/auth/logout', { method: 'POST' })).then(() => (window.location.href = href(locale)))}>{L('خروج', 'Log out')}</Btn>
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <div className="grid gap-5 md:grid-cols-3">
        <Card>
          <div className="text-sm text-muted">{L('الباقة الحالية', 'Current plan')}</div>
          <div className="mt-1 font-display text-2xl font-black">{plan?.name[locale]}</div>
          <div className="mt-1 text-sm text-muted">{me.planExpiresAt ? `${L('تنتهي', 'Renews/expires')}: ${new Date(me.planExpiresAt).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-GB')}` : L('مجانية بلا انتهاء', 'Free, no expiry')}</div>
          <Btn size="sm" className="mt-4" href={href(locale, '/pricing')}>{me.plan === 'free' ? L('ترقية', 'Upgrade') : L('تمديد / ترقية', 'Extend / upgrade')}</Btn>
        </Card>
        <Card>
          <div className="text-sm text-muted">{L('البرنامج والاستوديو', 'App & studio')}</div>
          <div className="mt-2 flex flex-col gap-2">
            <Btn size="sm" href={href(locale, '/studio')}>{L('افتح الاستوديو', 'Open studio')}</Btn>
            <Btn size="sm" variant="ghost" href={href(locale, '/download')}>{L('تحميل برنامج Windows', 'Download Windows app')}</Btn>
          </div>
        </Card>
        <Card>
          <div className="text-sm text-muted">{L('حسابك', 'Account')}</div>
          <div className="mt-1 font-tech text-sm" dir="ltr">{me.email}</div>
          <div className="mt-1 text-xs text-muted">{L('عضو منذ', 'Member since')} {new Date(me.createdAt).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-GB')}</div>
          <Btn size="sm" variant="soft" className="mt-4" href={href(locale, '/support')}>{L('الدعم الفني', 'Support')}</Btn>
        </Card>
      </div>

      <Card>
        <h2 className="font-display text-xl font-extrabold">{L('ربط المنصات', 'Platform connections')}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-black/30 p-4">
            <div className="font-tech font-bold">Kick</div>
            <p className="mt-1 text-sm text-muted">{L('ربط رسمي عبر OAuth ثم اشتراك تلقائي في Webhooks (الدردشة، المتابعة، الاشتراكات، Kicks).', 'Official OAuth, then automatic webhook subscriptions (chat, follows, subs, Kicks).')}</p>
            <Btn size="sm" className="mt-3" onClick={() => act(async () => { const r = await api<{ url: string }>('/integrations/kick/authorize'); window.location.href = r.url; })}>{L('ربط Kick', 'Connect Kick')}</Btn>
          </div>
          <div className="rounded-xl bg-black/30 p-4">
            <div className="font-tech font-bold">TikTok LIVE</div>
            <p className="mt-1 text-sm text-muted">{L('مفتاح مصدر الأحداث المصرّح. يُعرض مرة واحدة — احفظه في إعدادات المزوّد المرخّص.', 'Authorized event-source key. Shown once — store it in your licensed provider settings.')}</p>
            <Btn size="sm" className="mt-3" onClick={() => act(async () => setRelayKey((await api<{ key: string }>('/integrations/relay-key', { method: 'POST' })).key))}>{L('إنشاء / تدوير المفتاح', 'Create / rotate key')}</Btn>
            {relayKey && <code dir="ltr" className="mt-3 block break-all rounded-lg bg-black/50 p-2 font-tech text-xs text-neon">{relayKey}</code>}
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">{L('Twitch وYouTube يُربطان من الاستوديو أو البرنامج مباشرة عبر OAuth الرسمي.', 'Twitch and YouTube are linked from the studio or app via official OAuth.')}</p>
      </Card>

      <Card>
        <h2 className="font-display text-xl font-extrabold">{L('المشتريات والفواتير', 'Purchases & invoices')}</h2>
        {orders.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{L('لا توجد طلبات بعد.', 'No orders yet.')}</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-muted"><tr><th className="p-2 text-start">{L('المرجع', 'Ref')}</th><th className="p-2 text-start">{L('الباقة', 'Plan')}</th><th className="p-2 text-start">{L('المبلغ', 'Amount')}</th><th className="p-2 text-start">{L('الحالة', 'Status')}</th><th /></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t border-white/5">
                    <td className="p-2 font-tech">{o.reference}</td>
                    <td className="p-2">{o.plan_id} / {o.period === 'month' ? L('شهري', 'monthly') : L('سنوي', 'yearly')}</td>
                    <td className="p-2 font-tech">{(o.amount / 100).toFixed(2)} SAR</td>
                    <td className="p-2"><Badge tone={o.status === 'paid' ? 'neon' : o.status === 'canceled' ? 'danger' : 'gold'}>{statusL[o.status] ?? o.status}</Badge></td>
                    <td className="p-2">{o.status === 'paid' && <button className="text-neon underline" onClick={() => act(async () => setInvoice(await api(`/billing/orders/${o.id}/invoice`)))}>{L('الفاتورة', 'Invoice')}</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {invoice && (
          <div className="mt-4 rounded-xl bg-white p-5 text-sm text-black">
            <div className="flex justify-between font-bold"><span>{invoice.seller.name}</span><span>{invoice.invoiceNo}</span></div>
            <div className="text-xs text-gray-600">{L('الرقم الضريبي', 'VAT no.')}: {invoice.seller.vatNumber ?? '—'} • {new Date(invoice.issuedAt).toLocaleString()}</div>
            <div className="mt-3">{invoice.buyer.name} — {invoice.buyer.email}</div>
            <div className="mt-3 flex justify-between"><span>{L('الصافي', 'Net')}</span><span>{invoice.totals.net.toFixed(2)}</span></div>
            <div className="flex justify-between"><span>{L('ضريبة القيمة المضافة 15%', 'VAT 15%')}</span><span>{invoice.totals.vat.toFixed(2)}</span></div>
            <div className="flex justify-between font-bold"><span>{L('الإجمالي', 'Total')}</span><span>{invoice.totals.total.toFixed(2)} {invoice.totals.currency}</span></div>
            {invoice.note && <div className="mt-2 text-xs text-gray-500">{invoice.note}</div>}
            <button className="mt-3 rounded bg-black px-3 py-1 text-white" onClick={() => window.print()}>{L('طباعة', 'Print')}</button>
          </div>
        )}
      </Card>

      <Card>
        <h2 id="agency" className="font-display text-xl font-extrabold">{L('الوكالة', 'Agency')}</h2>
        {!agency?.agency ? (
          me.plan === 'agency' ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <Field label={L('اسم الوكالة', 'Agency name')} value={agencyName} onChange={(e) => setAgencyName(e.target.value)} />
              <Btn className="self-end" onClick={() => act(() => api('/agency', { body: { name: agencyName } }), L('تم إنشاء الوكالة', 'Agency created'))}>{L('إنشاء', 'Create')}</Btn>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">{L('لوحة الوكالات متاحة مع باقة الوكالات.', 'The agency panel comes with the Agency plan.')}</p>
          )
        ) : (
          <div className="mt-3 space-y-3">
            <div className="text-sm">{agency.agency.name} • {agency.members?.length}/{agency.agency.seats} {L('مقعد', 'seats')} • <Badge tone="violet">{agency.agency.role}</Badge></div>
            <ul className="space-y-1 text-sm">{agency.members?.map((m) => <li key={m.id} className="flex justify-between rounded-lg bg-black/30 px-3 py-2"><span>{m.name} <span className="text-muted">{m.email}</span></span><Badge tone="muted">{m.role}</Badge></li>)}</ul>
            {agency.agency.role !== 'viewer' && (
              <div className="flex flex-wrap items-end gap-2">
                <Field label={L('بريد صانع المحتوى', 'Creator email')} value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} dir="ltr" />
                <select value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })} className="h-12 rounded-xl border border-white/10 bg-black/30 px-3"><option value="viewer">viewer</option><option value="manager">manager</option></select>
                <Btn onClick={() => act(async () => { const r = await api<{ inviteToken: string }>('/agency/invites', { body: { email: invite.email, role: invite.role } }); setInvite({ ...invite, link: `${window.location.origin}${href(locale, `/dashboard?invite=${r.inviteToken}`)}` }); })}>{L('دعوة', 'Invite')}</Btn>
              </div>
            )}
            {invite.link && <code dir="ltr" className="block break-all rounded-lg bg-black/50 p-2 font-tech text-xs text-neon">{invite.link}</code>}
          </div>
        )}
        <InviteAccept locale={locale} onDone={load} />
      </Card>

      <Card>
        <h2 id="developer" className="font-display text-xl font-extrabold">{L('منصة المطورين', 'Developer platform')}</h2>
        <p className="mt-1 text-sm text-muted">{L('الصق محتوى batoot-gaming.json للتحقق وإرساله للمراجعة.', 'Paste your batoot-gaming.json to validate and submit for review.')}</p>
        <textarea dir="ltr" value={manifest} onChange={(e) => setManifest(e.target.value)} rows={6} className="mt-3 w-full rounded-xl border border-white/10 bg-black/40 p-3 font-tech text-xs" placeholder='{ "id": "com.studio.pack", ... }' />
        <Btn size="sm" className="mt-2" onClick={() => act(async () => {
          let parsed: unknown;
          try { parsed = JSON.parse(manifest); } catch { throw new ApiError(400, 'JSON', L('JSON غير صالح', 'Invalid JSON')); }
          setDevResult(await api('/developer/plugins', { body: { manifest: parsed } }));
        })}>{L('تحقق وأرسل', 'Validate & submit')}</Btn>
        {devResult && (
          <div className="mt-3 space-y-1 text-sm">
            <Badge tone={devResult.status === 'pending_review' ? 'neon' : 'danger'}>{devResult.status}</Badge>
            {devResult.issues?.map((i, k) => <div key={k} className={i.severity === 'error' ? 'text-danger' : 'text-gold'}>{i.path}: {i.message}</div>)}
          </div>
        )}
        {plugins.length > 0 && <ul className="mt-3 space-y-1 text-sm">{plugins.map((p) => <li key={p.id} className="flex justify-between rounded-lg bg-black/30 px-3 py-2"><span className="font-tech">{p.plugin_id}@{p.version}</span><Badge tone={p.status === 'approved' ? 'neon' : p.status === 'pending_review' ? 'gold' : 'danger'}>{p.status}</Badge></li>)}</ul>}
      </Card>
    </div>
  );
}

function InviteAccept({ locale, onDone }: { locale: Locale; onDone: () => void }) {
  const [token, setToken] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => setToken(new URLSearchParams(window.location.search).get('invite')), []);
  if (!token) return null;
  return (
    <div className="mt-4 rounded-xl border border-neon/30 p-4">
      <div className="text-sm font-bold">{tr(locale, { ar: 'لديك دعوة للانضمام لوكالة', en: 'You have an agency invite' })}</div>
      <Btn size="sm" className="mt-2" onClick={() => api(`/agency/invites/${encodeURIComponent(token)}/accept`, { method: 'POST' }).then(() => { setToken(null); onDone(); }).catch((e) => setMsg(errorText(e, locale === 'ar')))}>{tr(locale, { ar: 'قبول الدعوة', en: 'Accept invite' })}</Btn>
      {msg && <div className="mt-2 text-sm text-danger">{msg}</div>}
    </div>
  );
}
