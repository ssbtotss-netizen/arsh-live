import { z } from 'zod';

/** الصلاحيات المتاحة للإضافات — يجب طلب الحد الأدنى فقط */
export const PERMISSIONS = ['overlay', 'audio', 'network', 'rcon', 'game-files', 'process', 'storage'] as const;
export const EVENT_TYPES = ['gift', 'like', 'comment', 'follow', 'subscribe', 'share', 'donation', 'join', 'raid'] as const;
export const KINDS = ['game', 'mod', 'effects', 'overlay', 'alert'] as const;

const semver = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const loc = z.object({ ar: z.string().min(1).max(80), en: z.string().min(1).max(80) });

/** مخطط ملف التعريف batoot-gaming.json */
export const manifestSchema = z
  .object({
    $schema: z.string().optional(),
    id: z.string().regex(/^[a-z0-9]+(\.[a-z0-9-]+){1,5}$/, 'id يجب أن يكون بصيغة النطاق العكسي مثل com.studio.pack'),
    name: loc,
    description: loc.optional(),
    version: z.string().regex(semver, 'version يجب أن يكون SemVer مثل 1.0.0'),
    developer: z.object({ name: z.string().min(2).max(60), email: z.string().email(), url: z.string().url().optional() }),
    kind: z.enum(KINDS),
    /** اللعبة المدعومة: معرّف لعبة داخلية أو لعبة خارجية للمودات */
    game: z.string().min(1).max(64),
    /** نطاق توافق إصدار المحرك مثل ">=0.1.0 <1.0.0" */
    engine: z.string().regex(/^(?:[<>=~^]*\d+\.\d+\.\d+\s*)+$/, 'engine نطاق إصدارات غير صالح'),
    entry: z.string().regex(/^[\w./-]+\.(m?js)$/, 'entry يجب أن يشير لملف .js داخل الحزمة').refine((p) => !p.includes('..') && !p.startsWith('/'), 'entry لا يجوز أن يخرج من مجلد الإضافة'),
    permissions: z.array(z.enum(PERMISSIONS)).max(PERMISSIONS.length).default([]),
    events: z.array(z.enum(EVENT_TYPES)).min(1),
    effects: z
      .array(
        z.object({
          id: z.string().regex(/^[a-zA-Z][\w-]{0,40}$/),
          name: loc,
          team: z.enum(['helpers', 'saboteurs', 'neutral']).default('neutral'),
          defaultDurationMs: z.number().int().min(0).max(600_000).default(0),
        }),
      )
      .max(100)
      .default([]),
    requirements: z
      .object({
        os: z.array(z.enum(['windows', 'macos', 'linux'])).optional(),
        minRamMb: z.number().int().min(0).max(131072).optional(),
        gameVersion: z.string().max(40).optional(),
      })
      .default({}),
    /** ملفات تُنسخ إلى مجلد اللعبة (للمودات) */
    files: z.array(z.object({ from: z.string().max(260), to: z.string().max(260) })).max(500).optional(),
    conflicts: z.array(z.string()).max(50).optional(),
    price: z.object({ amount: z.number().min(0).max(10000), currency: z.literal('SAR') }).optional(),
  })
  .superRefine((m, ctx) => {
    const ids = new Set<string>();
    for (const e of m.effects) {
      if (ids.has(e.id)) ctx.addIssue({ code: 'custom', message: `تأثير مكرر: ${e.id}`, path: ['effects'] });
      ids.add(e.id);
    }
    if (m.files?.some((f) => f.to.includes('..') || /^[a-zA-Z]:|^\//.test(f.to)))
      ctx.addIssue({ code: 'custom', message: 'مسارات files.to يجب أن تكون نسبية داخل مجلد اللعبة', path: ['files'] });
    if (m.files?.length && !m.permissions.includes('game-files'))
      ctx.addIssue({ code: 'custom', message: 'نسخ ملفات للعبة يتطلب صلاحية game-files', path: ['permissions'] });
    if (m.kind === 'mod' && m.game.length < 2) ctx.addIssue({ code: 'custom', message: 'المود يجب أن يحدد اللعبة', path: ['game'] });
  });

export type Manifest = z.infer<typeof manifestSchema>;

export interface ValidationIssue {
  path: string;
  message: string;
  severity: 'error' | 'warning';
}

export function validateManifest(json: unknown): { ok: boolean; manifest?: Manifest; issues: ValidationIssue[] } {
  const r = manifestSchema.safeParse(json);
  if (!r.success) return { ok: false, issues: r.error.issues.map((i) => ({ path: i.path.join('.') || '(root)', message: i.message, severity: 'error' })) };
  const issues: ValidationIssue[] = [];
  const m = r.data;
  if (m.permissions.includes('process')) issues.push({ path: 'permissions', message: 'صلاحية process عالية الخطورة وتتطلب مراجعة يدوية مشددة', severity: 'warning' });
  if (m.permissions.includes('network') && m.kind === 'effects') issues.push({ path: 'permissions', message: 'حزم التأثيرات نادراً ما تحتاج network — تأكد من الضرورة', severity: 'warning' });
  if (!m.effects.length && (m.kind === 'effects' || m.kind === 'mod')) issues.push({ path: 'effects', message: 'لا توجد تأثيرات معرّفة', severity: 'warning' });
  return { ok: true, manifest: m, issues };
}

/** فحص أمني ثابت لكود الإضافة قبل النشر (خط دفاع أول — تتبعه مراجعة بشرية) */
const RISKY: { re: RegExp; msg: string; needs?: (typeof PERMISSIONS)[number] }[] = [
  { re: /\beval\s*\(/, msg: 'استخدام eval ممنوع' },
  { re: /new\s+Function\s*\(/, msg: 'إنشاء دوال ديناميكياً (new Function) ممنوع' },
  { re: /require\(\s*['"]child_process['"]\s*\)|from\s+['"](node:)?child_process['"]/, msg: 'تشغيل عمليات خارجية', needs: 'process' },
  { re: /\bfetch\s*\(|XMLHttpRequest|WebSocket\s*\(/, msg: 'اتصال شبكي', needs: 'network' },
  { re: /from\s+['"](node:)?fs['"]|require\(\s*['"](node:)?fs['"]\s*\)/, msg: 'الوصول لنظام الملفات', needs: 'game-files' },
  { re: /document\.cookie|localStorage\.getItem\(\s*['"]batoot\./, msg: 'محاولة قراءة بيانات جلسة المنصة' },
  { re: /process\.env/, msg: 'قراءة متغيرات البيئة' },
];

export function scanSource(code: string, manifest: Pick<Manifest, 'permissions'>): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  for (const r of RISKY) {
    if (!r.re.test(code)) continue;
    if (r.needs && manifest.permissions.includes(r.needs)) out.push({ path: 'entry', message: `${r.msg} (مصرّح بصلاحية ${r.needs})`, severity: 'warning' });
    else out.push({ path: 'entry', message: r.needs ? `${r.msg} بدون صلاحية ${r.needs}` : r.msg, severity: 'error' });
  }
  return out;
}

/** مقارنة نطاق توافق المحرك */
export function satisfies(version: string, range: string): boolean {
  const v = version.split('.').map(Number);
  const cmp = (a: number[], b: number[]) => {
    for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  };
  return range
    .trim()
    .split(/\s+/)
    .every((part) => {
      const m = part.match(/^(>=|<=|>|<|=|\^|~)?(\d+\.\d+\.\d+)/);
      if (!m) return false;
      const t = m[2].split('.').map(Number);
      const c = cmp(v, t);
      switch (m[1]) {
        case '>=':
          return c >= 0;
        case '<=':
          return c <= 0;
        case '>':
          return c > 0;
        case '<':
          return c < 0;
        case '^':
          return c >= 0 && v[0] === t[0];
        case '~':
          return c >= 0 && v[0] === t[0] && v[1] === t[1];
        default:
          return c === 0;
      }
    });
}
