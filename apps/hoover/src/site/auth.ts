import { api } from '../net';
import { header } from './landing';

export function authPage(kind: 'login' | 'signup') {
  const app = document.getElementById('app')!;
  const next = new URLSearchParams(location.search).get('next');
  const safeNext = next && /^\/[a-zA-Z0-9/_#-]*$/.test(next) && !next.startsWith('//') ? next : '/dashboard';
  app.innerHTML = `${header(false)}
  <form class="authbox" novalidate>
    <h1>${kind === 'signup' ? 'إنشاء حساب صانع محتوى' : 'تسجيل الدخول'}</h1>
    ${kind === 'signup' ? '<label class="fld"><span>اسمك أو اسم قناتك</span><input type="text" name="name" autocomplete="nickname" required maxlength="40"></label>' : ''}
    <label class="fld"><span>البريد الإلكتروني</span><input type="text" name="email" inputmode="email" autocomplete="email" required dir="ltr"></label>
    <label class="fld"><span>كلمة المرور</span><input type="password" name="password" autocomplete="${kind === 'signup' ? 'new-password' : 'current-password'}" required dir="ltr">${kind === 'signup' ? '<small>10 أحرف على الأقل وتحتوي حروفاً وأرقاماً. هذه كلمة مرور المنصة — لا تستخدم كلمة مرور تيك توك.</small>' : ''}</label>
    <div class="err" role="alert"></div>
    <button class="btn primary" type="submit">${kind === 'signup' ? 'إنشاء الحساب' : 'دخول'}</button>
    <p class="muted">${kind === 'signup' ? 'لديك حساب؟ <a href="/login" style="color:var(--tq)">سجّل الدخول</a>' : 'جديد؟ <a href="/signup" style="color:var(--tq)">أنشئ حساباً</a>'}</p>
  </form>`;
  const form = app.querySelector('form')!;
  const err = form.querySelector('.err')!;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = Object.fromEntries(fd.entries());
    const btn = form.querySelector('button')!;
    btn.disabled = true;
    err.textContent = '';
    try {
      const r = await api<{ error?: string }>(`/api/auth/${kind}`, body);
      if (r.ok) location.href = kind === 'signup' ? '/dashboard#overview' : safeNext;
      else err.textContent = r.data.error ?? 'تعذر الإكمال';
    } catch {
      err.textContent = 'تعذر الاتصال بالخادم';
    } finally {
      btn.disabled = false;
    }
  });
}
