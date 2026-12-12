import type { EffectCommand, EngineSettings, Rule, Team, Viewer } from '@batoot/shared';
import { AuditLog, Clock, Heap, LatencyWindow, RateMeter, TokenBucket } from './structures';

export interface EffectIntent {
  rule: Rule;
  /** عدد مرات تفعيل المحفّز في هذا الحدث */
  activations: number;
  by: Viewer[];
  sourceEventIds: string[];
  test: boolean;
  team?: Team;
  label: string;
  /** وقت استلام الحدث الأصلي (monotonic) لحساب زمن الاستجابة */
  receivedAt: number;
  stale: boolean;
}

interface Item {
  key: string;
  id: string;
  rule: Rule;
  priority: number;
  strength: number;
  repeat: number;
  repeatIndex: number;
  activations: number;
  by: Viewer[];
  sourceEventIds: string[];
  test: boolean;
  team?: Team;
  label: string;
  receivedAt: number;
  notBefore: number;
  expiresAt: number;
  seq: number;
  /** أُوقف عمداً بسبب فترة انتظار القاعدة أو حدها بالدقيقة */
  held?: boolean;
}

export interface SchedulerCounters {
  executed: number;
  failed: number;
  merged: number;
  dropped: number;
  expired: number;
}

/**
 * جدولة التأثيرات: طابور أولويات محدود + دمج + فترات انتظار + حد أقصى بالدقيقة
 * + تحديد معدل عام + صلاحية زمنية. كل التوقيت بساعة monotonic ولا يرتبط بالإطارات أو بوصول الأحداث.
 */
export class EffectScheduler {
  private ready = new Heap<Item>((a, b) => (a.priority !== b.priority ? a.priority > b.priority : a.seq < b.seq));
  private delayed: Item[] = [];
  private open = new Map<string, Item>();
  private lastFire = new Map<string, number>();
  private minuteLog = new Map<string, number[]>();
  private bucket: TokenBucket;
  private seq = 0;
  counters: SchedulerCounters = { executed: 0, failed: 0, merged: 0, dropped: 0, expired: 0 };
  /** زمن الاستجابة الفعلي (بدون الانتظار المقصود لفترات القواعد) */
  latency = new LatencyWindow();
  /** الانتظار المقصود بسبب فترات الانتظار والحدود */
  heldWait = new LatencyWindow();
  rate = new RateMeter();
  /** آخر تنفيذ لكل قاعدة — لعرضه في أوفرلاي قائمة الهدايا */
  lastFiredByRule = new Map<string, number>();

  constructor(
    private clock: Clock,
    private settings: EngineSettings,
    private deliver: (c: EffectCommand) => boolean,
    private audit: AuditLog,
    private gate: () => boolean = () => true,
  ) {
    this.bucket = new TokenBucket(settings.maxEffectsPerSecond, Math.max(1, Math.ceil(settings.maxEffectsPerSecond)), clock.now());
  }

  configure(settings: EngineSettings) {
    this.settings = settings;
    this.bucket.configure(settings.maxEffectsPerSecond, Math.max(1, Math.ceil(settings.maxEffectsPerSecond)));
  }

  get depth() {
    return this.ready.size + this.delayed.length;
  }

  enqueue(intent: EffectIntent): 'queued' | 'merged' | 'dropped' {
    const now = this.clock.now();
    const r = intent.rule;
    if (intent.stale && this.settings.staleEffects === 'drop') {
      this.counters.dropped++;
      return 'dropped';
    }
    const combine = intent.stale && this.settings.staleEffects === 'merge' ? 'strength' : r.combine;
    const key = `${intent.stale ? 'stale:' : ''}${r.id}${intent.test ? ':test' : ''}`;
    const cap = this.settings.maxMergedStrength;

    if (combine === 'separate') {
      const n = Math.min(intent.activations, 50);
      if (intent.activations > n) this.counters.dropped += intent.activations - n;
      let out: 'queued' | 'dropped' = 'dropped';
      for (let i = 0; i < n; i++) if (this.admit(this.make(intent, key, r.effect.strength, r.effect.repeat, now))) out = 'queued';
      return out;
    }

    const existing = this.open.get(key);
    if (existing) {
      if (combine === 'strength') existing.strength = Math.min(cap, existing.strength + r.effect.strength * intent.activations);
      else existing.repeat = Math.min(50, existing.repeat + r.effect.repeat * intent.activations);
      existing.activations += intent.activations;
      mergeViewers(existing.by, intent.by);
      for (const id of intent.sourceEventIds) if (existing.sourceEventIds.length < 50) existing.sourceEventIds.push(id);
      existing.expiresAt = now + this.settings.effectTtlMs;
      existing.label = intent.label;
      this.counters.merged++;
      return 'merged';
    }
    const strength = combine === 'strength' ? Math.min(cap, r.effect.strength * intent.activations) : r.effect.strength;
    const repeat = combine === 'repeat' ? Math.min(50, r.effect.repeat * intent.activations) : r.effect.repeat;
    const item = this.make(intent, key, strength, repeat, now);
    if (!this.admit(item)) return 'dropped';
    this.open.set(key, item);
    return 'queued';
  }

  private make(intent: EffectIntent, key: string, strength: number, repeat: number, now: number): Item {
    const seq = ++this.seq;
    return {
      key,
      id: `fx${seq}`,
      seq,
      rule: intent.rule,
      priority: intent.rule.priority,
      strength,
      repeat,
      repeatIndex: 0,
      activations: intent.activations,
      by: intent.by.slice(0, 20),
      sourceEventIds: intent.sourceEventIds.slice(0, 50),
      test: intent.test,
      team: intent.team,
      label: intent.label,
      receivedAt: intent.receivedAt,
      notBefore: now,
      expiresAt: now + this.settings.effectTtlMs,
    };
  }

  /** الضغط العكسي: عند امتلاء الطابور نُسقط الأقل أولوية بدلاً من تجميد البث */
  private admit(item: Item): boolean {
    if (this.depth >= this.settings.maxQueue) {
      let victim: Item | undefined;
      for (const x of [...this.ready.toArray(), ...this.delayed]) {
        if (x.repeatIndex > 0) continue;
        if (!victim || x.priority < victim.priority || (x.priority === victim.priority && x.seq < victim.seq)) victim = x;
      }
      if (victim && victim.priority < item.priority) {
        this.removeItem(victim);
        this.counters.dropped++;
        this.audit.push({ at: this.clock.now(), kind: 'shed', detail: `${victim.rule.id} (p${victim.priority}) أُسقط لصالح ${item.rule.id} (p${item.priority})` });
      } else {
        this.counters.dropped++;
        this.audit.push({ at: this.clock.now(), kind: 'dropped', detail: `الطابور ممتلئ — أُسقط ${item.rule.id}` });
        return false;
      }
    }
    this.ready.push(item);
    return true;
  }

  private removeItem(it: Item) {
    if (!this.ready.remove((x) => x === it)) {
      const i = this.delayed.indexOf(it);
      if (i >= 0) this.delayed.splice(i, 1);
    }
    if (this.open.get(it.key) === it) this.open.delete(it.key);
  }

  private insertDelayed(it: Item) {
    let lo = 0;
    let hi = this.delayed.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.delayed[mid].notBefore <= it.notBefore) lo = mid + 1;
      else hi = mid;
    }
    this.delayed.splice(lo, 0, it);
  }

  tick() {
    const now = this.clock.now();
    while (this.delayed.length && this.delayed[0].notBefore <= now) this.ready.push(this.delayed.shift()!);
    let guard = 0;
    while (this.ready.size && guard++ < 512) {
      const it = this.ready.peek()!;
      if (it.expiresAt < now) {
        this.ready.pop();
        if (this.open.get(it.key) === it) this.open.delete(it.key);
        this.counters.expired++;
        this.audit.push({ at: now, kind: 'expired', detail: `${it.rule.id} انتهت صلاحيته في الطابور` });
        continue;
      }
      if (!this.settings.effectsEnabled || !this.gate()) break;
      const r = it.rule;
      if (it.repeatIndex === 0) {
        const cdEnd = (this.lastFire.get(r.id) ?? -Infinity) + r.cooldownMs;
        if (cdEnd > now) {
          this.ready.pop();
          it.held = true;
          it.notBefore = cdEnd;
          this.insertDelayed(it);
          continue;
        }
        if (r.maxPerMinute > 0) {
          const log = (this.minuteLog.get(r.id) ?? []).filter((t) => t > now - 60_000);
          this.minuteLog.set(r.id, log);
          if (log.length >= r.maxPerMinute) {
            this.ready.pop();
            it.held = true;
            it.notBefore = log[0] + 60_000;
            this.insertDelayed(it);
            continue;
          }
        }
      }
      if (!this.bucket.take(now)) break;
      this.ready.pop();
      if (it.repeatIndex === 0) {
        if (this.open.get(it.key) === it) this.open.delete(it.key);
        this.lastFire.set(r.id, now);
        this.lastFiredByRule.set(r.id, now);
        if (r.maxPerMinute > 0) this.minuteLog.get(r.id)!.push(now);
      }
      const cmd: EffectCommand = {
        id: `${it.id}.${it.repeatIndex}`,
        effect: r.effect.id,
        strength: Math.round(it.strength * 100) / 100,
        durationMs: r.effect.durationMs,
        repeatIndex: it.repeatIndex,
        repeatTotal: it.repeat,
        team: it.team,
        by: it.by,
        sourceEventIds: it.sourceEventIds,
        ruleId: r.id,
        params: r.effect.params,
        test: it.test,
        issuedAt: now,
        label: it.activations > 1 ? `${it.label} ×${it.activations}` : it.label,
      };
      let ok = false;
      try {
        ok = this.deliver(cmd);
      } catch {
        ok = false;
      }
      if (ok) {
        this.counters.executed++;
        this.rate.mark(now);
        if (it.repeatIndex === 0) (it.held ? this.heldWait : this.latency).add(now - it.receivedAt);
      } else {
        this.counters.failed++;
        this.audit.push({ at: now, kind: 'failed', detail: `تعذر تسليم ${cmd.effect} (${cmd.id})` });
      }
      if (it.repeatIndex + 1 < it.repeat) {
        const next: Item = { ...it, repeatIndex: it.repeatIndex + 1, notBefore: now + r.effect.repeatIntervalMs };
        next.expiresAt = next.notBefore + this.settings.effectTtlMs;
        this.insertDelayed(next);
      }
    }
  }

  /** وضع الطوارئ: إفراغ الطابور فوراً */
  clear(): number {
    const n = this.depth;
    this.ready.clear();
    this.delayed = [];
    this.open.clear();
    this.counters.dropped += n;
    return n;
  }
}

function mergeViewers(into: Viewer[], add: Viewer[]) {
  for (const v of add) {
    if (into.length >= 20) return;
    if (!into.some((x) => x.id === v.id)) into.push(v);
  }
}
