import type { EffectCommand } from '@batoot/shared';

/** مقارنة إصدارات Minecraft مثل 1.20.5 و 1.21.4 */
export function atLeast(v: string | undefined, min: string): boolean {
  if (!v) return true; // نفترض أحدث إصدار عند عدم المعرفة
  const a = v.split('.').map((x) => parseInt(x, 10) || 0);
  const b = min.split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return true;
}

/**
 * تنظيف أسماء المشاهدين قبل وضعها في أوامر Minecraft: الأسماء قادمة من الإنترنت
 * ويجب ألا تستطيع كسر صيغة NBT/JSON أو حقن أوامر.
 */
export function safeName(name: string): string {
  const cleaned = [...name.normalize('NFKC')]
    .filter((c) => /[\p{L}\p{N} _.\-]/u.test(c))
    .join('')
    .trim()
    .slice(0, 24);
  return cleaned || 'Viewer';
}

function customName(name: string, version?: string) {
  const n = safeName(name);
  // منذ 1.21.5 أصبحت النصوص داخل NBT بصيغة SNBT بدلاً من JSON داخل نص
  return atLeast(version, '1.21.5') ? `CustomName:"${n}"` : `CustomName:'"${n}"'`;
}

function attr(name: 'gravity' | 'scale' | 'movement_speed', version?: string) {
  return atLeast(version, '1.21.2') ? `minecraft:${name}` : `minecraft:generic.${name}`;
}

export const MC_EFFECTS = [
  { id: 'zombies', team: 'saboteurs', name: { ar: 'جحافل زومبي بأسماء المشاهدين', en: 'Named zombie horde' } },
  { id: 'boss', team: 'saboteurs', name: { ar: 'زعيم (Ravager)', en: 'Boss (Ravager)' } },
  { id: 'storm', team: 'saboteurs', name: { ar: 'عاصفة رعدية', en: 'Thunderstorm' } },
  { id: 'obstacle', team: 'saboteurs', name: { ar: 'عوائق شبكية', en: 'Cobweb obstacles' } },
  { id: 'slow', team: 'saboteurs', name: { ar: 'إبطاء', en: 'Slowness' } },
  { id: 'low-gravity', team: 'neutral', name: { ar: 'جاذبية منخفضة', en: 'Low gravity' } },
  { id: 'giant', team: 'neutral', name: { ar: 'تكبير اللاعب', en: 'Giant player' } },
  { id: 'speed', team: 'helpers', name: { ar: 'زيادة السرعة', en: 'Speed' } },
  { id: 'heal', team: 'helpers', name: { ar: 'استعادة الصحة', en: 'Heal' } },
  { id: 'ally', team: 'helpers', name: { ar: 'غولم حليف', en: 'Ally golem' } },
  { id: 'clear-weather', team: 'helpers', name: { ar: 'طقس صافٍ', en: 'Clear weather' } },
  { id: 'celebrate', team: 'neutral', name: { ar: 'احتفال ومؤثرات', en: 'Celebration' } },
] as const;

export interface McPlan {
  now: string[];
  /** أوامر تُنفذ بعد انتهاء المدة لإرجاع الوضع الطبيعي */
  revert?: { afterMs: number; commands: string[] };
}

/** تحويل تأثير من المحرك إلى أوامر Minecraft آمنة حسب الإصدار */
export function commandsFor(cmd: Pick<EffectCommand, 'effect' | 'strength' | 'durationMs' | 'by'>, version?: string, target = '@r'): McPlan | null {
  const who = cmd.by[0]?.name ?? 'Viewer';
  const s = Math.max(1, Math.min(10, Math.round(cmd.strength)));
  const sec = Math.max(1, Math.round((cmd.durationMs || 8000) / 1000));
  const tag = `Tags:["batoot"],${customName(who, version)},CustomNameVisible:1b`;
  const title = (text: string, color: string) => `title @a actionbar {"text":"${safeName(who)} ${text}","color":"${color}"}`;
  switch (cmd.effect) {
    case 'zombies':
      return { now: [...Array.from({ length: Math.min(12, 2 * s) }, (_, i) => `execute at ${target} run summon minecraft:zombie ~${3 + (i % 3)} ~ ~${3 - (i % 4)} {${tag}}`), title('أرسل زومبي!', 'red')] };
    case 'boss':
      return { now: [`execute at ${target} run summon minecraft:ravager ~6 ~ ~6 {${tag},PersistenceRequired:1b}`, title('استدعى زعيماً!', 'dark_red')] };
    case 'storm':
      return { now: ['weather thunder', title('أطلق عاصفة!', 'gray')], revert: { afterMs: sec * 1000, commands: ['weather clear'] } };
    case 'clear-weather':
      return { now: ['weather clear', title('صفّى الجو', 'aqua')] };
    case 'obstacle':
      return { now: [`execute at ${target} run fill ^-1 ^ ^2 ^1 ^1 ^2 minecraft:cobweb replace minecraft:air`, title('وضع عوائق!', 'gold')] };
    case 'slow':
      return { now: [`effect give @a minecraft:slowness ${sec} ${Math.min(3, s - 1)} true`, title('أبطأ اللاعب', 'gray')] };
    case 'speed':
      return { now: [`effect give @a minecraft:speed ${sec} ${Math.min(4, s - 1)} true`, title('منح سرعة!', 'green')] };
    case 'heal':
      return { now: [`effect give @a minecraft:instant_health 1 ${Math.min(4, s - 1)} true`, `effect give @a minecraft:regeneration ${sec} 1 true`, title('عالج اللاعب', 'green')] };
    case 'ally':
      return { now: [`execute at ${target} run summon minecraft:iron_golem ~2 ~ ~2 {${tag},PlayerCreated:1b}`, title('انضم كحليف!', 'green')] };
    case 'low-gravity':
      return { now: [`attribute ${target} ${attr('gravity', version)} base set 0.02`, title('خفّض الجاذبية', 'light_purple')], revert: { afterMs: sec * 1000, commands: [`attribute @a ${attr('gravity', version)} base set 0.08`] } };
    case 'giant':
      return { now: [`attribute ${target} ${attr('scale', version)} base set ${Math.min(4, 1 + s * 0.5)}`, title('كبّر اللاعب!', 'light_purple')], revert: { afterMs: sec * 1000, commands: [`attribute @a ${attr('scale', version)} base set 1`] } };
    case 'celebrate':
      return { now: ['function batoot:celebrate', title('احتفل معك!', 'yellow')] };
    default:
      return null;
  }
}

/** وضع الطوارئ داخل Minecraft: إزالة كل ما استدعته المنصة وإرجاع القيم الطبيعية */
export function emergencyStop(version?: string): string[] {
  return ['kill @e[tag=batoot]', 'effect clear @a', 'weather clear', `attribute @a ${attr('gravity', version)} base set 0.08`, `attribute @a ${attr('scale', version)} base set 1`];
}
