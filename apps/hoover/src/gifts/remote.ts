/** مكتبة الهدايا على الخادم (للصفحات المسجلة الدخول) */
import { api } from '../net';
import { iconUrl } from '../icons';
import type { CatalogHost } from './picker';
import type { CatalogGift, CatalogMeta } from './library';

export function serverCatalog(): CatalogHost {
  return {
    async load() {
      const r = await api<{ gifts: CatalogGift[]; meta: CatalogMeta }>('/api/gifts/catalog');
      if (!r.ok) throw new Error('catalog');
      return r.data;
    },
    async refresh() {
      const r = await api<{ error?: string; added?: number; updated?: number; total?: number }>('/api/gifts/refresh', {});
      return r.ok ? { ok: true, ...r.data } : { ok: false, error: r.data.error ?? 'تعذر التحديث' };
    },
    async addManual(g) {
      const r = await api<{ error?: string }>('/api/gifts/manual', g);
      return r.ok ? { ok: true } : { ok: false, error: r.data.error ?? 'تعذر الحفظ' };
    },
    async setPref(id, p) {
      await api('/api/gifts/pref', { id, ...p });
    },
    async markSeen() {
      await api('/api/gifts/seen', {});
    },
  };
}

/** إشعار «هدية جديدة مكتشفة» */
export function giftToast(g: { name: string; image?: string; coins?: number }, onOpen: () => void) {
  document.querySelector('.gtoast')?.remove();
  const el = document.createElement('div');
  el.className = 'gtoast';
  el.setAttribute('role', 'status');
  const img = document.createElement('img');
  img.alt = '';
  img.referrerPolicy = 'no-referrer';
  img.src = g.image && /^https:\/\//.test(g.image) ? g.image : iconUrl('gift');
  const txt = document.createElement('div');
  const b = document.createElement('b');
  b.textContent = `هدية جديدة مكتشفة: ${g.name}`;
  const small = document.createElement('div');
  small.className = 'muted';
  small.textContent = g.coins != null ? `${g.coins} عملة — أُضيفت لقسم «الجديدة» في المكتبة` : 'أُضيفت لقسم «الجديدة» في المكتبة';
  txt.append(b, small);
  const btn = document.createElement('button');
  btn.className = 'btn sm primary';
  btn.type = 'button';
  btn.textContent = 'تخصيص';
  btn.onclick = () => {
    el.remove();
    onOpen();
  };
  el.append(img, txt, btn);
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 12000);
}
