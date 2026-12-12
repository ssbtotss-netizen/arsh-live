'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, errorText } from '@/lib/api';
import { href, tr, type Locale } from '@/i18n';
import { Badge, Btn, Card, Notice, cx } from './ui';

type Tab = 'stats' | 'users' | 'orders' | 'coupons' | 'plans' | 'tickets' | 'plugins' | 'settings' | 'audit';
type Row = Record<string, any>;

function Table({ rows, cols, actions }: { rows: Row[]; cols: [string, (r: Row) => React.ReactNode][]; actions?: (r: Row) => React.ReactNode }) {
  if (!rows.length) return <div className="p-6 text-center text-sm text-muted">—</div>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-muted"><tr>{cols.map(([h]) => <th key={h} className="p-2 text-start font-bold">{h}</th>)}{actions && <th />}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-white/5">{cols.map(([h, f]) => <td key={h} className="p-2 align-top">{f(r)}</td>)}{actions && <td className="whitespace-nowrap p-2">{actions(r)}</td>}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** لوحة الإدارة العليا — بيانات حقيقية من الخادم فقط */
export function Admin({ locale }: { locale: Locale }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const [tab, setTab] = useState<Tab>('stats');
  const [data, setData] = useState<Row | Row[] | null>(null);
  const [err, setErr] = useState('');
  const [coupon, setCoupon] = useState({ code: '', kind: 'percent', value: 10, maxRedemptions: '' });
  const [share, setShare] = useState(70);
  const [note, setNote] = useState({ title: '', body: '' });

  const load = useCallback(async (t: Tab) => {
    setErr('');
    setData(null);
    try {
      const path = { stats: '/admin/stats', users: '/admin/users', orders: '/admin/orders', coupons: '/admin/coupons', plans: '/plans', tickets: '/admin/tickets', plugins: '/admin/plugins', settings: '/admin/settings', audit: '/admin/audit' }[t];
      setData(await api(path));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) window.location.href = href(locale, '/login?next=/admin');
      setErr(errorText(e, locale === 'ar'));
    }
  }, [locale]);
  useEffect(() => void load(tab), [tab, load]);
  const act = (fn: () => Promise<unknown>) => fn().then(() => load(tab)).catch((e) => setErr(errorText(e, locale === 'ar')));
  const rows = (Array.isArray(data) ? data : []) as Row[];
  const tabs: [Tab, string][] = [['stats', L('نظرة عامة', 'Overview')], ['users', L('المستخدمون', 'Users')], ['orders', L('الطلبات والتحويلات', 'Orders')], ['coupons', L('الكوبونات', 'Coupons')], ['plans', L('الأسعار', 'Prices')], ['tickets', L('التذاكر والبلاغات', 'Tickets')], ['plugins', L('الإضافات', 'Plugins')], ['settings', L('الإعدادات والإشعارات', 'Settings')], ['audit', L('سجل العمليات', 'Audit log')]];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black">Super Admin</h1>
      <div className="my-5 flex flex-wrap gap-1.5">
        {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={cx('rounded-xl px-3.5 py-2 text-sm font-bold', tab === k ? 'grad-bg text-ink' : 'bg-white/5 text-muted')}>{l}</button>)}
      </div>
      {err && <Notice tone="danger" className="mb-4">{err}</Notice>}
      <Card>
        {tab === 'stats' && data && !Array.isArray(data) && (
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              [L('المستخدمون', 'Users'), data.users],
              [L('الإيراد المؤكد', 'Confirmed revenue'), `${(data.revenueHalalas / 100).toFixed(2)} SAR`],
              [L('تحويلات بانتظار المطابقة', 'Pending transfers'), data.pendingTransfers],
              [L('تذاكر مفتوحة', 'Open tickets'), data.openTickets],
              [L('إضافات بانتظار المراجعة', 'Plugins pending'), data.pendingPlugins],
              [L('اتصالات WebSocket', 'WebSocket clients'), data.realtime?.clients],
            ].map(([k, v]) => <div key={String(k)} className="rounded-xl bg-black/30 p-4"><div className="text-xs text-muted">{k}</div><div className="font-tech text-2xl font-bold">{String(v)}</div></div>)}
            <div className="rounded-xl bg-black/30 p-4 sm:col-span-3"><div className="text-xs text-muted">{L('الاشتراكات النشطة', 'Active subscriptions')}</div><div className="mt-1 flex gap-2">{(data.activeSubs as Row[]).map((s) => <Badge key={s.plan_id}>{s.plan_id}: {s.n}</Badge>)}</div></div>
          </div>
        )}
        {tab === 'users' && (
          <Table rows={rows} cols={[[L('البريد', 'Email'), (r) => <span dir="ltr">{r.email}</span>], [L('الاسم', 'Name'), (r) => r.display_name], [L('الدور', 'Role'), (r) => <Badge tone={r.role === 'admin' ? 'violet' : 'muted'}>{r.role}</Badge>], [L('الباقة', 'Plan'), (r) => r.plan_id ?? 'free'], [L('الحالة', 'State'), (r) => (r.disabled ? <Badge tone="danger">disabled</Badge> : '✓')]]}
            actions={(r) => <><Btn size="sm" variant="soft" onClick={() => act(() => api(`/admin/users/${r.id}`, { method: 'PATCH', body: { disabled: !r.disabled } }))}>{r.disabled ? L('تفعيل', 'Enable') : L('إيقاف', 'Disable')}</Btn> <Btn size="sm" variant="soft" onClick={() => act(() => api(`/admin/users/${r.id}`, { method: 'PATCH', body: { role: r.role === 'admin' ? 'user' : 'admin' } }))}>{r.role === 'admin' ? L('إزالة الإدارة', 'Demote') : L('ترقية لمدير', 'Make admin')}</Btn></>} />
        )}
        {tab === 'orders' && (
          <Table rows={rows} cols={[[L('المرجع', 'Ref'), (r) => <span className="font-tech">{r.reference}</span>], [L('العميل', 'Customer'), (r) => r.email], [L('الباقة', 'Plan'), (r) => `${r.plan_id}/${r.period}`], [L('الطريقة', 'Method'), (r) => r.method], [L('المبلغ', 'Amount'), (r) => `${(r.amount / 100).toFixed(2)}`], [L('الحالة', 'Status'), (r) => <Badge tone={r.status === 'paid' ? 'neon' : 'gold'}>{r.status}</Badge>]]}
            actions={(r) => r.status === 'awaiting_transfer' && <><Btn size="sm" onClick={() => act(() => api(`/admin/orders/${r.id}/approve-transfer`, { method: 'POST' }))}>{L('تأكيد التحويل', 'Confirm transfer')}</Btn> <Btn size="sm" variant="soft" onClick={() => act(() => api(`/admin/orders/${r.id}/reject`, { method: 'POST' }))}>{L('رفض', 'Reject')}</Btn></>} />
        )}
        {tab === 'coupons' && (
          <>
            <div className="mb-4 flex flex-wrap items-end gap-2">
              <input placeholder="CODE" value={coupon.code} onChange={(e) => setCoupon({ ...coupon, code: e.target.value.toUpperCase() })} className="h-10 rounded-lg border border-white/10 bg-black/40 px-3 font-tech" />
              <select value={coupon.kind} onChange={(e) => setCoupon({ ...coupon, kind: e.target.value })} className="h-10 rounded-lg border border-white/10 bg-black/40 px-2"><option value="percent">%</option><option value="fixed">SAR</option></select>
              <input type="number" value={coupon.value} onChange={(e) => setCoupon({ ...coupon, value: Number(e.target.value) })} className="h-10 w-24 rounded-lg border border-white/10 bg-black/40 px-2" />
              <input placeholder={L('حد الاستخدام', 'Max uses')} value={coupon.maxRedemptions} onChange={(e) => setCoupon({ ...coupon, maxRedemptions: e.target.value })} className="h-10 w-28 rounded-lg border border-white/10 bg-black/40 px-2" />
              <Btn size="sm" onClick={() => act(() => api('/admin/coupons', { body: { code: coupon.code, kind: coupon.kind, value: coupon.value, maxRedemptions: coupon.maxRedemptions ? Number(coupon.maxRedemptions) : undefined } }))}>{L('إنشاء', 'Create')}</Btn>
            </div>
            <Table rows={rows} cols={[['Code', (r) => <span className="font-tech">{r.code}</span>], [L('القيمة', 'Value'), (r) => `${r.value}${r.kind === 'percent' ? '%' : ' SAR'}`], [L('الاستخدام', 'Used'), (r) => `${r.redemptions}/${r.max_redemptions ?? '∞'}`], [L('الحالة', 'Active'), (r) => (r.active ? '✓' : '✕')]]}
              actions={(r) => <Btn size="sm" variant="soft" onClick={() => act(() => api(`/admin/coupons/${r.code}`, { method: 'PATCH', body: { active: !r.active } }))}>{r.active ? L('تعطيل', 'Disable') : L('تفعيل', 'Enable')}</Btn>} />
          </>
        )}
        {tab === 'plans' && (
          <Table rows={rows} cols={[[L('الباقة', 'Plan'), (r) => r.name?.[locale] ?? r.id], [L('شهري', 'Monthly'), (r) => <PriceInput v={r.priceMonthly} onSave={(n) => act(() => api(`/admin/plans/${r.id}`, { method: 'PUT', body: { priceMonthly: n } }))} />], [L('سنوي', 'Yearly'), (r) => <PriceInput v={r.priceYearly} onSave={(n) => act(() => api(`/admin/plans/${r.id}`, { method: 'PUT', body: { priceYearly: n } }))} />]]} />
        )}
        {tab === 'tickets' && (
          <Table rows={rows} cols={[['#', (r) => <span className="font-tech">{r.id}</span>], [L('التصنيف', 'Category'), (r) => <Badge tone={r.category === 'report' ? 'danger' : 'muted'}>{r.category}</Badge>], [L('الموضوع', 'Subject'), (r) => <div><div className="font-bold">{r.subject}</div><div className="max-w-md text-xs text-muted">{r.message}</div><div className="text-xs" dir="ltr">{r.email}</div></div>], [L('الحالة', 'Status'), (r) => r.status]]}
            actions={(r) => r.status === 'open' && <Btn size="sm" variant="soft" onClick={() => act(() => api(`/admin/tickets/${r.id}/close`, { method: 'POST' }))}>{L('إغلاق', 'Close')}</Btn>} />
        )}
        {tab === 'plugins' && (
          <Table rows={rows} cols={[[L('الإضافة', 'Plugin'), (r) => <span className="font-tech">{r.manifest.id}@{r.manifest.version}</span>], [L('المطور', 'Developer'), (r) => r.developer], [L('الصلاحيات', 'Permissions'), (r) => (r.manifest.permissions ?? []).join(', ') || '—'], [L('ملاحظات الفحص', 'Scan notes'), (r) => (r.issues ?? []).map((i: Row) => i.message).join(' • ')], [L('الحالة', 'Status'), (r) => <Badge tone={r.status === 'approved' ? 'neon' : r.status === 'pending_review' ? 'gold' : 'danger'}>{r.status}</Badge>]]}
            actions={(r) => <>{r.status !== 'approved' && <Btn size="sm" onClick={() => act(() => api(`/admin/plugins/${r.id}/approve`, { body: {} }))}>{L('اعتماد', 'Approve')}</Btn>} <Btn size="sm" variant="danger" onClick={() => act(() => api(`/admin/plugins/${r.id}/disable`, { body: { note: 'unsafe' } }))}>{L('إيقاف فوري', 'Kill switch')}</Btn></>} />
        )}
        {tab === 'settings' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end gap-2">
              <label className="text-sm">{L('نسبة المطور من مبيعات الإضافات (%)', 'Developer revenue share (%)')}<input type="number" min={0} max={100} value={share} onChange={(e) => setShare(Number(e.target.value))} className="ms-2 h-10 w-24 rounded-lg border border-white/10 bg-black/40 px-2" /></label>
              <Btn size="sm" onClick={() => act(() => api('/admin/settings/revenue-share', { method: 'PUT', body: { developerPercent: share } }))}>{L('حفظ', 'Save')}</Btn>
              <span className="text-xs text-muted">{rows.map((r) => `${r.key}=${JSON.stringify(r.value)}`).join(' • ')}</span>
            </div>
            <div className="space-y-2">
              <div className="font-bold">{L('إرسال إشعار للمستخدمين', 'Send a notification')}</div>
              <input placeholder={L('العنوان', 'Title')} value={note.title} onChange={(e) => setNote({ ...note, title: e.target.value })} className="h-10 w-full rounded-lg border border-white/10 bg-black/40 px-3" />
              <textarea placeholder={L('النص', 'Body')} value={note.body} onChange={(e) => setNote({ ...note, body: e.target.value })} className="w-full rounded-lg border border-white/10 bg-black/40 p-3" rows={3} />
              <Btn size="sm" onClick={() => act(() => api('/admin/notifications', { body: note }))}>{L('إرسال', 'Send')}</Btn>
            </div>
          </div>
        )}
        {tab === 'audit' && <Table rows={rows} cols={[['#', (r) => r.id], [L('الوقت', 'Time'), (r) => new Date(r.created_at).toLocaleString()], [L('المنفذ', 'Actor'), (r) => r.actor ?? 'system'], [L('الإجراء', 'Action'), (r) => <span className="font-tech">{r.action}</span>], [L('الهدف', 'Target'), (r) => <span className="font-tech text-xs">{r.target}</span>]]} />}
      </Card>
    </div>
  );
}

function PriceInput({ v, onSave }: { v: number; onSave: (n: number) => void }) {
  const [n, setN] = useState(v);
  return (
    <span className="flex gap-1">
      <input type="number" value={n} min={0} onChange={(e) => setN(Number(e.target.value))} className="h-9 w-24 rounded-lg border border-white/10 bg-black/40 px-2" />
      {n !== v && <button onClick={() => onSave(n)} className="rounded-lg bg-neon/20 px-2 text-xs font-bold text-neon">✓</button>}
    </span>
  );
}
