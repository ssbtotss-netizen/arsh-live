import type { EffectCommand, HubGameState, LiveEvent, PerfMode, RuleInput, Team, TeamConfig } from '@batoot/shared';
import type { Audio } from './audio';
import type { Input } from './input';
import type { Fx } from './fx';
import type { BoardEntry, Hud } from './hud';

export type L = { ar: string; en: string };
export type Difficulty = 'easy' | 'normal' | 'hard' | 'extreme';
export const DIFFICULTY_MUL: Record<Difficulty, number> = { easy: 0.6, normal: 1, hard: 1.4, extreme: 1.9 };

export interface EffectDef {
  id: string;
  name: L;
  team: Team | 'neutral';
  description: L;
  defaultDurationMs: number;
}

export interface GameMeta {
  id: string;
  name: L;
  tagline: L;
  accent: string;
  effects: EffectDef[];
  controls: L;
  presets: { id: string; name: L; rules: RuleInput[]; teams?: Partial<TeamConfig> }[];
}

export interface View {
  w: number;
  h: number;
  portrait: boolean;
}

export interface GameContext {
  view: View;
  lang: 'ar' | 'en';
  difficulty: Difficulty;
  perf: PerfMode;
  showAvatars: boolean;
  audio: Audio;
  input: Input;
  fx: Fx;
  hud: Hud;
  /** نقاط مساهمة المشاهدين في هذه الجلسة */
  credit(by: { id: string; name: string; avatarUrl?: string }[], points: number, team?: Team): void;
  /** أعلى المساهمين في الجلسة */
  board(n: number, team?: Team): BoardEntry[];
  /** شريط الأحداث في اللعبة */
  toast(text: string, color?: string, avatar?: { name: string; avatarUrl?: string }): void;
  banner(text: string, color?: string, sub?: string): void;
  t(l: L): string;
  /** نتيجة الجولة لعدّاد الفوز والخسارة */
  finish(result: 'win' | 'loss', opts?: { restart?: boolean }): void;
}

export interface GameAction {
  id: string;
  name: L;
  run(): void;
}

export interface GameInstance {
  /** أزرار إضافية تظهر في لوحة الاختبار (مثل إضافة بطات تجريبية) */
  actions?: GameAction[];
  update(dt: number): void;
  render(g: CanvasRenderingContext2D): void;
  /** يرجع false إذا تعذر تطبيق التأثير (مثلاً زعيم موجود مسبقاً) */
  applyEffect(cmd: EffectCommand): boolean;
  onEvent?(e: LiveEvent): void;
  /** إيقاف كل التأثيرات الجارية فوراً (وضع الطوارئ) دون إغلاق اللعبة */
  clearEffects(): void;
  reset(): void;
  state(): Omit<HubGameState, 'gameId' | 'wins' | 'losses' | 'bestPlayer'>;
  resize?(view: View): void;
}

export interface GameModule {
  meta: GameMeta;
  create(ctx: GameContext): GameInstance;
}
