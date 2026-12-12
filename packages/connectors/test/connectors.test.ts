import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebSocketServer, WebSocket as NodeWS } from 'ws';
import type { ConnectionStatus, LiveEvent } from '@batoot/shared';
import { BaseConnector, ConnectorManager, TwitchConnector, YouTubeConnector, normalizeKick, normalizeTwitch, normalizeYouTube } from '../src';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const servers: WebSocketServer[] = [];
afterEach(() => servers.splice(0).forEach((s) => s.close()));

function mockTwitch() {
  const wss = new WebSocketServer({ port: 0 });
  servers.push(wss);
  const url = `ws://127.0.0.1:${(wss.address() as AddressInfo).port}`;
  return { wss, url };
}
const msg = (type: string, payload: object, id = Math.random().toString(36).slice(2), subType?: string) =>
  JSON.stringify({ metadata: { message_id: id, message_type: type, message_timestamp: new Date().toISOString(), subscription_type: subType }, payload });

describe('Twitch EventSub (محاكاة بروتوكول WebSocket)', () => {
  it('يرحّب ← يشترك عبر Helix ← يستقبل الإشعارات ويحوّلها', async () => {
    const { wss, url } = mockTwitch();
    const calls: { url: string; body: any }[] = [];
    const fetchImpl = (async (u: string, init?: RequestInit) => {
      calls.push({ url: u, body: init?.body ? JSON.parse(String(init.body)) : null });
      return new Response('{}', { status: 202 });
    }) as typeof fetch;
    wss.on('connection', (ws) => {
      ws.send(msg('session_welcome', { session: { id: 'sess-1', keepalive_timeout_seconds: 10 } }));
      setTimeout(() => ws.send(msg('notification', { subscription: { type: 'channel.cheer' }, event: { user_id: '7', user_name: 'Nora', bits: 250, message: 'يلا', is_anonymous: false } }, 'm-1', 'channel.cheer')), 50);
    });
    const events: LiveEvent[] = [];
    const statuses: ConnectionStatus[] = [];
    const c = new TwitchConnector({ clientId: 'cid', accessToken: 'tok', broadcasterId: '42', url, fetchImpl, WebSocketImpl: NodeWS as never }, (e) => events.push(e), (s) => statuses.push(s));
    await c.start();
    await vi.waitFor(() => {
      expect(calls).toHaveLength(7);
      expect(events.length).toBeGreaterThan(0);
    }, { timeout: 3000, interval: 20 });
    expect(c.status.state).toBe('connected');
    expect(calls).toHaveLength(7);
    expect(calls.every((x) => x.body.transport.session_id === 'sess-1')).toBe(true);
    expect(events[0]).toMatchObject({ id: 'twitch:m-1', type: 'gift', user: { name: 'Nora' }, gift: { name: 'Bits', count: 250 } });
    c.stop();
  });

  it('session_reconnect: ينتقل للعنوان الجديد بدون إعادة الاشتراك', async () => {
    const a = mockTwitch();
    const b = mockTwitch();
    let subs = 0;
    const fetchImpl = (async () => {
      subs++;
      return new Response('{}', { status: 202 });
    }) as unknown as typeof fetch;
    a.wss.on('connection', (ws) => {
      ws.send(msg('session_welcome', { session: { id: 'old', keepalive_timeout_seconds: 10 } }));
      setTimeout(() => ws.send(msg('session_reconnect', { session: { id: 'old', reconnect_url: b.url } })), 80);
    });
    let gotOnB = false;
    b.wss.on('connection', (ws) => {
      gotOnB = true;
      ws.send(msg('session_welcome', { session: { id: 'new', keepalive_timeout_seconds: 10 } }));
      setTimeout(() => ws.send(msg('notification', { event: { user_id: '1', user_name: 'Raid', from_broadcaster_user_id: '9', from_broadcaster_user_name: 'Friend', viewers: 33 } }, 'm-2', 'channel.raid')), 40);
    });
    const events: LiveEvent[] = [];
    const c = new TwitchConnector({ clientId: 'c', accessToken: 't', broadcasterId: '1', url: a.url, fetchImpl, WebSocketImpl: NodeWS as never }, (e) => events.push(e), () => undefined);
    await c.start();
    await vi.waitFor(() => {
      expect(gotOnB).toBe(true);
      expect(events.length).toBeGreaterThan(0);
    }, { timeout: 3000, interval: 20 });
    expect(gotOnB).toBe(true);
    expect(subs).toBe(7);
    expect(events[0]).toMatchObject({ type: 'raid', viewers: 33 });
    expect(c.status.state).toBe('connected');
    c.stop();
  });

  it('رمز مفقود ← needs_config بدون محاولات لا نهائية', async () => {
    const c = new TwitchConnector({ clientId: '', accessToken: '' }, () => undefined, () => undefined);
    await c.start();
    expect(c.status.state).toBe('needs_config');
  });

  it('يحوّل كل أنواع الأحداث المدعومة', () => {
    expect(normalizeTwitch('channel.follow', { user_id: '1', user_name: 'A' }, 'x')?.type).toBe('follow');
    expect(normalizeTwitch('channel.subscription.gift', { user_id: '1', user_name: 'A', total: 5, is_anonymous: true }, 'x')).toMatchObject({ user: { name: 'مجهول' }, gift: { count: 5 } });
    expect(normalizeTwitch('channel.chat.message', { chatter_user_id: '2', chatter_user_name: 'B', message: { text: '!help' } }, 'x')).toMatchObject({ type: 'comment', text: '!help' });
    expect(normalizeTwitch('channel.subscribe', { user_id: '1', is_gift: true }, 'x')).toBeNull();
  });
});

describe('YouTube Live Chat (محاكاة الاستعلام الدوري)', () => {
  it('الصفحة الأولى تُعلَّم replayed، ويحترم pagination، ويحوّل Super Chat', async () => {
    const pages = [
      { items: [{ id: 'old1', snippet: { type: 'textMessageEvent', displayMessage: 'قديم' }, authorDetails: { channelId: 'c1', displayName: 'A' } }], nextPageToken: 'p2', pollingIntervalMillis: 30 },
      { items: [{ id: 'sc1', snippet: { type: 'superChatEvent', superChatDetails: { amountMicros: '5000000', currency: 'SAR', userComment: 'دعم' } }, authorDetails: { channelId: 'c2', displayName: 'B' } }], nextPageToken: 'p3', pollingIntervalMillis: 30 },
    ];
    const seenTokens: (string | null)[] = [];
    let i = 0;
    const fetchImpl = (async (u: string) => {
      seenTokens.push(new URL(u).searchParams.get('pageToken'));
      return new Response(JSON.stringify(pages[Math.min(i++, pages.length - 1)] ?? { items: [] }), { status: 200 });
    }) as typeof fetch;
    const events: LiveEvent[] = [];
    const c = new YouTubeConnector({ accessToken: 't', liveChatId: 'chat', fetchImpl, minIntervalMs: 20 }, (e) => events.push(e), () => undefined);
    await c.start();
    await vi.waitFor(() => {
      expect(seenTokens.length).toBeGreaterThanOrEqual(3);
      expect(events.length).toBeGreaterThanOrEqual(2);
    }, { timeout: 3000, interval: 10 });
    c.stop();
    expect(events[0]).toMatchObject({ id: 'youtube:old1', replayed: true });
    expect(events[1]).toMatchObject({ type: 'donation', amount: { value: 5, currency: 'SAR' }, replayed: false });
    expect(seenTokens.slice(0, 3)).toEqual([null, 'p2', 'p3']);
  });

  it('تجاوز الحصة: حالة واضحة وإعادة محاولة لاحقاً', async () => {
    const fetchImpl = (async () => new Response(JSON.stringify({ error: { errors: [{ reason: 'quotaExceeded' }] } }), { status: 403 })) as unknown as typeof fetch;
    const c = new YouTubeConnector({ accessToken: 't', liveChatId: 'x', fetchImpl }, () => undefined, () => undefined);
    await c.start();
    await wait(30);
    expect(c.status.state).toBe('reconnecting');
    expect(c.status.detail).toContain('حصة');
    c.stop();
  });

  it('يحوّل العضويات المهداة', () => {
    expect(normalizeYouTube({ id: 'g', snippet: { type: 'membershipGiftingEvent', membershipGiftingDetails: { giftMembershipsCount: 10 } } })).toMatchObject({ type: 'gift', gift: { count: 10 } });
  });
});

describe('Kick', () => {
  it('يحوّل Kicks والمتابعات ويخفي هوية المجهول', () => {
    expect(normalizeKick('kicks.gifted', 'm', { sender: { user_id: 5, username: 'x' }, gift: { amount: 100, name: 'Hype' } })).toMatchObject({ id: 'kick:m', gift: { unitValue: 100, name: 'Hype' } });
    expect(normalizeKick('channel.subscription.gifts', 'm', { gifter: { is_anonymous: true }, giftees: [{}, {}] })).toMatchObject({ user: { name: 'مجهول' }, gift: { count: 2 } });
    expect(normalizeKick('chat.message.sent', 'm', { sender: { user_id: 1, username: 'a' }, content: 'هلا [emote:1:KEKW]' })?.text).toBe('هلا');
  });
});

describe('العزل بين المنصات', () => {
  it('تعطل منصة لا يوقف الأخرى، وإعادة المحاولة تلقائية', async () => {
    class Broken extends BaseConnector {
      opens = 0;
      protected async open() {
        this.opens++;
        throw new Error('down');
      }
      protected close() {}
    }
    class Fine extends BaseConnector {
      protected async open() {
        this.setState('connected');
        this.emit({ id: 'x:1', platform: 'kick', type: 'follow', user: { id: '1', name: 'a' } });
      }
      protected close() {}
    }
    const got: LiveEvent[] = [];
    const m = new ConnectorManager((e) => got.push(e));
    const broken = new Broken('tiktok', m.emit, m.status);
    await m.add('a', broken);
    await m.add('b', new Fine('kick', m.emit, m.status));
    expect(m.statuses.get('tiktok')?.state).toBe('reconnecting');
    expect(m.statuses.get('kick')?.state).toBe('connected');
    expect(got).toHaveLength(1);
    // أول إعادة محاولة بعد 500–900ms (تأخير أُسّي + عشوائية) — ننتظر حتى تحدث بدل مهلة ثابتة
    await vi.waitFor(() => expect(broken.opens).toBeGreaterThanOrEqual(2), { timeout: 3000, interval: 50 });
    expect(m.statuses.get('kick')?.state).toBe('connected');
    m.stopAll();
  });
});
