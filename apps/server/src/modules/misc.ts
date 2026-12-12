import { Body, Controller, Get, Inject, Param, Post, Req, UseGuards } from '@nestjs/common';
import { findProduct, ticketSchema } from '@batoot/shared';
import type { Request } from 'express';
import { z } from 'zod';
import { AppError, AuthGuard, CONFIG, CurrentUser, DB, SESSION_COOKIE, Zod, cookies, id, rateLimit, sha256, type AuthUser, type Config } from '../common';
import type { Db } from '../db';
import { GATEWAY, type PaymentGateway } from './billing';
import { RealtimeService } from './realtime';

const START = Date.now();

async function softUser(db: Db, req: Request): Promise<string | null> {
  const raw = cookies(req)[SESSION_COOKIE] ?? (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : undefined);
  if (!raw) return null;
  const s = await db.one<{ user_id: string }>('select user_id from sessions where id = $1 and expires_at > now()', [sha256(raw)]);
  return s?.user_id ?? null;
}

@Controller('support')
export class SupportController {
  constructor(@Inject(DB) private db: Db) {}

  @Post('tickets')
  async create(@Body(new Zod(ticketSchema)) b: z.infer<typeof ticketSchema>, @Req() req: Request) {
    rateLimit(req, 'ticket', 5, 10 * 60_000);
    const tid = `T-${id().replace(/[^A-Z0-9]/gi, '').slice(0, 7).toUpperCase()}`;
    await this.db.query('insert into tickets (id, user_id, email, name, category, subject, message) values ($1,$2,$3,$4,$5,$6,$7)', [
      tid,
      await softUser(this.db, req),
      b.email,
      b.name,
      b.category,
      b.subject,
      b.message,
    ]);
    return { id: tid };
  }

  @Get('tickets')
  @UseGuards(AuthGuard)
  mine(@CurrentUser() u: AuthUser) {
    return this.db.query('select id, category, subject, status, created_at from tickets where user_id = $1 or email = $2 order by created_at desc limit 50', [u.id, u.email]);
  }
}

@Controller('catalog')
export class CatalogController {
  constructor(@Inject(DB) private db: Db) {}

  private async summary(productId: string, userId: string | null) {
    const r = await this.db.one<{ avg: string | null; count: string }>('select avg(stars)::text as avg, count(*)::text as count from ratings where product_id = $1', [productId]);
    const mine = userId ? await this.db.one<{ stars: number }>('select stars from ratings where product_id = $1 and user_id = $2', [productId, userId]) : null;
    return { avg: r?.avg ? Math.round(Number(r.avg) * 10) / 10 : 0, count: Number(r?.count ?? 0), mine: mine?.stars ?? null };
  }

  @Get(':id/rating')
  async rating(@Param('id') pid: string, @Req() req: Request) {
    if (!findProduct(pid)) throw new AppError(404, 'NOT_FOUND', 'منتج غير موجود');
    return this.summary(pid, await softUser(this.db, req));
  }

  @Post(':id/rating')
  @UseGuards(AuthGuard)
  async rate(@CurrentUser() u: AuthUser, @Param('id') pid: string, @Body(new Zod(z.object({ stars: z.number().int().min(1).max(5) }))) b: { stars: number }) {
    if (!findProduct(pid)) throw new AppError(404, 'NOT_FOUND', 'منتج غير موجود');
    await this.db.query('insert into ratings (product_id, user_id, stars) values ($1,$2,$3) on conflict (product_id, user_id) do update set stars = excluded.stars, created_at = now()', [pid, u.id, b.stars]);
    return this.summary(pid, u.id);
  }
}

@Controller()
export class StatusController {
  constructor(
    @Inject(DB) private db: Db,
    @Inject(CONFIG) private cfg: Config,
    @Inject(RealtimeService) private rt: RealtimeService,
    @Inject(GATEWAY) private gateway: PaymentGateway | null,
  ) {}

  @Get('health')
  async health() {
    await this.db.query('select 1');
    return { ok: true };
  }

  /** فحوصات حقيقية فقط — لا أرقام مصطنعة */
  @Get('status')
  async status() {
    const t0 = performance.now();
    let dbOk = true;
    try {
      await this.db.query('select 1');
    } catch {
      dbOk = false;
    }
    const dbMs = Math.round((performance.now() - t0) * 10) / 10;
    const rt = this.rt.stats();
    const components = [
      { name: 'api', ok: true },
      { name: 'database', ok: dbOk, latencyMs: dbMs, detail: this.db.kind },
      { name: 'events', ok: true, detail: `${rt.clients} clients` },
      { name: 'payments', ok: !!this.gateway || !!this.cfg.bank, detail: this.gateway ? this.gateway.name : this.cfg.bank ? 'bank_transfer' : 'not configured' },
      { name: 'cache', ok: true, detail: rt.redis ? 'redis' : 'memory' },
    ];
    return { ok: components.every((c) => c.ok), version: '0.1.0', uptimeSec: Math.round((Date.now() - START) / 1000), components, checkedAt: new Date().toISOString() };
  }

  @Get('notifications')
  notifications() {
    return this.db.query("select id, title, body, created_at from notifications where audience = 'all' order by created_at desc limit 20");
  }
}
