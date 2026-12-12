import type { LiveEvent } from '@batoot/shared';
import { BaseConnector, type Emit, type StatusCb } from './base';

type Ev = Record<string, any>;
const anon = { id: 'anonymous', name: 'مجهول' };

/** تحويل إشعارات Twitch EventSub الرسمية إلى النموذج الموحّد */
export function normalizeTwitch(type: string, e: Ev, messageId: string, at?: string): LiveEvent | null {
  const base = { id: `twitch:${messageId}`, platform: 'twitch' as const, occurredAt: at ? Date.parse(at) : undefined };
  const user = (id?: string, name?: string, isAnon?: boolean) => (isAnon || !id ? anon : { id: String(id), name: name || 'Twitch' });
  switch (type) {
    case 'channel.follow':
      return { ...base, type: 'follow', user: user(e.user_id, e.user_name) };
    case 'channel.subscribe':
      if (e.is_gift) return null; // تُحتسب عبر حدث الإهداء
      return { ...base, type: 'subscribe', user: user(e.user_id, e.user_name), tier: e.tier, months: 1 };
    case 'channel.subscription.message':
      return { ...base, type: 'subscribe', user: user(e.user_id, e.user_name), tier: e.tier, months: e.cumulative_months, text: e.message?.text };
    case 'channel.subscription.gift':
      return { ...base, type: 'gift', user: user(e.user_id, e.user_name, e.is_anonymous), gift: { id: 'twitch-gift-sub', name: 'Gift Sub', count: Number(e.total) || 1, unitValue: 100 } };
    case 'channel.cheer':
      return { ...base, type: 'gift', user: user(e.user_id, e.user_name, e.is_anonymous), text: e.message, gift: { id: 'bits', name: 'Bits', count: Number(e.bits) || 1, unitValue: 1 } };
    case 'channel.raid':
      return { ...base, type: 'raid', user: user(e.from_broadcaster_user_id, e.from_broadcaster_user_name), viewers: Number(e.viewers) || 0 };
    case 'channel.chat.message':
      return { ...base, type: 'comment', user: user(e.chatter_user_id, e.chatter_user_name), text: e.message?.text ?? '' };
    default:
      return null;
  }
}

export interface TwitchOptions {
  clientId: string;
  accessToken: string;
  broadcasterId?: string;
  url?: string;
  helix?: string;
  fetchImpl?: typeof fetch;
  WebSocketImpl?: typeof WebSocket;
}

const SUBS = (b: string) => [
  { type: 'channel.follow', version: '2', condition: { broadcaster_user_id: b, moderator_user_id: b } },
  { type: 'channel.subscribe', version: '1', condition: { broadcaster_user_id: b } },
  { type: 'channel.subscription.gift', version: '1', condition: { broadcaster_user_id: b } },
  { type: 'channel.subscription.message', version: '1', condition: { broadcaster_user_id: b } },
  { type: 'channel.cheer', version: '1', condition: { broadcaster_user_id: b } },
  { type: 'channel.raid', version: '1', condition: { to_broadcaster_user_id: b } },
  { type: 'channel.chat.message', version: '1', condition: { broadcaster_user_id: b, user_id: b } },
];

/**
 * Twitch EventSub عبر WebSocket (الطريقة الرسمية): session_welcome ← الاشتراك عبر Helix خلال 10 ثوانٍ،
 * مراقبة keepalive، ودعم session_reconnect بدون فقد الاشتراكات.
 * الصلاحيات المطلوبة: moderator:read:followers channel:read:subscriptions bits:read user:read:chat
 */
export class TwitchConnector extends BaseConnector {
  private ws?: WebSocket;
  private keepalive = 10;
  private watchdog?: ReturnType<typeof setTimeout>;
  private broadcaster?: string;
  subscribed: string[] = [];

  constructor(
    private o: TwitchOptions,
    emit: Emit,
    onStatus: StatusCb,
  ) {
    super('twitch', emit, onStatus);
  }

  private get f() {
    return this.o.fetchImpl ?? fetch;
  }
  private headers() {
    return { 'Client-Id': this.o.clientId, Authorization: `Bearer ${this.o.accessToken}`, 'Content-Type': 'application/json' };
  }

  protected async open() {
    if (!this.o.clientId || !this.o.accessToken) return this.fail('مطلوب Client ID ورمز وصول OAuth من Twitch', true);
    if (!this.broadcaster) {
      if (this.o.broadcasterId) this.broadcaster = this.o.broadcasterId;
      else {
        const r = await this.f(`${this.o.helix ?? 'https://api.twitch.tv/helix'}/users`, { headers: this.headers() });
        if (r.status === 401) return this.fail('رمز Twitch منتهي أو غير صالح', true);
        const j = (await r.json()) as { data?: { id: string }[] };
        this.broadcaster = j.data?.[0]?.id;
        if (!this.broadcaster) throw new Error('تعذر معرفة حساب Twitch');
      }
    }
    this.connectSocket(this.o.url ?? 'wss://eventsub.wss.twitch.tv/ws', false);
  }

  private connectSocket(url: string, isReconnect: boolean) {
    const WS = this.o.WebSocketImpl ?? WebSocket;
    const ws = new WS(url);
    const old = this.ws;
    ws.onmessage = (ev) => this.onMessage(ws, String(ev.data), isReconnect ? old : undefined).catch((e) => this.fail(String(e)));
    ws.onclose = () => {
      if (this.ws === ws && !this.stopped) this.fail('انقطع اتصال Twitch');
    };
    ws.onerror = () => undefined;
    if (!isReconnect) this.ws = ws;
  }

  private armWatchdog() {
    clearTimeout(this.watchdog);
    this.watchdog = setTimeout(() => this.fail('لم تصل رسائل keepalive من Twitch'), (this.keepalive + 10) * 1000);
  }

  private async onMessage(ws: WebSocket, raw: string, replacing?: WebSocket) {
    const m = JSON.parse(raw) as { metadata: { message_id: string; message_type: string; message_timestamp: string; subscription_type?: string }; payload: Ev };
    const kind = m.metadata.message_type;
    if (kind === 'session_welcome') {
      this.keepalive = m.payload.session.keepalive_timeout_seconds ?? 10;
      if (replacing) {
        // إعادة الاتصال بطلب Twitch: الاشتراكات تنتقل تلقائياً، نغلق القديم فقط
        this.ws = ws;
        replacing.onclose = null;
        replacing.close();
      } else await this.subscribeAll(m.payload.session.id);
      this.armWatchdog();
      this.setState('connected', `${this.subscribed.length} events`);
      return;
    }
    if (ws !== this.ws) return;
    this.armWatchdog();
    if (kind === 'notification') {
      const e = normalizeTwitch(m.metadata.subscription_type ?? m.payload.subscription?.type, m.payload.event, m.metadata.message_id, m.metadata.message_timestamp);
      if (e) {
        this.markEvent();
        this.emit(e);
      }
    } else if (kind === 'session_reconnect') {
      this.connectSocket(m.payload.session.reconnect_url, true);
    } else if (kind === 'revocation') {
      this.setState('connected', `أُلغي اشتراك ${m.payload.subscription?.type}: ${m.payload.subscription?.status}`);
    }
  }

  private async subscribeAll(sessionId: string) {
    this.subscribed = [];
    const failed: string[] = [];
    for (const s of SUBS(this.broadcaster!)) {
      const r = await this.f(`${this.o.helix ?? 'https://api.twitch.tv/helix'}/eventsub/subscriptions`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify({ ...s, transport: { method: 'websocket', session_id: sessionId } }),
      });
      if (r.ok || r.status === 409) this.subscribed.push(s.type);
      else failed.push(`${s.type}(${r.status})`);
    }
    if (!this.subscribed.length) throw new Error(`فشل الاشتراك في أحداث Twitch: ${failed.join(', ')}`);
  }

  protected close() {
    clearTimeout(this.watchdog);
    const ws = this.ws;
    this.ws = undefined;
    if (ws) {
      ws.onclose = null;
      ws.close();
    }
  }
}
