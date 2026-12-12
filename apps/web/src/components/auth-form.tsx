'use client';
import Link from 'next/link';
import { useState } from 'react';
import { loginSchema, registerSchema } from '@batoot/shared';
import { api, errorText } from '@/lib/api';
import { href, tr, type Locale } from '@/i18n';
import { Btn, Field, Notice } from './ui';
import { LogoMark } from './logo';

export function AuthForm({ locale, mode }: { locale: Locale; mode: 'login' | 'register' }) {
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  const [f, setF] = useState({ email: '', password: '', displayName: '', acceptTerms: false });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    const schema = mode === 'login' ? loginSchema : registerSchema;
    const parsed = schema.safeParse(mode === 'login' ? { email: f.email, password: f.password } : f);
    if (!parsed.success) {
      setErr(parsed.error.issues[0]?.message ?? t('بيانات غير صالحة', 'Invalid data'));
      return;
    }
    setBusy(true);
    try {
      await api(`/auth/${mode}`, { body: parsed.data });
      const next = new URLSearchParams(window.location.search).get('next');
      window.location.href = href(locale, next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard');
    } catch (e2) {
      setErr(errorText(e2, locale === 'ar'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="relative mx-auto grid min-h-[78vh] max-w-md place-items-center px-4 py-14">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_20%,rgba(180,107,255,0.18),transparent_60%)]" />
      <form onSubmit={submit} className="glass neon-frame w-full space-y-4 rounded-3xl p-7">
        <div className="mb-2 text-center">
          <LogoMark size={56} className="mx-auto" />
          <h1 className="mt-4 text-3xl font-black">{mode === 'login' ? t('أهلاً بعودتك', 'Welcome back') : t('أنشئ حسابك', 'Create your account')}</h1>
          <p className="mt-1 text-sm text-muted">{mode === 'login' ? t('سجّل الدخول لإدارة اشتراكك وإعداداتك', 'Sign in to manage your plan and settings') : t('مجاناً — بدون بطاقة دفع', 'Free — no card required')}</p>
        </div>
        {mode === 'register' && <Field label={t('اسم العرض', 'Display name')} value={f.displayName} onChange={(e) => setF({ ...f, displayName: e.target.value })} required minLength={2} maxLength={40} autoComplete="nickname" />}
        <Field label={t('البريد الإلكتروني', 'Email')} type="email" dir="ltr" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required autoComplete="email" />
        <Field
          label={t('كلمة المرور', 'Password')}
          type="password"
          dir="ltr"
          value={f.password}
          onChange={(e) => setF({ ...f, password: e.target.value })}
          required
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          hint={mode === 'register' ? t('10 أحرف على الأقل وتحتوي حروفاً وأرقاماً', 'At least 10 characters with letters and numbers') : undefined}
        />
        {mode === 'register' && (
          <label className="flex items-start gap-2 text-sm text-muted">
            <input type="checkbox" checked={f.acceptTerms} onChange={(e) => setF({ ...f, acceptTerms: e.target.checked })} className="mt-1 accent-[#39FF88]" required />
            <span>
              {t('أوافق على ', 'I agree to the ')}
              <Link href={href(locale, '/legal/terms')} className="text-neon underline">{t('شروط الاستخدام', 'Terms')}</Link>
              {t(' و', ' and ')}
              <Link href={href(locale, '/legal/privacy')} className="text-neon underline">{t('سياسة الخصوصية', 'Privacy policy')}</Link>
            </span>
          </label>
        )}
        {err && <Notice tone="danger">{err}</Notice>}
        <Btn type="submit" disabled={busy} className="w-full" size="lg">
          {busy ? '…' : mode === 'login' ? t('دخول', 'Log in') : t('إنشاء الحساب', 'Create account')}
        </Btn>
        <p className="text-center text-sm text-muted">
          {mode === 'login' ? t('ليس لديك حساب؟ ', 'No account? ') : t('لديك حساب؟ ', 'Have an account? ')}
          <Link href={href(locale, mode === 'login' ? '/register' : '/login')} className="font-bold text-neon">
            {mode === 'login' ? t('أنشئ حساباً', 'Sign up') : t('سجّل الدخول', 'Log in')}
          </Link>
        </p>
      </form>
    </div>
  );
}
