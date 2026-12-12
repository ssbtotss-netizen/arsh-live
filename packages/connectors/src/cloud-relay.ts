import type { ConnectionStatus, LiveEvent, Platform } from '@batoot/shared';
import { BaseConnector, type Emit, type StatusCb } from './base';

/**
 * يستقبل أحداث Kick (Webhooks الرسمية) وTikTok (مصدر مصرّح) التي تصل لخادم بطوط قيمنق،
 * عبر WebSocket موثّق بجلسة المستخدم. يرسل أيضاً حالة المحور ليتمكن الأوفرلاي السحابي من العرض.
 */
export class CloudRelayConnector extends BaseConnector {
  private ws?: WebSocket;
  private ping?: ReturnType<typeof setInterval>;
  private platforms: Platform[];
  private seen = new Map<Platform, number>();

  constructor(
    private o: { url: string; token: string; platforms?: Platform[]; WebSocketImpl?: typeof WebSocket },
    emit: Emit,
    private multiStatus: StatusCb,
  ) {
    super('kick', emit, () => undefined);
    this.platforms = o.platforms ?? ['kick', 'tiktok'];
  }

  private report(state: ConnectionStatus['state'], detail?: string) {
    for (const p of this.platforms) {
      const last = this.seen.get(p);
      this.multiStatus({
        platform: p,
        state,
        detail: state === 'connected' ? (last ? undefined : 'متصل بخادم المنصة — بانتظار أول حدث') : detail,
        since: Date.now(),
        reconnects: this.status.reconnects,
        lastEventAt: last,
      });
    }
  }

  protected setState(state: ConnectionStatus['state'], detail?: string) {
    super.setState(state, detail);
    this.report(state, detail);
  }

  protected async open() {
    if (!this.o.token) return this.fail('سجّل الدخول في البرنامج لاستقبال أحداث Kick وTikTok', true);
    const WS = this.o.WebSocketImpl ?? WebSocket;
    await new Promise<void>((resolve, reject) => {
      const ws = new WS(this.o.url);
      this.ws = ws;
      ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', role: 'control', token: this.o.token }));
      ws.onmessage = (ev) => {
        let m: { t: string; e?: LiveEvent; message?: string };
        try {
          m = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        if (m.t === 'welcome') {
          this.setState('connected');
          resolve();
        } else if (m.t === 'error') reject(new Error(m.message === 'unauthorized' ? 'جلسة غير صالحة' : String(m.message)));
        else if (m.t === 'event' && m.e && this.platforms.includes(m.e.platform)) {
          this.seen.set(m.e.platform, Date.now());
          this.markEvent();
          this.emit(m.e);
        }
      };
      ws.onclose = () => {
        if (this.ws === ws && !this.stopped) this.fail('انقطع الاتصال بخادم المنصة');
        reject(new Error('closed'));
      };
      ws.onerror = () => undefined;
    });
    clearInterval(this.ping);
  }

  /** إرسال حالة المحور للأوفرلاي السحابي (مُقيّد بـ 4 مرات في الثانية من جهة البرنامج) */
  sendState(s: unknown) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ t: 'state', s }));
  }

  protected close() {
    clearInterval(this.ping);
    const ws = this.ws;
    this.ws = undefined;
    if (ws) {
      ws.onclose = null;
      ws.close();
    }
  }
}
