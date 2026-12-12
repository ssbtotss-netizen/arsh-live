'use client';
import { useEffect, useState } from 'react';
import { DEFAULT_PLANS, type PlanDef } from '@batoot/shared';
import { api, ApiError, errorText } from '@/lib/api';
import { href, tr, type Locale } from '@/i18n';
import { Badge, Btn, Card, Notice, cx } from './ui';

interface CheckoutResult {
  orderId: string;
  status: string;
  checkoutUrl?: string;
  bank?: { iban: string; beneficiary: string; reference: string; amount: number };
}

export function PricingTable({ locale }: { locale: Locale }) {
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  const [plans, setPlans] = useState<PlanDef[]>(DEFAULT_PLANS);
  const [live, setLive] = useState(false);
  const [period, setPeriod] = useState<'month' | 'year'>('month');
  const [coupon, setCoupon] = useState('');
  const [method, setMethod] = useState<'moyasar' | 'bank_transfer'>('moyasar');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ tone: 'danger' | 'neon' | 'gold'; text: string } | null>(null);
  const [bank, setBank] = useState<CheckoutResult['bank'] | null>(null);

  useEffect(() => {
    api<PlanDef[]>('/plans')
      .then((p) => {
        if (Array.isArray(p) && p.length) {
          setPlans(p);
          setLive(true);
        }
      })
      .catch(() => setLive(false));
  }, []);

  const checkout = async (planId: string) => {
    setMsg(null);
    setBank(null);
    setBusy(planId);
    try {
      const r = await api<CheckoutResult>('/billing/checkout', { body: { planId, period, method, coupon: coupon || undefined } });
      if (r.checkoutUrl) window.location.href = r.checkoutUrl;
      else if (r.bank) setBank(r.bank);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) window.location.href = href(locale, `/login?next=/pricing`);
      else setMsg({ tone: 'danger', text: errorText(e, locale === 'ar') });
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-center gap-3">
        <div className="glass inline-flex rounded-xl p-1">
          {(['month', 'year'] as const).map((p) => (
            <button key={p} onClick={() => setPeriod(p)} className={cx('rounded-lg px-5 py-2 text-sm font-bold transition', period === p ? 'grad-bg text-ink' : 'text-muted')}>
              {p === 'month' ? t('شهري', 'Monthly') : t('سنوي (وفّر شهرين)', 'Yearly (2 months free)')}
            </button>
          ))}
        </div>
        <div className="glass inline-flex rounded-xl p-1">
          {(['moyasar', 'bank_transfer'] as const).map((m) => (
            <button key={m} onClick={() => setMethod(m)} className={cx('rounded-lg px-4 py-2 text-sm font-bold transition', method === m ? 'bg-white/10 text-white' : 'text-muted')}>
              {m === 'moyasar' ? t('بطاقة / مدى / Apple Pay', 'Card / mada / Apple Pay') : t('تحويل بنكي', 'Bank transfer')}
            </button>
          ))}
        </div>
        <input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder={t('كود خصم', 'Coupon code')} className="h-11 w-40 rounded-xl border border-white/10 bg-black/30 px-3 text-center font-tech outline-none focus:border-neon/60" />
        <Badge tone={live ? 'neon' : 'muted'}>{live ? t('أسعار مباشرة من الخادم', 'Live prices from server') : t('أسعار مقترحة (الخادم غير متصل)', 'Proposed prices (server offline)')}</Badge>
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => {
          const price = period === 'month' ? p.priceMonthly : p.priceYearly;
          return (
            <Card key={p.id} glow={p.highlight} className={cx('flex flex-col', p.highlight && 'ring-1 ring-neon/40')}>
              <div className="flex items-center justify-between">
                <div className="font-display text-2xl font-extrabold">{p.name[locale]}</div>
                {p.highlight && <Badge>{t('الأكثر طلباً', 'Most popular')}</Badge>}
              </div>
              <div className="mt-4 font-tech text-5xl font-bold">
                {price}
                <span className="ms-1 text-base text-muted">{t('ر.س', 'SAR')} / {period === 'month' ? t('شهر', 'mo') : t('سنة', 'yr')}</span>
              </div>
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {p.features[locale].map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="text-neon">✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                {p.id === 'free' ? (
                  <Btn href={href(locale, '/register')} variant="ghost" className="w-full">
                    {t('ابدأ مجاناً', 'Start free')}
                  </Btn>
                ) : (
                  <Btn onClick={() => checkout(p.id)} disabled={!!busy} className="w-full" variant={p.highlight ? 'primary' : 'ghost'}>
                    {busy === p.id ? '…' : t('اشترك', 'Subscribe')}
                  </Btn>
                )}
              </div>
            </Card>
          );
        })}
      </div>
      {msg && <Notice tone={msg.tone} className="mt-6">{msg.text}</Notice>}
      {bank && (
        <Notice tone="gold" className="mt-6">
          <div className="font-bold">{t('تم إنشاء طلب التحويل البنكي', 'Bank transfer order created')}</div>
          <div className="mt-2 grid gap-1 font-tech text-sm">
            <span>IBAN: {bank.iban}</span>
            <span>{t('المستفيد', 'Beneficiary')}: {bank.beneficiary}</span>
            <span>{t('المرجع', 'Reference')}: {bank.reference}</span>
            <span>{t('المبلغ', 'Amount')}: {bank.amount} SAR</span>
          </div>
          <div className="mt-2">{t('اكتب رقم المرجع في وصف التحويل. يُفعَّل الاشتراك بعد مطابقة التحويل من الإدارة.', 'Put the reference in the transfer note. The plan activates after admins match the transfer.')}</div>
        </Notice>
      )}
    </div>
  );
}
