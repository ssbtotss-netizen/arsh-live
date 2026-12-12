import type { EffectCommand, LiveEvent } from '@batoot/shared';

export * from './manifest';
export type { EffectCommand, LiveEvent } from '@batoot/shared';

/** الواجهة التي يحصل عليها كود الإضافة — مقيدة بالصلاحيات المعلنة في batoot-gaming.json */
export interface PluginApi {
  /** إطلاق تأثير معرّف في نفس الإضافة */
  trigger(effect: string, opts?: { strength?: number; durationMs?: number }): void;
  log(message: string): void;
  overlay: { flash(color: string, ms: number): void; text(text: string, ms: number): void };
  audio: { play(name: string): void };
  /** متاح فقط مع صلاحية rcon */
  rcon?: { command(cmd: string): Promise<string> };
  storage: { get<T>(key: string): T | undefined; set(key: string, value: unknown): void };
}

export interface PluginDefinition {
  effects: Record<string, (cmd: EffectCommand, api: PluginApi) => void | Promise<void>>;
  onEvent?(e: LiveEvent, api: PluginApi): void;
  onStart?(api: PluginApi): void | Promise<void>;
  onStop?(api: PluginApi): void | Promise<void>;
}

export function definePlugin(def: PluginDefinition): PluginDefinition {
  if (!def || typeof def.effects !== 'object') throw new Error('definePlugin: effects مطلوبة');
  return def;
}
