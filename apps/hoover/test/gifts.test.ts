import { describe, expect, it } from 'vitest';
import { autoSetup, entryFromCatalog, filterCatalog, mergeCatalog, suggestEffect, tierOf, GAME_PROFILES, type CatalogGift } from '../src/gifts/library';
import { DEFAULT_SETTINGS, donationPlan, giftRules, mergeSettings } from '../src/config';
import { ruleSchema } from '@batoot/shared';

const G = (id: string, name: string, coins: number | null, extra: Partial<CatalogGift> = {}): CatalogGift => ({ id, name, coins, source: 'provider', verified: true, ...extra });
const catalog: CatalogGift[] = [G('5655', 'Rose', 1), G('5269', 'TikTok', 1), G('6064', 'GG', 1), G('5827', 'Ice Cream Cone', 1), G('7934', 'Heart Me', 1), G('5487', 'Finger Heart', 5), G('5879', 'Doughnut', 30), G('6093', 'Football', 1), G('5760', 'Weights', 1), G('6104', 'Cap', 99), G('6890', 'Love you', 10), G('5585', 'Confetti', 100), G('6789', 'Hand Hearts', 100), G('7312', 'Corgi', 299), G('5650', 'Mic', 499), G('6203', 'Sunglasses', 199), G('7319', 'Galaxy', 1000), G('6369', 'Lion', 29999), G('7168', 'Universe', 34999), G('9001', 'Mystery', null)];

describe('مكتبة الهدايا الذكية', () => {
  it('طبقات القيمة', () => {
    expect([1, 9, 10, 99, 100, 999, 1000].map(tierOf)).toEqual(['low', 'low', 'mid', 'mid', 'high', 'high', 'super']);
  });
  it('SMART GIFT SETUP يقترح تأثيرات متدرجة لكل لعبة', () => {
    expect(suggestEffect('hoover', { coins: 1 }, 'help').effect).toBe('helper');
    expect(suggestEffect('hoover', { coins: 29999 }, 'help').effect).toBe('super_clean');
    expect(suggestEffect('hoover', { coins: 500 }, 'sabotage').effect).toBe('mega_dirt');
    for (const p of Object.values(GAME_PROFILES)) for (const team of ['help', 'sabotage'] as const) for (const c of [1, 50, 500, 5000]) expect(p.effects.some((e) => e.id === suggestEffect(p.id, { coins: c }, team).effect)).toBe(true);
  });
  it('AUTO GIFT SETUP: الاقتصادي بهدايا منخفضة والاحترافي يشمل الكبيرة ومتوازن بين الفريقين', () => {
    const eco = autoSetup('hoover', catalog, 'economy');
    expect(eco.length).toBeGreaterThan(4);
    expect(eco.every((e) => e.coins < 100)).toBe(true);
    const pro = autoSetup('hoover', catalog, 'pro');
    expect(pro.some((e) => e.coins >= 1000)).toBe(true);
    const bal = autoSetup('hoover', catalog, 'balanced');
    const sab = bal.filter((e) => e.category === 'sabotage' || e.category === 'disable').length;
    expect(sab).toBeGreaterThan(0);
    expect(bal.length - sab).toBeGreaterThan(0);
    // لا هدايا بقيمة مجهولة ولا أسماء مكررة
    expect(pro.every((e) => e.coins > 0)).toBe(true);
    expect(new Set(pro.map((e) => e.match)).size).toBe(pro.length);
    // Gift ID محفوظ للهدايا المؤكدة
    expect(pro.every((e) => !!e.giftId && e.verified)).toBe(true);
  });
  it('الدمج يحافظ على تخصيصات صانع المحتوى ويحسب الجديد', () => {
    const old: Record<string, CatalogGift> = { '5655': G('5655', 'Rose', 1, { nameAr: 'وردة', favorite: true }), m1: G('m1', 'Custom', 5, { source: 'manual', image: 'data:image/png;base64,AAA' }) };
    const r = mergeCatalog(old, [G('5655', 'Rose', 1, { image: 'https://x/rose.png' }), G('m1', 'Custom', 5, { image: 'https://cdn/x.png' }), G('7319', 'Galaxy', 1000)]);
    expect(r.added).toBe(1);
    expect(old['5655'].nameAr).toBe('وردة');
    expect(old['5655'].favorite).toBe(true);
    expect(old['m1'].image).toBe('data:image/png;base64,AAA');
    expect(old['7319'].isNew).toBe(true);
  });
  it('البحث بالاسم والقيمة والترتيب', () => {
    expect(filterCatalog(catalog, { q: 'rose' }).map((g) => g.id)).toEqual(['5655']);
    expect(filterCatalog(catalog, { q: '100-300' }).map((g) => g.coins)).toEqual([100, 100, 199, 299]);
    expect(filterCatalog(catalog, { q: '>10000' }).length).toBe(2);
    expect(filterCatalog(catalog, { sort: 'desc' })[0].coins).toBe(34999);
    expect(filterCatalog(catalog, { view: 'fav' }).length).toBe(0);
  });
  it('القواعد: Gift ID أولاً، بدون تكرار لنفس الهدية، مضاعفة التأثير', () => {
    const rose = entryFromCatalog(catalog[0], 'help', 'hoover', { multiplier: 3 });
    const s = mergeSettings({ gifts: [rose, { ...DEFAULT_SETTINGS.gifts[0] }] });
    const rules = giftRules(s) as { id: string; trigger: { gift: string }; effect: { repeat: number } }[];
    const roseRules = rules.filter((r) => r.trigger.gift === '5655' || r.trigger.gift?.toLowerCase() === 'rose');
    expect(roseRules.length).toBe(1);
    expect(roseRules[0].trigger.gift).toBe('5655');
    expect(roseRules[0].effect.repeat).toBe(3);
    for (const r of rules) expect(() => ruleSchema.parse(r)).not.toThrow();
  });
  it('X2 للتبرعات يُطبَّق مرة واحدة والنقاط من المبلغ الأصلي', () => {
    const s = mergeSettings(null);
    const p = donationPlan(s, 5, 'مساعدة')!;
    expect(p.kind).toBe('help');
    expect(p.mult).toBe(2);
    expect(p.params.percent).toBe(20);
    expect(p.points).toBe(500);
    expect(donationPlan(s, 5, 'خرب المكان')!.kind).toBe('sabotage');
    expect(donationPlan(s, 5, 'تخريب ثم مساعدة')!.kind).toBe('sabotage');
    expect(donationPlan(mergeSettings({ donations: { ...s.donations, x2: false } }), 5, 'مساعدة')!.params.percent).toBe(10);
    expect(donationPlan(mergeSettings({ donations: { ...s.donations, noKeyword: 'none' } }), 5, 'شكراً')).toBeNull();
  });
});
