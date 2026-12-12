import { GAME_MODULES } from './index';
import type { GameMeta } from './kit/types';

/** بيانات الألعاب فقط (بدون تشغيل) — آمنة للاستخدام داخل Worker أو Node */
export const GAME_META: Record<string, GameMeta> = Object.fromEntries(Object.entries(GAME_MODULES).map(([k, m]) => [k, m.meta]));
export { effectNames } from './index';
