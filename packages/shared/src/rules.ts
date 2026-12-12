import { z } from 'zod';

/** أنواع المحفّزات التي يمكن ربطها بتأثير داخل اللعبة دون برمجة */
export const triggerSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('gift'),
    /** اسم الهدية أو معرّفها (يطابق بدون حساسية لحالة الأحرف). فارغ = أي هدية */
    gift: z.string().max(80).optional(),
    /** نطاق قيمة الهدية الواحدة (مثل نطاقات الأسعار) */
    minValue: z.number().min(0).optional(),
    maxValue: z.number().min(0).optional(),
    /** يتفعّل التأثير كل N هدية (مثال: 10 وردات) */
    every: z.number().int().min(1).max(100000).default(1),
    /** احتساب العدد لكل مشاهد على حدة أو لجميع المشاهدين */
    scope: z.enum(['global', 'user']).default('global'),
  }),
  z.object({ kind: z.literal('likes'), every: z.number().int().min(1).max(10_000_000) }),
  z.object({ kind: z.literal('follow') }),
  z.object({ kind: z.literal('share') }),
  z.object({ kind: z.literal('subscribe') }),
  z.object({ kind: z.literal('join') }),
  z.object({ kind: z.literal('raid'), minViewers: z.number().int().min(0).default(0) }),
  z.object({
    kind: z.literal('comment'),
    command: z.string().min(1).max(60),
    match: z.enum(['exact', 'startsWith', 'contains']).default('exact'),
  }),
  z.object({
    kind: z.literal('donation'),
    minAmount: z.number().min(0).default(0),
    currency: z.string().length(3).optional(),
  }),
]);
export type Trigger = z.infer<typeof triggerSchema>;

export const ruleSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().max(80).optional(),
  enabled: z.boolean().default(true),
  trigger: triggerSchema,
  /** تقييد القاعدة بفريق المُرسل (المساعدون / المخربون) */
  team: z.enum(['any', 'helpers', 'saboteurs']).default('any'),
  platforms: z.array(z.enum(['tiktok', 'youtube', 'twitch', 'kick', 'streamlabs', 'simulator'])).optional(),
  effect: z.object({
    id: z.string().min(1).max(64),
    /** قوة التأثير 1..10 */
    strength: z.number().min(0.1).max(10).default(1),
    /** عدد مرات التنفيذ لكل تفعيل */
    repeat: z.number().int().min(1).max(50).default(1),
    /** الفاصل بين التكرارات */
    repeatIntervalMs: z.number().int().min(50).max(60_000).default(400),
    /** مدة التأثير داخل اللعبة */
    durationMs: z.number().int().min(0).max(600_000).default(5000),
    params: z.record(z.string(), z.unknown()).optional(),
  }),
  /** فترة الانتظار بين تنفيذين لنفس القاعدة */
  cooldownMs: z.number().int().min(0).max(3_600_000).default(0),
  /** الأولوية 1 (منخفضة) .. 10 (عالية) */
  priority: z.number().int().min(1).max(10).default(5),
  /**
   * طريقة التعامل مع التفعيلات المتتالية قبل التنفيذ:
   * strength = دمجها في تأثير واحد أقوى، repeat = دمجها كتكرارات، separate = كل تفعيل تأثير مستقل
   */
  combine: z.enum(['strength', 'repeat', 'separate']).default('strength'),
  /** الحد الأعلى للتنفيذ في الدقيقة (0 = بلا حد) */
  maxPerMinute: z.number().int().min(0).max(10_000).default(0),
});
export type Rule = z.infer<typeof ruleSchema>;
export type RuleInput = z.input<typeof ruleSchema>;

export const teamConfigSchema = z.object({
  enabled: z.boolean().default(false),
  /** طريقة اختيار الفريق: بالتعليق، بنوع الهدية، أو تلقائي متوازن */
  mode: z.enum(['comment', 'gift', 'auto']).default('comment'),
  helperKeywords: z.array(z.string().max(30)).default(['!help', 'مساعد', '1']),
  saboteurKeywords: z.array(z.string().max(30)).default(['!sabotage', 'مخرب', '2']),
  helperGifts: z.array(z.string().max(80)).default([]),
  saboteurGifts: z.array(z.string().max(80)).default([]),
  /** يبقى المشاهد في فريقه حتى نهاية الجولة */
  sticky: z.boolean().default(true),
});
export type TeamConfig = z.infer<typeof teamConfigSchema>;

export const engineSettingsSchema = z.object({
  /** الحد الأقصى للأحداث في الطابور قبل تفعيل الضغط العكسي */
  maxQueue: z.number().int().min(10).max(100_000).default(400),
  /** أقصى عدد تأثيرات تُرسل في الثانية */
  maxEffectsPerSecond: z.number().min(0.5).max(200).default(8),
  /** عمر الحدث الأقصى قبل اعتباره متأخراً */
  maxEventAgeMs: z.number().int().min(1000).max(600_000).default(20_000),
  /** سياسة تأثيرات الأحداث المتأخرة: drop تجاهل / merge دمج في تأثير واحد / play تشغيل */
  staleEffects: z.enum(['drop', 'merge', 'play']).default('merge'),
  /** مدة صلاحية التأثير في الطابور قبل انتهائه */
  effectTtlMs: z.number().int().min(1000).max(600_000).default(30_000),
  /** الحد الأعلى للقوة بعد الدمج */
  maxMergedStrength: z.number().min(1).max(100).default(10),
  /** إيقاف/تشغيل كل التأثيرات */
  effectsEnabled: z.boolean().default(true),
});
export type EngineSettings = z.infer<typeof engineSettingsSchema>;

/** ملف إعدادات قابل للاستيراد والتصدير */
export const rulesetSchema = z.object({
  format: z.literal('batoot-ruleset'),
  version: z.literal(1),
  name: z.string().min(1).max(80),
  game: z.string().min(1).max(64),
  rules: z.array(ruleSchema).max(500),
  teams: teamConfigSchema.default(teamConfigSchema.parse({})),
  engine: engineSettingsSchema.partial().optional(),
});
export type Ruleset = z.infer<typeof rulesetSchema>;

export function parseRuleset(json: unknown): Ruleset {
  return rulesetSchema.parse(json);
}
