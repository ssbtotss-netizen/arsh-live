import type { IncomingMessage, Server } from 'node:http';
import { Inject, Injectable, type OnModuleDestroy } from '@nestjs/common';
import { WebSocketServer, type WebSocket } from 'ws';
import { CONFIG, DB, SESSION_COOKIE, sha256, type Config } from '../common';
import type { Db } from '../db';

interface Client {
  ws: WebSocket;
  rooms: Set<string>;
  alive: boolean;
  userId?: string;
}

/**
 * خدمة الوقت الحقيقي: البرنامج المكتبي يتصل بجلسته ليستقبل أحداث المنصات التي تصل للخادم
 * (Kick webhooks، مصدر TikTok المصرّح)، والأوفرلاي السحابي يتصل بمفتاحه ليستقبل تعديلات التصميم فوراً.
 * عند ضبط REDIS_URL تُوزَّع الرسائل بين عدة نسخ من الخادم عبر Redis Pub/Sub.
 */
@Injectable()
export class RealtimeService implements OnModuleDestroy {
  private wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
  private clients = new Set<Client>();
  private rooms = new Map<string, Set<Client>>();
  private hb?: ReturnType<typeof setInterval>;
  private pub?: { publish(ch: string, m: string): Promise<unknown>; quit(): Promise<unknown> };
  private sub?: { quit(): Promise<unknown> };
  readonly instance = Math.random().toString(36).slice(2);

  constructor(
    @Inject(DB) private db: Db,
    @Inject(CONFIG) private cfg: Config,
  ) {}

  async attach(server: Server) {
    server.on('upgrade', (req: IncomingMessage, socket, head) => {
      if (!req.url?.startsWith('/ws')) return socket.destroy();
      this.wss.handleUpgrade(req, socket, head, (ws) => this.onConnect(ws, req));
    });
    this.hb = setInterval(() => {
      for (const c of this.clients) {
        if (!c.alive) {
          c.ws.terminate();
          continue;
        }
        c.alive = false;
        c.ws.ping();
      }
    }, 30_000);
    if (this.cfg.redisUrl) {
      const { default: Redis } = await import('ioredis');
      const pub = new Redis(this.cfg.redisUrl, { lazyConnect: false, maxRetriesPerRequest: 2 });
      const sub = new Redis(this.cfg.redisUrl, { lazyConnect: false, maxRetriesPerRequest: 2 });
      await sub.subscribe('bg:rt');
      sub.on('message', (_c: string, raw: string) => {
        const m = JSON.parse(raw) as { from: string; room: string; msg: unknown };
        if (m.from !== this.instance) this.local(m.room, m.msg);
      });
      this.pub = pub;
      this.sub = sub;
    }
  }

  private onConnect(ws: WebSocket, req: IncomingMessage) {
    const c: Client = { ws, rooms: new Set(), alive: true };
    // المتصفح يرسل كوكي الجلسة تلقائياً (نفس الموقع) فلا نحتاج كشف الرمز لـ JavaScript
    const cookieToken = /(?:^|;\s*)bg_session=([^;]+)/.exec(String(req.headers.cookie ?? ''))?.[1];
    void SESSION_COOKIE;
    this.clients.add(c);
    ws.on('pong', () => (c.alive = true));
    const authTimer = setTimeout(() => !c.rooms.size && ws.close(4001, 'auth timeout'), 10_000);
    ws.on('message', async (data) => {
      let m: { t?: string; role?: string; token?: string; overlay?: string; client?: string; s?: unknown };
      try {
        m = JSON.parse(String(data));
      } catch {
        return;
      }
      // البرنامج المكتبي يرسل حالة المحور ليعرضها الأوفرلاي السحابي (مثلاً TikTok LIVE Studio على جهاز آخر)
      if (m.t === 'state' && c.userId) return void this.relayState(c.userId, m.s);
      if (m.t !== 'hello' || c.rooms.size) return;
      clearTimeout(authTimer);
      const room = await this.authorize(m.token === 'cookie' && cookieToken ? { ...m, token: decodeURIComponent(cookieToken) } : m);
      if (!room) {
        ws.send(JSON.stringify({ t: 'error', message: 'unauthorized' }));
        ws.close(4003, 'unauthorized');
        return;
      }
      this.join(c, room);
      if (room.startsWith('user:')) c.userId = room.slice(5);
      ws.send(JSON.stringify({ t: 'welcome', role: m.role, hubVersion: 'cloud-0.1.0' }));
    });
    ws.on('close', () => {
      clearTimeout(authTimer);
      for (const r of c.rooms) this.rooms.get(r)?.delete(c);
      this.clients.delete(c);
    });
  }

  private async authorize(m: { role?: string; token?: string; overlay?: string; client?: string }): Promise<string | null> {
    if (!m.token || typeof m.token !== 'string' || m.token.length > 200) return null;
    const overlayId = m.overlay ?? m.client;
    if (m.role === 'overlay' && overlayId) {
      const o = await this.db.one<{ id: string }>('select id from overlays where id = $1 and token = $2', [overlayId, m.token]);
      return o ? `overlay:${o.id}` : null;
    }
    const s = await this.db.one<{ user_id: string }>('select user_id from sessions where id = $1 and expires_at > now()', [sha256(m.token)]);
    if (!s) return null;
    const count = this.rooms.get(`user:${s.user_id}`)?.size ?? 0;
    return count >= 20 ? null : `user:${s.user_id}`;
  }

  private join(c: Client, room: string) {
    c.rooms.add(room);
    let set = this.rooms.get(room);
    if (!set) this.rooms.set(room, (set = new Set()));
    set.add(c);
  }

  private local(room: string, msg: unknown): number {
    const set = this.rooms.get(room);
    if (!set) return 0;
    const raw = JSON.stringify(msg);
    let n = 0;
    for (const c of set)
      if (c.ws.readyState === c.ws.OPEN) {
        // حماية من العملاء البطيئين: لا نكدّس الرسائل بلا حد
        if (c.ws.bufferedAmount > 2_000_000) continue;
        c.ws.send(raw);
        n++;
      }
    return n;
  }

  send(room: string, msg: unknown): number {
    const n = this.local(room, msg);
    this.pub?.publish('bg:rt', JSON.stringify({ from: this.instance, room, msg })).catch(() => undefined);
    return n;
  }

  private lastState = new Map<string, number>();
  private overlayCache = new Map<string, { ids: string[]; at: number }>();
  private async relayState(userId: string, state: unknown) {
    const now = Date.now();
    if (now - (this.lastState.get(userId) ?? 0) < 250) return;
    this.lastState.set(userId, now);
    let cache = this.overlayCache.get(userId);
    if (!cache || now - cache.at > 10_000) {
      const rows = await this.db.query<{ id: string }>('select id from overlays where user_id = $1', [userId]);
      cache = { ids: rows.map((r) => r.id), at: now };
      this.overlayCache.set(userId, cache);
    }
    for (const oid of cache.ids) this.send(`overlay:${oid}`, { t: 'state', s: state });
  }

  toUser(userId: string, msg: unknown) {
    return this.send(`user:${userId}`, msg);
  }
  toOverlay(overlayId: string, msg: unknown) {
    return this.send(`overlay:${overlayId}`, msg);
  }
  stats() {
    return { clients: this.clients.size, rooms: this.rooms.size, redis: !!this.pub };
  }

  async onModuleDestroy() {
    clearInterval(this.hb);
    for (const c of this.clients) c.ws.terminate();
    this.wss.close();
    await this.pub?.quit().catch(() => undefined);
    await this.sub?.quit().catch(() => undefined);
  }
}
