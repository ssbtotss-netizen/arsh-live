import { describe, expect, it } from 'vitest';
import { ruleSchema } from '@batoot/shared';
import { DEFAULT_SETTINGS, giftRules, mergeSettings, tierSeconds, levelInfo } from '../src/config';

describe('إعدادات المكنسة الخارقة', () => {
  it('كل قواعد الهدايا الافتراضية صالحة لمحرك الأحداث', () => {
    const rules = giftRules(DEFAULT_SETTINGS);
    expect(rules.length).toBe(DEFAULT_SETTINGS.gifts.length + 2);
    for (const r of rules) expect(() => ruleSchema.parse(r)).not.toThrow();
  });
  it('كل هدية = تأثير مستقل (لا دمج لمكانس الداعم)', () => {
    for (const r of giftRules(DEFAULT_SETTINGS).filter((x) => String(x.id).startsWith('gift-'))) expect(r.combine).toBe('separate');
  });
  it('جدول الهدايا الافتراضي حسب المواصفات', () => {
    const by = (id: string) => DEFAULT_SETTINGS.gifts.find((g) => g.id === id)!;
    expect(by('rose').params).toMatchObject({ durationSec: 10 });
    expect(by('glasses').params).toMatchObject({ durationSec: 20 });
    expect(by('heart').params).toMatchObject({ durationSec: 30 });
    expect(by('galaxy').params).toMatchObject({ durationSec: 60 });
    expect(by('yogurt')).toMatchObject({ effect: 'layers', params: { layers: 12 } });
    expect(by('lion').effect).toBe('super_clean');
    expect(DEFAULT_SETTINGS.gifts.every((g) => g.verified === false)).toBe(true);
  });
  it('مدة المساعد حسب قيمة الهدية (الإصدار 21)', () => {
    expect(tierSeconds(DEFAULT_SETTINGS, 1)).toBe(10);
    expect(tierSeconds(DEFAULT_SETTINGS, 10)).toBe(15);
    expect(tierSeconds(DEFAULT_SETTINGS, 75)).toBe(30);
    expect(tierSeconds(DEFAULT_SETTINGS, 5000)).toBe(60);
  });
  it('دمج الإعدادات المحفوظة الناقصة مع الافتراضي', () => {
    const s = mergeSettings({ branding: { storeName: 'متجري' }, vacuum: { boostPct: 60 } });
    expect(s.branding.storeName).toBe('متجري');
    expect(s.branding.currency).toBe('SAR');
    expect(s.vacuum.boostPct).toBe(60);
    expect(s.gifts.length).toBe(DEFAULT_SETTINGS.gifts.length);
  });
  it('العوالم الخمسة ثم التحديات', () => {
    expect(levelInfo(1).en).toBe('SUPERMARKET');
    expect(levelInfo(5).en).toBe('EXHIBITION CENTER');
    expect(levelInfo(6).name).toContain('تحدٍ 2');
  });
});
