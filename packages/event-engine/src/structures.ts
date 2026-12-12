/** ساعة المحرك: now() monotonic للمؤقتات والجدولة، wall() لمقارنة أوقات المنصات فقط */
export interface Clock {
  now(): number;
  wall(): number;
}

export const systemClock: Clock = {
  now: () => performance.now(),
  wall: () => Date.now(),
};

export class FakeClock implements Clock {
  t = 0;
  constructor(private base = 1_765_000_000_000) {}
  now() {
    return this.t;
  }
  wall() {
    return this.base + this.t;
  }
  advance(ms: number) {
    this.t += ms;
  }
}

/** مجموعة بمعرّفات منتهية الصلاحية وسعة محدودة — لمنع تكرار الأحداث دون تسريب الذاكرة */
export class TtlSet {
  private map = new Map<string, number>();
  constructor(
    private ttlMs: number,
    private capacity: number,
  ) {}
  has(key: string, now: number): boolean {
    const exp = this.map.get(key);
    if (exp === undefined) return false;
    if (exp < now) {
      this.map.delete(key);
      return false;
    }
    return true;
  }
  add(key: string, now: number) {
    this.map.delete(key);
    this.map.set(key, now + this.ttlMs);
    this.prune(now);
  }
  private prune(now: number) {
    // Map يحافظ على ترتيب الإدراج: الأقدم أولاً
    for (const [k, exp] of this.map) {
      if (this.map.size > this.capacity || exp < now) this.map.delete(k);
      else break;
    }
  }
  get size() {
    return this.map.size;
  }
}

/** طابور أولويات (Binary heap) */
export class Heap<T> {
  private a: T[] = [];
  constructor(private before: (x: T, y: T) => boolean) {}
  get size() {
    return this.a.length;
  }
  push(v: T) {
    const a = this.a;
    a.push(v);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.before(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }
  peek(): T | undefined {
    return this.a[0];
  }
  pop(): T | undefined {
    const a = this.a;
    if (!a.length) return undefined;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && this.before(a[l], a[m])) m = l;
        if (r < a.length && this.before(a[r], a[m])) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
  /** إزالة عنصر محدد (للتخلص من العناصر منخفضة الأولوية عند الضغط العكسي) */
  remove(pred: (v: T) => boolean): T | undefined {
    const idx = this.a.findIndex(pred);
    if (idx < 0) return undefined;
    const [v] = this.a.splice(idx, 1);
    const rest = this.a;
    this.a = [];
    for (const x of rest) this.push(x);
    return v;
  }
  toArray(): readonly T[] {
    return this.a;
  }
  clear() {
    this.a = [];
  }
}

/** Token bucket لتحديد المعدل (Rate limiting) */
export class TokenBucket {
  private tokens: number;
  private last: number;
  constructor(
    public ratePerSec: number,
    public capacity: number,
    now: number,
  ) {
    this.tokens = capacity;
    this.last = now;
  }
  private refill(now: number) {
    const dt = Math.max(0, now - this.last) / 1000;
    this.tokens = Math.min(this.capacity, this.tokens + dt * this.ratePerSec);
    this.last = now;
  }
  take(now: number, n = 1): boolean {
    this.refill(now);
    if (this.tokens >= n) {
      this.tokens -= n;
      return true;
    }
    return false;
  }
  configure(ratePerSec: number, capacity: number) {
    this.ratePerSec = ratePerSec;
    this.capacity = capacity;
    this.tokens = Math.min(this.tokens, capacity);
  }
}

export type BreakerState = 'closed' | 'open' | 'half-open';

/** قاطع دائرة: يوقف الإرسال لمستهلك يفشل متكرراً ثم يختبره بعد فترة */
export class CircuitBreaker {
  state: BreakerState = 'closed';
  private failures = 0;
  private openedAt = 0;
  constructor(
    private threshold = 5,
    private cooldownMs = 5000,
  ) {}
  canPass(now: number): boolean {
    if (this.state === 'open' && now - this.openedAt >= this.cooldownMs) this.state = 'half-open';
    return this.state !== 'open';
  }
  success() {
    this.failures = 0;
    this.state = 'closed';
  }
  failure(now: number) {
    this.failures++;
    if (this.state === 'half-open' || this.failures >= this.threshold) {
      this.state = 'open';
      this.openedAt = now;
    }
  }
}

/** نافذة عيّنات لحساب زمن الاستجابة p50/p95 */
export class LatencyWindow {
  private buf: number[] = [];
  private i = 0;
  max = 0;
  constructor(private size = 2048) {}
  add(ms: number) {
    if (this.buf.length < this.size) this.buf.push(ms);
    else {
      this.buf[this.i] = ms;
      this.i = (this.i + 1) % this.size;
    }
    if (ms > this.max) this.max = ms;
  }
  percentile(p: number): number {
    if (!this.buf.length) return 0;
    const s = [...this.buf].sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
  }
  reset() {
    this.buf = [];
    this.i = 0;
    this.max = 0;
  }
}

/** عدّاد معدل لكل ثانية بنافذة منزلقة مقسمة إلى 10 خانات */
export class RateMeter {
  private bins = new Array(10).fill(0);
  private binStart = 0;
  private idx = 0;
  mark(now: number, n = 1) {
    this.roll(now);
    this.bins[this.idx] += n;
  }
  perSecond(now: number) {
    this.roll(now);
    return this.bins.reduce((a, b) => a + b, 0);
  }
  private roll(now: number) {
    if (!this.binStart) this.binStart = now;
    let steps = Math.floor((now - this.binStart) / 100);
    if (steps <= 0) return;
    if (steps > 10) steps = 10;
    for (let k = 0; k < steps; k++) {
      this.idx = (this.idx + 1) % 10;
      this.bins[this.idx] = 0;
    }
    this.binStart += Math.floor((now - this.binStart) / 100) * 100;
  }
}

/** سجل دائري للمراجعة (الأحداث المتأخرة والمكررة والمحذوفة) */
export interface AuditEntry {
  at: number;
  kind: 'duplicate' | 'stale' | 'expired' | 'dropped' | 'merged' | 'invalid' | 'failed' | 'panic' | 'shed' | 'rate-limited';
  detail: string;
}

export class AuditLog {
  private items: AuditEntry[] = [];
  constructor(private cap = 500) {}
  push(e: AuditEntry) {
    this.items.push(e);
    if (this.items.length > this.cap) this.items.splice(0, this.items.length - this.cap);
  }
  list(): readonly AuditEntry[] {
    return this.items;
  }
  clear() {
    this.items = [];
  }
}
