/**
 * مكتبة هدايا TikTok المركزية — مشتركة بين كل ألعاب BATOOT GAMING.
 * المصادر المسموح بها فقط: كتالوج مزود الربط (بمفتاح صانع المحتوى)، هدايا وصلت فعلاً في أحداث حقيقية، أو إدخال يدوي.
 * لا أسماء ولا أسعار مخترعة: القوالب الافتراضية تبقى «غير مؤكدة» حتى تصل بياناتها من مصدر حقيقي.
 */
import type { EffectId, EffectParams, GiftCategory, GiftEntry } from '../config';

export interface CatalogGift {
  /** TikTok Gift ID (أو manual:… للإدخال اليدوي) */
  id: string;
  name: string;
  nameAr?: string;
  coins: number | null;
  image?: string;
  animated?: string;
  tags?: string[];
  region?: string;
  source: 'provider' | 'event' | 'manual' | 'template';
  verified: boolean;
  firstSeen?: number;
  updatedAt?: number;
  isNew?: boolean;
  favorite?: boolean;
}
export interface CatalogMeta {
  source: string | null;
  updatedAt: number | null;
  total: number;
  providerTotal: number;
  error?: string | null;
  newCount: number;
}

export type GameId = 'hoover' | 'icerink' | 'haircutter' | 'lagoon' | 'grass' | 'camel' | 'trucks';
export type Team = 'help' | 'sabotage';
export type Tier = 'low' | 'mid' | 'high' | 'super';

export interface EffectOption {
  id: string;
  team: Team;
  label: string;
  /** الحقول القابلة للتعديل في نافذة التخصيص */
  fields: ('durationSec' | 'size' | 'count' | 'spots' | 'layers' | 'percent' | 'mult')[];
  category: GiftCategory;
}

export interface GameProfile {
  id: GameId;
  name: string;
  en: string;
  available: boolean;
  effects: EffectOption[];
  /** اقتراح التأثير حسب الفريق والطبقة */
  suggest: Record<Team, Record<Tier, { effect: string; params: EffectParams; multiplier?: number }>>;
}

const H = (id: string, label: string, fields: EffectOption['fields'], category: GiftCategory = 'help'): EffectOption => ({ id, team: 'help', label, fields, category });
const S = (id: string, label: string, fields: EffectOption['fields'], category: GiftCategory = 'sabotage'): EffectOption => ({ id, team: 'sabotage', label, fields, category });

export const GAME_PROFILES: Record<GameId, GameProfile> = {
  hoover: {
    id: 'hoover',
    name: 'المكنسة الخارقة',
    en: 'Super Hoover',
    available: true,
    effects: [
      H('helper', 'مكانس مساعدة', ['count', 'size', 'durationSec']),
      H('speed', 'زيادة السرعة', ['mult', 'durationSec'], 'speed'),
      H('clean_percent', 'تنظيف نسبة من المكان', ['percent']),
      H('super_clean', 'تنظيف خارق SUPER CLEAN', [], 'clean'),
      H('grow', 'تكبير المكنسة', ['mult', 'durationSec']),
      S('dirt', 'إضافة أوساخ', ['spots']),
      S('layers', 'طبقات أوساخ', ['layers', 'spots']),
      S('mega_dirt', 'تخريب مساحة كبيرة', ['spots', 'layers']),
      S('pause', 'تعطيل المكنسة مؤقتاً (قطة)', ['durationSec'], 'disable'),
      S('slow', 'إبطاء المكنسة', ['mult', 'durationSec']),
      S('shrink', 'تصغير المكنسة', ['mult', 'durationSec']),
    ],
    suggest: {
      help: {
        low: { effect: 'helper', params: { count: 1, size: 0.7, durationSec: 10, power: 0.9, speed: 1 } },
        mid: { effect: 'helper', params: { count: 1, size: 0.95, durationSec: 25, power: 1.2, speed: 1.05 } },
        high: { effect: 'helper', params: { count: 2, size: 1.5, durationSec: 60, power: 2, speed: 1.15 } },
        super: { effect: 'super_clean', params: {} },
      },
      sabotage: {
        low: { effect: 'dirt', params: { spots: 3, layers: 1 } },
        mid: { effect: 'layers', params: { layers: 6, spots: 5 } },
        high: { effect: 'mega_dirt', params: { layers: 4, spots: 14 } },
        super: { effect: 'mega_dirt', params: { layers: 6, spots: 24 }, multiplier: 2 },
      },
    },
  },
  icerink: {
    id: 'icerink',
    name: 'حلبة الجليد',
    en: 'Super Ice Rink',
    available: false,
    effects: [H('ice_vehicle', 'مركبة إزالة الجليد', ['count', 'durationSec']), H('penguin', 'بطاريق مساعدة', ['count', 'durationSec']), S('snowstorm', 'عاصفة ثلجية', ['durationSec', 'spots']), S('refreeze', 'إعادة تجميد الأرضية', ['percent'])],
    suggest: {
      help: { low: { effect: 'penguin', params: { count: 1, durationSec: 10 } }, mid: { effect: 'penguin', params: { count: 2, durationSec: 20 } }, high: { effect: 'ice_vehicle', params: { count: 1, durationSec: 45 } }, super: { effect: 'ice_vehicle', params: { count: 3, durationSec: 60 } } },
      sabotage: { low: { effect: 'snowstorm', params: { durationSec: 5, spots: 3 } }, mid: { effect: 'snowstorm', params: { durationSec: 10, spots: 6 } }, high: { effect: 'refreeze', params: { percent: 15 } }, super: { effect: 'refreeze', params: { percent: 35 } } },
    },
  },
  haircutter: {
    id: 'haircutter',
    name: 'الحلاق الخارق',
    en: 'Hair Cutter',
    available: false,
    effects: [H('clipper_helper', 'ماكينات حلاقة مساعدة', ['count', 'durationSec']), H('clipper_grow', 'تكبير الماكينة', ['mult', 'durationSec']), S('regrow', 'إعادة نمو الشعر', ['percent']), S('thicken', 'زيادة كثافة الشعر', ['percent'])],
    suggest: {
      help: { low: { effect: 'clipper_helper', params: { count: 1, durationSec: 10 } }, mid: { effect: 'clipper_grow', params: { mult: 1.5, durationSec: 20 } }, high: { effect: 'clipper_helper', params: { count: 3, durationSec: 40 } }, super: { effect: 'clipper_helper', params: { count: 6, durationSec: 60 } } },
      sabotage: { low: { effect: 'regrow', params: { percent: 3 } }, mid: { effect: 'regrow', params: { percent: 8 } }, high: { effect: 'thicken', params: { percent: 20 } }, super: { effect: 'thicken', params: { percent: 40 } } },
    },
  },
  lagoon: {
    id: 'lagoon',
    name: 'تفريغ البحيرة',
    en: 'Drain the Lagoon',
    available: false,
    effects: [H('pump_helper', 'مضخات مساعدة', ['count', 'durationSec']), H('drain', 'سحب المياه', ['percent']), H('mega_pump', 'مضخات صناعية عملاقة', ['count', 'durationSec']), S('add_water', 'إضافة المياه', ['percent'])],
    suggest: {
      help: { low: { effect: 'pump_helper', params: { count: 1, durationSec: 10 } }, mid: { effect: 'drain', params: { percent: 5 } }, high: { effect: 'mega_pump', params: { count: 1, durationSec: 45 } }, super: { effect: 'drain', params: { percent: 50 } } },
      sabotage: { low: { effect: 'add_water', params: { percent: 2 } }, mid: { effect: 'add_water', params: { percent: 6 } }, high: { effect: 'add_water', params: { percent: 15 } }, super: { effect: 'add_water', params: { percent: 30 } } },
    },
  },
  grass: {
    id: 'grass',
    name: 'جز العشب',
    en: 'Cut The Grass',
    available: false,
    effects: [H('mower_helper', 'جزازات مساعدة', ['count', 'durationSec']), H('tractor', 'جرارات عملاقة', ['count', 'durationSec']), H('cut_speed', 'زيادة سرعة القص', ['mult', 'durationSec']), S('regrow', 'إعادة نمو العشب', ['percent'])],
    suggest: {
      help: { low: { effect: 'mower_helper', params: { count: 1, durationSec: 10 } }, mid: { effect: 'cut_speed', params: { mult: 1.5, durationSec: 20 } }, high: { effect: 'tractor', params: { count: 1, durationSec: 45 } }, super: { effect: 'tractor', params: { count: 3, durationSec: 60 } } },
      sabotage: { low: { effect: 'regrow', params: { percent: 3 } }, mid: { effect: 'regrow', params: { percent: 8 } }, high: { effect: 'regrow', params: { percent: 18 } }, super: { effect: 'regrow', params: { percent: 35 } } },
    },
  },
  camel: {
    id: 'camel',
    name: 'سباق الهجن',
    en: 'Camel Racing',
    available: false,
    effects: [H('speed', 'زيادة السرعة', ['mult', 'durationSec'], 'speed'), H('stamina', 'استعادة الطاقة', ['percent']), S('slow_rival', 'إبطاء المتسابق', ['mult', 'durationSec']), S('sandstorm', 'عاصفة رملية', ['durationSec'])],
    suggest: {
      help: { low: { effect: 'speed', params: { mult: 1.2, durationSec: 5 } }, mid: { effect: 'stamina', params: { percent: 25 } }, high: { effect: 'speed', params: { mult: 1.8, durationSec: 15 } }, super: { effect: 'stamina', params: { percent: 100 } } },
      sabotage: { low: { effect: 'slow_rival', params: { mult: 0.85, durationSec: 4 } }, mid: { effect: 'slow_rival', params: { mult: 0.7, durationSec: 8 } }, high: { effect: 'sandstorm', params: { durationSec: 10 } }, super: { effect: 'sandstorm', params: { durationSec: 25 } } },
    },
  },
  trucks: {
    id: 'trucks',
    name: 'حرب الشاحنات',
    en: 'Truck War',
    available: false,
    effects: [H('engine_power', 'زيادة قوة المحرك', ['mult', 'durationSec']), H('nitro', 'نيترو', ['durationSec'], 'speed'), H('helper_truck', 'شاحنات مساعدة', ['count', 'durationSec']), S('rival_power', 'زيادة قوة المنافس', ['mult', 'durationSec'])],
    suggest: {
      help: { low: { effect: 'engine_power', params: { mult: 1.1, durationSec: 5 } }, mid: { effect: 'nitro', params: { durationSec: 6 } }, high: { effect: 'helper_truck', params: { count: 1, durationSec: 30 } }, super: { effect: 'helper_truck', params: { count: 3, durationSec: 60 } } },
      sabotage: { low: { effect: 'rival_power', params: { mult: 1.1, durationSec: 5 } }, mid: { effect: 'rival_power', params: { mult: 1.3, durationSec: 8 } }, high: { effect: 'rival_power', params: { mult: 1.6, durationSec: 15 } }, super: { effect: 'rival_power', params: { mult: 2.2, durationSec: 25 } } },
    },
  },
};

export const TIER_LABEL: Record<Tier, string> = { low: 'بسيط', mid: 'قوي', high: 'قوي جداً', super: 'خارق' };
export function tierOf(coins: number | null | undefined): Tier {
  const c = coins ?? 0;
  return c >= 1000 ? 'super' : c >= 100 ? 'high' : c >= 10 ? 'mid' : 'low';
}

/** SMART GIFT SETUP: اقتراح تأثير مناسب لهدية حسب قيمتها وطبيعة اللعبة (قابل للتعديل قبل الاعتماد) */
export function suggestEffect(game: GameId, gift: Pick<CatalogGift, 'coins'>, team: Team) {
  const p = GAME_PROFILES[game];
  const tier = tierOf(gift.coins);
  const s = p.suggest[team][tier];
  const opt = p.effects.find((e) => e.id === s.effect) ?? p.effects.find((e) => e.team === team)!;
  return { tier, effect: s.effect, params: { ...s.params }, multiplier: s.multiplier ?? 1, category: opt.category };
}

/** يحوّل هدية من المكتبة إلى إدخال لعبة (يحافظ على Gift ID والصورة والقيمة الحقيقية) */
export function entryFromCatalog(gift: CatalogGift, team: Team, game: GameId = 'hoover', over: Partial<GiftEntry> = {}): GiftEntry {
  const s = suggestEffect(game, gift, team);
  return {
    id: `g-${gift.id}`,
    match: gift.name,
    giftId: gift.source === 'manual' || gift.source === 'template' ? undefined : gift.id,
    name: gift.nameAr || gift.name,
    nameEn: gift.name,
    coins: gift.coins ?? 0,
    image: gift.image,
    icon: 'gift',
    category: s.category,
    effect: s.effect as EffectId,
    params: s.params,
    multiplier: s.multiplier,
    sound: 'auto',
    enabled: true,
    verified: gift.verified && gift.coins != null,
    events: gift.tags?.filter((t) => t.startsWith('event:')).map((t) => t.slice(6)),
    ...over,
  };
}

export type AutoPreset = 'economy' | 'balanced' | 'pro';
export const PRESET_LABEL: Record<AutoPreset, string> = { economy: 'اقتصادي — هدايا منخفضة القيمة', balanced: 'متوازن — هدايا متنوعة', pro: 'احترافي — تأثيرات متدرجة تشمل الهدايا الكبيرة' };

/**
 * AUTO GIFT SETUP: يختار مجموعة متوازنة للمساعدة والتخريب من المكتبة المتاحة.
 * يُفضّل الهدايا المؤكدة (من المزود أو أحداث حقيقية)؛ إن لم تتوفر يستخدم ما هو موجود ويبقيه «غير مؤكد».
 */
export function autoSetup(game: GameId, catalog: CatalogGift[], preset: AutoPreset): GiftEntry[] {
  const usable = catalog.filter((g) => g.coins != null && g.coins > 0);
  const pool = (usable.some((g) => g.verified) ? usable.filter((g) => g.verified) : usable).slice().sort((a, b) => (a.coins ?? 0) - (b.coins ?? 0));
  const uniq = (list: CatalogGift[]) => {
    const seen = new Set<string>();
    return list.filter((g) => {
      const k = g.name.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };
  const pick = (min: number, max: number, n: number) => {
    const inRange = uniq(pool.filter((g) => (g.coins ?? 0) >= min && (g.coins ?? 0) <= max));
    if (inRange.length <= n) return inRange;
    const out: CatalogGift[] = [];
    for (let i = 0; i < n; i++) out.push(inRange[Math.floor((i * (inRange.length - 1)) / Math.max(1, n - 1))]);
    return uniq(out);
  };
  let chosen: CatalogGift[];
  if (preset === 'economy') chosen = [...pick(1, 9, 6), ...pick(10, 99, 6)];
  else if (preset === 'balanced') chosen = [...pick(1, 9, 5), ...pick(10, 99, 5), ...pick(100, 999, 4), ...pick(1000, 9999, 2)];
  else chosen = [...pick(1, 9, 4), ...pick(10, 99, 6), ...pick(100, 999, 6), ...pick(1000, 1e9, 6)];
  chosen = uniq(chosen);
  // توزيع الفرق: الأرخص بالتناوب، والأغلى يميل للمساعدة القوية/التنظيف الخارق
  const out: GiftEntry[] = [];
  chosen.forEach((g, i) => {
    const tier = tierOf(g.coins);
    const team: Team = tier === 'super' ? (i % 3 === 2 ? 'sabotage' : 'help') : preset === 'economy' ? (i % 5 < 3 ? 'help' : 'sabotage') : i % 2 === 0 ? 'help' : 'sabotage';
    out.push(entryFromCatalog(g, team, game));
  });
  return out;
}

/** دمج كتالوج جديد مع القديم دون فقدان تخصيصات صانع المحتوى (الاسم العربي، الصورة اليدوية، المفضلة) */
export function mergeCatalog(old: Record<string, CatalogGift>, incoming: CatalogGift[], now = Date.now()) {
  let added = 0,
    updated = 0;
  for (const g of incoming) {
    const prev = old[g.id];
    if (!prev) {
      old[g.id] = { ...g, firstSeen: now, updatedAt: now, isNew: true };
      added++;
      continue;
    }
    const changed = prev.name !== g.name || prev.coins !== g.coins || (g.image && prev.image !== g.image && prev.source !== 'manual');
    old[g.id] = {
      ...prev,
      name: g.name || prev.name,
      coins: g.coins ?? prev.coins,
      image: prev.source === 'manual' && prev.image ? prev.image : (g.image ?? prev.image),
      animated: g.animated ?? prev.animated,
      tags: [...new Set([...(prev.tags ?? []), ...(g.tags ?? [])])],
      source: prev.source === 'provider' || g.source === 'provider' ? 'provider' : g.source,
      verified: prev.verified || g.verified,
      updatedAt: changed ? now : prev.updatedAt,
    };
    if (changed) updated++;
  }
  return { added, updated };
}

/** بحث المكتبة: بالاسم (عربي/إنجليزي/المعرّف) أو بالقيمة («99» أو «100-500» أو «>1000») */
export function filterCatalog(list: CatalogGift[], o: { q?: string; sort?: 'asc' | 'desc' | 'name'; view?: 'all' | 'added' | 'new' | 'fav' | 'event'; added?: Set<string> }) {
  const q = (o.q ?? '').trim().toLowerCase();
  let r = list;
  const range = /^(\d+)\s*-\s*(\d+)$/.exec(q), gt = /^>\s*(\d+)$/.exec(q), lt = /^<\s*(\d+)$/.exec(q), exact = /^\d+$/.test(q);
  if (range) r = r.filter((g) => (g.coins ?? -1) >= +range[1] && (g.coins ?? -1) <= +range[2]);
  else if (gt) r = r.filter((g) => (g.coins ?? -1) > +gt[1]);
  else if (lt) r = r.filter((g) => g.coins != null && g.coins < +lt[1]);
  else if (exact) r = r.filter((g) => g.coins === +q || g.id === q);
  else if (q) r = r.filter((g) => g.name.toLowerCase().includes(q) || (g.nameAr ?? '').toLowerCase().includes(q) || g.id.toLowerCase() === q);
  if (o.view === 'added') r = r.filter((g) => o.added?.has(g.id) || o.added?.has(g.name.toLowerCase()));
  else if (o.view === 'new') r = r.filter((g) => g.isNew);
  else if (o.view === 'fav') r = r.filter((g) => g.favorite);
  else if (o.view === 'event') r = r.filter((g) => g.tags?.some((t) => t.startsWith('event:')));
  const s = o.sort ?? 'asc';
  return r.slice().sort((a, b) => (s === 'name' ? a.name.localeCompare(b.name) : s === 'desc' ? (b.coins ?? -1) - (a.coins ?? -1) : (a.coins ?? 1e12) - (b.coins ?? 1e12)));
}
