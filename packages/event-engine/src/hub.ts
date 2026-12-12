import {
  engineSettingsSchema,
  SIM_GIFTS,
  type AlertCommand,
  type AlertRule,
  type CommandSummary,
  type ConnectionStatus,
  type ControlAction,
  type EffectCommand,
  type EngineMetrics,
  type EngineSettings,
  type HubGameState,
  type HubState,
  type LiveEvent,
  type PerfMode,
  type Platform,
  type Rule,
  type TeamConfig,
  ruleSchema,
  alertRuleSchema,
} from '@batoot/shared';
import { EffectScheduler } from './scheduler';
import { StatsTracker } from './stats';
import { AuditLog, CircuitBreaker, RateMeter, TtlSet, systemClock, type Clock } from './structures';
import { TeamManager } from './teams';
import { activations, describeTrigger } from './triggers';

export type IngestResult = 'accepted' | 'duplicate' | 'invalid' | 'stale';

type Events = {
  event: LiveEvent;
  effect: EffectCommand;
  alert: AlertCommand;
  control: { a: ControlAction; v?: unknown };
  state: HubState;
};

const TYPES = new Set(['gift', 'like', 'comment', 'follow', 'subscribe', 'share', 'donation', 'join', 'raid']);
const PLATFORMS = new Set(['tiktok', 'youtube', 'twitch', 'kick', 'streamlabs', 'simulator']);
const CTRL = /[\u0000-\u001F\u007F‎‏‪-‮⁦-⁩]/g;

/** تنظيف الحدث القادم من أي مصدر: لا نثق بأي مدخل خارجي */
export function sanitizeEvent(raw: unknown): LiveEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, any>;
  if (typeof r.id !== 'string' || !r.id || r.id.length > 200) return null;
  if (!TYPES.has(r.type) || !PLATFORMS.has(r.platform)) return null;
  if (!r.user || (typeof r.user.id !== 'string' && typeof r.user.id !== 'number')) return null;
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(CTRL, '').slice(0, max) : undefined);
  const num = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : undefined);
  const url = (v: unknown) => (typeof v === 'string' && /^(https?:\/\/|data:image\/)/.test(v) && v.length <= 4096 ? v : undefined);
  const e: LiveEvent = {
    id: r.id,
    platform: r.platform,
    type: r.type,
    user: { id: String(r.user.id).slice(0, 100), name: str(r.user.name, 40)?.trim() || 'مشاهد', avatarUrl: url(r.user.avatarUrl) },
    occurredAt: num(r.occurredAt, 0, 9e15),
    test: r.test === true,
    replayed: r.replayed === true,
  };
  if (r.type === 'gift') {
    const g = r.gift;
    if (!g || (typeof g.name !== 'string' && typeof g.id !== 'string')) return null;
    e.gift = {
      id: str(g.id ?? g.name, 80)!,
      name: str(g.name ?? g.id, 80)!,
      count: Math.round(num(g.count, 1, 100_000) ?? 1),
      unitValue: num(g.unitValue, 0, 10_000_000) ?? 0,
      imageUrl: url(g.imageUrl),
      streakId: str(g.streakId, 100),
      streakEnd: g.streakEnd === true,
    };
  }
  if (r.type === 'like') e.likes = Math.round(num(r.likes, 0, 1_000_000) ?? 1);
  if (r.text !== undefined) e.text = str(r.text, 500);
  if (r.amount && typeof r.amount.currency === 'string')
    e.amount = { value: num(r.amount.value, 0, 10_000_000) ?? 0, currency: r.amount.currency.slice(0, 3).toUpperCase() };
  if (r.tier !== undefined) e.tier = str(r.tier, 20);
  if (r.months !== undefined) e.months = num(r.months, 0, 1200);
  if (r.viewers !== undefined) e.viewers = num(r.viewers, 0, 10_000_000);
  if (r.team === 'helpers' || r.team === 'saboteurs') e.team = r.team;
  return e;
}

/**
 * محور الأحداث: استقبال ← تنظيف ← منع التكرار ← سلاسل الهدايا ← سياسة التأخير ← الفرق ← الإحصائيات
 * ← قواعد الربط ← جدولة التأثيرات. يعمل داخل Web Worker أو worker_threads بعيداً عن الرسوميات والصوت.
 */
export class EventHub {
  readonly clock: Clock;
  settings: EngineSettings;
  readonly teams = new TeamManager();
  readonly stats = new StatsTracker();
  readonly audit = new AuditLog();
  readonly scheduler: EffectScheduler;
  private dedup = new TtlSet(10 * 60_000, 50_000);
  private streaks = new Map<string, { count: number; at: number }>();
  private rules: Rule[] = [];
  private counters = new Map<string, number>();
  private alertRules: AlertRule[] = [];
  private alertCounters = new Map<string, number>();
  private breaker = new CircuitBreaker(8, 4000);
  private listeners: { [K in keyof Events]: Set<(v: Events[K]) => void> } = {
    event: new Set(),
    effect: new Set(),
    alert: new Set(),
    control: new Set(),
    state: new Set(),
  };
  private m = { received: 0, processed: 0, duplicates: 0, stale: 0, invalid: 0 };
  private evRate = new RateMeter();
  private effectConsumers = 0;
  private lastPrune = 0;
  private alertSeq = 0;
  private effectNames: Record<string, string> = {};
  paused = false;
  alertsMuted = false;
  volume = 0.8;
  perfMode: PerfMode = 'balanced';
  activeGame?: string;
  game?: HubGameState;
  connections = new Map<Platform, ConnectionStatus>();

  constructor(opts: { clock?: Clock; settings?: Partial<EngineSettings> } = {}) {
    this.clock = opts.clock ?? systemClock;
    this.settings = engineSettingsSchema.parse(opts.settings ?? {});
    this.scheduler = new EffectScheduler(
      this.clock,
      this.settings,
      (c) => this.deliverEffect(c),
      this.audit,
      () => this.effectConsumers > 0 && this.breaker.canPass(this.clock.now()),
    );
  }

  on<K extends keyof Events>(k: K, fn: (v: Events[K]) => void): () => void {
    this.listeners[k].add(fn as never);
    return () => this.listeners[k].delete(fn as never);
  }
  private emit<K extends keyof Events>(k: K, v: Events[K]) {
    for (const fn of this.listeners[k]) {
      try {
        fn(v);
      } catch (err) {
        // مستهلك معطوب لا يجب أن يوقف المحرك
        console.error('[hub] listener error', err);
      }
    }
  }

  /** عدد المستهلكين (الألعاب) المتصلين — بدونهم تنتظر التأثيرات ثم تنتهي صلاحيتها بدلاً من التراكم */
  setEffectConsumers(n: number) {
    const before = this.effectConsumers;
    this.effectConsumers = Math.max(0, n);
    if (this.effectConsumers > 0 && before === 0) this.breaker.success();
  }

  private deliverEffect(c: EffectCommand): boolean {
    if (this.effectConsumers <= 0) return false;
    this.emit('effect', c);
    return true;
  }

  /** نتيجة تنفيذ التأثير من اللعبة */
  ack(_id: string, ok: boolean) {
    if (ok) this.breaker.success();
    else {
      this.scheduler.counters.failed++;
      this.breaker.failure(this.clock.now());
    }
  }

  setSettings(s: Partial<EngineSettings>) {
    this.settings = engineSettingsSchema.parse({ ...this.settings, ...s });
    this.scheduler.configure(this.settings);
  }
  setRules(rules: unknown[]) {
    this.rules = rules.map((r) => ruleSchema.parse(r));
    this.counters.clear();
  }
  getRules(): Rule[] {
    return this.rules;
  }
  setTeams(cfg: Partial<TeamConfig>) {
    this.teams.configure(cfg);
  }
  setAlertRules(rules: unknown[]) {
    this.alertRules = rules.map((r) => alertRuleSchema.parse(r)).sort((a, b) => b.priority - a.priority);
    this.alertCounters.clear();
  }
  setEffectNames(names: Record<string, string>) {
    this.effectNames = names;
  }
  setConnection(s: ConnectionStatus) {
    this.connections.set(s.platform, s);
  }
  reportGameState(g: HubGameState) {
    this.game = g;
  }

  ingest(raw: unknown): IngestResult {
    const now = this.clock.now();
    this.m.received++;
    this.evRate.mark(now);
    const e = sanitizeEvent(raw);
    if (!e) {
      this.m.invalid++;
      this.audit.push({ at: now, kind: 'invalid', detail: 'حدث غير صالح رُفض' });
      return 'invalid';
    }
    if (this.dedup.has(e.id, now)) {
      this.m.duplicates++;
      this.audit.push({ at: now, kind: 'duplicate', detail: e.id });
      return 'duplicate';
    }
    this.dedup.add(e.id, now);
    e.receivedAt = now;

    let giftDelta = 0;
    if (e.type === 'gift' && e.gift) {
      if (e.gift.streakId) {
        const key = `${e.platform}:${e.gift.streakId}`;
        const prev = this.streaks.get(key)?.count ?? 0;
        giftDelta = Math.max(0, e.gift.count - prev);
        if (giftDelta === 0 && !e.gift.streakEnd) {
          this.m.duplicates++;
          this.audit.push({ at: now, kind: 'duplicate', detail: `تحديث سلسلة بدون هدايا جديدة ${key}` });
          return 'duplicate';
        }
        // نحتفظ بالسلسلة بعد نهايتها لدقيقتين: التحديثات المتأخرة خارج الترتيب لا تُحتسب مرة ثانية
        this.streaks.set(key, { count: Math.max(prev, e.gift.count), at: now });
      } else giftDelta = e.gift.count;
    }

    const age = e.occurredAt ? this.clock.wall() - e.occurredAt : 0;
    const stale = e.replayed === true || age > this.settings.maxEventAgeMs;
    if (stale) {
      this.m.stale++;
      this.audit.push({ at: now, kind: 'stale', detail: `${e.id} متأخر ${Math.round(age / 1000)} ث — سياسة: ${this.settings.staleEffects}` });
    }

    if (!e.team) e.team = this.teams.resolve(e);
    this.stats.board(e.test).add(e, giftDelta, now);
    this.m.processed++;
    const conn = this.connections.get(e.platform);
    if (conn) conn.lastEventAt = now;
    this.emit('event', e);

    if (!this.paused) {
      if (!stale && !this.alertsMuted) this.routeAlert(e, giftDelta);
      for (const r of this.rules) {
        if (!r.enabled) continue;
        if (r.team !== 'any' && e.team !== r.team) continue;
        if (r.platforms && !r.platforms.includes(e.platform)) continue;
        const n = activations(r.trigger, e, `${r.id}${e.test ? ':t' : ''}`, this.counters, giftDelta);
        if (n <= 0) continue;
        this.scheduler.enqueue({
          rule: r,
          activations: n,
          by: [e.user],
          sourceEventIds: [e.id],
          test: !!e.test,
          team: e.team,
          label: labelFor(e, r),
          receivedAt: now,
          stale,
        });
      }
    }
    return stale ? 'stale' : 'accepted';
  }

  private routeAlert(e: LiveEvent, giftDelta: number) {
    if (!this.alertRules.length) return;
    if (e.type === 'gift' && e.gift?.streakId && !e.gift.streakEnd) return; // تنبيه واحد لكل سلسلة عند نهايتها
    for (const r of this.alertRules) {
      if (!r.enabled) continue;
      const n = activations(r.trigger, e, `a:${r.id}${e.test ? ':t' : ''}`, this.alertCounters, e.type === 'gift' ? Math.max(giftDelta, 1) : giftDelta);
      if (n <= 0) continue;
      if (r.topGifterOnly && !this.stats.board(e.test).isTopGifter(e)) continue;
      const fill = (s: string) =>
        s
          .replaceAll('{name}', e.user.name)
          .replaceAll('{gift}', e.gift?.name ?? '')
          .replaceAll('{count}', String(e.gift?.count ?? e.likes ?? 1))
          .replaceAll('{amount}', e.amount ? `${e.amount.value} ${e.amount.currency}` : '');
      this.emit('alert', {
        id: `al${++this.alertSeq}`,
        design: r.design,
        viewer: e.user,
        title: fill(r.title),
        message: e.type === 'comment' || e.type === 'donation' ? e.text : undefined,
        durationMs: r.durationMs,
        volume: r.volume * this.volume,
        priority: r.priority,
        media: r.media,
        soundUrl: r.soundUrl,
        test: !!e.test,
      });
      return;
    }
  }

  tick() {
    const now = this.clock.now();
    this.scheduler.tick();
    if (now - this.lastPrune > 10_000) {
      this.lastPrune = now;
      for (const [k, v] of this.streaks) if (now - v.at > 120_000) this.streaks.delete(k);
    }
  }

  control(a: ControlAction, v?: unknown) {
    const now = this.clock.now();
    switch (a) {
      case 'panic': {
        this.paused = true;
        const n = this.scheduler.clear();
        this.audit.push({ at: now, kind: 'panic', detail: `إيقاف طوارئ — حُذف ${n} تأثير من الطابور` });
        break;
      }
      case 'resume':
        this.paused = false;
        break;
      case 'alerts.mute':
        this.alertsMuted = true;
        break;
      case 'alerts.unmute':
        this.alertsMuted = false;
        break;
      case 'volume':
        this.volume = Math.min(1, Math.max(0, Number(v) || 0));
        break;
      case 'perf.mode':
        if (v === 'economy' || v === 'balanced' || v === 'pro') this.perfMode = v;
        break;
      case 'game.select':
        this.activeGame = typeof v === 'string' ? v : undefined;
        break;
      case 'effect.test': {
        const o = (v ?? {}) as { effect?: string; strength?: number; durationMs?: number };
        if (!o.effect) return;
        const rule = ruleSchema.parse({
          id: `test:${o.effect}`,
          trigger: { kind: 'follow' },
          effect: { id: o.effect, strength: o.strength ?? 1, durationMs: o.durationMs ?? 5000 },
          priority: 10,
          combine: 'separate',
        });
        this.scheduler.enqueue({
          rule,
          activations: 1,
          by: [{ id: 'tester', name: 'اختبار' }],
          sourceEventIds: [],
          test: true,
          label: 'اختبار',
          receivedAt: now,
          stale: false,
        });
        break;
      }
      case 'gift.test': {
        const o = (v ?? {}) as { gift?: string; count?: number };
        const g = SIM_GIFTS.find((x) => x.id === o.gift) ?? SIM_GIFTS[0];
        this.ingest({
          id: `test:${now}:${Math.random().toString(36).slice(2)}`,
          platform: 'simulator',
          type: 'gift',
          user: { id: 'tester', name: 'اختبار' },
          gift: { id: g.id, name: g.id, count: o.count ?? 1, unitValue: g.value },
          test: true,
        });
        break;
      }
    }
    this.emit('control', { a, v });
  }

  metrics(): EngineMetrics {
    const now = this.clock.now();
    const s = this.scheduler;
    return {
      received: this.m.received,
      processed: this.m.processed,
      duplicates: this.m.duplicates,
      stale: this.m.stale,
      dropped: s.counters.dropped + this.m.invalid,
      merged: s.counters.merged,
      executed: s.counters.executed,
      failed: s.counters.failed,
      expired: s.counters.expired,
      queueDepth: s.depth,
      latencyP50: round(s.latency.percentile(50)),
      latencyP95: round(s.latency.percentile(95)),
      latencyMax: round(s.latency.max),
      heldWaitP95: round(s.heldWait.percentile(95)),
      eventsPerSec: this.evRate.perSecond(now),
      effectsPerSec: s.rate.perSecond(now),
    };
  }

  commands(): CommandSummary[] {
    return this.rules
      .filter((r) => r.enabled)
      .map((r) => {
        const want = r.trigger.kind === 'gift' ? r.trigger.gift?.toLowerCase() : undefined;
        const sim = want ? SIM_GIFTS.find((g) => g.id.toLowerCase() === want) : undefined;
        return {
          ruleId: r.id,
          trigger: describeTrigger(r.trigger),
          effect: r.name || this.effectNames[r.effect.id] || r.effect.id,
          team: r.team,
          giftIcon: sim?.icon,
          lastFiredAt: this.scheduler.lastFiredByRule.get(r.id),
        };
      });
  }

  snapshot(): HubState {
    return {
      connections: [...this.connections.values()],
      live: this.stats.live.snapshot(),
      test: this.stats.test.snapshot(),
      game: this.game,
      commands: this.commands(),
      paused: this.paused,
      alertsMuted: this.alertsMuted,
      volume: this.volume,
      perfMode: this.perfMode,
      activeGame: this.activeGame,
      metrics: this.metrics(),
    };
  }

  publishState() {
    this.emit('state', this.snapshot());
  }
}

function round(n: number) {
  return Math.round(n * 10) / 10;
}

function labelFor(e: LiveEvent, r: Rule): string {
  switch (e.type) {
    case 'gift':
      return e.gift?.name ?? 'هدية';
    case 'like':
      return r.trigger.kind === 'likes' ? `${r.trigger.every} تكبيسة` : 'تكبيس';
    case 'follow':
      return 'متابعة';
    case 'share':
      return 'مشاركة';
    case 'subscribe':
      return 'اشتراك';
    case 'comment':
      return `«${(e.text ?? '').slice(0, 24)}»`;
    case 'donation':
      return e.amount ? `${e.amount.value} ${e.amount.currency}` : 'دعم';
    case 'raid':
      return 'غارة';
    default:
      return e.type;
  }
}
