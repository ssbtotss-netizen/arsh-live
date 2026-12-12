import { z } from 'zod';
import type { ConnectionStatus, EffectCommand, LiveEvent, Team, Viewer } from './events';
import type { OverlayConfig } from './schemas';
import { triggerSchema } from './rules';

/**
 * بروتوكول «المحور» (Hub): المحرك يعمل في عامل مستقل (Worker) ويرسل الرسائل
 * للألعاب والأوفرلاي والتنبيهات ولوحة الجوال عبر WebSocket محلي أو BroadcastChannel.
 */
export type HubRole = 'control' | 'game' | 'overlay' | 'alerts' | 'remote';

export interface SupporterEntry {
  id: string;
  name: string;
  avatarUrl?: string;
  value: number;
  gifts: number;
  likes: number;
  team?: Team;
}

export interface HubGameState {
  gameId: string;
  running: boolean;
  level: number;
  levelName?: string;
  score: number;
  hp?: number;
  maxHp?: number;
  timeLeftMs?: number;
  wins: number;
  losses: number;
  bestPlayer?: { name: string; avatarUrl?: string; points: number };
  goals?: { label: string; current: number; target: number }[];
  players?: { name: string; avatarUrl?: string; points: number; team?: Team }[];
}

export interface EngineMetrics {
  received: number;
  processed: number;
  duplicates: number;
  stale: number;
  dropped: number;
  merged: number;
  executed: number;
  failed: number;
  expired: number;
  queueDepth: number;
  latencyP50: number;
  latencyP95: number;
  latencyMax: number;
  /** انتظار مقصود (فترات الانتظار) p95 */
  heldWaitP95: number;
  eventsPerSec: number;
  effectsPerSec: number;
}

export interface Totals {
  likes: number;
  gifts: number;
  giftValue: number;
  follows: number;
  comments: number;
  shares: number;
  subs: number;
}

export interface CommandSummary {
  ruleId: string;
  trigger: string;
  effect: string;
  team: 'any' | Team;
  giftIcon?: string;
  giftImage?: string;
  lastFiredAt?: number;
}

export interface Board {
  totals: Totals;
  topSupporters: SupporterEntry[];
  topTappers: SupporterEntry[];
  teams: Record<Team, { score: number; members: SupporterEntry[] }>;
  lastSupporter?: SupporterEntry & { gift?: string };
  lastFollower?: Viewer & { at: number };
}

export interface HubState {
  connections: ConnectionStatus[];
  /** إحصائيات البث الحقيقي فقط */
  live: Board;
  /** إحصائيات المحاكي — منفصلة تماماً ولا تُدمج مع الحقيقية */
  test: Board;
  game?: HubGameState;
  commands: CommandSummary[];
  paused: boolean;
  alertsMuted: boolean;
  volume: number;
  perfMode: PerfMode;
  activeGame?: string;
  metrics: EngineMetrics;
}

export type PerfMode = 'economy' | 'balanced' | 'pro';

export type ControlAction =
  | 'panic'
  | 'resume'
  | 'game.start'
  | 'game.stop'
  | 'game.reset'
  | 'game.select'
  | 'alerts.mute'
  | 'alerts.unmute'
  | 'alerts.skip'
  | 'volume'
  | 'overlay.switch'
  | 'effect.test'
  | 'gift.test'
  | 'perf.mode';

export interface AlertCommand {
  id: string;
  design: string;
  viewer: Viewer;
  title: string;
  message?: string;
  durationMs: number;
  volume: number;
  priority: number;
  media?: { url: string; kind: 'video' | 'image' };
  soundUrl?: string;
  test: boolean;
}

export type HubMessage =
  | { t: 'hello'; role: HubRole; token?: string; client?: string }
  | { t: 'welcome'; role: HubRole; hubVersion: string }
  | { t: 'event'; e: LiveEvent }
  | { t: 'effect'; c: EffectCommand }
  | { t: 'alert'; a: AlertCommand }
  | { t: 'state'; s: HubState }
  | { t: 'gameState'; g: HubGameState }
  | { t: 'ack'; id: string; ok: boolean; reason?: string }
  | { t: 'control'; a: ControlAction; v?: unknown }
  | { t: 'overlayConfig'; id: string; config: OverlayConfig }
  | { t: 'error'; message: string };

export const alertRuleSchema = z.object({
  id: z.string().min(1).max(64),
  enabled: z.boolean().default(true),
  trigger: triggerSchema,
  /** معرّف تصميم من مكتبة التنبيهات أو custom عند رفع ملف خاص */
  design: z.string().min(1).max(64),
  media: z.object({ url: z.string().max(2048), kind: z.enum(['video', 'image']) }).optional(),
  soundUrl: z.string().max(2048).optional(),
  durationMs: z.number().int().min(1000).max(60_000).default(5000),
  volume: z.number().min(0).max(1).default(0.8),
  priority: z.number().int().min(1).max(10).default(5),
  /** نص العنوان: {name} {gift} {count} {amount} */
  title: z.string().max(120).default('{name}'),
  /** تشغيل التنبيه فقط لأعلى داعم */
  topGifterOnly: z.boolean().default(false),
});
export type AlertRule = z.infer<typeof alertRuleSchema>;

export const HUB_VERSION = '0.1.0';
export const DEFAULT_HUB_PORT = 47821;

/** أوامر الاستوديو ولوحة التحكم للمحور (نفس الصيغة في المتصفح وبرنامج الكمبيوتر) */
export type SimAction =
  | 'gift' | 'streak' | 'likes' | 'comment' | 'follow' | 'share' | 'subscribe'
  | 'donation' | 'join' | 'multi' | 'disconnect' | 'reconnect' | 'flood';

export type StudioCommand =
  | { t: 'cmd'; c: 'setRules'; rules: unknown[] }
  | { t: 'cmd'; c: 'setAlertRules'; rules: unknown[] }
  | { t: 'cmd'; c: 'setTeams'; teams: Record<string, unknown> }
  | { t: 'cmd'; c: 'setSettings'; settings: Record<string, unknown> }
  | { t: 'cmd'; c: 'setGame'; gameId: string; effectNames: Record<string, string> }
  | { t: 'cmd'; c: 'consumers'; n: number }
  | { t: 'cmd'; c: 'sim'; action: SimAction; args?: Record<string, unknown> }
  | { t: 'cmd'; c: 'stress'; eventsPerSecond: number; durationMs: number }
  | { t: 'cmd'; c: 'audit' }
  | { t: 'cmd'; c: 'ingest'; event: unknown }
  | { t: 'cmd'; c: 'resetTest' }
  | { t: 'cmd'; c: 'connection'; status: ConnectionStatus };

export type StudioEvent =
  | { t: 'audit'; items: { at: number; kind: string; detail: string }[] }
  | { t: 'stress'; report: unknown }
  | { t: 'stressProgress'; p: number }
  | { t: 'sim'; offline: boolean; backlog: number };

export type AnyHubMessage = HubMessage | StudioCommand | StudioEvent;
