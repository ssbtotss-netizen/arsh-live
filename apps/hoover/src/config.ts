/** إعدادات المكنسة الخارقة ومكتبة الهدايا — كل شيء هنا قابل للتعديل من لوحة التحكم ويُحفظ تلقائياً */

export type Quality = 'low' | 'medium' | 'high' | 'ultra';
export type GiftCategory = 'help' | 'sabotage' | 'clean' | 'speed' | 'disable' | 'custom';
export type EffectId =
  | 'helper' // مكنسة مساعدة (حجم/سرعة/قوة/مدة/عدد)
  | 'speed' // زيادة سرعة المكنسة الرئيسية مؤقتاً
  | 'slow' // إبطاء
  | 'dirt' // نشر أوساخ في مناطق متفرقة
  | 'layers' // إضافة طبقات أوساخ
  | 'mega_dirt' // تخريب مساحة كبيرة
  | 'super_clean' // تنظيف كامل + بدء عد الفوز
  | 'pause' // قطة توقف المكنسة مؤقتاً
  | 'broom' // مكنسة سحرية تكنس مساحة كبيرة
  | 'grow'
  | 'shrink'
  | 'clean_percent'
  | 'level_restart'
  | 'game_restart'
  | 'level_up'
  | 'level_down'
  | 'custom'; // رسالة وصوت مخصص

export interface EffectParams {
  durationSec?: number;
  size?: number; // 0.6 صغيرة … 1.6 كبيرة
  speed?: number; // مضاعف السرعة
  power?: number; // قوة التنظيف
  count?: number; // عدد المكانس لكل هدية
  layers?: number; // عدد طبقات الأوساخ
  spots?: number; // عدد المناطق التي تنتشر فيها الأوساخ
  percent?: number;
  mult?: number;
  text?: string;
}

export interface GiftEntry {
  id: string;
  /** الاسم أو المعرّف كما يرسله مزود الاتصال (مطابقة غير حساسة لحالة الأحرف) */
  match: string;
  giftId?: string;
  name: string;
  coins: number;
  image?: string;
  icon?: string;
  category: GiftCategory;
  effect: EffectId;
  params: EffectParams;
  enabled: boolean;
  /** true فقط إذا جاءت البيانات من مزود الاتصال — غير ذلك تُعرض كقيمة تقديرية قابلة للتعديل */
  verified: boolean;
  events?: string[];
  hotkey?: string;
  /** الاسم كما يرسله المصدر (غالباً إنجليزي) */
  nameEn?: string;
  /** مضاعفة التأثير: يتكرر التأثير بهذا العدد لكل هدية */
  multiplier?: number;
  /** الصوت المصاحب: auto = صوت التأثير الافتراضي */
  sound?: 'auto' | 'none' | 'helper' | 'sabotage' | 'super' | 'pop' | 'win' | 'cat';
}

export interface HooverSettings {
  version: 1;
  branding: {
    gameName: string;
    creatorName: string;
    storeName: string;
    storeNameEn: string;
    logo?: string;
    sponsorName: string;
    sponsorLogo?: string;
    primary: string;
    secondary: string;
    currency: 'SAR' | 'USD' | 'AED';
    discount: 0 | 10 | 25 | 50;
  };
  vacuum: { color: string; led: string; speed: number; boostPct: number; size: number; power: number; autoClean: boolean };
  dirt: { start: number; density: number; sabotageMult: number; finishBelowPct: number };
  levels: { start: number; countdownSec: number; autoAdvance: boolean };
  graphics: { quality: Quality; dynamicRes: boolean; showFps: boolean; cameraShake: boolean };
  hud: { dirt: boolean; level: boolean; wins: boolean; lastSupporter: boolean; helpers: boolean; auto: boolean; goal: boolean; labels: boolean; avatars: boolean };
  sound: { master: number; motor: number; clean: number; helper: number; sabotage: number; super: number; countdown: number; win: number; level: number };
  helpers: { maxActive: number; unknownGifts: 'tier' | 'ignore'; tiers: { min: number; sec: number }[] };
  likes: { enabled: boolean; every: number; effect: EffectId };
  follow: { enabled: boolean; effect: EffectId };
  goal: { enabled: boolean; match: string; target: number };
  event: string;
  /** مضاعف الفعاليات (مثل LIVE FAST): يضاعف تأثير الهدايا داخل اللعبة لمدة محددة */
  boost: { enabled: boolean; mult: number; appliesTo: 'all' | 'help' | 'sabotage'; endsAt: number; label: string };
  donations: DonationSettings;
  overlay: OverlaySettings;
  gifts: GiftEntry[];
}

export interface DonationSettings {
  enabled: boolean;
  /** DONATION X2: يضاعف تأثير التبرع داخل اللعبة فقط (لا يغيّر المبلغ) — يُطبَّق مرة واحدة */
  x2: boolean;
  multiplier: number;
  helpWords: string[];
  sabotageWords: string[];
  /** نسبة الأوساخ التي تُزال لكل 1 من عملة التبرع */
  helpPctPerUnit: number;
  /** عدد بقع الأوساخ لكل 1 من عملة التبرع */
  sabotageSpotsPerUnit: number;
  minAmount: number;
  /** تبرع بدون كلمة مفتاحية */
  noKeyword: 'help' | 'sabotage' | 'none';
  /** نقاط قوائم الدعم لكل 1 من العملة (للترتيب فقط) */
  pointsPerUnit: number;
  tipUrl: string;
}

export interface OverlaySettings {
  layout: 'right' | 'left' | 'bottom';
  style: 'basic' | 'minimal' | 'neon' | 'gaming' | 'gold' | 'livefast';
  scale: number;
  opacity: number;
  accent: string;
  helpColor: string;
  sabotageColor: string;
  textColor: string;
  x: number;
  y: number;
  rows: number;
  title: string;
  show: { title: boolean; avatars: boolean; values: boolean; help: boolean; sabotage: boolean; top: boolean; recent: boolean; live: boolean; tests: boolean; giftsHelp: boolean; giftsSabotage: boolean; giftNames: boolean; giftCoins: boolean };
  /** عدد الهدايا في قوائم المساعدة/التخريب */
  giftRows: number;
}

const g = (
  id: string,
  match: string,
  name: string,
  coins: number,
  icon: string,
  category: GiftCategory,
  effect: EffectId,
  params: EffectParams,
  events?: string[],
): GiftEntry => ({ id, match, name, coins, icon, category, effect, params, enabled: true, verified: false, events });

/**
 * الإعداد الافتراضي حسب المواصفات. الأسماء والقيم هنا أمثلة قابلة للتعديل وليست قائمة رسمية من TikTok:
 * عند الاتصال بمزود حقيقي تُحدَّث المعرّفات والقيم والصور تلقائياً من الأحداث الواردة.
 */
export const DEFAULT_GIFTS: GiftEntry[] = [
  g('rose', 'Rose', 'وردة', 1, 'rose', 'help', 'helper', { size: 0.7, durationSec: 10, speed: 1, power: 0.9, count: 1 }),
  g('fest-badge', 'Fest Badge', 'علامة الفعالية', 1, 'badge', 'help', 'helper', { size: 0.7, durationSec: 10, speed: 1, power: 0.9, count: 1 }, ['livefest']),
  g('glasses', 'Sunglasses', 'النظارات', 199, 'glasses', 'help', 'helper', { size: 0.95, durationSec: 20, speed: 1.05, power: 1.1, count: 1 }),
  g('heart', 'Heart Me', 'قلب تيك توك', 1, 'heart', 'help', 'helper', { size: 1.1, durationSec: 30, speed: 1.1, power: 1.4, count: 1 }),
  g('galaxy', 'Galaxy', 'هدية مساعدة قوية', 1000, 'star', 'help', 'helper', { size: 1.5, durationSec: 60, speed: 1.15, power: 2, count: 1 }),
  g('cup', 'Coffee', 'الكوب', 1, 'cup', 'sabotage', 'dirt', { spots: 4, layers: 1 }),
  g('yogurt', 'Yogurt', 'الزبادي', 10, 'yogurt', 'sabotage', 'layers', { layers: 12, spots: 6 }),
  g('rocket', 'Rocket', 'هدية تخريب قوية', 500, 'rocket', 'sabotage', 'mega_dirt', { layers: 4, spots: 14 }),
  g('bolt', 'Finger Heart', 'هدية السرعة', 5, 'bolt', 'speed', 'speed', { mult: 1.6, durationSec: 15 }),
  g('cat', 'Doughnut', 'قطة التعطيل', 30, 'cat', 'disable', 'pause', { durationSec: 6 }),
  g('lion', 'Lion', 'الأسد', 29999, 'lion', 'clean', 'super_clean', {}),
  g('universe', 'Universe', 'هدية الفعالية الكبرى', 34999, 'universe', 'clean', 'super_clean', {}, ['livefest']),
];

export const DEFAULT_SETTINGS: HooverSettings = {
  version: 1,
  branding: {
    gameName: 'المكنسة الخارقة',
    creatorName: 'بطوط',
    storeName: 'بطوط ماركت',
    storeNameEn: 'BATOOT MARKET',
    sponsorName: 'BATOOT GAMING',
    primary: '#12a150',
    secondary: '#ffffff',
    currency: 'SAR',
    discount: 25,
  },
  vacuum: { color: '#f4f6f8', led: '#2ee6a8', speed: 2.6, boostPct: 45, size: 1, power: 1, autoClean: true },
  dirt: { start: 1_000_000, density: 1, sabotageMult: 1, finishBelowPct: 0.2 },
  levels: { start: 1, countdownSec: 10, autoAdvance: true },
  graphics: { quality: 'high', dynamicRes: true, showFps: false, cameraShake: true },
  hud: { dirt: true, level: true, wins: true, lastSupporter: true, helpers: true, auto: true, goal: false, labels: true, avatars: true },
  sound: { master: 0.8, motor: 0.5, clean: 0.6, helper: 0.8, sabotage: 0.8, super: 0.9, countdown: 0.9, win: 0.9, level: 0.8 },
  helpers: {
    maxActive: 18,
    unknownGifts: 'tier',
    tiers: [
      { min: 1, sec: 10 },
      { min: 10, sec: 15 },
      { min: 50, sec: 30 },
      { min: 100, sec: 60 },
    ],
  },
  likes: { enabled: true, every: 200, effect: 'helper' },
  follow: { enabled: true, effect: 'helper' },
  goal: { enabled: false, match: 'Rose', target: 100 },
  event: 'general',
  boost: { enabled: false, mult: 2, appliesTo: 'all', endsAt: 0, label: 'LIVE FAST ×2' },
  donations: {
    enabled: true,
    x2: true,
    multiplier: 2,
    helpWords: ['مساعدة', 'نقص', 'تنظيف'],
    sabotageWords: ['تخريب', 'زيد', 'خرب'],
    helpPctPerUnit: 2,
    sabotageSpotsPerUnit: 1.5,
    minAmount: 1,
    noKeyword: 'help',
    pointsPerUnit: 100,
    tipUrl: '',
  },
  overlay: {
    layout: 'right',
    style: 'neon',
    scale: 1,
    opacity: 0.92,
    accent: '#2ee6a8',
    helpColor: '#2ee6a8',
    sabotageColor: '#ff5a5f',
    textColor: '#ffffff',
    x: 24,
    y: 24,
    rows: 5,
    title: 'أبطال البث',
    show: { title: true, avatars: true, values: true, help: false, sabotage: false, top: true, recent: false, live: true, tests: true, giftsHelp: true, giftsSabotage: true, giftNames: true, giftCoins: true },
    giftRows: 6,
  },
  gifts: DEFAULT_GIFTS,
};

export const EFFECT_LABELS: Record<EffectId, string> = {
  helper: 'مكنسة مساعدة',
  speed: 'زيادة السرعة',
  slow: 'إبطاء المكنسة',
  dirt: 'إضافة أوساخ',
  layers: 'إضافة طبقات أوساخ',
  mega_dirt: 'تخريب مساحة كبيرة',
  super_clean: 'تنظيف كامل SUPER CLEAN',
  pause: 'إيقاف المكنسة مؤقتاً (قطة)',
  broom: 'مكنسة سحرية',
  grow: 'تكبير المكنسة',
  shrink: 'تصغير المكنسة',
  clean_percent: 'تنظيف نسبة من المكان',
  level_restart: 'إعادة المرحلة',
  game_restart: 'إعادة اللعبة من لفل 1',
  level_up: 'تقدم مرحلة',
  level_down: 'رجوع مرحلة',
  custom: 'تأثير مخصص (رسالة)',
};

export const CATEGORY_LABELS: Record<GiftCategory, string> = {
  help: 'مساعدة',
  sabotage: 'تخريب',
  clean: 'تنظيف كامل',
  speed: 'سرعة',
  disable: 'تعطيل',
  custom: 'مخصص',
};

export const LIVE_EVENTS = [
  { id: 'general', name: 'الهدايا العامة', note: '' },
  { id: 'livefast', name: 'TikTok LIVE FAST', note: 'قالب فعالية: فعّل المضاعف وحدد مدته حسب الفعالية الفعلية — الأسماء والقيم أمثلة قابلة للتعديل وليست بيانات رسمية.' },
  { id: 'livefest', name: 'TikTok LIVE Fest', note: 'قالب فعالية تجريبي: أسماء الهدايا وتأثيراتها أمثلة قابلة للتعديل وليست قائمة رسمية مؤكدة.' },
  { id: 'ramadan', name: 'فعالية رمضان', note: 'قالب فارغ — أضف هدايا الفعالية من مزود الاتصال أو يدوياً.' },
  { id: 'season', name: 'فعالية موسمية', note: 'قالب فارغ — أضف هدايا الفعالية من مزود الاتصال أو يدوياً.' },
];

export const LEVELS = [
  { id: 'supermarket', name: 'السوبر ماركت', en: 'SUPERMARKET' },
  { id: 'mall', name: 'المول التجاري', en: 'SHOPPING MALL' },
  { id: 'palace', name: 'القصر الملكي', en: 'ROYAL PALACE' },
  { id: 'airport', name: 'المطار', en: 'AIRPORT' },
  { id: 'exhibition', name: 'مركز المعارض', en: 'EXHIBITION CENTER' },
] as const;

export function levelInfo(n: number) {
  const base = LEVELS[(n - 1) % LEVELS.length];
  const round = Math.floor((n - 1) / LEVELS.length);
  return { ...base, n, round, name: round ? `${base.name} — تحدٍ ${round + 1}` : base.name, en: round ? `${base.en} · CHALLENGE ${round + 1}` : base.en };
}

export const QUALITY: Record<Quality, { dpr: number; dirtRes: number; shadows: boolean; shadowSize: number; aa: boolean; products: number; maxHelpers: number; particles: number }> = {
  low: { dpr: 0.75, dirtRes: 512, shadows: false, shadowSize: 0, aa: false, products: 0.55, maxHelpers: 8, particles: 120 },
  medium: { dpr: 1, dirtRes: 768, shadows: false, shadowSize: 0, aa: false, products: 0.8, maxHelpers: 14, particles: 260 },
  high: { dpr: 1.5, dirtRes: 1024, shadows: true, shadowSize: 1024, aa: true, products: 1, maxHelpers: 20, particles: 420 },
  ultra: { dpr: 2, dirtRes: 1536, shadows: true, shadowSize: 2048, aa: true, products: 1, maxHelpers: 30, particles: 700 },
};

export function mergeSettings(saved: unknown): HooverSettings {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<HooverSettings>;
  const d = structuredClone(DEFAULT_SETTINGS);
  const out: HooverSettings = {
    ...d,
    ...s,
    version: 1,
    branding: { ...d.branding, ...(s.branding ?? {}) },
    vacuum: { ...d.vacuum, ...(s.vacuum ?? {}) },
    dirt: { ...d.dirt, ...(s.dirt ?? {}) },
    levels: { ...d.levels, ...(s.levels ?? {}) },
    graphics: { ...d.graphics, ...(s.graphics ?? {}) },
    hud: { ...d.hud, ...(s.hud ?? {}) },
    sound: { ...d.sound, ...(s.sound ?? {}) },
    helpers: { ...d.helpers, ...(s.helpers ?? {}) },
    likes: { ...d.likes, ...(s.likes ?? {}) },
    follow: { ...d.follow, ...(s.follow ?? {}) },
    goal: { ...d.goal, ...(s.goal ?? {}) },
    boost: { ...d.boost, ...(s.boost ?? {}) },
    donations: { ...d.donations, ...(s.donations ?? {}) },
    overlay: { ...d.overlay, ...(s.overlay ?? {}), style: ((s.overlay?.style as string) === 'event' ? 'livefast' : (s.overlay?.style ?? d.overlay.style)) as OverlaySettings['style'], show: { ...d.overlay.show, ...(s.overlay?.show ?? {}) } },
    gifts: Array.isArray(s.gifts) && s.gifts.length ? s.gifts : d.gifts,
  };
  return out;
}

/** تحويل مكتبة الهدايا إلى قواعد محرك الأحداث (كل هدية = تأثير مستقل، لا دمج لمكانس الداعم) */
export function giftRules(s: HooverSettings) {
  const rules: Record<string, unknown>[] = [];
  // كل هدية تُربط مرة واحدة: بالمعرّف Gift ID إن توفر، وإلا بالاسم — منع تكرار التأثير لهديتين تشيران لنفس الهدية
  const usedIds = new Set<string>();
  const usedNames = new Set<string>();
  const ordered = [...s.gifts.filter((g) => g.enabled && g.giftId), ...s.gifts.filter((g) => g.enabled && !g.giftId)];
  for (const gift of ordered) {
    const nm = gift.match.trim().toLowerCase();
    if (gift.giftId) {
      if (usedIds.has(gift.giftId)) continue;
      usedIds.add(gift.giftId);
      usedNames.add(nm);
    } else {
      if (!nm || usedNames.has(nm) || usedIds.has(nm)) continue;
      usedNames.add(nm);
    }
    if (gift.events?.length && !gift.events.includes(s.event) && s.event !== 'general') {
      // هدايا فعالية أخرى تبقى فعالة إذا كانت هدايا عامة
    }
    const p = gift.params ?? {};
    const priority = gift.category === 'clean' ? 10 : gift.category === 'sabotage' ? 7 : gift.category === 'disable' ? 6 : 5;
    rules.push({
      id: `gift-${gift.id}`,
      name: gift.name,
      enabled: true,
      trigger: { kind: 'gift', gift: gift.giftId || gift.match, every: 1, scope: 'global' },
      team: 'any',
      effect: {
        id: gift.effect,
        strength: 1,
        repeat: Math.max(1, Math.min(10, Math.round(gift.multiplier ?? 1))),
        repeatIntervalMs: 300,
        durationMs: Math.round((p.durationSec ?? 0) * 1000),
        params: { ...p, giftName: gift.name, giftIcon: gift.icon, giftImage: gift.image, coins: gift.coins, category: gift.category, sound: gift.sound && gift.sound !== 'auto' ? gift.sound : undefined },
      },
      cooldownMs: 0,
      priority,
      combine: 'separate',
      maxPerMinute: 6000,
    });
  }
  if (s.likes.enabled) {
    rules.push({
      id: 'likes',
      name: 'التكبيس',
      enabled: true,
      trigger: { kind: 'likes', every: Math.max(10, s.likes.every) },
      team: 'any',
      effect: { id: s.likes.effect, strength: 1, repeat: 1, repeatIntervalMs: 300, durationMs: 8000, params: { size: 0.6, durationSec: 8, giftName: 'تكبيس', giftIcon: 'tap', power: 0.8, layers: 1, spots: 2 } },
      cooldownMs: 0,
      priority: 3,
      combine: 'separate',
      maxPerMinute: 120,
    });
  }
  if (s.follow.enabled) {
    rules.push({
      id: 'follow',
      name: 'المتابعة',
      enabled: true,
      trigger: { kind: 'follow' },
      team: 'any',
      effect: { id: s.follow.effect, strength: 1, repeat: 1, repeatIntervalMs: 300, durationMs: 8000, params: { size: 0.6, durationSec: 8, giftName: 'متابعة', giftIcon: 'follow', power: 0.8, layers: 1, spots: 2 } },
      cooldownMs: 0,
      priority: 3,
      combine: 'separate',
      maxPerMinute: 120,
    });
  }
  return rules;
}

/** مدة المساعد للهدايا غير الموجودة في المكتبة حسب قيمتها (من الإصدار 21) */
export function tierSeconds(s: HooverSettings, coins: number) {
  let sec = 0;
  for (const t of [...s.helpers.tiers].sort((a, b) => a.min - b.min)) if (coins >= t.min) sec = t.sec;
  return sec || s.helpers.tiers[0]?.sec || 10;
}

export function money(n: number, cur: HooverSettings['branding']['currency']) {
  const sym = cur === 'SAR' ? 'ر.س' : cur === 'AED' ? 'د.إ' : '$';
  return cur === 'USD' ? `${sym}${n.toFixed(2)}` : `${n.toFixed(2)} ${sym}`;
}

/* ───────── التبرعات (Streamlabs) ───────── */
const AR = (t: string) =>
  t
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');

export interface DonationPlan {
  kind: 'help' | 'sabotage';
  /** المضاعف المطبَّق (مرة واحدة فقط) */
  mult: number;
  effect: 'clean_percent' | 'dirt';
  params: { percent?: number; spots?: number; layers?: number };
  /** نقاط قوائم الدعم (من المبلغ الأصلي بدون مضاعف) */
  points: number;
  keyword: string | null;
}

/** يحوّل تبرعاً إلى تأثير داخل اللعبة حسب الكلمات المفتاحية في رسالة الداعم وقيمة التبرع */
export function donationPlan(s: HooverSettings, amount: number, text: string): DonationPlan | null {
  const d = s.donations;
  if (!d?.enabled || !Number.isFinite(amount) || amount <= 0 || amount < (d.minAmount || 0)) return null;
  const msg = AR(text || '');
  const first = (words: string[]) => {
    let best: { i: number; w: string } | null = null;
    for (const w of words) {
      const k = AR(w.trim());
      if (!k) continue;
      const i = msg.indexOf(k);
      if (i >= 0 && (!best || i < best.i)) best = { i, w };
    }
    return best;
  };
  const h = first(d.helpWords), sb = first(d.sabotageWords);
  let kind: 'help' | 'sabotage' | null;
  let keyword: string | null = null;
  if (h && sb) {
    kind = h.i <= sb.i ? 'help' : 'sabotage';
    keyword = (kind === 'help' ? h : sb).w;
  } else if (h) (kind = 'help'), (keyword = h.w);
  else if (sb) (kind = 'sabotage'), (keyword = sb.w);
  else kind = d.noKeyword === 'none' ? null : d.noKeyword;
  if (!kind) return null;
  const mult = d.x2 ? Math.max(1, Math.min(10, d.multiplier || 2)) : 1;
  const power = amount * mult;
  const points = Math.round(amount * Math.max(0, d.pointsPerUnit));
  if (kind === 'help') return { kind, mult, effect: 'clean_percent', params: { percent: Math.min(100, Math.round(power * d.helpPctPerUnit * 10) / 10) }, points, keyword };
  const spots = Math.max(1, Math.min(80, Math.ceil(power * d.sabotageSpotsPerUnit)));
  const layers = Math.max(1, Math.min(12, 1 + Math.floor(power / 20)));
  return { kind, mult, effect: 'dirt', params: { spots, layers }, points, keyword };
}

/** مضاعف الفعالية الحالي لفئة الهدية */
export function boostFor(s: HooverSettings, category: string | undefined, now = Date.now()) {
  const b = s.boost;
  if (!b?.enabled || !(b.mult > 1)) return 1;
  if (b.endsAt && now > b.endsAt) return 1;
  const team = category === 'sabotage' || category === 'disable' ? 'sabotage' : 'help';
  if (b.appliesTo !== 'all' && b.appliesTo !== team) return 1;
  return Math.min(10, b.mult);
}
export const teamOf = (category?: string): 'help' | 'sabotage' | null =>
  category === 'sabotage' || category === 'disable' ? 'sabotage' : category === 'help' || category === 'clean' || category === 'speed' ? 'help' : null;

/** وصف تأثير الهدية بلغة بسيطة (صفحة المشاهدين وقوائم الشرح) */
export function describeEffect(effect: string, p: EffectParams = {}): string {
  const n = (v: number | undefined, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  switch (effect) {
    case 'helper':
      return `${n(p.count, 1) > 1 ? `${n(p.count, 1)} مكانس مساعدة` : 'مكنسة مساعدة'} لمدة ${n(p.durationSec, 10)} ث`;
    case 'dirt':
      return `أوساخ جديدة (${n(p.spots, 4)} بقع)`;
    case 'layers':
      return `${n(p.layers, 12)} طبقات أوساخ في ${n(p.spots, 6)} أماكن`;
    case 'mega_dirt':
      return 'تخريب مساحة كبيرة';
    case 'super_clean':
      return 'تنظيف كامل ثم عد تنازلي للفوز';
    case 'speed':
      return `سرعة ×${n(p.mult, 1.6)} لمدة ${n(p.durationSec, 12)} ث`;
    case 'slow':
      return `إبطاء ×${n(p.mult, 0.5)} لمدة ${n(p.durationSec, 12)} ث`;
    case 'pause':
      return `قطة توقف المكنسة ${n(p.durationSec, 6)} ث`;
    case 'clean_percent':
      return `تنظيف ${n(p.percent, 25)}% من الأوساخ`;
    case 'grow':
      return `تكبير المكنسة ${n(p.durationSec, 15)} ث`;
    case 'shrink':
      return `تصغير المكنسة ${n(p.durationSec, 15)} ث`;
    default:
      return EFFECT_LABELS[effect as EffectId] ?? effect;
  }
}
