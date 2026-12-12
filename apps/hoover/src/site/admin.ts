/** لوحة إدارة المنصة: مفتاح الربط المركزي (مرة واحدة)، اختبار استقبال حقيقي، حالة اتصالات صناع المحتوى */
import { h } from '../dom';
import { api } from '../net';
import { header } from './landing';

interface Probe {
  username: string;
  connected: boolean;
  live: boolean;
  events: number;
  byType: Record<string, number>;
  gifts: { id: string; name: string; coins: number; image?: string; count: number }[];
  error: string | null;
  ms: number;
  at: number;
}
interface Overview {
  central: { configured: boolean; source: 'admin' | 'env' | null; hint: string | null; tier: string | null; savedAt: number | null };
  creators: { name: string; username: string | null; enabled: boolean; state: string; live: boolean; message: string | null; lastGift: { gift: string; count: number; at: number } | null; received: number }[];
  live: number;
  enabled: number;
  lastProbe: Probe | null;
  admins: string;
  version: string;
}

export async function admin() {
  const app = document.getElementById('app')!;
  const me = await api<{ isAdmin?: boolean }>('/api/me');
  if (me.status === 401) {
    location.href = '/login?next=/admin';
    return;
  }
  app.innerHTML = header(true);
  const main = h('main', { class: 'dash', style: 'grid-template-columns:1fr;max-width:1100px' });
  app.appendChild(main);
  if (!me.data.isAdmin) {
    main.append(h('section', { class: 'card' }, h('h3', {}, 'للإدارة فقط'), h('p', { class: 'muted' }, 'هذا الحساب ليس مدير المنصة.')));
    return;
  }
  const keyBox = h('div', { class: 'grid' });
  const probeBox = h('div', { class: 'grid' });
  const table = h('div', { class: 'giftlist' });
  const keyIn = h('input', { type: 'password', placeholder: 'مفتاح API من لوحة TikTool', dir: 'ltr', autocomplete: 'off' }) as HTMLInputElement;
  const keyErr = h('p', { class: 'err' });
  const userIn = h('input', { type: 'text', placeholder: 'يوزر حساب مباشر الآن (اختياري — فارغ = بث مباشر عشوائي)', dir: 'ltr' }) as HTMLInputElement;
  const probeBtn = h('button', { type: 'button', class: 'btn primary' }, 'اختبار استقبال حقيقي (25 ثانية)') as HTMLButtonElement;
  const probeErr = h('p', { class: 'err' });

  const drawProbe = (p: Probe | null) => {
    if (!p) return probeBox.replaceChildren(h('p', { class: 'muted' }, 'لم يُجرَ اختبار بعد.'));
    const ok = p.live && (p.byType.gift ?? 0) > 0;
    probeBox.replaceChildren(
      h('div', { class: `conn ${ok ? 'connected' : p.live ? 'waiting' : 'error'}` }, h('div', {}, h('b', {}, ok ? `نجح: وصلت هدايا حقيقية من @${p.username}` : p.live ? `متصل ببث @${p.username} لكن لم تصل هدايا خلال ${Math.round(p.ms / 1000)} ث` : `لم يصل أي حدث من @${p.username}`), h('small', {}, `${new Date(p.at).toLocaleTimeString('ar')} · أحداث: ${p.events} · ${Object.entries(p.byType).map(([k, v]) => `${k}: ${v}`).join(' · ') || '—'}`), p.error ? h('small', {}, `رسالة المزود: ${p.error}`) : null)),
      ...(p.gifts.length ? [h('div', { class: 'vgifts' }, ...p.gifts.map((g) => h('div', { class: 'vgift' }, g.image ? h('img', { src: g.image, alt: '', referrerpolicy: 'no-referrer' }) : null, h('b', {}, g.name), h('small', {}, `ID ${g.id} · ${g.coins} عملة · ×${g.count}`))))] : []),
    );
  };
  const load = async () => {
    const r = await api<Overview>('/api/admin/overview');
    if (!r.ok) return;
    const o = r.data;
    const c = o.central;
    keyBox.replaceChildren(
      h('div', { class: `conn ${c.configured ? 'connected' : 'error'}` }, h('div', {}, h('b', {}, c.configured ? `الربط مفعّل للمنصة ${c.hint ?? ''}` : 'الربط غير مفعّل — أضف مفتاح المزود'), h('small', {}, c.configured ? `المصدر: ${c.source === 'env' ? 'متغير بيئة على الخادم' : 'لوحة الإدارة'}${c.tier ? ` · الباقة: ${c.tier}` : ''}${c.savedAt ? ` · حُفظ ${new Date(c.savedAt).toLocaleString('ar')}` : ''}` : 'صناع المحتوى يكتبون اليوزر فقط، والمنصة تستخدم هذا المفتاح لكل الاتصالات.'))),
    );
    table.replaceChildren(
      ...(o.creators.length
        ? o.creators.map((x) =>
            h(
              'div',
              { class: 'hrow' },
              h('b', {}, x.name),
              h('span', { dir: 'ltr' }, x.username ? `@${x.username}` : '—'),
              h('span', { class: `tag ${x.live ? 'ok' : ''}` }, x.live ? 'CONNECTED – LIVE' : x.enabled ? ({ waiting: 'بانتظار بدء البث', connecting: 'جارٍ الاتصال', reconnecting: 'إعادة اتصال', error: 'خطأ', idle: 'غير متصل' } as Record<string, string>)[x.state] ?? x.state : 'غير مفعّل'),
              h('span', { class: 'muted' }, x.lastGift ? `آخر هدية: ${x.lastGift.gift} ×${x.lastGift.count}` : `أحداث: ${x.received}`),
              x.message && x.state === 'error' ? h('small', { class: 'muted' }, x.message) : null,
            ),
          )
        : [h('p', { class: 'muted' }, 'لا يوجد صناع محتوى بعد.')]),
    );
    drawProbe(o.lastProbe);
    stats.textContent = `${o.enabled} مفعّل · ${o.live} مباشر الآن · الإصدار ${o.version}`;
  };
  const stats = h('span', { class: 'muted' });
  probeBtn.onclick = async () => {
    probeErr.textContent = '';
    probeBtn.disabled = true;
    probeBtn.textContent = 'جارٍ الاستماع للبث…';
    const r = await api<Probe & { error?: string }>('/api/admin/test-live', { username: userIn.value });
    probeBtn.disabled = false;
    probeBtn.textContent = 'اختبار استقبال حقيقي (25 ثانية)';
    if (!r.ok) probeErr.textContent = r.data.error ?? 'تعذر الاختبار';
    else drawProbe(r.data);
  };
  main.append(
    h('div', { class: 'row wrap' }, h('h2', { style: 'margin:0' }, 'إدارة المنصة'), stats),
    h(
      'section',
      { class: 'card' },
      h('h3', {}, 'مفتاح الربط المركزي — TikTok LIVE'),
      keyBox,
      h('div', { class: 'row' }, keyIn, h('button', { type: 'button', class: 'btn primary', onclick: async () => { keyErr.textContent = ''; const r = await api<{ error?: string; reconnecting?: number }>('/api/admin/tiktok-key', { apiKey: keyIn.value }); if (!r.ok) keyErr.textContent = r.data.error ?? 'تعذر الحفظ'; else { keyIn.value = ''; keyErr.textContent = `تم الحفظ — إعادة اتصال ${r.data.reconnecting ?? 0} صانع محتوى.`; await load(); } } }, 'حفظ وتفعيل'), h('button', { type: 'button', class: 'btn danger', onclick: async () => { if (confirm('حذف المفتاح يوقف الربط لكل صناع المحتوى. متابعة؟')) { await api('/api/admin/tiktok-key', undefined, 'DELETE'); await load(); } } }, 'حذف')),
      keyErr,
      h('p', { class: 'muted' }, 'يُضبط مرة واحدة: أنشئ حساباً في tik.tools وانسخ مفتاح API. التجربة المجانية 7 أيام وتدعم حتى 15 بثاً متزامناً، وBasic حتى 20، وPro حتى 50 مع كتالوج الهدايا الكامل. المفتاح يُخزن مشفراً على الخادم ولا يظهر مرة أخرى.'),
    ),
    h('section', { class: 'card' }, h('h3', {}, 'اختبار استقبال الهدايا الحقيقية'), h('p', { class: 'muted' }, 'يتصل ببث مباشر حقيقي لمدة 25 ثانية ويعرض الهدايا التي وصلت فعلاً — بدون تنفيذ أي تأثير وبدون محاكاة.'), h('div', { class: 'row' }, userIn, probeBtn), probeErr, probeBox),
    h('section', { class: 'card' }, h('div', { class: 'row wrap', style: 'justify-content:space-between' }, h('h3', { style: 'margin:0' }, 'صناع المحتوى والاتصالات'), h('button', { type: 'button', class: 'btn sm', onclick: load }, 'تحديث')), table),
  );
  await load();
  setInterval(load, 10_000);
}
