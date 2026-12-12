import { duckDash } from './duck-dash';
import { neonRush } from './neon-rush';
import { zombieEscape } from './zombie-escape';
import type { GameModule } from './kit/types';

export * from './kit/types';
export { GameHost, type HostOptions, type HostStats } from './kit/host';
export { Audio, type SfxName } from './kit/audio';
export { AvatarCache, FONT } from './kit/fx';
export { neonRush, duckDash, zombieEscape };

export const GAME_MODULES: Record<string, GameModule> = {
  'neon-rush': neonRush,
  'duck-dash': duckDash,
  'zombie-escape': zombieEscape,
};

/** أسماء التأثيرات لكل لعبة (تُستخدم في محرك الأحداث وأوفرلاي قائمة الهدايا) */
export function effectNames(gameId: string, lang: 'ar' | 'en' = 'ar'): Record<string, string> {
  const m = GAME_MODULES[gameId];
  if (!m) return {};
  return Object.fromEntries(m.meta.effects.map((e) => [e.id, e.name[lang]]));
}
export { AlertPlayer, ALERT_DESIGNS, type AlertDesign } from './alerts';
