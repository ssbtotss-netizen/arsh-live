/** واجهات مكتبة الهدايا المرئية: نافذة الاختيار بالبطاقات، نافذة التخصيص، AUTO GIFT SETUP، الإضافة اليدوية */
import { DEFAULT_SETTINGS, describeEffect, type EffectId, type GiftEntry } from '../config';
import { h } from '../dom';
import { iconUrl } from '../icons';
import { GAME_PROFILES, PRESET_LABEL, TIER_LABEL, autoSetup, entryFromCatalog, filterCatalog, suggestEffect, tierOf, type AutoPreset, type CatalogGift, type CatalogMeta, type GameId, type Team } from './library';

export interface CatalogHost {
  load(): Promise<{ gifts: CatalogGift[]; meta: CatalogMeta }>;
  refresh?(): Promise<{ ok: boolean; error?: string; added?: number; updated?: number; total?: number }>;
  addManual?(g: { name: string; nameAr?: string; coins: number | null; image?: string; tags?: string[] }): Promise<{ ok: boolean; error?: string }>;
  setPref?(id: string, p: { favorite?: boolean; nameAr?: string }): Promise<void>;
  markSeen?(): Promise<void>;
  /** وضع بدون خادم: المكتبة = القوالب + الهدايا الحالية */
  offline?: boolean;
}

export const COIN = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#f5c542"/><circle cx="12" cy="12" r="8" fill="#ffd96a" stroke="#c99a1e" stroke-width="1.5"/><path d="M14.6 9.2a3.4 3.4 0 1 0 0 5.6" fill="none" stroke="#a87b10" stroke-width="2" stroke-linecap="round"/></svg>')}`;

/** مكتبة محلية عند عدم توفر الخادم: قوالب غير مؤكدة + هدايا الإعدادات الحالية */
export function offlineCatalog(gifts: GiftEntry[]): { gifts: CatalogGift[]; meta: CatalogMeta } {
  const map = new Map<string, CatalogGift>();
  for (const g of [...DEFAULT_SETTINGS.gifts, ...gifts]) {
    const id = g.giftId || `tpl:${g.match.toLowerCase()}`;
    map.set(id, { id, name: g.nameEn || g.match, nameAr: g.name !== g.match ? g.name : undefined, coins: g.coins, image: g.image, tags: g.events?.map((e) => `event:${e}`), source: g.verified ? 'event' : 'template', verified: g.verified });
  }
  return { gifts: [...map.values()], meta: { source: null, updatedAt: null, total: map.size, providerTotal: 0, newCount: 0 } };
}

function modal(title: string, ...kids: (Node | null | false)[]) {
  const close = () => {
    wrap.remove();
    document.removeEventListener('keydown', esc);
  };
  const esc = (e: KeyboardEvent) => e.key === 'Escape' && close();
  const wrap = h('div', { class: 'gmodal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, onclick: (e: Event) => e.target === wrap && close() }, h('div', { class: 'gdialog' }, h('div', { class: 'ghead' }, h('h3', {}, title), h('button', { type: 'button', class: 'mini', onclick: close, 'aria-label': 'إغلاق' }, '✕')), ...(kids.filter(Boolean) as Node[])));
  document.addEventListener('keydown', esc);
  document.body.appendChild(wrap);
  return { wrap, close };
}
const giftImg = (g: { image?: string; icon?: string }, cls = '') => h('img', { class: cls, src: g.image || iconUrl(g.icon ?? 'gift'), alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: (e: Event) => ((e.target as HTMLImageElement).src = iconUrl('gift')) });
const coins = (n: number | null | undefined, verified = true) => h('span', { class: 'gcoins' }, h('img', { src: COIN, alt: '' }), n == null ? 'غير معروف' : n.toLocaleString('en-US'), verified ? null : h('small', {}, ' (غير مؤكد)'));
const sourceLabel = (s: CatalogGift['source']) => ({ provider: 'من المزود', event: 'مكتشفة من البث', manual: 'يدوية', template: 'قالب غير مؤكد' })[s];

/* ───────── نافذة اختيار الهدية ───────── */
export async function openGiftPicker(o: { host: CatalogHost; added: GiftEntry[]; title?: string; actionLabel?: string; onPick: (g: CatalogGift) => void; onAuto?: () => void }) {
  const st = { q: '', sort: 'asc' as 'asc' | 'desc' | 'name', view: 'all' as 'all' | 'added' | 'new' | 'fav' | 'event', limit: 120 };
  let data: { gifts: CatalogGift[]; meta: CatalogMeta } = { gifts: [], meta: { source: null, updatedAt: null, total: 0, providerTotal: 0, newCount: 0 } };
  const addedKeys = new Set<string>(o.added.flatMap((g) => [g.giftId ?? '', g.match.toLowerCase(), (g.nameEn ?? '').toLowerCase()]).filter(Boolean));
  const isAdded = (g: CatalogGift) => addedKeys.has(g.id) || addedKeys.has(g.name.toLowerCase());
  const grid = h('div', { class: 'ggrid' });
  const status = h('div', { class: 'gstatus' });
  const more = h('button', { type: 'button', class: 'btn sm', onclick: () => ((st.limit += 120), draw()) }, 'عرض المزيد');
  const search = h('input', { type: 'search', placeholder: 'ابحث بالاسم أو بالقيمة: 99 أو 100-500 أو >1000', oninput: (e: Event) => ((st.q = (e.target as HTMLInputElement).value), (st.limit = 120), draw()) });
  const sort = h('select', { onchange: (e: Event) => ((st.sort = (e.target as HTMLSelectElement).value as typeof st.sort), draw()) }, h('option', { value: 'asc' }, 'الأرخص أولاً'), h('option', { value: 'desc' }, 'الأغلى أولاً'), h('option', { value: 'name' }, 'بالاسم'));
  const views: [typeof st.view, string][] = [['all', 'الكل'], ['added', 'المضافة'], ['new', 'الجديدة'], ['fav', 'المفضلة'], ['event', 'الفعاليات']];
  const tabs = h('div', { class: 'choice' });
  const drawTabs = () => tabs.replaceChildren(...views.map(([v, l]) => h('button', { type: 'button', class: st.view === v ? 'on' : '', onclick: () => ((st.view = v), (st.limit = 120), drawTabs(), draw()) }, v === 'new' && data.meta.newCount ? `${l} (${data.meta.newCount})` : l)));
  const card = (g: CatalogGift) => {
    const fav = h('button', { type: 'button', class: `gfav ${g.favorite ? 'on' : ''}`, 'aria-label': 'مفضلة', title: 'مفضلة', onclick: async (e: Event) => { e.stopPropagation(); g.favorite = !g.favorite; (e.currentTarget as HTMLElement).classList.toggle('on', g.favorite); await o.host.setPref?.(g.id, { favorite: g.favorite }); } }, '★');
    const add = isAdded(g);
    return h(
      'article',
      { class: `gcardx ${add ? 'added' : ''}`, tabindex: 0, onclick: () => (o.onPick(g), m.close()), onkeydown: (e: KeyboardEvent) => e.key === 'Enter' && (o.onPick(g), m.close()) },
      h('div', { class: 'gimgw' }, giftImg(g, 'gimg'), g.animated ? h('img', { class: 'ganim', src: g.animated, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : null),
      fav,
      h('b', { class: 'gn' }, g.nameAr || g.name),
      g.nameAr ? h('span', { class: 'gen' }, g.name) : null,
      coins(g.coins, g.verified),
      h('span', { class: 'gid' }, g.source === 'manual' || g.source === 'template' ? sourceLabel(g.source) : `ID ${g.id}`),
      h('div', { class: 'gtags' }, g.isNew ? h('span', { class: 'tag ok' }, 'جديدة') : null, add ? h('span', { class: 'tag ok' }, 'مضافة') : null, ...(g.tags ?? []).filter((t) => t.startsWith('event:')).map((t) => h('span', { class: 'tag gold' }, t.slice(6))), !g.verified ? h('span', { class: 'tag' }, 'غير مؤكدة') : null),
      h('span', { class: 'btn sm primary gadd' }, add ? 'تعديل' : (o.actionLabel ?? 'إضافة للعبة')),
    );
  };
  const draw = () => {
    const list = filterCatalog(data.gifts, { q: st.q, sort: st.sort, view: st.view, added: addedKeys });
    grid.replaceChildren(...(list.length ? list.slice(0, st.limit).map(card) : [h('p', { class: 'muted' }, st.view === 'new' ? 'لا توجد هدايا جديدة.' : 'لا توجد نتائج.')]));
    more.style.display = list.length > st.limit ? '' : 'none';
    const mt = data.meta;
    status.replaceChildren(
      h('span', {}, mt.source ? `المصدر: ${mt.source}` : o.host.offline ? 'وضع بدون خادم: قوالب غير مؤكدة + هداياك الحالية' : 'لا يوجد كتالوج من مزود بعد — المعروض: هدايا مكتشفة من بثك وإضافاتك اليدوية'),
      h('span', {}, mt.updatedAt ? `آخر تحديث: ${new Date(mt.updatedAt).toLocaleString('ar')}` : ''),
      h('span', {}, `${data.gifts.length} هدية${mt.providerTotal ? ` (${mt.providerTotal} من المزود)` : ''}`),
      ...(mt.error ? [h('span', { class: 'st bad' }, mt.error)] : []),
    );
  };
  const refreshBtn = o.host.refresh
    ? h('button', { type: 'button', class: 'btn sm', onclick: async (e: Event) => { const b = e.currentTarget as HTMLButtonElement; b.disabled = true; b.textContent = 'جارٍ التحديث…'; const r = await o.host.refresh!(); b.disabled = false; b.textContent = 'تحديث مكتبة الهدايا'; if (!r.ok) alert(r.error ?? 'تعذر التحديث'); await load(); } }, 'تحديث مكتبة الهدايا')
    : null;
  const manualBtn = o.host.addManual ? h('button', { type: 'button', class: 'btn sm', onclick: () => openManual(o.host, load) }, 'إضافة يدوية مع صورة') : null;
  const autoBtn = o.onAuto ? h('button', { type: 'button', class: 'btn sm primary', onclick: () => (m.close(), o.onAuto!()) }, 'AUTO GIFT SETUP') : null;
  const m = modal(o.title ?? 'مكتبة هدايا TikTok LIVE', status, h('div', { class: 'gbar' }, search, sort, refreshBtn, manualBtn, autoBtn), tabs, grid, more, h('p', { class: 'muted' }, 'المكتبة تعرض فقط ما وصل من مزود الربط أو من أحداث حقيقية في بثك أو ما أضفته يدوياً — وليست بالضرورة كل هدايا TikTok الرسمية. القيم «غير المؤكدة» تتحدث تلقائياً عند وصول بيانات حقيقية.'));
  async function load() {
    grid.replaceChildren(h('p', { class: 'muted' }, 'جارٍ تحميل المكتبة…'));
    try {
      data = await o.host.load();
    } catch {
      data = { gifts: [], meta: { source: null, updatedAt: null, total: 0, providerTotal: 0, newCount: 0, error: 'تعذر تحميل المكتبة' } };
    }
    drawTabs();
    draw();
  }
  await load();
  search.focus();
  if (data.meta.newCount) void o.host.markSeen?.();
}

/* ───────── الإضافة اليدوية ───────── */
function openManual(host: CatalogHost, done: () => void) {
  let image: string | undefined;
  const prev = h('img', { class: 'gimg', src: iconUrl('gift'), alt: '' });
  const name = h('input', { type: 'text', placeholder: 'الاسم كما يظهر في تيك توك (مثال: Rose)' }) as HTMLInputElement;
  const nameAr = h('input', { type: 'text', placeholder: 'الاسم بالعربي (اختياري)' }) as HTMLInputElement;
  const c = h('input', { type: 'number', min: 0, placeholder: 'القيمة بالكوينز إن كنت متأكداً' }) as HTMLInputElement;
  const err = h('p', { class: 'err' });
  const file = h('input', {
    type: 'file',
    accept: 'image/png,image/jpeg,image/webp,image/gif',
    onchange: async (e: Event) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (!f) return;
      if (f.size > 250_000) return void (err.textContent = 'الصورة كبيرة — الحد 250KB');
      image = await new Promise<string>((r) => {
        const fr = new FileReader();
        fr.onload = () => r(String(fr.result));
        fr.readAsDataURL(f);
      });
      prev.src = image;
    },
  });
  const m = modal(
    'إضافة هدية يدوياً',
    h('div', { class: 'row' }, prev, h('div', { class: 'grid', style: 'flex:1' }, name, nameAr, c, file)),
    h('p', { class: 'muted' }, 'الهدايا اليدوية تبقى «غير مؤكدة» حتى تصل نفس الهدية في حدث حقيقي، وعندها يُعتمد معرّفها وقيمتها تلقائياً.'),
    err,
    h('button', { type: 'button', class: 'btn primary', onclick: async () => { if (!name.value.trim()) return void (err.textContent = 'اكتب اسم الهدية'); const r = await host.addManual!({ name: name.value.trim(), nameAr: nameAr.value.trim() || undefined, coins: c.value === '' ? null : Number(c.value), image }); if (!r.ok) return void (err.textContent = r.error ?? 'تعذر الحفظ'); m.close(); done(); } }, 'حفظ في المكتبة'),
  );
}

/* ───────── نافذة التخصيص ───────── */
const FIELD_META: Record<string, [string, number, number, number]> = {
  durationSec: ['المدة (ثانية)', 1, 180, 1],
  size: ['قوة المكنسة (الحجم)', 0.5, 1.8, 0.05],
  count: ['عدد المساعدين', 1, 10, 1],
  spots: ['قوة التخريب (عدد البقع)', 1, 60, 1],
  layers: ['كثافة الأوساخ (طبقات)', 1, 12, 1],
  percent: ['قوة التنظيف %', 5, 100, 5],
  mult: ['قوة التأثير (مضاعف)', 0.3, 3, 0.05],
};
export function openGiftEditor(o: { gift: CatalogGift | null; entry: GiftEntry; game?: GameId; onTest: (e: GiftEntry) => void; onSave: (e: GiftEntry) => void; onDelete?: () => void; onRename?: (nameAr: string) => void }) {
  const game = o.game ?? 'hoover';
  const prof = GAME_PROFILES[game];
  const e: GiftEntry = structuredClone(o.entry);
  const team = (): Team => (e.category === 'sabotage' || e.category === 'disable' ? 'sabotage' : 'help');
  const body = h('div', { class: 'grid' });
  const smart = h('p', { class: 'note' });
  const nameAr = h('input', { type: 'text', value: e.name, placeholder: 'الاسم المعروض (عربي)', oninput: (ev: Event) => (e.name = (ev.target as HTMLInputElement).value || e.nameEn || e.match) }) as HTMLInputElement;
  const applySuggestion = (t: Team) => {
    const s = suggestEffect(game, { coins: e.coins }, t);
    e.effect = s.effect as EffectId;
    e.params = { ...s.params };
    e.category = s.category;
    e.multiplier = s.multiplier;
    draw();
  };
  const draw = () => {
    const opt = prof.effects.find((x) => x.id === e.effect) ?? prof.effects[0];
    const teamBtns = h('div', { class: 'choice' }, ...(['help', 'sabotage'] as Team[]).map((t) => h('button', { type: 'button', class: team() === t ? 'on' : '', onclick: () => applySuggestion(t) }, t === 'help' ? 'مساعدة' : 'تخريب')));
    const eff = h('select', { onchange: (ev: Event) => { const v = (ev.target as HTMLSelectElement).value; const op = prof.effects.find((x) => x.id === v)!; e.effect = v as EffectId; e.category = op.category; const sug = suggestEffect(game, { coins: e.coins }, op.team); e.params = sug.effect === v ? { ...sug.params } : { ...e.params }; draw(); } }, ...prof.effects.filter((x) => x.team === team()).map((x) => h('option', { value: x.id, selected: x.id === e.effect }, x.label)));
    const fields = opt.fields.map((f) => {
      const [label, min, max, step] = FIELD_META[f];
      const cur = Number((e.params as Record<string, number>)[f] ?? min);
      const out = h('output', {}, String(cur));
      return h('label', { class: 'fld' }, h('span', {}, label), h('div', { class: 'rng' }, h('input', { type: 'range', min, max, step, value: String(cur), oninput: (ev: Event) => { const v = Number((ev.target as HTMLInputElement).value); (e.params as Record<string, number>)[f] = v; out.textContent = String(v); preview.textContent = describeEffect(e.effect, e.params); } }), out));
    });
    const mult = h('select', { onchange: (ev: Event) => (e.multiplier = Number((ev.target as HTMLSelectElement).value)) }, ...[1, 2, 3, 4, 5].map((n) => h('option', { value: n, selected: (e.multiplier ?? 1) === n }, n === 1 ? 'بدون مضاعفة' : `×${n} (يتكرر التأثير ${n} مرات)`)));
    const snd = h('select', { onchange: (ev: Event) => (e.sound = (ev.target as HTMLSelectElement).value as GiftEntry['sound']) }, ...([['auto', 'صوت التأثير الافتراضي'], ['helper', 'صوت المساعدة'], ['sabotage', 'صوت التخريب'], ['super', 'صوت التنظيف الخارق'], ['pop', 'فرقعة'], ['win', 'صوت الفوز'], ['cat', 'مواء القطة'], ['none', 'بدون صوت']] as [string, string][]).map(([v, l]) => h('option', { value: v, selected: (e.sound ?? 'auto') === v }, l)));
    const preview = h('b', {}, describeEffect(e.effect, e.params));
    const tier = tierOf(e.coins);
    smart.replaceChildren(h('b', {}, 'SMART GIFT SETUP: '), `القيمة ${e.verified ? e.coins : 'غير مؤكدة'} ← مستوى التأثير: ${TIER_LABEL[tier]} — الاقتراح: ${prof.effects.find((x) => x.id === prof.suggest[team()][tier].effect)?.label ?? ''}. يمكنك التعديل قبل الحفظ. `, h('button', { type: 'button', class: 'mini', onclick: () => applySuggestion(team()) }, 'تطبيق الاقتراح'));
    body.replaceChildren(
      h('label', { class: 'fld' }, h('span', {}, 'الفريق'), teamBtns),
      h('label', { class: 'fld' }, h('span', {}, 'التأثير داخل اللعبة'), eff),
      ...fields,
      h('div', { class: 'grid4' }, h('label', { class: 'fld' }, h('span', {}, 'مضاعفة التأثير'), mult), h('label', { class: 'fld' }, h('span', {}, 'الصوت المصاحب'), snd)),
      h('div', { class: 'hrow' }, h('span', {}, 'النتيجة: '), preview),
    );
  };
  draw();
  const g = o.gift;
  const m = modal(
    o.entry.id && !o.gift ? 'تعديل الهدية' : 'إضافة الهدية للعبة',
    h(
      'div',
      { class: 'gedhead' },
      giftImg({ image: e.image, icon: e.icon }, 'gimg big'),
      h('div', { class: 'grid' }, h('label', { class: 'fld' }, h('span', {}, 'الاسم المعروض'), nameAr), h('div', { class: 'row wrap' }, h('span', { class: 'muted' }, e.nameEn || e.match), coins(e.coins, e.verified), e.giftId ? h('span', { class: 'tag' }, `ID ${e.giftId}`) : h('span', { class: 'tag' }, 'بدون معرّف — مطابقة بالاسم'), g ? h('span', { class: 'tag' }, sourceLabel(g.source)) : null)),
    ),
    smart,
    body,
    h(
      'div',
      { class: 'row wrap' },
      h('button', { type: 'button', class: 'btn', onclick: () => o.onTest(structuredClone(e)) }, 'تجربة'),
      h('button', { type: 'button', class: 'btn primary', onclick: () => { if (g && o.onRename && nameAr.value && nameAr.value !== g.name) o.onRename(nameAr.value); o.onSave(structuredClone(e)); m.close(); } }, 'حفظ وإضافة'),
      o.onDelete ? h('button', { type: 'button', class: 'btn danger', onclick: () => { o.onDelete!(); m.close(); } }, 'حذف من اللعبة') : null,
    ),
  );
}

/* ───────── AUTO GIFT SETUP ───────── */
export async function openAutoSetup(o: { host: CatalogHost; game?: GameId; onApply: (entries: GiftEntry[], mode: 'replace' | 'merge') => void; onRestore: () => void }) {
  const game = o.game ?? 'hoover';
  const data = await o.host.load().catch(() => null);
  const catalog = data?.gifts ?? [];
  let preset: AutoPreset = 'balanced';
  let rows: GiftEntry[] = [];
  const list = h('div', { class: 'giftlist' });
  const info = h('p', { class: 'muted' });
  const draw = () => {
    rows = autoSetup(game, catalog, preset);
    const unverified = rows.filter((r) => !r.verified).length;
    info.textContent = rows.length ? `${rows.length} هدية: ${rows.filter((r) => r.category !== 'sabotage' && r.category !== 'disable').length} مساعدة و${rows.filter((r) => r.category === 'sabotage' || r.category === 'disable').length} تخريب${unverified ? ` — ${unverified} بقيم غير مؤكدة (حدّث المكتبة من المزود أو انتظر وصولها في البث)` : ''}.` : 'المكتبة لا تحتوي هدايا بقيم معروفة بعد. حدّث المكتبة من مزود الربط، أو أضف هدايا يدوياً، أو استخدم «استعادة الافتراضي».';
    list.replaceChildren(
      ...rows.map((r, i) =>
        h(
          'div',
          { class: `hrow ${r.category === 'sabotage' || r.category === 'disable' ? 'sab' : 'hlp'}` },
          giftImg(r, 'gicon sm'),
          h('b', {}, r.name),
          coins(r.coins, r.verified),
          h('span', { class: `tag ${r.category === 'sabotage' || r.category === 'disable' ? '' : 'ok'}` }, r.category === 'sabotage' || r.category === 'disable' ? 'تخريب' : 'مساعدة'),
          h('span', {}, describeEffect(r.effect, r.params) + ((r.multiplier ?? 1) > 1 ? ` ×${r.multiplier}` : '')),
          h('button', { type: 'button', class: 'mini', onclick: () => { rows.splice(i, 1); list.children[i]?.remove(); } }, 'استبعاد'),
        ),
      ),
    );
  };
  const presets = h('div', { class: 'choice' });
  const drawPresets = () => presets.replaceChildren(...(Object.keys(PRESET_LABEL) as AutoPreset[]).map((p) => h('button', { type: 'button', class: preset === p ? 'on' : '', onclick: () => ((preset = p), drawPresets(), draw()) }, PRESET_LABEL[p])));
  drawPresets();
  draw();
  const m = modal(
    `AUTO GIFT SETUP — ${GAME_PROFILES[game].name}`,
    presets,
    info,
    h('h4', {}, 'معاينة قبل الاعتماد'),
    list,
    h(
      'div',
      { class: 'row wrap' },
      h('button', { type: 'button', class: 'btn primary', onclick: () => { if (!rows.length) return; if (confirm('استبدال قائمة الهدايا الحالية بهذه المجموعة؟')) { o.onApply(rows, 'replace'); m.close(); } } }, 'اعتماد (استبدال القائمة)'),
      h('button', { type: 'button', class: 'btn', onclick: () => { if (!rows.length) return; o.onApply(rows, 'merge'); m.close(); } }, 'دمج مع القائمة الحالية'),
      h('button', { type: 'button', class: 'btn danger', onclick: () => { if (confirm('استعادة قائمة الهدايا الافتراضية؟ (تحذف تخصيصاتك الحالية للهدايا)')) { o.onRestore(); m.close(); } } }, 'استعادة الإعدادات الافتراضية'),
    ),
  );
}

/** تحويل هدية من المكتبة إلى إدخال لعبة مع الاحتفاظ بإدخال موجود لنفس الهدية */
export function entryFor(g: CatalogGift, existing: GiftEntry[], game: GameId = 'hoover') {
  const ex = existing.find((x) => (x.giftId && x.giftId === g.id) || x.match.toLowerCase() === g.name.toLowerCase());
  if (ex) return { entry: { ...structuredClone(ex), giftId: ex.giftId ?? (g.source === 'manual' || g.source === 'template' ? undefined : g.id), image: g.image ?? ex.image, coins: g.coins ?? ex.coins, verified: ex.verified || (g.verified && g.coins != null), nameEn: g.name }, isNew: false };
  return { entry: entryFromCatalog(g, 'help', game), isNew: true };
}

