import { Body, Controller, Get, Inject, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AdminGuard, AppError, AuthGuard, CurrentUser, DB, Zod, audit, id, type AuthUser } from '../common';
import type { Db } from '../db';
import { BillingService } from './billing';
import { RealtimeService } from './realtime';

const couponSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,40}$/),
  kind: z.enum(['percent', 'fixed']),
  value: z.number().int().positive().max(100000),
  maxRedemptions: z.number().int().positive().optional(),
  expiresAt: z.string().datetime().optional(),
  planIds: z.array(z.enum(['pro', 'ultimate', 'agency'])).optional(),
});
const planPatch = z.object({
  priceMonthly: z.number().int().min(0).max(100000).optional(),
  priceYearly: z.number().int().min(0).max(1000000).optional(),
  highlight: z.boolean().optional(),
  active: z.boolean().optional(),
  features: z.object({ ar: z.array(z.string().max(120)).max(20), en: z.array(z.string().max(120)).max(20) }).optional(),
});

/** لوحة الإدارة العليا — كل إجراء يُسجَّل في سجل العمليات الإدارية */
@Controller('admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(
    @Inject(DB) private db: Db,
    @Inject(BillingService) private billing: BillingService,
    @Inject(RealtimeService) private rt: RealtimeService,
  ) {}

  @Get('stats')
  async stats() {
    const one = async (sql: string) => Number((await this.db.one<{ n: string }>(sql))?.n ?? 0);
    return {
      users: await one('select count(*)::text as n from users'),
      activeSubs: await this.db.query("select plan_id, count(*)::int as n from subscriptions where status = 'active' and current_period_end > now() group by plan_id"),
      revenueHalalas: await one("select coalesce(sum(amount),0)::text as n from orders where status = 'paid'"),
      pendingTransfers: await one("select count(*)::text as n from orders where status = 'awaiting_transfer'"),
      openTickets: await one("select count(*)::text as n from tickets where status = 'open'"),
      pendingPlugins: await one("select count(*)::text as n from plugins where status = 'pending_review'"),
      realtime: this.rt.stats(),
    };
  }

  @Get('users')
  users(@Query('q') q = '') {
    return this.db.query(
      `select u.id, u.email, u.display_name, u.role, u.disabled, u.created_at, s.plan_id, s.current_period_end
       from users u left join subscriptions s on s.user_id = u.id
       where ($1 = '' or u.email ilike '%' || $1 || '%' or u.display_name ilike '%' || $1 || '%') order by u.created_at desc limit 200`,
      [q.slice(0, 80)],
    );
  }

  @Patch('users/:id')
  async patchUser(@CurrentUser() a: AuthUser, @Param('id') uid: string, @Body(new Zod(z.object({ role: z.enum(['user', 'admin']).optional(), disabled: z.boolean().optional() }))) b: { role?: string; disabled?: boolean }) {
    if (uid === a.id && (b.role === 'user' || b.disabled)) throw new AppError(400, 'SELF', 'لا يمكنك تخفيض أو إيقاف حسابك');
    if (b.role) await this.db.query('update users set role = $1 where id = $2', [b.role, uid]);
    if (b.disabled !== undefined) {
      await this.db.query('update users set disabled = $1 where id = $2', [b.disabled, uid]);
      if (b.disabled) await this.db.query('delete from sessions where user_id = $1', [uid]);
    }
    await audit(this.db, a.id, 'admin.user.update', uid, b);
    return { ok: true };
  }

  @Get('orders')
  orders(@Query('status') status = '') {
    return this.db.query(
      `select o.*, u.email from orders o join users u on u.id = o.user_id where ($1 = '' or o.status = $1) order by o.created_at desc limit 200`,
      [status],
    );
  }

  /** تأكيد التحويل البنكي يدوياً بعد مطابقته في كشف الحساب */
  @Post('orders/:id/approve-transfer')
  async approve(@CurrentUser() a: AuthUser, @Param('id') oid: string) {
    const o = await this.db.one<{ status: string; method: string }>('select status, method from orders where id = $1', [oid]);
    if (!o || o.method !== 'bank_transfer') throw new AppError(404, 'NOT_FOUND', 'طلب تحويل غير موجود');
    if (o.status !== 'awaiting_transfer' && o.status !== 'paid') throw new AppError(400, 'BAD_STATE', 'حالة الطلب لا تسمح بالتأكيد');
    await this.billing.markPaid(oid, a.id);
    return { ok: true };
  }

  @Post('orders/:id/reject')
  async reject(@CurrentUser() a: AuthUser, @Param('id') oid: string) {
    await this.db.query("update orders set status = 'canceled' where id = $1 and status in ('awaiting_transfer','pending')", [oid]);
    await audit(this.db, a.id, 'admin.order.reject', oid);
    return { ok: true };
  }

  @Get('coupons')
  coupons() {
    return this.db.query('select * from coupons order by created_at desc');
  }

  @Post('coupons')
  async createCoupon(@CurrentUser() a: AuthUser, @Body(new Zod(couponSchema)) b: z.infer<typeof couponSchema>) {
    if (b.kind === 'percent' && b.value > 100) throw new AppError(400, 'BAD_VALUE', 'النسبة لا تتجاوز 100');
    await this.db.query('insert into coupons (code, kind, value, max_redemptions, expires_at, plan_ids) values ($1,$2,$3,$4,$5,$6)', [
      b.code,
      b.kind,
      b.value,
      b.maxRedemptions ?? null,
      b.expiresAt ?? null,
      b.planIds ? JSON.stringify(b.planIds) : null,
    ]);
    await audit(this.db, a.id, 'admin.coupon.create', b.code, b);
    return { ok: true };
  }

  @Patch('coupons/:code')
  async toggleCoupon(@CurrentUser() a: AuthUser, @Param('code') code: string, @Body(new Zod(z.object({ active: z.boolean() }))) b: { active: boolean }) {
    await this.db.query('update coupons set active = $1 where code = $2', [b.active, code]);
    await audit(this.db, a.id, 'admin.coupon.toggle', code, b);
    return { ok: true };
  }

  @Put('plans/:id')
  async plan(@CurrentUser() a: AuthUser, @Param('id') pid: string, @Body(new Zod(planPatch)) b: z.infer<typeof planPatch>) {
    const sets: string[] = [];
    const vals: unknown[] = [];
    const add = (col: string, v: unknown) => {
      vals.push(v);
      sets.push(`${col} = $${vals.length}`);
    };
    if (b.priceMonthly !== undefined) add('price_monthly', b.priceMonthly);
    if (b.priceYearly !== undefined) add('price_yearly', b.priceYearly);
    if (b.highlight !== undefined) add('highlight', b.highlight);
    if (b.active !== undefined) add('active', b.active);
    if (b.features) add('features', JSON.stringify(b.features));
    if (!sets.length) return { ok: true };
    vals.push(pid);
    const r = await this.db.query(`update plans set ${sets.join(', ')} where id = $${vals.length} returning id`, vals);
    if (!r.length) throw new AppError(404, 'NOT_FOUND', 'باقة غير موجودة');
    await audit(this.db, a.id, 'admin.plan.update', pid, b);
    return { ok: true };
  }

  @Get('tickets')
  tickets() {
    return this.db.query('select * from tickets order by created_at desc limit 200');
  }

  @Post('tickets/:id/close')
  async closeTicket(@CurrentUser() a: AuthUser, @Param('id') tid: string) {
    await this.db.query("update tickets set status = 'closed' where id = $1", [tid]);
    await audit(this.db, a.id, 'admin.ticket.close', tid);
    return { ok: true };
  }

  @Get('plugins')
  plugins() {
    return this.db.query("select p.id, p.manifest, p.status, p.issues, p.review_note, p.updated_at, u.email as developer from plugins p join users u on u.id = p.developer_id order by p.updated_at desc");
  }

  /** مراجعة الإضافات: اعتماد، رفض، أو إيقاف فوري لأي إضافة غير آمنة */
  @Post('plugins/:id/:action')
  async review(@CurrentUser() a: AuthUser, @Param('id') pid: string, @Param('action') action: string, @Body() b: { note?: string }) {
    const status = { approve: 'approved', reject: 'rejected', disable: 'disabled' }[action];
    if (!status) throw new AppError(400, 'BAD_ACTION', 'إجراء غير معروف');
    const r = await this.db.query('update plugins set status = $1, review_note = $2, updated_at = now() where id = $3 returning id', [status, String(b?.note ?? '').slice(0, 500), pid]);
    if (!r.length) throw new AppError(404, 'NOT_FOUND', 'إضافة غير موجودة');
    await audit(this.db, a.id, `admin.plugin.${action}`, pid);
    return { ok: true, status };
  }

  @Get('settings')
  settings() {
    return this.db.query('select key, value from settings');
  }

  @Put('settings/revenue-share')
  async revenueShare(@CurrentUser() a: AuthUser, @Body(new Zod(z.object({ developerPercent: z.number().int().min(0).max(100) }))) b: { developerPercent: number }) {
    await this.db.query("insert into settings (key, value) values ('revenue_share_percent', $1) on conflict (key) do update set value = excluded.value", [JSON.stringify(b.developerPercent)]);
    await audit(this.db, a.id, 'admin.revenue_share', undefined, b);
    return { ok: true };
  }

  @Post('notifications')
  async notify(@CurrentUser() a: AuthUser, @Body(new Zod(z.object({ title: z.string().min(2).max(120), body: z.string().min(2).max(2000) }))) b: { title: string; body: string }) {
    const nid = id('n_');
    await this.db.query('insert into notifications (id, title, body) values ($1,$2,$3)', [nid, b.title, b.body]);
    await audit(this.db, a.id, 'admin.notify', nid);
    return { id: nid };
  }

  @Get('audit')
  auditLog() {
    return this.db.query('select a.*, u.email as actor from audit_log a left join users u on u.id = a.actor_id order by a.id desc limit 300');
  }
}
