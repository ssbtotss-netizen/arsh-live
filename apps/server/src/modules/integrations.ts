import { createHash, createPublicKey, randomBytes, verify as cryptoVerify } from 'node:crypto';
import { Body, Controller, Get, HttpCode, Inject, Injectable, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { sanitizeEvent } from '@batoot/event-engine';
import { normalizeKick } from '@batoot/connectors';
import { kickConnectSchema } from '@batoot/shared';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { AppError, AuthGuard, CONFIG, CurrentUser, DB, Zod, audit, rateLimit, sha256, token, type AuthUser, type Config } from '../common';
import type { Db } from '../db';
import { RealtimeService } from './realtime';

@Injectable()
export class KickService {
  private key?: { pem: string; at: number };
  private pkce = new Map<string, { verifier: string; userId: string; at: number }>();
  constructor(
    @Inject(CONFIG) private cfg: Config,
    @Inject(DB) private db: Db,
  ) {}

  private async publicKey(force = false): Promise<string> {
    if (this.cfg.kickPublicKey) return this.cfg.kickPublicKey.replace(/\\n/g, '\n');
    if (!force && this.key && Date.now() - this.key.at < 3600_000) return this.key.pem;
    const r = await fetch('https://api.kick.com/public/v1/public-key');
    const j = (await r.json()) as { data?: { public_key?: string } };
    const pem = j.data?.public_key;
    if (!pem) throw new AppError(502, 'KICK_KEY', 'تعذر جلب مفتاح Kick العام');
    this.key = { pem, at: Date.now() };
    return pem;
  }

  /** التحقق من توقيع Kick: RSA-SHA256 على messageId.timestamp.rawBody (حسب التوثيق الرسمي) */
  async verify(messageId: string, timestamp: string, raw: Buffer, signatureB64: string): Promise<boolean> {
    const data = Buffer.concat([Buffer.from(`${messageId}.${timestamp}.`), raw]);
    const sig = Buffer.from(signatureB64, 'base64');
    const check = (pem: string) => cryptoVerify('sha256', data, createPublicKey(pem), sig);
    if (check(await this.publicKey())) return true;
    // ربما تم تدوير المفتاح: نعيد الجلب مرة واحدة
    return !this.cfg.kickPublicKey && check(await this.publicKey(true));
  }

  authorizeUrl(userId: string) {
    const clientId = process.env.KICK_CLIENT_ID;
    if (!clientId) throw new AppError(503, 'KICK_NOT_CONFIGURED', 'ربط Kick يتطلب KICK_CLIENT_ID و KICK_CLIENT_SECRET من حساب مطور Kick');
    const verifier = randomBytes(48).toString('base64url');
    const state = token(16);
    this.pkce.set(state, { verifier, userId, at: Date.now() });
    for (const [k, v] of this.pkce) if (Date.now() - v.at > 600_000) this.pkce.delete(k);
    const challenge = createHash('sha256').update(verifier).digest('base64url');
    const q = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: `${this.cfg.publicApiUrl}/integrations/kick/callback`,
      scope: 'user:read events:subscribe',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state,
    });
    return `https://id.kick.com/oauth/authorize?${q}`;
  }

  /** إكمال OAuth 2.1 (PKCE) ثم الاشتراك في أحداث القناة عبر Webhooks الرسمية */
  async callback(code: string, state: string) {
    const st = this.pkce.get(state);
    this.pkce.delete(state);
    if (!st || Date.now() - st.at > 600_000) throw new AppError(400, 'BAD_STATE', 'انتهت صلاحية طلب الربط');
    const tokRes = await fetch('https://id.kick.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: process.env.KICK_CLIENT_ID!,
        client_secret: process.env.KICK_CLIENT_SECRET ?? '',
        redirect_uri: `${this.cfg.publicApiUrl}/integrations/kick/callback`,
        code_verifier: st.verifier,
        code,
      }),
    });
    const tok = (await tokRes.json()) as { access_token?: string };
    if (!tok.access_token) throw new AppError(502, 'KICK_OAUTH', 'فشل تبادل رمز Kick');
    const me = (await (await fetch('https://api.kick.com/public/v1/users', { headers: { Authorization: `Bearer ${tok.access_token}` } })).json()) as { data?: { user_id: number }[] };
    const bid = me.data?.[0]?.user_id;
    if (!bid) throw new AppError(502, 'KICK_USER', 'تعذر قراءة حساب Kick');
    await this.db.query('insert into kick_connections (broadcaster_user_id, user_id) values ($1,$2) on conflict (broadcaster_user_id) do update set user_id = excluded.user_id', [bid, st.userId]);
    const events = ['chat.message.sent', 'channel.followed', 'channel.subscription.new', 'channel.subscription.renewal', 'channel.subscription.gifts', 'kicks.gifted'];
    await fetch('https://api.kick.com/public/v1/events/subscriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tok.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ broadcaster_user_id: bid, method: 'webhook', events: events.map((name) => ({ name, version: 1 })) }),
    });
    await audit(this.db, st.userId, 'kick.connect', String(bid));
    return bid;
  }
}

@Controller('integrations')
export class IntegrationsController {
  constructor(
    @Inject(DB) private db: Db,
    @Inject(KickService) private kick: KickService,
    @Inject(RealtimeService) private rt: RealtimeService,
    @Inject(CONFIG) private cfg: Config,
  ) {}

  /** Webhook رسمي من Kick — يُرفض أي طلب بدون توقيع صحيح أو قديم أو مكرر */
  @Post('kick/webhook')
  @HttpCode(200)
  async kickWebhook(@Req() req: Request & { rawBody?: Buffer }) {
    const h = (k: string) => String(req.headers[k] ?? '');
    const messageId = h('kick-event-message-id');
    const ts = h('kick-event-message-timestamp');
    const type = h('kick-event-type');
    const sig = h('kick-event-signature');
    if (!messageId || !ts || !sig || !req.rawBody) throw new AppError(400, 'BAD_WEBHOOK', 'ترويسات Kick ناقصة');
    if (!(await this.kick.verify(messageId, ts, req.rawBody, sig).catch(() => false))) throw new AppError(401, 'BAD_SIGNATURE', 'توقيع Kick غير صحيح');
    const age = Date.now() - Date.parse(ts);
    if (!Number.isFinite(age) || Math.abs(age) > 10 * 60_000) throw new AppError(401, 'STALE', 'إشعار قديم');
    const fresh = await this.db.query("insert into webhook_events (id, source) values ($1, 'kick') on conflict do nothing returning id", [`kick:${messageId}`]);
    if (!fresh.length) return { ok: true, duplicate: true };
    const body = req.body as Record<string, any>;
    const bid = body?.broadcaster?.user_id;
    const conn = bid ? await this.db.one<{ user_id: string }>('select user_id from kick_connections where broadcaster_user_id = $1', [bid]) : null;
    const e = normalizeKick(type, messageId, body);
    if (!conn || !e) return { ok: true, relayed: 0 };
    return { ok: true, relayed: this.rt.toUser(conn.user_id, { t: 'event', e }) };
  }

  @Get('kick/authorize')
  @UseGuards(AuthGuard)
  kickAuthorize(@CurrentUser() u: AuthUser) {
    return { url: this.kick.authorizeUrl(u.id) };
  }

  @Get('kick/callback')
  async kickCallback(@Query('code') code: string, @Query('state') state: string, @Res() res: Response) {
    try {
      await this.kick.callback(code, state);
      res.redirect(`${this.cfg.webUrl}/ar/dashboard/?kick=connected`);
    } catch {
      res.redirect(`${this.cfg.webUrl}/ar/dashboard/?kick=failed`);
    }
  }

  /** ربط يدوي (للتطوير فقط) — في الإنتاج يجب استخدام OAuth أعلاه لإثبات ملكية القناة */
  @Post('kick/connect')
  @UseGuards(AuthGuard)
  async kickConnect(@CurrentUser() u: AuthUser, @Body(new Zod(kickConnectSchema)) b: z.infer<typeof kickConnectSchema>) {
    if (this.cfg.env === 'production') throw new AppError(403, 'USE_OAUTH', 'استخدم ربط Kick الرسمي');
    await this.db.query('insert into kick_connections (broadcaster_user_id, user_id) values ($1,$2) on conflict (broadcaster_user_id) do update set user_id = excluded.user_id', [b.broadcasterUserId, u.id]);
    return { ok: true };
  }

  /** مفتاح مصدر أحداث TikTok المصرّح: يُعرض مرة واحدة ويُخزن مُجزّأً */
  @Post('relay-key')
  @UseGuards(AuthGuard)
  async relayKey(@CurrentUser() u: AuthUser) {
    const key = `bgr_${token(32)}`;
    await this.db.query('delete from relay_keys where user_id = $1', [u.id]);
    await this.db.query('insert into relay_keys (key_hash, user_id) values ($1,$2)', [sha256(key), u.id]);
    await audit(this.db, u.id, 'relay.key.rotate', u.id);
    return { key };
  }

  /**
   * استقبال أحداث TikTok LIVE من مصدر مصرّح (مزوّد مرخّص أو وصول رسمي عند توفره).
   * المنصة لا تقرأ بث TikTok بنفسها ولا تخزن كلمات مرور.
   */
  @Post('tiktok/relay')
  @HttpCode(202)
  async tiktokRelay(@Req() req: Request, @Body() body: { events?: unknown[] }) {
    rateLimit(req, 'relay', 600, 60_000);
    const auth = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : '';
    const k = auth ? await this.db.one<{ user_id: string }>('select user_id from relay_keys where key_hash = $1', [sha256(auth)]) : null;
    if (!k) throw new AppError(401, 'BAD_RELAY_KEY', 'مفتاح المصدر غير صحيح');
    const list = Array.isArray(body?.events) ? body.events.slice(0, 100) : [];
    let accepted = 0;
    for (const raw of list) {
      const e = sanitizeEvent({ ...(raw as object), platform: 'tiktok', test: false });
      if (!e) continue;
      if (!e.id.startsWith('tiktok:')) e.id = `tiktok:${e.id}`;
      this.rt.toUser(k.user_id, { t: 'event', e });
      accepted++;
    }
    return { accepted, rejected: list.length - accepted };
  }
}
