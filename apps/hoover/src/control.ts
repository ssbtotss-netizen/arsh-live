/** لوحة تحكم صانع المحتوى — منفصلة عن شاشة البث. كل زر هنا ينفذ فعلاً أو يوضح سبب تعطيله. */
import { type HooverSettings, type GiftEntry, type EffectId, type GiftCategory, EFFECT_LABELS, CATEGORY_LABELS, LIVE_EVENTS, LEVELS, DEFAULT_SETTINGS, mergeSettings, levelInfo, donationPlan, describeEffect } from './config';
import type { GameState } from './game';
import { iconUrl, ICONS } from './icons';
import { h } from './dom';
import { COIN, entryFor, offlineCatalog, openAutoSetup, openGiftEditor, openGiftPicker, type CatalogHost } from './gifts/picker';
export { h };

export interface PanelHost {
  save(next: HooverSettings): void;
  cmd(c: string, v?: unknown): void;
  testGift(entry: GiftEntry, count: number, user: { name: string; avatar?: string }, combo: boolean): void;
  testEvent(type: 'like' | 'follow' | 'comment' | 'donation', user: { name: string; avatar?: string }, extra?: { likes?: number; text?: string; amount?: number; currency?: string }): void;
  serverSend(m: Record<string, unknown>): void;
  serverAvailable(): boolean;
  links(): { screen: string; control: string; room: string };
  local: boolean;
  /** وضع المنصة المنشورة: الربط يُدار على الخادم من لوحة التحكم */
  production?: { links: { game: string; stream: string; overlay: string; viewer: string }; dashboard: string };
  /** مكتبة الهدايا المركزية (على الخادم) — بدونها تُستخدم مكتبة محلية */
  catalog?: CatalogHost;
}

export interface Monitor {
  tiktok: ConnStatus;
  streamlabs: ConnStatus;
  engine: { role: string; ready: boolean; since: number; fps: number | null; helpers: number; level: number | null; dirtPct: number | null } | null;
  screens: number;
  overlays: number;
  viewers: number;
  pending: number;
  inflight: number;
  executed: number;
  received: number;
  duplicates: number;
  lastGift: { name: string; gift: string; count: number; coins: number; image?: string; at: number } | null;
  lastDonation: { name: string; amount: number; currency: string; text?: string; at: number } | null;
  lastEventAt: number;
  errors: { at: number; msg: string }[];
  server: { version: string; uptime: number; db: string };
  readiness: { tiktok: boolean; stream: boolean; gift: boolean; streamlabs: boolean; ready: boolean };
}

export interface ConnStatus {
  state: 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error' | 'offline' | 'waiting';
  message?: string;
  provider?: string;
  username?: string;
  nickname?: string;
  avatar?: string;
  live?: boolean;
}

type El = HTMLElement;

function getPath(o: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((a, k) => (a as Record<string, unknown>)?.[k], o);
}
function setPath(o: Record<string, unknown>, path: string, v: unknown) {
  const ks = path.split('.');
  let cur = o;
  for (let i = 0; i < ks.length - 1; i++) cur = cur[ks[i]] as Record<string, unknown>;
  cur[ks[ks.length - 1]] = v;
}

async function fileToDataUrl(f: File, max = 512): Promise<string> {
  const url = URL.createObjectURL(f);
  try {
    const im = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const k = Math.min(1, max / Math.max(im.width, im.height));
    const c = document.createElement('canvas');
    c.width = Math.round(im.width * k);
    c.height = Math.round(im.height * k);
    c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

const PARAMS: Partial<Record<EffectId, [keyof GiftEntry['params'], string, number, number, number][]>> = {
  helper: [
    ['durationSec', 'المدة (ث)', 1, 600, 1],
    ['size', 'الحجم', 0.4, 2, 0.05],
    ['speed', 'السرعة', 0.4, 2.5, 0.05],
    ['power', 'قوة التنظيف', 0.3, 4, 0.1],
    ['count', 'عدد المكانس لكل هدية', 1, 20, 1],
  ],
  dirt: [
    ['spots', 'عدد المناطق', 1, 30, 1],
    ['layers', 'الطبقات', 1, 11, 1],
  ],
  layers: [
    ['layers', 'عدد الطبقات', 1, 11, 1],
    ['spots', 'عدد المناطق', 1, 30, 1],
  ],
  mega_dirt: [
    ['spots', 'عدد المناطق', 4, 40, 1],
    ['layers', 'الطبقات', 1, 11, 1],
  ],
  speed: [
    ['mult', 'المضاعف', 1.1, 3, 0.1],
    ['durationSec', 'المدة (ث)', 1, 120, 1],
  ],
  slow: [
    ['mult', 'المضاعف', 0.2, 0.95, 0.05],
    ['durationSec', 'المدة (ث)', 1, 120, 1],
  ],
  grow: [
    ['mult', 'المضاعف', 1.1, 2.5, 0.1],
    ['durationSec', 'المدة (ث)', 1, 120, 1],
  ],
  shrink: [
    ['mult', 'المضاعف', 0.3, 0.95, 0.05],
    ['durationSec', 'المدة (ث)', 1, 120, 1],
  ],
  pause: [['durationSec', 'مدة الإيقاف (ث)', 1, 60, 1]],
  clean_percent: [['percent', 'النسبة %', 5, 100, 5]],
};

export class ControlPanel {
  private s: HooverSettings;
  private tab = 'gifts';
  private body!: El;
  private chips!: El;
  private state: GameState | null = null;
  private conn: ConnStatus = { state: 'idle' };
  private sl: ConnStatus = { state: 'idle' };
  private mon: Monitor | null = null;
  private search = '';
  private sort: 'coins' | 'coins-desc' | 'name' = 'coins';
  private catFilter: GiftCategory | 'all' = 'all';
  private tester = { name: 'مشاهد تجريبي', avatar: '' as string | undefined, count: 1, combo: false, gift: 'rose' };
  private saveTimer = 0;
  private liveRefs: Record<string, El> = {};
  constructor(
    private root: El,
    private host: PanelHost,
    settings: HooverSettings,
  ) {
    this.s = structuredClone(settings);
    this.render();
  }

  /* ───── حفظ ───── */
  private commit(rerender = false) {
    clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => this.host.save(structuredClone(this.s)), 180);
    if (rerender) this.renderBody();
  }
  setSettings(s: HooverSettings) {
    this.s = structuredClone(s);
    this.renderBody();
  }
  setLibrary(gifts: GiftEntry[]) {
    this.s.gifts = structuredClone(gifts);
    if (this.tab === 'gifts' || this.tab === 'events') this.renderBody();
  }
  setConn(c: ConnStatus) {
    this.conn = c;
    if (this.tab === 'connect') this.renderBody();
    this.renderChips();
  }
  setStreamlabs(c: ConnStatus) {
    this.sl = c;
    if (this.tab === 'connect') this.renderBody();
  }
  setMonitor(m: Monitor) {
    this.mon = m;
    this.conn = m.tiktok;
    this.sl = m.streamlabs;
    if (this.liveRefs.monitor) this.liveRefs.monitor.replaceChildren(...this.monitorRows());
    this.renderChips();
  }
  setState(st: GameState) {
    this.state = st;
    this.renderChips();
    const live = this.liveRefs;
    if (live.helpers) live.helpers.replaceChildren(...this.helperRows());
    if (live.log) live.log.replaceChildren(...this.logRows());
    if (live.perf) live.perf.textContent = this.perfText();
    if (live.goal) live.goal.textContent = st.goal ? `${st.goal.count} / ${st.goal.target}` : '—';
  }

  /* ───── عناصر إدخال مرتبطة بالإعدادات ───── */
  private field(label: string, input: El, hint?: string) {
    return h('label', { class: 'fld' }, h('span', {}, label), input, hint ? h('small', {}, hint) : null);
  }
  private text(path: string, ph = '') {
    return h('input', { type: 'text', value: String(getPath(this.s, path) ?? ''), placeholder: ph, oninput: (e: Event) => (setPath(this.s as unknown as Record<string, unknown>, path, (e.target as HTMLInputElement).value), this.commit()) });
  }
  private num(path: string, min: number, max: number, step = 1) {
    return h('input', {
      type: 'number',
      min,
      max,
      step,
      value: String(getPath(this.s, path) ?? 0),
      onchange: (e: Event) => {
        const v = Math.max(min, Math.min(max, Number((e.target as HTMLInputElement).value) || 0));
        setPath(this.s as unknown as Record<string, unknown>, path, v);
        this.commit();
      },
    });
  }
  private range(path: string, min: number, max: number, step: number) {
    const out = h('output', {}, String(getPath(this.s, path)));
    const inp = h('input', {
      type: 'range',
      min,
      max,
      step,
      value: String(getPath(this.s, path)),
      oninput: (e: Event) => {
        const v = Number((e.target as HTMLInputElement).value);
        out.textContent = String(v);
        setPath(this.s as unknown as Record<string, unknown>, path, v);
        this.commit();
      },
    });
    return h('div', { class: 'rng' }, inp, out);
  }
  private color(path: string) {
    return h('input', { type: 'color', value: String(getPath(this.s, path)), oninput: (e: Event) => (setPath(this.s as unknown as Record<string, unknown>, path, (e.target as HTMLInputElement).value), this.commit()) });
  }
  private toggle(path: string, label: string) {
    const v = !!getPath(this.s, path);
    return h(
      'button',
      {
        class: `tgl ${v ? 'on' : ''}`,
        type: 'button',
        'aria-pressed': String(v),
        onclick: (e: Event) => {
          const nv = !getPath(this.s, path);
          setPath(this.s as unknown as Record<string, unknown>, path, nv);
          const b = e.currentTarget as HTMLButtonElement;
          b.classList.toggle('on', nv);
          b.setAttribute('aria-pressed', String(nv));
          this.commit();
        },
      },
      h('i'),
      label,
    );
  }
  private select(path: string, opts: [string, string][], rerender = false) {
    const cur = String(getPath(this.s, path));
    return h(
      'select',
      { onchange: (e: Event) => (setPath(this.s as unknown as Record<string, unknown>, path, (e.target as HTMLSelectElement).value), this.commit(rerender)) },
      ...opts.map(([v, l]) => h('option', { value: v, selected: v === cur }, l)),
    );
  }
  private image(path: string) {
    const cur = getPath(this.s, path) as string | undefined;
    const prev = h('img', { class: 'thumb', src: cur || iconUrl('gift'), alt: '' });
    return h(
      'div',
      { class: 'imgpick' },
      prev,
      h('input', {
        type: 'file',
        accept: 'image/*',
        onchange: async (e: Event) => {
          const f = (e.target as HTMLInputElement).files?.[0];
          if (!f) return;
          const url = await fileToDataUrl(f);
          setPath(this.s as unknown as Record<string, unknown>, path, url);
          prev.src = url;
          this.commit();
        },
      }),
      cur ? h('button', { type: 'button', class: 'mini', onclick: () => (setPath(this.s as unknown as Record<string, unknown>, path, undefined), this.commit(true)) }, 'إزالة') : null,
    );
  }

  /* ───── الهيكل ───── */
  private render() {
    this.root.replaceChildren();
    this.root.classList.add('panel');
    this.chips = h('div', { class: 'chips' });
    const q = (label: string, fn: () => void, cls = '') => h('button', { type: 'button', class: `q ${cls}`, onclick: fn }, label);
    const quick = h(
      'div',
      { class: 'quick' },
      q('التنظيف التلقائي', () => ((this.s.vacuum.autoClean = !this.s.vacuum.autoClean), this.commit(), this.renderChips()), 'accent'),
      q('إعادة المرحلة', () => this.host.cmd('restartLevel')),
      q('البدء من لفل 1', () => this.host.cmd('restartGame')),
      q('إيقاف مؤقت', () => this.host.cmd('pause')),
      q('إيقاف التأثيرات', () => this.host.cmd('effects')),
      q('تفعيل الصوت', () => this.host.cmd('audio')),
    );
    const tabs: [string, string][] = [
      ['gifts', 'مكتبة الهدايا'],
      ['test', 'تجربة الهدايا'],
      ['connect', this.host.production ? 'الاتصال والمراقبة' : 'الاتصال بتيك توك'],
      ['events', 'LIVE EVENTS'],
      ['donations', 'التبرعات Streamlabs'],
      ['store', 'المتجر والهوية'],
      ['vacuum', 'المكنسة والأوساخ'],
      ['levels', 'المراحل'],
      ['gfx', 'الجرافيكس والصوت'],
      ['hud', 'شاشة البث'],
      ['links', 'الروابط والحفظ'],
    ];
    const nav = h('nav', { class: 'tabs' }, ...tabs.map(([id, label]) => h('button', { type: 'button', class: id === this.tab ? 'on' : '', 'data-tab': id, onclick: () => ((this.tab = id), nav.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.tab === id)), this.renderBody()) }, label)));
    this.body = h('div', { class: 'tabbody' });
    this.root.append(this.chips, quick, nav, this.body);
    this.renderChips();
    this.renderBody();
  }
  private renderChips() {
    const st = this.state;
    const c = this.conn;
    const connLabel = c.live ? `CONNECTED – LIVE @${c.username ?? ''}` : c.state === 'connected' ? `جارٍ تأكيد البث @${c.username ?? ''}` : c.state === 'connecting' ? 'جارٍ الاتصال…' : c.state === 'reconnecting' ? 'إعادة اتصال…' : c.state === 'error' ? 'خطأ في الاتصال' : c.state === 'waiting' ? `بانتظار بدء البث @${c.username ?? ''}` : this.host.production ? 'TikTok غير متصل' : 'وضع التجربة (غير متصل بتيك توك)';
    const items: (El | null)[] = [
      h('span', { class: `chip ${c.live ? 'ok' : c.state === 'error' ? 'bad' : ''}` }, connLabel),
      h('span', { class: 'chip big' }, `DIRT LEFT ${st ? st.dirt.toLocaleString('en-US') : '—'}`),
      h('span', { class: 'chip' }, st ? `لفل ${st.level} · ${st.levelName}` : '—'),
      h('span', { class: 'chip gold' }, `فوز × ${st?.wins ?? 0}`),
      h('span', { class: 'chip' }, `مساعدون ${st?.helpers.length ?? 0}${st?.queued ? ` +${st.queued}` : ''}`),
      h('span', { class: `chip ${this.s.vacuum.autoClean ? 'ok' : ''}` }, this.s.vacuum.autoClean ? 'AUTO CLEANING' : 'تحكم يدوي'),
      st?.countdown !== null && st?.countdown !== undefined ? h('span', { class: 'chip gold' }, `العد: ${st.countdown}`) : null,
      st?.effectsPaused ? h('span', { class: 'chip bad' }, 'التأثيرات موقوفة') : null,
    ];
    this.chips.replaceChildren(...(items.filter(Boolean) as El[]));
  }
  private renderBody() {
    this.liveRefs = {};
    const b = this.body;
    b.replaceChildren();
    const fn = (this as unknown as Record<string, () => El[]>)[`tab_${this.tab}`];
    if (fn) b.append(...fn.call(this));
  }
  private card(title: string, ...kids: (Node | null | false)[]) {
    return h('section', { class: 'card' }, h('h3', {}, title), ...kids.filter(Boolean) as Node[]);
  }

  /* ───── مكتبة الهدايا ───── */
  private catalogHost(): CatalogHost {
    return this.host.catalog ?? { offline: true, load: async () => offlineCatalog(this.s.gifts) };
  }
  private upsertGift(e: GiftEntry) {
    const i = this.s.gifts.findIndex((x) => x.id === e.id || (e.giftId && x.giftId === e.giftId) || x.match.toLowerCase() === e.match.toLowerCase());
    if (i >= 0) this.s.gifts[i] = e;
    else this.s.gifts.unshift(e);
    this.commit(true);
  }
  openAdd() {
    const host = this.catalogHost();
    void openGiftPicker({
      host,
      added: this.s.gifts,
      onAuto: () => this.openAuto(),
      onPick: (g) => {
        const { entry } = entryFor(g, this.s.gifts);
        openGiftEditor({ gift: g, entry, onTest: (e) => this.host.testGift(e, 1, this.tester, false), onSave: (e) => this.upsertGift(e), onRename: (nameAr) => void host.setPref?.(g.id, { nameAr }) });
      },
    });
  }
  openAuto() {
    void openAutoSetup({
      host: this.catalogHost(),
      onApply: (rows, mode) => {
        if (mode === 'replace') this.s.gifts = rows;
        else for (const r of rows) if (!this.s.gifts.some((x) => (r.giftId && x.giftId === r.giftId) || x.match.toLowerCase() === r.match.toLowerCase())) this.s.gifts.push(r);
        this.commit(true);
      },
      onRestore: () => ((this.s.gifts = structuredClone(DEFAULT_SETTINGS.gifts)), this.commit(true)),
    });
  }
  private tab_gifts(): El[] {
    const list = h('div', { class: 'giftlist' });
    const draw = () => {
      let gifts = this.s.gifts.slice();
      const q = this.search.trim().toLowerCase();
      if (q) gifts = gifts.filter((g) => g.name.toLowerCase().includes(q) || g.match.toLowerCase().includes(q) || String(g.coins) === q || (g.giftId ?? '').includes(q));
      if (this.catFilter !== 'all') gifts = gifts.filter((g) => g.category === this.catFilter);
      gifts.sort((a, b) => (this.sort === 'name' ? a.name.localeCompare(b.name, 'ar') : this.sort === 'coins' ? a.coins - b.coins : b.coins - a.coins));
      list.replaceChildren(...(gifts.length ? gifts.map((g) => this.giftRow(g, draw)) : [h('p', { class: 'muted' }, 'لا توجد هدايا — اضغط «إضافة هدية من المكتبة» أو AUTO GIFT SETUP.')]));
    };
    draw();
    const en = this.s.gifts.filter((g) => g.enabled);
    const sab = en.filter((g) => g.category === 'sabotage' || g.category === 'disable').length;
    const tools = h(
      'div',
      { class: 'row wrap' },
      h('input', { type: 'search', placeholder: 'بحث في هدايا اللعبة', value: this.search, oninput: (e: Event) => ((this.search = (e.target as HTMLInputElement).value), draw()) }),
      h('select', { onchange: (e: Event) => ((this.sort = (e.target as HTMLSelectElement).value as typeof this.sort), draw()) }, h('option', { value: 'coins', selected: this.sort === 'coins' }, 'الأرخص أولاً'), h('option', { value: 'coins-desc', selected: this.sort === 'coins-desc' }, 'الأغلى أولاً'), h('option', { value: 'name', selected: this.sort === 'name' }, 'بالاسم')),
      h('select', { onchange: (e: Event) => ((this.catFilter = (e.target as HTMLSelectElement).value as typeof this.catFilter), draw()) }, h('option', { value: 'all' }, 'كل التصنيفات'), ...Object.entries(CATEGORY_LABELS).map(([k, v]) => h('option', { value: k, selected: this.catFilter === k }, v))),
    );
    return [
      this.card(
        'هدايا المكنسة الخارقة',
        h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn primary', onclick: () => this.openAdd() }, '+ إضافة هدية من المكتبة'), h('button', { type: 'button', class: 'btn', onclick: () => this.openAuto() }, 'AUTO GIFT SETUP – إعداد الهدايا تلقائياً')),
        h('p', { class: 'muted' }, `${en.length} هدية مفعّلة: ${en.length - sab} مساعدة و${sab} تخريب. أي تعديل يصل للعبة وقوائم البث وصفحة المشاهدين فوراً. الهدايا تُطابق بـ Gift ID أولاً ثم بالاسم.`),
        tools,
        list,
      ),
      this.card(
        'الهدايا غير الموجودة في قائمة اللعبة',
        this.field('عند وصول هدية غير مضافة', this.select('helpers.unknownGifts', [
          ['tier', 'مكنسة مساعدة حسب قيمة الهدية'],
          ['ignore', 'تجاهلها'],
        ])),
        h('div', { class: 'grid4' }, ...this.s.helpers.tiers.map((_, i) => h('div', { class: 'tier' }, this.field(`من (عملة)`, this.num(`helpers.tiers.${i}.min`, 1, 100000)), this.field('المدة (ث)', this.num(`helpers.tiers.${i}.sec`, 3, 600))))),
        h('p', { class: 'muted' }, 'كل هدية حقيقية جديدة تُحفظ تلقائياً في قسم «الجديدة» داخل مكتبة الهدايا لتخصص تأثيرها لاحقاً.'),
      ),
    ];
  }
  private giftRow(g: GiftEntry, redraw: () => void): El {
    const sab = g.category === 'sabotage' || g.category === 'disable';
    const edit = () => openGiftEditor({ gift: null, entry: g, onTest: (e) => this.host.testGift(e, 1, this.tester, false), onSave: (e) => this.upsertGift(e), onDelete: () => ((this.s.gifts = this.s.gifts.filter((x) => x !== g)), this.commit(true)) });
    return h(
      'div',
      { class: `gift ${g.enabled ? '' : 'off'} ${sab ? 'sab' : 'hlp'}` },
      h('div', { class: 'gimgw sm' }, h('img', { src: g.image || iconUrl(g.icon), alt: '', class: 'gicon zoom', referrerpolicy: 'no-referrer', onerror: (e: Event) => ((e.target as HTMLImageElement).src = iconUrl('gift')) })),
      h(
        'div',
        { class: 'gmain' },
        h(
          'div',
          { class: 'row wrap' },
          h('b', { class: 'gname' }, g.name),
          g.nameEn && g.nameEn !== g.name ? h('span', { class: 'muted', dir: 'ltr' }, g.nameEn) : null,
          h('span', { class: 'gcoins' }, h('img', { src: COIN, alt: '' }), g.coins.toLocaleString('en-US'), g.verified ? null : h('small', {}, ' (غير مؤكد)')),
          h('span', { class: `tag ${sab ? '' : 'ok'}` }, sab ? 'تخريب' : 'مساعدة'),
          g.giftId ? h('span', { class: 'tag' }, `ID ${g.giftId}`) : h('span', { class: 'tag' }, 'مطابقة بالاسم'),
        ),
        h('div', { class: 'muted' }, describeEffect(g.effect, g.params) + ((g.multiplier ?? 1) > 1 ? ` · مضاعفة ×${g.multiplier}` : '') + (g.sound && g.sound !== 'auto' ? ` · صوت: ${g.sound}` : '')),
        h(
          'div',
          { class: 'row wrap' },
          h('button', { type: 'button', class: `tgl ${g.enabled ? 'on' : ''}`, onclick: () => ((g.enabled = !g.enabled), this.commit(), redraw()) }, h('i'), g.enabled ? 'مفعّلة' : 'معطّلة'),
          h('button', { type: 'button', class: 'btn sm primary', onclick: edit }, 'تخصيص'),
          h('button', { type: 'button', class: 'btn sm', onclick: () => this.host.testGift(g, 1, this.tester, false) }, 'جرّب ×1'),
          h('button', { type: 'button', class: 'btn sm', onclick: () => this.host.testGift(g, 5, this.tester, true) }, 'كومبو ×5'),
          h('button', { type: 'button', class: 'btn sm danger', onclick: () => ((this.s.gifts = this.s.gifts.filter((x) => x !== g)), this.commit(), redraw()) }, 'حذف'),
        ),
      ),
    );
  }

  /* ───── تجربة الهدايا (منفصلة عن الدعم الحقيقي) ───── */
  private tab_test(): El[] {
    const gifts = this.s.gifts.filter((g) => g.enabled).sort((a, b) => a.coins - b.coins);
    if (!gifts.some((g) => g.id === this.tester.gift) && gifts[0]) this.tester.gift = gifts[0].id;
    const grid = h('div', { class: 'vgifts' });
    const drawGrid = () =>
      grid.replaceChildren(
        ...gifts.map((g) =>
          h(
            'button',
            { type: 'button', class: `vgift ${g.id === this.tester.gift ? 'on' : ''}`, title: describeEffect(g.effect, g.params), onclick: () => ((this.tester.gift = g.id), drawGrid()) },
            h('img', { src: g.image || iconUrl(g.icon), alt: '', referrerpolicy: 'no-referrer' }),
            h('b', {}, g.name),
            h('span', { class: 'gcoins' }, h('img', { src: COIN, alt: '' }), String(g.coins)),
            h('small', { class: 'muted' }, describeEffect(g.effect, g.params)),
          ),
        ),
      );
    drawGrid();
    const send = (combo: boolean) => {
      const g = this.s.gifts.find((x) => x.id === this.tester.gift) ?? gifts[0];
      if (g) this.host.testGift(g, this.tester.count, this.tester, combo);
    };
    const burst = () => {
      const g = this.s.gifts.find((x) => x.id === this.tester.gift) ?? gifts[0];
      if (!g) return;
      let n = 0;
      const id = setInterval(() => {
        this.host.testGift(g, 1, this.tester, false);
        if (++n >= Math.min(30, this.tester.count)) clearInterval(id);
      }, 350);
    };
    const av = h('img', { class: 'thumb', src: this.tester.avatar || iconUrl('follow'), alt: '' });
    const stress = h('div', { class: 'muted' });
    const runStress = () => {
      const pool = this.s.gifts.filter((g) => g.enabled);
      if (!pool.length) return;
      let n = 0;
      const names = ['نوره', 'سعد', 'Fahad', 'ريم', 'Ali', 'هتان', 'Sara', 'ماجد', 'جود', 'Omar'];
      const t0 = performance.now();
      const id = setInterval(() => {
        for (let k = 0; k < 4; k++) {
          const g = pool[Math.floor(Math.random() * pool.length)];
          if (g.category === 'clean') continue;
          this.host.testGift(g, 1 + Math.floor(Math.random() * 3), { name: names[n % names.length] }, Math.random() < 0.3);
          n++;
        }
        stress.textContent = `أُرسل ${n} حدثاً تجريبياً…`;
        if (performance.now() - t0 > 10000) {
          clearInterval(id);
          stress.textContent = `اكتمل اختبار الضغط: ${n} حدثاً خلال 10 ثوانٍ. راقب الطابور والأداء في الأعلى.`;
        }
      }, 100);
    };
    return [
      this.card(
        'المشاهد التجريبي — اختر الهدية بالصورة',
        h('p', { class: 'warn' }, 'أحداث تجريبية فقط: تُعلَّم «تجريبي»، ولا تُحتسب في الدعم الحقيقي أو الإحصائيات أو شارة الجاهزية.'),
        grid,
        h(
          'div',
          { class: 'grid4' },
          this.field('اسم المشاهد', h('input', { type: 'text', value: this.tester.name, oninput: (e: Event) => (this.tester.name = (e.target as HTMLInputElement).value || 'مشاهد') })),
          this.field('صورة المشاهد', h('div', { class: 'imgpick' }, av, h('input', { type: 'file', accept: 'image/*', onchange: async (e: Event) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) { this.tester.avatar = await fileToDataUrl(f, 128); av.src = this.tester.avatar; } } }))),
          this.field('عدد الهدايا', h('input', { type: 'number', min: 1, max: 500, value: String(this.tester.count), onchange: (e: Event) => (this.tester.count = Math.max(1, Math.min(500, Number((e.target as HTMLInputElement).value) || 1))) })),
        ),
        h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn primary', onclick: () => send(false) }, 'تجربة التأثير'), h('button', { type: 'button', class: 'btn', onclick: () => send(true) }, 'كومبو (سلسلة واحدة)'), h('button', { type: 'button', class: 'btn', onclick: burst }, 'هدايا متتالية'), h('button', { type: 'button', class: 'btn', onclick: () => this.host.testEvent('like', this.tester, { likes: 200 }) }, 'تكبيس ×200'), h('button', { type: 'button', class: 'btn', onclick: () => this.host.testEvent('follow', this.tester) }, 'متابعة'), h('button', { type: 'button', class: 'btn', onclick: runStress }, 'اختبار ضغط 10 ثوانٍ')),
        stress,
      ),
      this.card('المساعدون النشطون', (this.liveRefs.helpers = h('div', { class: 'helpers' }, ...this.helperRows()))),
      this.card('سجل الهدايا والأحداث', (this.liveRefs.log = h('div', { class: 'log' }, ...this.logRows()))),
    ];
  }
  private helperRows(): El[] {
    const hs = this.state?.helpers ?? [];
    if (!hs.length) return [h('p', { class: 'muted' }, 'لا يوجد مساعدون')];
    return hs.slice(0, 40).map((x) => h('div', { class: 'hrow' }, h('b', {}, x.name), h('span', {}, x.giftName), h('span', { class: 'muted' }, `${x.remaining}ث`), x.test ? h('span', { class: 'tag' }, 'تجريبي') : null));
  }
  private logRows(): El[] {
    const lg = this.state?.log ?? [];
    if (!lg.length) return [h('p', { class: 'muted' }, 'لا توجد أحداث بعد')];
    return lg.map((x) => h('div', { class: 'hrow' }, h('b', {}, x.name), h('span', {}, x.text), x.test ? h('span', { class: 'tag' }, 'تجريبي') : h('span', { class: 'tag ok' }, 'حقيقي'), h('span', { class: 'muted' }, new Date(x.t).toLocaleTimeString('ar'))));
  }

  /* ───── الاتصال ───── */
  private keys: { relay?: string; control?: string; room?: string } = {};
  setKeys(k: { relay?: string; control?: string; room?: string }) {
    this.keys = k;
    if (this.tab === 'connect') this.renderBody();
  }
  private statusLine(label: string, st: ConnStatus) {
    const word = st.live ? 'CONNECTED – LIVE' : ({ idle: 'غير متصل', connecting: 'جارٍ الاتصال…', connected: label === 'TikTok' ? 'جارٍ تأكيد البث…' : 'متصل', reconnecting: 'إعادة الاتصال…', error: 'خطأ', offline: 'غير متاح', waiting: label === 'TikTok' ? 'بانتظار بدء البث' : 'بانتظار المصدر' } as Record<string, string>)[st.state] ?? st.state;
    return h(
      'div',
      { class: `conn ${st.live || (label === 'Streamlabs' && st.state === 'connected') ? 'connected' : st.state}` },
      st.avatar ? h('img', { src: st.avatar, alt: '', class: 'thumb', referrerpolicy: 'no-referrer' }) : null,
      h('div', {}, h('b', {}, `${label}: ${word}`), st.username ? h('div', { class: 'muted' }, `@${st.username}${st.nickname ? ` · ${st.nickname}` : ''}`) : null, st.message && st.message !== word ? h('small', {}, st.message) : null),
    );
  }
  private monitorRows(): El[] {
    const m = this.mon;
    if (!m) return [h('p', { class: 'muted' }, 'بانتظار بيانات الخادم…')];
    const ago = (t?: number) => (t ? `${Math.max(0, Math.round((Date.now() - t) / 1000))} ث` : '—');
    const cell = (k: string, v: string, cls = '') => h('div', { class: `mcell ${cls}` }, h('small', {}, k), h('b', {}, v));
    return [
      h(
        'div',
        { class: 'mgrid' },
        cell('آخر هدية حقيقية', m.lastGift ? `${m.lastGift.name}: ${m.lastGift.gift} ×${m.lastGift.count} (قبل ${ago(m.lastGift.at)})` : 'لم تصل بعد'),
        cell('آخر تبرع', m.lastDonation ? `${m.lastDonation.name}: ${m.lastDonation.amount} ${m.lastDonation.currency} (قبل ${ago(m.lastDonation.at)})` : 'لم يصل بعد'),
        cell('أحداث نُفذت', String(m.executed), 'ok'),
        cell('بانتظار التنفيذ', String(m.pending + m.inflight), m.pending + m.inflight > 20 ? 'bad' : ''),
        cell('مكررات مرفوضة', String(m.duplicates)),
        cell('مكانس مساعدة نشطة', String(m.engine?.helpers ?? 0)),
        cell('FPS', m.engine?.fps != null ? String(m.engine.fps) : '—', m.engine?.fps != null && m.engine.fps < 40 ? 'bad' : ''),
        cell('اللعبة تعمل في', m.engine ? (m.engine.role === 'screen' ? 'رابط البث' : 'صفحة اللعب') + (m.engine.ready ? '' : ' (تحميل)') : 'لا تعمل', m.engine ? 'ok' : 'bad'),
        cell('الخادم', `v${m.server.version} · ${Math.round(m.server.uptime / 60)} د · ${m.server.db}`),
      ),
      m.errors.length ? h('div', { class: 'log' }, ...m.errors.slice(0, 6).map((e) => h('div', { class: 'hrow' }, h('span', { class: 'tag' }, new Date(e.at).toLocaleTimeString('ar')), h('span', {}, e.msg)))) : h('p', { class: 'muted' }, 'لا أخطاء مسجلة.'),
    ];
  }
  private tab_connect(): El[] {
    if (this.host.production) {
      const P = this.host.production;
      const u = h('input', { type: 'text', value: this.conn.username ?? '', placeholder: 'يوزر تيك توك بدون @', dir: 'ltr', autocomplete: 'off' }) as HTMLInputElement;
      const err = h('p', { class: 'err' });
      const go = async () => {
        err.textContent = '';
        const r = await fetch('/api/tiktok/connect', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: u.value }), credentials: 'same-origin' });
        const j = (await r.json().catch(() => ({}))) as { error?: string; central?: boolean };
        if (!r.ok) err.textContent = j.error ?? 'تعذر الاتصال';
        else if (j.central === false) err.textContent = 'الربط لم يُفعَّل بعد على المنصة (يُضبط مرة واحدة من إدارة المنصة).';
      };
      return [
        this.card(
          'الربط المباشر (يعمل على الخادم حتى لو أغلقت هذه الصفحة)',
          this.statusLine('TikTok', this.conn),
          h('div', { class: 'row' }, u, h('button', { type: 'button', class: 'btn primary', onclick: go }, 'اتصال'), h('button', { type: 'button', class: 'btn', onclick: () => void fetch('/api/tiktok/disconnect', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}', credentials: 'same-origin' }) }, 'قطع')),
          err,
          this.statusLine('Streamlabs', this.sl),
          h(
            'div',
            { class: 'row wrap' },
            h('button', { type: 'button', class: 'btn primary', onclick: () => this.host.serverSend({ t: 'tiktok.reconnect' }) }, 'إعادة اتصال TikTok'),
            h('button', { type: 'button', class: 'btn', onclick: () => this.host.serverSend({ t: 'streamlabs.reconnect' }) }, 'إعادة اتصال Streamlabs'),
            h('a', { class: 'ghost', href: `${P.dashboard}#connect` }, 'تعديل اليوزر والمفاتيح'),
          ),
          h('p', { class: 'muted' }, 'إعادة الاتصال لا تعيد ضبط اللعبة ولا تمسح الأوساخ أو المرحلة. علامة CONNECTED – LIVE لا تظهر إلا بعد تأكيد المزود أو وصول حدث حقيقي من البث.'),
        ),
        this.card('مراقبة البث', (this.liveRefs.monitor = h('div', { class: 'grid' }, ...this.monitorRows()))),
        this.card('سجل الأحداث داخل اللعبة', (this.liveRefs.log = h('div', { class: 'log' }, ...this.logRows()))),
      ];
    }
    const avail = this.host.serverAvailable();
    const st = this.conn;
    const src = h('input', { type: 'text', placeholder: 'ws://localhost:21213/', value: localStorage.getItem('hoover-src') ?? '' });
    const status = h(
      'div',
      { class: `conn ${st.state}` },
      st.avatar ? h('img', { src: st.avatar, alt: '', class: 'thumb' }) : null,
      h(
        'div',
        {},
        h('b', {}, ({ idle: 'غير متصل', connecting: 'جارٍ الاتصال…', connected: 'متصل', reconnecting: 'إعادة الاتصال…', error: 'خطأ', offline: 'غير متاح', waiting: 'بانتظار المصدر' } as Record<string, string>)[st.state]),
        st.nickname ? h('div', {}, st.nickname) : null,
        st.live === true ? h('div', {}, 'تصل أحداث البث المباشر') : st.state === 'connected' ? h('div', { class: 'muted' }, 'متصل بالمصدر — لم يصل أي حدث حقيقي بعد') : null,
        st.message && !(st.live === true && st.message.includes('تصل')) ? h('small', {}, st.message) : null,
      ),
    );
    const L = this.host.links();
    const relayUrl = `${location.origin}/api/hoover/relay?room=${encodeURIComponent(this.keys.room ?? L.room)}`;
    const sample = JSON.stringify({ events: [{ event: 'gift', data: { msgId: '7412345', giftId: '5655', giftName: 'Rose', diamondCount: 1, repeatCount: 3, repeatEnd: false, giftType: 1, groupId: 'g1', userId: 'u1', uniqueId: 'noura', nickname: 'نوره', profilePictureUrl: 'https://…' } }] }, null, 1);
    return [
      this.card(
        'الربط الحقيقي مع TikTok LIVE',
        status,
        avail
          ? h(
              'div',
              { class: 'grid' },
              h('h4', {}, '1) مصدر WebSocket تختاره (أداة بث تعمل على جهازك أو مزود خارجي)'),
              h('p', { class: 'muted' }, 'أدخل رابط WebSocket يرسل الأحداث بصيغة {event, data} المتوافقة مع TikTok-Live-Connector. الخادم يستقبلها ويمنع التكرار ويرسلها للشاشة فوراً، مع إعادة اتصال تلقائية.'),
              h('div', { class: 'row wrap' }, src, h('button', { type: 'button', class: 'btn primary', onclick: () => (localStorage.setItem('hoover-src', src.value), this.host.serverSend({ t: 'source.connect', url: src.value.trim() })) }, 'اتصال'), h('button', { type: 'button', class: 'btn', onclick: () => this.host.serverSend({ t: 'source.disconnect' }) }, 'قطع الاتصال')),
              h('h4', {}, '2) مصدر مصرّح يرسل للخادم (HTTP)'),
              h('div', { class: 'linkrow' }, h('b', {}, 'العنوان'), h('code', {}, `POST ${relayUrl}`), h('b', {}, 'المفتاح (Authorization: Bearer)'), h('code', {}, this.keys.relay ?? 'يظهر هنا بعد الاتصال بالخادم كلوحة تحكم'), h('small', { class: 'muted' }, 'مثال على جسم الطلب:'), h('code', {}, sample)),
            )
          : h('p', { class: 'warn' }, 'هذه معاينة محلية للتجربة فقط. الربط الحقيقي (حسابك، يوزر تيك توك، Streamlabs، روابط البث وقوائم الدعم وصفحة المشاهدين) يعمل في نسخة المنصة المنشورة على الخادم.'),
        h(
          'div',
          { class: 'note' },
          h('b', {}, 'حدود مهمة: '),
          'لا توجد واجهة رسمية عامة من TikTok لقراءة هدايا البث بمجرد إدخال اليوزر. الأدوات والمكتبات التي تفعل ذلك غير رسمية وقد تتوقف أو تخالف شروط TikTok، لذلك لم نضمّن أياً منها افتراضياً — يمكنك ربط أداة تختارها عبر الخيار (1) أو مصدر مصرّح عبر الخيار (2). لا نطلب كلمة مرور حسابك أو مفتاح البث، ولا نعرض «البث متصل» قبل وصول حدث حقيقي.',
        ),
      ),
      this.card('سجل الهدايا المستلمة', (this.liveRefs.log = h('div', { class: 'log' }, ...this.logRows()))),
    ];
  }

  /* ───── الفعاليات ───── */
  private tab_events(): El[] {
    const ev = LIVE_EVENTS.find((e) => e.id === this.s.event) ?? LIVE_EVENTS[0];
    const gifts = this.s.gifts.filter((g) => this.s.event === 'general' || g.events?.includes(this.s.event));
    const assign = (g: GiftEntry, cat: 'help' | 'sabotage') => {
      g.category = cat;
      g.effect = cat === 'help' ? 'helper' : 'dirt';
      g.params = cat === 'help' ? { size: 0.8, durationSec: 15, count: 1, power: 1, speed: 1 } : { spots: 5, layers: 2 };
      this.commit(true);
    };
    const preset = (kind: 'balanced' | 'help' | 'sabotage') => {
      for (const g of this.s.gifts) {
        if (g.category === 'clean') continue;
        if (kind === 'help') {
          g.category = 'help';
          g.effect = 'helper';
          g.params = { size: g.coins >= 100 ? 1.4 : 0.8, durationSec: g.coins >= 100 ? 45 : 15, count: 1, power: 1.2, speed: 1 };
        } else if (kind === 'sabotage' && g.coins < 1000) {
          g.category = 'sabotage';
          g.effect = g.coins >= 100 ? 'mega_dirt' : 'layers';
          g.params = { layers: Math.min(11, 2 + Math.round(Math.log10(g.coins + 1) * 3)), spots: 6 };
        }
      }
      if (kind === 'balanced') this.s.gifts = structuredClone(DEFAULT_SETTINGS.gifts);
      this.commit(true);
    };
    return ([
      this.card(
        'LIVE EVENTS — الفعاليات',
        this.field('الفعالية', this.select('event', LIVE_EVENTS.map((e) => [e.id, e.name]), true)),
        ev.note ? h('p', { class: 'warn' }, ev.note) : null,
        h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn', onclick: () => preset('balanced') }, 'القالب المتوازن (الافتراضي)'), h('button', { type: 'button', class: 'btn', onclick: () => preset('help') }, 'قالب المساعدات'), h('button', { type: 'button', class: 'btn', onclick: () => preset('sabotage') }, 'قالب التخريب')),
        h('p', { class: 'muted' }, 'لا نعرض فعالية أو هدية كرسمية إلا إذا وصلت بياناتها من مزود الاتصال. أضف هدايا الفعالية يدوياً من مكتبة الهدايا أو استوردها بصيغة JSON.'),
        h('div', { class: 'giftlist' }, ...(gifts.length ? gifts.map((g) => h('div', { class: 'hrow' }, h('img', { src: g.image || iconUrl(g.icon), class: 'gicon sm', alt: '' }), h('b', {}, g.name), h('span', { class: 'muted' }, `${g.coins} عملة · ${CATEGORY_LABELS[g.category]}`), h('button', { type: 'button', class: 'btn sm', onclick: () => assign(g, 'help') }, 'مساعدة'), h('button', { type: 'button', class: 'btn sm danger', onclick: () => assign(g, 'sabotage') }, 'تخريب'))) : [h('p', { class: 'muted' }, 'لا توجد هدايا لهذه الفعالية بعد.')])),
      ),
      this.card(
        'مضاعف الفعالية (LIVE FAST وغيرها)',
        h('div', { class: 'row wrap' }, this.toggle('boost.enabled', 'تفعيل المضاعف')),
        h('div', { class: 'grid4' }, this.field('المضاعف', this.num('boost.mult', 1, 10, 0.5)), this.field('يطبق على', this.select('boost.appliesTo', [['all', 'كل الهدايا'], ['help', 'المساعدة فقط'], ['sabotage', 'التخريب فقط']])), this.field('النص على الشاشة', this.text('boost.label'))),
        h(
          'div',
          { class: 'row wrap' },
          ...[5, 10, 15, 30].map((m) => h('button', { type: 'button', class: 'btn sm', onclick: () => ((this.s.boost.enabled = true), (this.s.boost.endsAt = Date.now() + m * 60_000), this.commit(true)) }, `تشغيل ${m} دقائق`)),
          h('button', { type: 'button', class: 'btn sm', onclick: () => ((this.s.boost.endsAt = 0), this.commit(true)) }, 'بدون مدة'),
        ),
        h('p', { class: 'muted' }, this.s.boost.enabled ? (this.s.boost.endsAt ? (this.s.boost.endsAt > Date.now() ? `يعمل حتى ${new Date(this.s.boost.endsAt).toLocaleTimeString('ar')}` : 'انتهت المدة') : 'يعمل بدون مدة') : 'متوقف'),
      ),
      this.host.production
        ? this.card(
            'إدخال يدوي (دعم خارج المنصات)',
            (() => {
              const n = h('input', { type: 'text', placeholder: 'اسم الداعم' }) as HTMLInputElement;
              const g = h('select', {}, ...this.s.gifts.filter((x) => x.enabled).map((x) => h('option', { value: x.match }, x.name))) as HTMLSelectElement;
              const c = h('input', { type: 'number', min: 1, max: 500, value: '1' }) as HTMLInputElement;
              return h('div', { class: 'grid4' }, this.field('الاسم', n), this.field('الهدية', g), this.field('العدد', c), h('button', { type: 'button', class: 'btn primary', onclick: () => { const e = this.s.gifts.find((x) => x.match === g.value); if (e) this.host.serverSend({ t: 'manual', name: n.value.trim() || 'داعم', gift: e.match, coins: e.coins, count: Number(c.value) || 1 }); } }, 'تنفيذ'));
            })(),
            h('p', { class: 'muted' }, 'الإدخال اليدوي يُنفَّذ في اللعبة ويظهر في القوائم بعلامة «تجريبي/يدوي» — ولا يُحتسب كحدث TikTok حقيقي.'),
          )
        : null,
      this.card(
        'هدف الفعالية (يظهر على الشاشة)',
        h('div', { class: 'row wrap' }, this.toggle('goal.enabled', 'إظهار الهدف'), this.toggle('hud.goal', 'عرضه في شاشة البث')),
        h('div', { class: 'grid4' }, this.field('الهدية (اسم المطابقة)', this.text('goal.match')), this.field('الهدف', this.num('goal.target', 1, 1_000_000))),
        h('div', { class: 'row wrap' }, h('b', {}, 'التقدم: '), (this.liveRefs.goal = h('span', {}, this.state?.goal ? `${this.state.goal.count} / ${this.state.goal.target}` : '—')), h('button', { type: 'button', class: 'btn sm', onclick: () => this.host.cmd('resetGoal') }, 'تصفير'), h('button', { type: 'button', class: 'btn sm', onclick: () => { const g = this.s.gifts.find((x) => x.match.toLowerCase() === this.s.goal.match.toLowerCase()); if (g) this.host.testGift(g, 1, this.tester, false); } }, 'محاكاة وصول هدية')),
      ),
    ] as (El | null)[]).filter((x): x is El => !!x);
  }

  /* ───── التبرعات ───── */
  private tab_donations(): El[] {
    const d = this.s.donations;
    const words = (path: 'donations.helpWords' | 'donations.sabotageWords') =>
      h('input', {
        type: 'text',
        value: (getPath(this.s, path) as string[]).join('، '),
        oninput: (e: Event) => {
          setPath(this.s as unknown as Record<string, unknown>, path, (e.target as HTMLInputElement).value.split(/[,،]/).map((w) => w.trim()).filter(Boolean).slice(0, 20));
          this.commit();
        },
      });
    const sample = (amount: number, text: string) => {
      const p = donationPlan(this.s, amount, text);
      if (!p) return `${amount} → بدون تأثير`;
      return `${amount} «${text || 'بدون رسالة'}» → ${p.kind === 'help' ? `يزيل ${p.params.percent}% من الأوساخ` : `يضيف ${p.params.spots} بقعة (${p.params.layers} طبقة)`}${p.mult > 1 ? ` (شامل ×${p.mult})` : ''}`;
    };
    return [
      this.card(
        'تبرعات Streamlabs داخل اللعبة',
        h('div', { class: 'row wrap' }, this.toggle('donations.enabled', 'تفعيل تأثير التبرعات'), this.toggle('donations.x2', `DONATION X${d.multiplier || 2} (مفعّل افتراضياً)`)),
        h('div', { class: 'grid4' }, this.field('قيمة المضاعف', this.num('donations.multiplier', 1, 10, 0.5), 'يضاعف التأثير داخل اللعبة فقط — لا يغيّر مبلغ التبرع'), this.field('أقل مبلغ له تأثير', this.num('donations.minAmount', 0, 1000, 0.5)), this.field('تبرع بدون كلمة', this.select('donations.noKeyword', [['help', 'يُحتسب مساعدة'], ['sabotage', 'يُحتسب تخريباً'], ['none', 'بدون تأثير']])), this.field('نقاط الترتيب لكل 1', this.num('donations.pointsPerUnit', 0, 10000, 10), 'لترتيب قوائم الدعم فقط')),
        h('div', { class: 'grid4' }, this.field('كلمات المساعدة (تزيل الأوساخ)', words('donations.helpWords')), this.field('كلمات التخريب (تضيف أوساخاً)', words('donations.sabotageWords'))),
        h('div', { class: 'grid4' }, this.field('نسبة الإزالة لكل 1 من العملة %', this.num('donations.helpPctPerUnit', 0.1, 50, 0.1)), this.field('بقع الأوساخ لكل 1 من العملة', this.num('donations.sabotageSpotsPerUnit', 0.1, 20, 0.1))),
        this.field('رابط التبرع الخاص بك في Streamlabs (يظهر في صفحة المشاهدين)', this.text('donations.tipUrl', 'https://streamlabs.com/اسمك/tip')),
        h('div', { class: 'note' }, h('b', {}, 'أمثلة بالإعدادات الحالية: '), h('div', {}, sample(5, 'مساعدة يا بطل')), h('div', {}, sample(5, 'تخريب')), h('div', {}, sample(10, ''))),
        (() => {
          const amt = h('input', { type: 'number', min: 0.5, step: 0.5, value: '5' }) as HTMLInputElement;
          const msg = h('input', { type: 'text', value: 'مساعدة' }) as HTMLInputElement;
          return h('div', { class: 'grid4' }, this.field('مبلغ تجريبي', amt), this.field('رسالة الداعم', msg), h('button', { type: 'button', class: 'btn primary', onclick: () => this.host.testEvent('donation', { name: this.tester.name || 'داعم تجريبي' }, { amount: Number(amt.value) || 5, text: msg.value, currency: 'USD' }) }, 'تجربة تبرع (محاكاة)'));
        })(),
        h('p', { class: 'muted' }, 'تنبيهات Streamlabs ورابط التبرع الحالي يبقيان كما هما — اللعبة تقرأ التبرعات فقط عبر Socket API الرسمي. التبرعات التجريبية من Streamlabs تُعلَّم «تجريبي» ولا تُحتسب كحقيقية.'),
      ),
    ];
  }

  /* ───── المتجر ───── */
  private tab_store(): El[] {
    return [
      this.card(
        'تخصيص هوية المتجر (تظهر داخل البيئة نفسها)',
        h('div', { class: 'grid4' }, this.field('اسم اللعبة', this.text('branding.gameName')), this.field('اسم صانع المحتوى', this.text('branding.creatorName')), this.field('اسم المتجر', this.text('branding.storeName')), this.field('اسم المتجر بالإنجليزي', this.text('branding.storeNameEn'))),
        h('div', { class: 'grid4' }, this.field('شعار المتجر', this.image('branding.logo')), this.field('اسم الراعي الرسمي', this.text('branding.sponsorName')), this.field('شعار الراعي', this.image('branding.sponsorLogo')), this.field('لون الهوية', this.color('branding.primary'))),
        h('div', { class: 'grid4' }, this.field('العملة', this.select('branding.currency', [['SAR', 'ر.س'], ['USD', 'USD'], ['AED', 'د.إ']])), this.field('التخفيضات', this.select('branding.discount', [['0', 'بدون تخفيض'], ['10', '10%'], ['25', '25%'], ['50', '50%']]))),
        h('p', { class: 'muted' }, 'الأسعار معتمدة تلقائياً وتظهر على حواف الأرفف فقط — لا قائمة أسعار على شاشة البث.'),
      ),
    ];
  }

  /* ───── المكنسة والأوساخ ───── */
  private tab_vacuum(): El[] {
    return [
      this.card(
        'المكنسة الرئيسية',
        h('div', { class: 'row wrap' }, this.toggle('vacuum.autoClean', 'AUTO CLEANING — التنظيف التلقائي')),
        h('div', { class: 'grid4' }, this.field('لون المكنسة', this.color('vacuum.color')), this.field('لون LED', this.color('vacuum.led')), this.field('السرعة (م/ث)', this.range('vacuum.speed', 1, 5, 0.1)), this.field('زيادة Shift %', this.range('vacuum.boostPct', 0, 150, 5))),
        h('div', { class: 'grid4' }, this.field('الحجم', this.range('vacuum.size', 0.6, 1.6, 0.05)), this.field('قوة التنظيف', this.range('vacuum.power', 0.4, 3, 0.1)), this.field('أقصى مكانس مساعدة نشطة', this.num('helpers.maxActive', 1, 60), 'الزائد ينتظر في الطابور ولا يُهمل')),
        h('p', { class: 'muted' }, 'التحكم: W/S تقدم ورجوع، A/D التفاف، Shift للسرعة، الأسهم ويد التحكم مدعومة. أي ضغطة يدوية تتقدم على التلقائي لثانيتين ثم يعود.'),
      ),
      this.card(
        'الأوساخ',
        h('div', { class: 'grid4' }, this.field('بداية العداد', this.num('dirt.start', 1000, 100_000_000, 1000)), this.field('كثافة الأوساخ', this.range('dirt.density', 0.4, 1.6, 0.05)), this.field('مضاعف أوساخ التخريب', this.range('dirt.sabotageMult', 0.3, 3, 0.1)), this.field('إنهاء البقايا تحت %', this.range('dirt.finishBelowPct', 0, 2, 0.1), '0 = يتطلب صفراً تاماً')),
      ),
    ];
  }

  /* ───── المراحل ───── */
  private tab_levels(): El[] {
    const go = h('input', { type: 'number', min: 1, max: 99, value: String(this.state?.level ?? 1) });
    return [
      this.card(
        'المراحل والعوالم',
        h('div', { class: 'levels' }, ...LEVELS.map((l, i) => h('button', { type: 'button', class: `lvl ${this.state?.level === i + 1 ? 'on' : ''}`, onclick: () => this.host.cmd('level', i + 1) }, h('b', {}, `LEVEL ${i + 1}`), h('span', {}, l.name), h('small', {}, l.en)))),
        h('p', { class: 'muted' }, `بعد اللفل ${LEVELS.length} تتكرر العوالم كتحديات أكبر مساحة وأكثر أوساخاً (مثال: ${levelInfo(6).name}).`),
        h('div', { class: 'grid4' }, this.field('لفل البداية', this.num('levels.start', 1, 99)), this.field('ثواني عد الفوز', this.num('levels.countdownSec', 3, 60)), this.field('الانتقال التلقائي للفل التالي', this.toggle('levels.autoAdvance', 'مفعّل'))),
        h('div', { class: 'row wrap' }, this.field('انتقل إلى لفل', go), h('button', { type: 'button', class: 'btn', onclick: () => this.host.cmd('level', Number(go.value) || 1) }, 'انتقال'), h('button', { type: 'button', class: 'btn', onclick: () => this.host.cmd('restartLevel') }, 'إعادة المرحلة'), h('button', { type: 'button', class: 'btn danger', onclick: () => this.host.cmd('restartGame') }, 'إعادة اللعبة بالكامل')),
      ),
    ];
  }

  /* ───── الجرافيكس والصوت ───── */
  private perfText() {
    const s = this.state;
    return s ? `${s.fps} FPS · رسمات ${s.calls} · مثلثات ${(s.tris / 1000).toFixed(0)}K · دقة ديناميكية ×${s.scale}` : '—';
  }
  private tab_gfx(): El[] {
    const vol = (k: keyof HooverSettings['sound'], label: string) => this.field(label, this.range(`sound.${k}`, 0, 1, 0.05));
    return [
      this.card(
        'الجرافيكس',
        h('div', { class: 'grid4' }, this.field('الجودة', this.select('graphics.quality', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']]), 'تغيير الجودة يعيد تشغيل الشاشة'), this.field('الدقة الديناميكية', this.toggle('graphics.dynamicRes', 'مفعّلة')), this.field('عداد FPS على الشاشة', this.toggle('graphics.showFps', 'إظهار')), this.field('اهتزاز الكاميرا', this.toggle('graphics.cameraShake', 'مفعّل'))),
        h('p', {}, h('b', {}, 'الأداء الآن: '), (this.liveRefs.perf = h('span', {}, this.perfText()))),
      ),
      this.card('الأصوات (0 = إيقاف)', h('div', { class: 'grid4' }, vol('master', 'الصوت العام'), vol('motor', 'صوت المكنسة'), vol('clean', 'صوت التنظيف'), vol('helper', 'وصول هدية مساعدة'), vol('sabotage', 'التخريب'), vol('super', 'الهدية الخارقة'), vol('countdown', 'العد التنازلي'), vol('win', 'الفوز'), vol('level', 'الانتقال لمرحلة'))),
    ];
  }

  /* ───── شاشة البث ───── */
  private tab_hud(): El[] {
    const t = (k: keyof HooverSettings['hud'], l: string) => this.toggle(`hud.${k}`, l);
    return [
      this.card('عناصر شاشة البث (كل عنصر مستقل)', h('div', { class: 'row wrap' }, t('dirt', 'DIRT LEFT'), t('level', 'اللفل والمكان القادم'), t('wins', 'عدد مرات الفوز'), t('lastSupporter', 'آخر داعم'), t('helpers', 'عدد المساعدين'), t('auto', 'حالة التنظيف التلقائي'), t('labels', 'بطاقات فوق المكانس'), t('avatars', 'صور الداعمين'))),
      this.card(
        'تأثيرات مجانية (تكبيس ومتابعة)',
        h('div', { class: 'grid4' }, this.field('التكبيس', this.toggle('likes.enabled', 'مفعّل')), this.field('كل كم تكبيسة', this.num('likes.every', 10, 100000)), this.field('تأثير التكبيس', this.select('likes.effect', Object.entries(EFFECT_LABELS) as [string, string][])), this.field('المتابعة', this.toggle('follow.enabled', 'مفعّلة'))),
        this.field('تأثير المتابعة', this.select('follow.effect', Object.entries(EFFECT_LABELS) as [string, string][])),
      ),
    ];
  }

  /* ───── الروابط والحفظ ───── */
  private tab_links(): El[] {
    const L = this.host.links();
    const copy = (v: string, btn: HTMLButtonElement) => {
      void navigator.clipboard?.writeText(v).then(
        () => (btn.textContent = 'تم النسخ'),
        () => (btn.textContent = 'انسخ يدوياً'),
      );
    };
    const linkRow = (label: string, v: string, hint: string) => {
      const b = h('button', { type: 'button', class: 'btn sm' }, 'نسخ');
      b.onclick = () => copy(v, b);
      return h('div', { class: 'linkrow' }, h('b', {}, label), h('code', {}, v), b, h('small', { class: 'muted' }, hint));
    };
    const io = h('textarea', { rows: 6, placeholder: 'الصق إعدادات JSON هنا للاستيراد' });
    const P = this.host.production;
    return [
      P
        ? this.card(
            'روابطك الخاصة',
            linkRow('GAME URL — اللعب والتحكم', P.links.game, 'صفحتك هذه (تحتاج تسجيل دخول). عند تشغيل رابط البث تتحول لوحة قيادة عن بُعد.'),
            linkRow('STREAM URL — للبث', P.links.stream, 'اللعبة فقط: Browser Source في OBS / Streamlabs Desktop، أو مصدر رابط في TikTok LIVE Studio إن توفر، أو افتحه في نافذة والتقطها. لا تشاركه علناً.'),
            linkRow('OVERLAY URL — قوائم الدعم', P.links.overlay, 'طبقة شفافة فوق اللعبة في برنامج البث.'),
            linkRow('VIEWER URL — صفحة المشاهدين', P.links.viewer, 'للمشاركة مع الجمهور: شرح الهدايا والتأثيرات بدون أي تحكم.'),
          )
        : this.card('روابط البث', linkRow('شاشة اللعبة (للبث)', L.screen, 'Browser Source في OBS / Streamlabs / TikTok LIVE Studio: 1920×1080 عرضي أو 1080×1920 طولي. لا تظهر أي إعدادات للمشاهدين.'), linkRow('لوحة التحكم', L.control, 'افتحها في المتصفح أو الجوال — لا تضعها في البث.'), this.host.serverAvailable() ? null : h('p', { class: 'warn' }, 'بدون خادم اللعبة: الربط بين الشاشة واللوحة يعمل فقط داخل نفس المتصفح (تبويبان). لـ OBS شغّل خادم اللعبة.')),
      this.card(
        'حفظ واستيراد وتصدير الإعدادات',
        h('p', { class: 'muted' }, 'كل تعديل يُحفظ تلقائياً في هذا المتصفح (ومع الخادم يُحفظ لديه أيضاً).'),
        io,
        h(
          'div',
          { class: 'row wrap' },
          h('button', { type: 'button', class: 'btn', onclick: () => (io.value = JSON.stringify(this.s, null, 2)) }, 'تصدير إلى الخانة'),
          h('button', { type: 'button', class: 'btn', onclick: (e: Event) => copy(JSON.stringify(this.s), e.currentTarget as HTMLButtonElement) }, 'نسخ JSON'),
          h('button', { type: 'button', class: 'btn primary', onclick: () => { try { const j = JSON.parse(io.value); this.s = mergeSettings(j.gifts && !j.version ? { ...this.s, gifts: j.gifts } : Array.isArray(j) ? { ...this.s, gifts: j } : j); this.commit(true); } catch { io.value = 'JSON غير صالح'; } } }, 'استيراد'),
          h('button', { type: 'button', class: 'btn danger', onclick: () => ((this.s = structuredClone(DEFAULT_SETTINGS)), this.commit(true)) }, 'استعادة الافتراضي'),
        ),
        h('p', { class: 'muted' }, 'استيراد قائمة هدايا فقط: الصق مصفوفة JSON بعناصر {match, name, coins, category, effect, params}.'),
      ),
    ].filter(Boolean) as El[];
  }
}
