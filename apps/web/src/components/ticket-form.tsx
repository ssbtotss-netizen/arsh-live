'use client';
import { useState } from 'react';
import { ticketSchema } from '@batoot/shared';
import { api, errorText } from '@/lib/api';
import { tr, type Locale } from '@/i18n';
import { Btn, Field, Notice } from './ui';

type Cat = 'general' | 'billing' | 'technical' | 'agency' | 'developer' | 'report';

export function TicketForm({ locale, category = 'general' }: { locale: Locale; category?: Cat }) {
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  const [f, setF] = useState({ name: '', email: '', subject: '', message: '', category });
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ tone: 'neon' | 'danger'; text: string } | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRes(null);
    const parsed = ticketSchema.safeParse(f);
    if (!parsed.success) {
      setRes({ tone: 'danger', text: parsed.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join(' • ') });
      return;
    }
    setBusy(true);
    try {
      const r = await api<{ id: string }>('/support/tickets', { body: parsed.data });
      setRes({ tone: 'neon', text: t(`تم استلام طلبك. رقم التذكرة: ${r.id}`, `Received. Ticket number: ${r.id}`) });
      setF({ ...f, subject: '', message: '' });
    } catch (err) {
      setRes({ tone: 'danger', text: errorText(err, locale === 'ar') });
    } finally {
      setBusy(false);
    }
  };
  const cats: [Cat, string][] = [
    ['general', t('عام', 'General')], ['technical', t('مشكلة تقنية', 'Technical')], ['billing', t('الدفع والاشتراك', 'Billing')],
    ['agency', t('الوكالات', 'Agencies')], ['developer', t('المطورون', 'Developers')], ['report', t('بلاغ', 'Report')],
  ];
  return (
    <form onSubmit={submit} className="glass space-y-4 rounded-2xl p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('الاسم', 'Name')} value={f.name} onChange={set('name')} required minLength={2} />
        <Field label={t('البريد الإلكتروني', 'Email')} type="email" value={f.email} onChange={set('email')} required dir="ltr" />
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">{t('التصنيف', 'Category')}</span>
        <select value={f.category} onChange={set('category')} className="h-12 w-full rounded-xl border border-white/10 bg-black/30 px-4">
          {cats.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </label>
      <Field label={t('الموضوع', 'Subject')} value={f.subject} onChange={set('subject')} required minLength={3} />
      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">{t('الرسالة', 'Message')}</span>
        <textarea value={f.message} onChange={set('message')} required minLength={10} rows={5} className="w-full rounded-xl border border-white/10 bg-black/30 p-4 outline-none focus:border-neon/60" />
      </label>
      {res && <Notice tone={res.tone}>{res.text}</Notice>}
      <Btn type="submit" disabled={busy}>{busy ? '…' : t('إرسال', 'Send')}</Btn>
    </form>
  );
}
