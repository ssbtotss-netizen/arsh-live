import type { ConnectionState, ConnectionStatus, LiveEvent, Platform } from '@batoot/shared';

export type Emit = (e: LiveEvent) => void;
export type StatusCb = (s: ConnectionStatus) => void;

/**
 * أساس كل طبقة تكامل: حالة اتصال واضحة، إعادة اتصال تلقائية بتأخير متزايد مع عشوائية،
 * وقاطع دائرة يبطئ المحاولات عند الفشل المتكرر — وكل منصة معزولة عن الأخرى.
 */
export abstract class BaseConnector {
  status: ConnectionStatus;
  protected stopped = true;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private attempt = 0;
  private failures: number[] = [];

  constructor(
    readonly platform: Platform,
    protected emit: Emit,
    protected onStatus: StatusCb,
  ) {
    this.status = { platform, state: 'disconnected', since: Date.now(), reconnects: 0 };
  }

  protected setState(state: ConnectionState, detail?: string) {
    if (this.status.state === state && this.status.detail === detail) return;
    this.status = { ...this.status, state, detail, since: Date.now() };
    if (state === 'connected') this.attempt = 0;
    this.onStatus({ ...this.status });
  }

  protected markEvent() {
    this.status.lastEventAt = Date.now();
  }

  /** يُنفّذ الاتصال الفعلي — يرمي خطأ عند الفشل */
  protected abstract open(): Promise<void>;
  protected abstract close(): void;

  async start() {
    this.stopped = false;
    await this.tryOpen();
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.retryTimer);
    try {
      this.close();
    } catch {
      /* تجاهل */
    }
    this.setState('disconnected');
  }

  private async tryOpen() {
    if (this.stopped) return;
    this.setState(this.status.reconnects ? 'reconnecting' : 'connecting');
    try {
      await this.open();
    } catch (err) {
      this.fail(err instanceof Error ? err.message : String(err));
    }
  }

  /** فشل أو انقطاع: نعيد المحاولة تلقائياً ما لم يكن الخطأ يتطلب تدخل المستخدم */
  protected fail(detail: string, fatal = false) {
    try {
      this.close();
    } catch {
      /* تجاهل */
    }
    if (this.stopped) return;
    if (fatal) {
      this.setState('needs_config', detail);
      return;
    }
    const now = Date.now();
    this.failures = this.failures.filter((t) => now - t < 60_000);
    this.failures.push(now);
    const tripped = this.failures.length >= 6;
    this.setState(tripped ? 'error' : 'reconnecting', detail);
    this.status.reconnects++;
    const base = Math.min(30_000, 500 * 2 ** this.attempt++);
    const delay = (tripped ? 60_000 : base) + Math.random() * 400;
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => this.tryOpen(), delay);
  }
}

/** مدير الاتصالات: تعطل منصة لا يؤثر على البقية */
export class ConnectorManager {
  private list = new Map<string, BaseConnector>();
  statuses = new Map<Platform, ConnectionStatus>();
  constructor(
    private sink: Emit,
    private onStatus: (s: ConnectionStatus) => void = () => undefined,
  ) {}

  readonly emit: Emit = (e) => {
    try {
      this.sink(e);
    } catch (err) {
      console.error('[connectors] sink error', err);
    }
  };
  readonly status: StatusCb = (s) => {
    this.statuses.set(s.platform, s);
    this.onStatus(s);
  };

  async add(key: string, c: BaseConnector) {
    this.list.get(key)?.stop();
    this.list.set(key, c);
    try {
      await c.start();
    } catch (err) {
      console.error(`[connectors] ${key} failed to start`, err);
    }
  }

  remove(key: string) {
    this.list.get(key)?.stop();
    this.list.delete(key);
  }

  stopAll() {
    for (const c of this.list.values()) c.stop();
    this.list.clear();
  }
}
