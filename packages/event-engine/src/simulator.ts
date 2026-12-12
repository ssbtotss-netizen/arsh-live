import { SIM_GIFTS, SIM_VIEWER_NAMES, type EngineMetrics, type LiveEvent, type Viewer } from '@batoot/shared';
import type { Clock } from './structures';

export interface Ingestor {
  ingest(e: unknown): unknown;
  metrics(): EngineMetrics;
}

type Partial2 = Omit<LiveEvent, 'id' | 'platform' | 'user'> & { user?: Viewer };

/**
 * محاكي البث: كل الأحداث تحمل test=true و platform=simulator ولا تدخل الإحصائيات الحقيقية.
 */
export class Simulator {
  private seq = 0;
  private offline = false;
  private backlog: LiveEvent[] = [];
  readonly session = Math.random().toString(36).slice(2, 8);
  sent = 0;

  constructor(
    private hub: Ingestor,
    private clock: Clock,
  ) {}

  viewer(i?: number): Viewer {
    const n = SIM_VIEWER_NAMES.length;
    const idx = i ?? Math.floor(Math.random() * n);
    return { id: `sim-${idx}`, name: `${SIM_VIEWER_NAMES[idx % n]}${idx >= n ? ' ' + Math.floor(idx / n) : ''}` };
  }

  private send(p: Partial2): LiveEvent {
    const e = {
      id: `sim:${this.session}:${++this.seq}`,
      platform: 'simulator',
      occurredAt: this.clock.wall(),
      ...p,
      user: p.user ?? this.viewer(),
      test: true,
    } as LiveEvent;
    if (this.offline) this.backlog.push(e);
    else {
      this.hub.ingest(e);
      this.sent++;
    }
    return e;
  }

  gift(giftId: string, count = 1, user?: Viewer) {
    const g = SIM_GIFTS.find((x) => x.id.toLowerCase() === giftId.toLowerCase()) ?? SIM_GIFTS[0];
    return this.send({ type: 'gift', user, gift: { id: g.id, name: g.id, count, unitValue: g.value } });
  }

  /** سلسلة هدايا متكررة: تحديثات تراكمية بنفس المعرّف ثم نهاية السلسلة */
  giftStreak(giftId: string, total: number, user?: Viewer): LiveEvent[] {
    const g = SIM_GIFTS.find((x) => x.id.toLowerCase() === giftId.toLowerCase()) ?? SIM_GIFTS[0];
    const u = user ?? this.viewer();
    const streakId = `st-${this.session}-${++this.seq}`;
    const out: LiveEvent[] = [];
    for (let c = 1; c <= total; c++)
      out.push(this.send({ type: 'gift', user: u, gift: { id: g.id, name: g.id, count: c, unitValue: g.value, streakId, streakEnd: c === total } }));
    return out;
  }

  likes(n: number, user?: Viewer) {
    return this.send({ type: 'like', likes: n, user });
  }
  comment(text: string, user?: Viewer) {
    return this.send({ type: 'comment', text, user });
  }
  follow(user?: Viewer) {
    return this.send({ type: 'follow', user });
  }
  share(user?: Viewer) {
    return this.send({ type: 'share', user });
  }
  subscribe(user?: Viewer) {
    return this.send({ type: 'subscribe', tier: '1', months: 1, user });
  }
  join(user?: Viewer) {
    return this.send({ type: 'join', user });
  }
  donation(value: number, currency = 'SAR', text?: string, user?: Viewer) {
    return this.send({ type: 'donation', amount: { value, currency }, text, user });
  }

  /** هدايا مختلفة في نفس اللحظة من مشاهدين مختلفين */
  multi(list: { gift: string; count: number }[]) {
    return list.map((x, i) => this.gift(x.gift, x.count, this.viewer(i)));
  }

  /** إعادة إرسال حدث بنفس المعرّف (لاختبار منع التكرار) */
  resend(e: LiveEvent) {
    this.hub.ingest(e);
    this.sent++;
  }

  /** محاكاة انقطاع الاتصال: الأحداث تتراكم ولا تصل */
  disconnect() {
    this.offline = true;
  }
  get isOffline() {
    return this.offline;
  }
  get backlogSize() {
    return this.backlog.length;
  }

  /** إعادة الاتصال: المنصة تعيد إرسال المتراكم بوسم replayed وتأخير زمني حقيقي */
  reconnect(delayMs = 30_000) {
    this.offline = false;
    const items = this.backlog.splice(0);
    for (const e of items) {
      this.hub.ingest({ ...e, replayed: true, occurredAt: (e.occurredAt ?? this.clock.wall()) - delayMs });
      this.sent++;
    }
    return items.length;
  }

  /** دفعة عشوائية واقعية لاختبار الضغط */
  batch(n: number, viewers = 500, duplicateRatio = 0.05): { sent: number; dups: number } {
    let dups = 0;
    let last: LiveEvent | undefined;
    for (let i = 0; i < n; i++) {
      if (last && Math.random() < duplicateRatio) {
        this.resend(last);
        dups++;
        continue;
      }
      const u = this.viewer(Math.floor(Math.random() * viewers));
      const r = Math.random();
      if (r < 0.5) last = this.likes(1 + Math.floor(Math.random() * 15), u);
      else if (r < 0.8) {
        const g = SIM_GIFTS[Math.floor(Math.pow(Math.random(), 3) * SIM_GIFTS.length)];
        last = this.gift(g.id, 1 + Math.floor(Math.random() * 3), u);
      } else if (r < 0.95) last = this.comment(['!help', '!sabotage', 'هلا والله', '!nitro', 'يا سلام'][Math.floor(Math.random() * 5)], u);
      else last = this.follow(u);
    }
    return { sent: n, dups };
  }
}

export interface StressOptions {
  eventsPerSecond: number;
  durationMs: number;
  viewers?: number;
  duplicateRatio?: number;
}

export interface StressReport {
  sent: number;
  duplicatesInjected: number;
  elapsedMs: number;
  before: EngineMetrics;
  after: EngineMetrics;
  passed: boolean;
  notes: string[];
}

/** اختبار الضغط في الزمن الحقيقي: يرسل أحداثاً كثيفة على دفعات كل 50ms */
export async function runStressTest(
  hub: Ingestor,
  sim: Simulator,
  clock: Clock,
  opts: StressOptions,
  onProgress?: (p: number) => void,
): Promise<StressReport> {
  const before = hub.metrics();
  const start = clock.now();
  let sent = 0;
  let dups = 0;
  let carry = 0;
  while (clock.now() - start < opts.durationMs) {
    carry += (opts.eventsPerSecond * 50) / 1000;
    const n = Math.floor(carry);
    carry -= n;
    const r = sim.batch(n, opts.viewers ?? 500, opts.duplicateRatio ?? 0.05);
    sent += r.sent;
    dups += r.dups;
    onProgress?.(Math.min(1, (clock.now() - start) / opts.durationMs));
    await new Promise((res) => setTimeout(res, 50));
  }
  await new Promise((res) => setTimeout(res, 300));
  const after = hub.metrics();
  return summarize(sent, dups, clock.now() - start, before, after);
}

export function summarize(sent: number, dups: number, elapsedMs: number, before: EngineMetrics, after: EngineMetrics): StressReport {
  const notes: string[] = [];
  const detectedDups = after.duplicates - before.duplicates;
  if (detectedDups < dups) notes.push(`لم يُكتشف ${dups - detectedDups} حدث مكرر`);
  if (after.latencyP95 > 250) notes.push(`زمن الاستجابة p95 مرتفع: ${after.latencyP95}ms`);
  if (after.queueDepth > 0) notes.push(`بقي ${after.queueDepth} تأثير في الطابور (سيُنفّذ أو تنتهي صلاحيته)`);
  return {
    sent,
    duplicatesInjected: dups,
    elapsedMs,
    before,
    after,
    passed: detectedDups >= dups && after.latencyP95 <= 250,
    notes,
  };
}
