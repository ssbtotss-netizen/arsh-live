/**
 * النموذج الموحّد لأحداث البث في بطوط قيمنق.
 * كل منصة (TikTok / YouTube / Twitch / Kick) تُحوَّل أحداثها إلى LiveEvent قبل دخول المحرك.
 */
export type Platform = 'tiktok' | 'youtube' | 'twitch' | 'kick' | 'streamlabs' | 'simulator';
export const LIVE_PLATFORMS = ['tiktok', 'youtube', 'twitch', 'kick'] as const;

export type LiveEventType =
  | 'gift'
  | 'like'
  | 'comment'
  | 'follow'
  | 'subscribe'
  | 'share'
  | 'donation'
  | 'join'
  | 'raid';

export type Team = 'helpers' | 'saboteurs';

export interface Viewer {
  id: string;
  name: string;
  /** يُعرض فقط إذا أرسلته المنصة وسمح صانع المحتوى بعرض الصور */
  avatarUrl?: string;
}

export interface GiftInfo {
  id: string;
  name: string;
  /** العدد التراكمي داخل السلسلة (streak) أو عدد الهدايا في الحدث */
  count: number;
  /** قيمة الهدية الواحدة بعملة المنصة (عملات TikTok، Kicks، Bits ...) */
  unitValue: number;
  imageUrl?: string;
  /** معرّف سلسلة الهدايا المتكررة (TikTok) لحساب الفرق بدل تكرار العدّ */
  streakId?: string;
  streakEnd?: boolean;
}

export interface LiveEvent {
  /** معرّف فريد عالمياً: `${platform}:${platformEventId}` — أساس منع التكرار */
  id: string;
  platform: Platform;
  type: LiveEventType;
  user: Viewer;
  /** وقت الحدث حسب المنصة (epoch ms) إن توفر */
  occurredAt?: number;
  /** يضعه المحرك عند الاستلام (ساعة monotonic بالمللي ثانية) */
  receivedAt?: number;
  gift?: GiftInfo;
  likes?: number;
  text?: string;
  amount?: { value: number; currency: string };
  tier?: string;
  months?: number;
  viewers?: number;
  /** أحداث المحاكي التجريبية لا تُحسب في الإحصائيات الحقيقية */
  test?: boolean;
  /** حدث أُعيد إرساله بعد انقطاع الاتصال */
  replayed?: boolean;
  team?: Team;
}

export interface EffectCommand {
  id: string;
  effect: string;
  strength: number;
  durationMs: number;
  repeatIndex: number;
  repeatTotal: number;
  team?: Team;
  /** المساهمون في التأثير (بعد دمج الهدايا المتتالية) */
  by: Viewer[];
  sourceEventIds: string[];
  ruleId: string;
  params?: Record<string, unknown>;
  test: boolean;
  /** وقت الإصدار بساعة monotonic */
  issuedAt: number;
  label?: string;
}

export type ConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error'
  | 'disabled'
  | 'needs_config';

export interface ConnectionStatus {
  platform: Platform;
  state: ConnectionState;
  detail?: string;
  since: number;
  lastEventAt?: number;
  reconnects: number;
}

/** قيمة الحدث بوحدة موحّدة تقريبية (لترتيب الداعمين) */
export function eventValue(e: LiveEvent): number {
  if (e.type === 'gift' && e.gift) return Math.max(0, e.gift.count) * Math.max(0, e.gift.unitValue);
  if (e.type === 'donation' && e.amount) return e.amount.value;
  if (e.type === 'subscribe') return 100;
  return 0;
}
