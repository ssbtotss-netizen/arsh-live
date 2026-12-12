import { Body, Controller, Get, HttpCode, Inject, Injectable, Param, Post, Req, UseGuards } from '@nestjs/common';
import { checkoutSchema, splitVat } from '@batoot/shared';
import type { Request } from 'express';
import { z } from 'zod';
import { AppError, AuthGuard, CONFIG, CurrentUser, DB, Zod, audit, id, safeEqual, type AuthUser, type Config } from '../common';
import type { Db } from '../db';

/** بوابة دفع قابلة للاستبدال (ميسّر افتراضياً) */
export interface PaymentGateway {
  name: string;
  createInvoice(o: { amount: number; currency: string; description: string; orderId: string; callbackUrl: string; successUrl: string; backUrl: string }): Promise<{ id: string; url: string }>;
  getInvoice(id: string): Promise<{ id: string; status: string; amount: number; currency: string; metadata?: Record<string, string> }>;
}
export const GATEWAY = Symbol('GATEWAY');

/** ميسّر — Invoices API: صفحة دفع مستضافة تدعم مدى وApple Pay وVisa وMastercard حسب تفعيل حساب التاجر */
export class MoyasarGateway implements PaymentGateway {
  name = 'moyasar';
  constructor(
    private secret: string,
    private base = 'https://api.moyasar.com/v1',
  ) {}
  private headers() {
    return { Authorization: `Basic ${Buffer.from(`${this.secret}:`).toString('base64')}`, 'Content-Type': 'application/json' };
  }
  async createInvoice(o: Parameters<PaymentGateway['createInvoice']>[0]) {
    const r = await fetch(`${this.base}/invoices`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({
        amount: o.amount,
        currency: o.currency,
        description: o.description,
        callback_url: o.callbackUrl,
        success_url: o.successUrl,
        back_url: o.backUrl,
        metadata: { order_id: o.orderId },
      }),
    });
    const j = (await r.json().catch(() => ({}))) as { id?: string; url?: string; message?: string };
    if (!r.ok || !j.id || !j.url) throw new AppError(502, 'GATEWAY_ERROR', `تعذر إنشاء الفاتورة لدى ميسّر: ${j.message ?? r.status}`);
    return { id: j.id, url: j.url };
  }
  async getInvoice(invoiceId: string) {
    if (!/^[\w-]{6,80}$/.test(invoiceId)) throw new AppError(400, 'BAD_INVOICE', 'معرّف فاتورة غير صالح');
    const r = await fetch(`${this.base}/invoices/${invoiceId}`, { headers: this.headers() });
    if (!r.ok) throw new AppError(502, 'GATEWAY_ERROR', `تعذر التحقق من الفاتورة (${r.status})`);
    return (await r.json()) as { id: string; status: string; amount: number; currency: string; metadata?: Record<string, string> };
  }
}

interface OrderRow {
  id: string;
  user_id: string;
  plan_id: string;
  period: 'month' | 'year';
  method: string;
  status: string;
  amount: number;
  net: number;
  vat: number;
  currency: string;
  gateway_ref: string | null;
  reference: string | null;
  invoice_no: string | null;
  coupon_code: string | null;
  created_at: Date;
  paid_at: Date | null;
}

@Injectable()
export class BillingService {
  constructor(
    @Inject(DB) private db: Db,
    @Inject(CONFIG) private cfg: Config,
    @Inject(GATEWAY) private gateway: PaymentGateway | null,
  ) {}

  async price(planId: string, period: 'month' | 'year', couponCode?: string) {
    const plan = await this.db.one<{ price_monthly: number; price_yearly: number; currency: string; active: boolean; name_ar: string }>(
      'select price_monthly, price_yearly, currency, active, name_ar from plans where id = $1',
      [planId],
    );
    if (!plan || !plan.active) throw new AppError(404, 'PLAN_NOT_FOUND', 'الباقة غير متاحة');
    let total = (period === 'month' ? plan.price_monthly : plan.price_yearly) * 100;
    let coupon: string | null = null;
    if (couponCode) {
      const c = await this.db.one<{ code: string; kind: string; value: number; max_redemptions: number | null; redemptions: number; expires_at: Date | null; plan_ids: string[] | null; active: boolean }>(
        'select * from coupons where code = $1',
        [couponCode],
      );
      const valid =
        c && c.active && (!c.expires_at || new Date(c.expires_at) > new Date()) && (c.max_redemptions === null || c.redemptions < c.max_redemptions) && (!c.plan_ids || c.plan_ids.includes(planId));
      if (!valid) throw new AppError(400, 'COUPON_INVALID', 'كود الخصم غير صالح أو منتهي');
      total = c.kind === 'percent' ? Math.round(total * (1 - Math.min(100, c.value) / 100)) : Math.max(0, total - c.value * 100);
      coupon = c.code;
    }
    if (total < 100) throw new AppError(400, 'AMOUNT_TOO_LOW', 'المبلغ بعد الخصم أقل من الحد الأدنى للدفع');
    return { total, currency: plan.currency, coupon, planName: plan.name_ar };
  }

  async checkout(u: AuthUser, body: z.infer<typeof checkoutSchema>) {
    const { total, currency, coupon, planName } = await this.price(body.planId, body.period, body.coupon);
    const { net, vat } = splitVat(total);
    const orderId = id('ord_');
    const reference = `BG-${id().replace(/[^A-Z0-9]/gi, '').slice(0, 8).toUpperCase()}`;
    if (body.method === 'bank_transfer') {
      if (!this.cfg.bank) throw new AppError(503, 'BANK_TRANSFER_NOT_CONFIGURED', 'التحويل البنكي غير مفعّل بعد (BANK_IBAN غير مضبوط)');
      await this.db.query(
        `insert into orders (id, user_id, plan_id, period, method, status, amount, net, vat, currency, coupon_code, reference) values ($1,$2,$3,$4,'bank_transfer','awaiting_transfer',$5,$6,$7,$8,$9,$10)`,
        [orderId, u.id, body.planId, body.period, total, net, vat, currency, coupon, reference],
      );
      await audit(this.db, u.id, 'order.create', orderId, { method: 'bank_transfer', total });
      return { orderId, status: 'awaiting_transfer', bank: { ...this.cfg.bank, reference, amount: total / 100 } };
    }
    if (!this.gateway) throw new AppError(503, 'PAYMENT_GATEWAY_NOT_CONFIGURED', 'بوابة الدفع غير مفعّلة بعد (MOYASAR_SECRET_KEY غير مضبوط). لا يمكن إتمام الدفع الآن.');
    await this.db.query(
      `insert into orders (id, user_id, plan_id, period, method, status, amount, net, vat, currency, coupon_code, reference) values ($1,$2,$3,$4,$5,'pending',$6,$7,$8,$9,$10,$11)`,
      [orderId, u.id, body.planId, body.period, this.gateway.name, total, net, vat, currency, coupon, reference],
    );
    const inv = await this.gateway.createInvoice({
      amount: total,
      currency,
      description: `Batoot Gaming — ${planName} (${body.period === 'month' ? 'شهري' : 'سنوي'}) #${reference}`,
      orderId,
      callbackUrl: `${this.cfg.publicApiUrl}/billing/webhooks/moyasar`,
      successUrl: `${this.cfg.webUrl}/ar/dashboard/?order=${orderId}`,
      backUrl: `${this.cfg.webUrl}/ar/pricing/`,
    });
    await this.db.query('update orders set gateway_ref = $1 where id = $2', [inv.id, orderId]);
    await audit(this.db, u.id, 'order.create', orderId, { method: this.gateway.name, total });
    return { orderId, status: 'pending', checkoutUrl: inv.url };
  }

  /**
   * التحقق من الدفع من الخادم مباشرة: لا نثق بأي بيانات من المتصفح أو من جسم الإشعار.
   * التفعيل يحدث فقط إذا قالت البوابة إن الفاتورة مدفوعة وبنفس المبلغ والعملة ورقم الطلب.
   */
  async verifyGatewayInvoice(invoiceId: string): Promise<{ activated: boolean; reason?: string }> {
    if (!this.gateway) throw new AppError(503, 'PAYMENT_GATEWAY_NOT_CONFIGURED', 'بوابة الدفع غير مفعّلة');
    const order = await this.db.one<OrderRow>('select * from orders where gateway_ref = $1', [invoiceId]);
    if (!order) return { activated: false, reason: 'ORDER_NOT_FOUND' };
    if (order.status === 'paid') return { activated: true, reason: 'ALREADY_PAID' };
    const inv = await this.gateway.getInvoice(invoiceId);
    if (inv.status !== 'paid') return { activated: false, reason: `STATUS_${inv.status}` };
    if (inv.amount !== order.amount || inv.currency !== order.currency || (inv.metadata?.order_id && inv.metadata.order_id !== order.id)) {
      await audit(this.db, null, 'order.mismatch', order.id, { inv });
      return { activated: false, reason: 'MISMATCH' };
    }
    return { activated: await this.markPaid(order.id, null) };
  }

  /** تعليم الطلب مدفوعاً وتفعيل/تمديد الاشتراك — آمن عند التكرار (idempotent) */
  async markPaid(orderId: string, actorId: string | null): Promise<boolean> {
    const rows = await this.db.query<OrderRow>(
      `update orders set status = 'paid', paid_at = now(), invoice_no = coalesce(invoice_no, $2) where id = $1 and status <> 'paid' returning *`,
      [orderId, `INV-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${id().slice(0, 6).toUpperCase()}`],
    );
    const o = rows[0];
    if (!o) return true;
    const interval = o.period === 'year' ? '1 year' : '1 month';
    await this.db.query(
      `insert into subscriptions (user_id, plan_id, status, current_period_end, updated_at)
       values ($1, $2, 'active', now() + interval '${interval}', now())
       on conflict (user_id) do update set
         plan_id = excluded.plan_id, status = 'active', updated_at = now(),
         current_period_end = case when subscriptions.plan_id = excluded.plan_id and subscriptions.current_period_end > now()
           then subscriptions.current_period_end + interval '${interval}' else now() + interval '${interval}' end`,
      [o.user_id, o.plan_id],
    );
    if (o.coupon_code) await this.db.query('update coupons set redemptions = redemptions + 1 where code = $1', [o.coupon_code]);
    await audit(this.db, actorId, 'order.paid', o.id, { plan: o.plan_id, period: o.period, amount: o.amount });
    return true;
  }

  async orders(userId: string) {
    return this.db.query(
      'select id, plan_id, period, method, status, amount, net, vat, currency, reference, invoice_no, coupon_code, created_at, paid_at from orders where user_id = $1 order by created_at desc limit 100',
      [userId],
    );
  }
}

@Controller('plans')
export class PlansController {
  constructor(@Inject(DB) private db: Db) {}
  @Get()
  async list() {
    const rows = await this.db.query<{ id: string; name_ar: string; name_en: string; price_monthly: number; price_yearly: number; currency: string; features: unknown; limits: unknown; highlight: boolean }>(
      'select * from plans where active order by sort',
    );
    return rows.map((r) => ({ id: r.id, name: { ar: r.name_ar, en: r.name_en }, priceMonthly: r.price_monthly, priceYearly: r.price_yearly, currency: r.currency, features: r.features, limits: r.limits, highlight: r.highlight }));
  }
}

@Controller('billing')
export class BillingController {
  constructor(
    @Inject(BillingService) private billing: BillingService,
    @Inject(CONFIG) private cfg: Config,
    @Inject(DB) private db: Db,
  ) {}

  @Post('checkout')
  @UseGuards(AuthGuard)
  checkout(@CurrentUser() u: AuthUser, @Body(new Zod(checkoutSchema)) body: z.infer<typeof checkoutSchema>) {
    return this.billing.checkout(u, body);
  }

  @Get('orders')
  @UseGuards(AuthGuard)
  orders(@CurrentUser() u: AuthUser) {
    return this.billing.orders(u.id);
  }

  @Post('orders/:id/verify')
  @UseGuards(AuthGuard)
  @HttpCode(200)
  async verify(@CurrentUser() u: AuthUser, @Param('id') orderId: string) {
    const o = await this.db.one<OrderRow>('select * from orders where id = $1 and user_id = $2', [orderId, u.id]);
    if (!o) throw new AppError(404, 'NOT_FOUND', 'الطلب غير موجود');
    if (o.status === 'paid') return { status: 'paid' };
    if (!o.gateway_ref) return { status: o.status };
    const r = await this.billing.verifyGatewayInvoice(o.gateway_ref);
    return { status: r.activated ? 'paid' : o.status, reason: r.reason };
  }

  @Get('orders/:id/invoice')
  @UseGuards(AuthGuard)
  async invoice(@CurrentUser() u: AuthUser, @Param('id') orderId: string) {
    const o = await this.db.one<OrderRow>("select * from orders where id = $1 and user_id = $2 and status = 'paid'", [orderId, u.id]);
    if (!o) throw new AppError(404, 'NOT_FOUND', 'لا توجد فاتورة لهذا الطلب');
    return {
      invoiceNo: o.invoice_no,
      issuedAt: o.paid_at,
      seller: { name: 'Batoot Gaming', vatNumber: this.cfg.sellerVatNumber ?? null },
      buyer: { email: u.email, name: u.displayName },
      lines: [{ description: `${o.plan_id} / ${o.period}`, net: o.net / 100, vat: o.vat / 100, total: o.amount / 100 }],
      totals: { net: o.net / 100, vat: o.vat / 100, total: o.amount / 100, currency: o.currency, vatRate: 0.15 },
      note: this.cfg.sellerVatNumber ? undefined : 'فاتورة مبسطة — الربط مع منصة فاتورة (ZATCA) مطلوب قبل الإطلاق التجاري',
    };
  }

  /** إشعار ميسّر: نقرأ معرّف الفاتورة فقط ثم نتحقق منها من الخادم */
  @Post('webhooks/moyasar')
  @HttpCode(200)
  async moyasarWebhook(@Body() body: Record<string, unknown>, @Req() req: Request) {
    const data = (body?.data ?? {}) as Record<string, unknown>;
    if (body?.type && this.cfg.moyasarWebhookSecret) {
      const s = String(body.secret_token ?? '');
      if (!safeEqual(s, this.cfg.moyasarWebhookSecret)) throw new AppError(401, 'BAD_SIGNATURE', 'رمز الإشعار غير صحيح');
    }
    const invoiceId = String(data.invoice_id ?? (body?.type ? '' : body?.id) ?? (req.query.id as string) ?? '');
    if (!invoiceId) return { ok: true, ignored: true };
    const r = await this.billing.verifyGatewayInvoice(invoiceId);
    return { ok: true, activated: r.activated, reason: r.reason };
  }
}
