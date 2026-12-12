import { generateKeyPairSync, sign } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { createApp, type AppHandle } from '../src/app';
import { openDb } from '../src/db';
import type { PaymentGateway } from '../src/modules/billing';

/** بوابة دفع وهمية للاختبار فقط — نتحكم في حالة الفاتورة لمحاكاة كل السيناريوهات */
class FakeGateway implements PaymentGateway {
  name = 'moyasar';
  invoices = new Map<string, { id: string; status: string; amount: number; currency: string; metadata: Record<string, string> }>();
  n = 0;
  async createInvoice(o: { amount: number; currency: string; orderId: string }) {
    const inv = { id: `inv_test_${++this.n}`, status: 'initiated', amount: o.amount, currency: o.currency, metadata: { order_id: o.orderId } };
    this.invoices.set(inv.id, inv);
    return { id: inv.id, url: `https://checkout.example/${inv.id}` };
  }
  async getInvoice(id: string) {
    const i = this.invoices.get(id);
    if (!i) throw new Error('not found');
    return { ...i };
  }
}

const kickKeys = generateKeyPairSync('rsa', { modulusLength: 2048 });
const KICK_PUB = kickKeys.publicKey.export({ type: 'spki', format: 'pem' }).toString();

let h: AppHandle;
let noGw: AppHandle;
const gw = new FakeGateway();
const H = { 'X-Requested-With': 'batoot' };

async function register(app: AppHandle, email: string, name = 'مستخدم') {
  const r = await request(app.app.getHttpServer()).post('/auth/register').set(H).send({ email, password: 'Batoot12345', displayName: name, acceptTerms: true });
  expect(r.status).toBe(201);
  return { cookie: r.headers['set-cookie'][0].split(';')[0] as string, token: r.body.token as string, id: r.body.user.id as string };
}

beforeAll(async () => {
  h = await createApp({
    db: await openDb(),
    gateway: gw,
    logger: false,
    config: { env: 'test', rateLimitScale: 100, adminEmails: ['admin@batoot.gg'], bank: { iban: 'SA0000000000000000000000', beneficiary: 'Batoot Gaming' }, kickPublicKey: KICK_PUB, publicApiUrl: 'http://api.test', webUrl: 'http://web.test' },
  });
  await h.app.listen(0, '127.0.0.1');
  noGw = await createApp({ db: await openDb(), gateway: null, logger: false, config: { env: 'test', bank: undefined, rateLimitScale: 100 } });
}, 60_000);

afterAll(async () => {
  await h?.app.close();
  await noGw?.app.close();
});

describe('الحسابات', () => {
  it('تسجيل، تكرار، دخول، وجلسة', async () => {
    const s = request(h.app.getHttpServer());
    const u = await register(h, 'sara@example.com', 'سارة');
    expect((await s.post('/auth/register').set(H).send({ email: 'sara@example.com', password: 'Batoot12345', displayName: 'نسخة', acceptTerms: true })).status).toBe(409);
    expect((await s.post('/auth/login').send({ email: 'sara@example.com', password: 'wrong-pass-1' })).status).toBe(401);
    const ok = await s.post('/auth/login').send({ email: 'SARA@example.com', password: 'Batoot12345' });
    expect(ok.status).toBe(200);
    const me = await s.get('/auth/me').set('Cookie', u.cookie);
    expect(me.body).toMatchObject({ email: 'sara@example.com', plan: 'free', role: 'user' });
    expect((await s.get('/auth/me')).status).toBe(401);
  });

  it('يحد من محاولات الدخول المتكررة (429)', async () => {
    const s = request(h.app.getHttpServer());
    const codes: number[] = [];
    for (let i = 0; i < 2001; i += 1) {
      const r = await s.post('/auth/login').set('X-Forwarded-For', '203.0.113.9').send({ email: 'nobody@example.com', password: 'x' });
      codes.push(r.status);
      if (r.status === 429) break;
    }
    expect(codes.at(-1)).toBe(429);
  }, 120_000);

  it('يرفض كلمات المرور الضعيفة', async () => {
    const r = await request(h.app.getHttpServer()).post('/auth/register').send({ email: 'weak@example.com', password: 'short', displayName: 'x', acceptTerms: true });
    expect(r.status).toBe(400);
  });

  it('حماية CSRF للطلبات المعدِّلة بالكوكي', async () => {
    const u = await register(h, 'csrf@example.com');
    const r = await request(h.app.getHttpServer()).post('/billing/checkout').set('Cookie', u.cookie).send({ planId: 'pro', period: 'month' });
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('CSRF');
  });
});

describe('الاشتراكات والدفع', () => {
  it('بدون بوابة دفع: رسالة واضحة بدلاً من تفعيل وهمي', async () => {
    const u = await register(noGw, 'nogw@example.com');
    const r = await request(noGw.app.getHttpServer()).post('/billing/checkout').set(H).set('Cookie', u.cookie).send({ planId: 'pro', period: 'month' });
    expect(r.status).toBe(503);
    expect(r.body.code).toBe('PAYMENT_GATEWAY_NOT_CONFIGURED');
  });

  it('لا يُفعَّل الاشتراك إلا بعد تأكيد البوابة بنفس المبلغ — ومرة واحدة فقط', async () => {
    const s = request(h.app.getHttpServer());
    const u = await register(h, 'payer@example.com');
    const plans = await s.get('/plans');
    expect(plans.body.map((p: { id: string }) => p.id)).toEqual(['free', 'pro', 'ultimate', 'agency']);
    const co = await s.post('/billing/checkout').set(H).set('Cookie', u.cookie).send({ planId: 'pro', period: 'month' });
    expect(co.status).toBe(201);
    expect(co.body.checkoutUrl).toContain('checkout.example');
    const inv = [...gw.invoices.values()].at(-1)!;
    expect(inv.amount).toBe(4900);

    // إشعار مزوّر يدّعي الدفع بينما البوابة تقول initiated
    let w = await s.post('/billing/webhooks/moyasar').send({ id: inv.id, status: 'paid' });
    expect(w.body.activated).toBe(false);
    expect((await s.get('/auth/me').set('Cookie', u.cookie)).body.plan).toBe('free');

    // البوابة تقول مدفوع لكن بمبلغ مختلف
    inv.status = 'paid';
    inv.amount = 100;
    w = await s.post('/billing/webhooks/moyasar').send({ id: inv.id });
    expect(w.body.reason).toBe('MISMATCH');

    inv.amount = 4900;
    w = await s.post('/billing/webhooks/moyasar').send({ id: inv.id });
    expect(w.body.activated).toBe(true);
    const me = await s.get('/auth/me').set('Cookie', u.cookie);
    expect(me.body.plan).toBe('pro');
    const exp1 = me.body.planExpiresAt;

    // تكرار الإشعار لا يمدد الاشتراك مرة ثانية
    await s.post('/billing/webhooks/moyasar').send({ id: inv.id });
    await s.post(`/billing/orders/${co.body.orderId}/verify`).set(H).set('Cookie', u.cookie);
    expect((await s.get('/auth/me').set('Cookie', u.cookie)).body.planExpiresAt).toBe(exp1);

    const invoice = await s.get(`/billing/orders/${co.body.orderId}/invoice`).set('Cookie', u.cookie);
    expect(invoice.body.totals).toMatchObject({ total: 49, currency: 'SAR' });
    expect(invoice.body.totals.net + invoice.body.totals.vat).toBeCloseTo(49, 2);
  });

  it('الكوبونات والتحويل البنكي وموافقة الإدارة', async () => {
    const s = request(h.app.getHttpServer());
    const admin = await register(h, 'admin@batoot.gg', 'المدير');
    const u = await register(h, 'bank@example.com');
    expect((await s.get('/admin/users').set('Cookie', u.cookie)).status).toBe(403);
    expect((await s.post('/admin/coupons').set(H).set('Cookie', admin.cookie).send({ code: 'launch20', kind: 'percent', value: 20, maxRedemptions: 1 })).status).toBe(201);
    const co = await s.post('/billing/checkout').set(H).set('Cookie', u.cookie).send({ planId: 'ultimate', period: 'month', method: 'bank_transfer', coupon: 'launch20' });
    expect(co.body.status).toBe('awaiting_transfer');
    expect(co.body.bank.amount).toBeCloseTo(63.2, 2);
    expect((await s.get('/auth/me').set('Cookie', u.cookie)).body.plan).toBe('free');
    expect((await s.post(`/admin/orders/${co.body.orderId}/approve-transfer`).set(H).set('Cookie', admin.cookie)).status).toBe(201);
    expect((await s.get('/auth/me').set('Cookie', u.cookie)).body.plan).toBe('ultimate');
    // الكوبون استُنفد
    const again = await s.post('/billing/checkout').set(H).set('Cookie', u.cookie).send({ planId: 'pro', period: 'month', method: 'bank_transfer', coupon: 'LAUNCH20' });
    expect(again.body.code).toBe('COUPON_INVALID');
    const audit = await s.get('/admin/audit').set('Cookie', admin.cookie);
    expect(audit.body.some((a: { action: string }) => a.action === 'order.paid')).toBe(true);
  });
});

describe('ربط المنصات', () => {
  it('Kick: يقبل التوقيع الصحيح فقط ويمنع التكرار ويمرر الحدث للبرنامج', async () => {
    const s = request(h.app.getHttpServer());
    const u = await register(h, 'kicker@example.com');
    await s.post('/integrations/kick/connect').set(H).set('Cookie', u.cookie).send({ broadcasterUserId: 123456789 });
    const port = (h.app.getHttpServer().address() as AddressInfo).port;
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
    const received: unknown[] = [];
    await new Promise<void>((res) => ws.on('open', () => res()));
    ws.on('message', (d) => received.push(JSON.parse(String(d))));
    ws.send(JSON.stringify({ t: 'hello', role: 'control', token: u.token }));
    await new Promise((r) => setTimeout(r, 150));

    const body = JSON.stringify({ broadcaster: { user_id: 123456789, username: 'me' }, sender: { user_id: 55, username: 'gifter' }, gift: { amount: 500, name: 'Rage Quit', type: 'LEVEL_UP', tier: 'MID' }, created_at: new Date().toISOString() });
    const mid = '01KTESTMSG00000000000001';
    const ts = new Date().toISOString();
    const sig = sign('sha256', Buffer.from(`${mid}.${ts}.${body}`), kickKeys.privateKey).toString('base64');
    const send = (signature: string) =>
      s.post('/integrations/kick/webhook').set('Content-Type', 'application/json').set('Kick-Event-Message-Id', mid).set('Kick-Event-Message-Timestamp', ts).set('Kick-Event-Type', 'kicks.gifted').set('Kick-Event-Signature', signature).send(body);
    expect((await send(Buffer.from('forged').toString('base64'))).status).toBe(401);
    const ok = await send(sig);
    expect(ok.status).toBe(200);
    expect(ok.body.relayed).toBe(1);
    expect((await send(sig)).body.duplicate).toBe(true);
    await new Promise((r) => setTimeout(r, 150));
    const ev = received.find((m) => (m as { t: string }).t === 'event') as { e: { platform: string; gift: { unitValue: number } } };
    expect(ev.e.platform).toBe('kick');
    expect(ev.e.gift.unitValue).toBe(500);
    ws.close();
  });

  it('مصدر TikTok المصرّح: مفتاح صحيح فقط وتنظيف الأحداث', async () => {
    const s = request(h.app.getHttpServer());
    const u = await register(h, 'tiktoker@example.com');
    const k = await s.post('/integrations/relay-key').set(H).set('Cookie', u.cookie);
    expect(k.body.key).toMatch(/^bgr_/);
    expect((await s.post('/integrations/tiktok/relay').set('Authorization', 'Bearer bad').send({ events: [] })).status).toBe(401);
    const r = await s
      .post('/integrations/tiktok/relay')
      .set('Authorization', `Bearer ${k.body.key}`)
      .send({ events: [{ id: '1', type: 'gift', user: { id: 'v', name: 'مشاهد' }, gift: { id: 'Rose', name: 'Rose', count: 1, unitValue: 1 } }, { id: 'x', type: 'hack' }] });
    expect(r.status).toBe(202);
    expect(r.body).toEqual({ accepted: 1, rejected: 1 });
  });
});

describe('الأوفرلاي والدعم والتقييم والمطورين والوكالات', () => {
  it('الأوفرلاي: رابط بمفتاح، والمفتاح الخاطئ مرفوض، والتعديل يُدفع', async () => {
    const s = request(h.app.getHttpServer());
    const u = await register(h, 'overlay@example.com');
    const c = await s.post('/overlays').set(H).set('Cookie', u.cookie).send({ type: 'top-supporters', name: 'داعمين', style: {} });
    expect(c.status).toBe(201);
    expect((await s.get(`/overlays/${c.body.id}/public?k=wrong`)).status).toBe(404);
    expect((await s.get(`/overlays/${c.body.id}/public?k=${c.body.token}`)).body.type).toBe('top-supporters');
    const p = await s.patch(`/overlays/${c.body.id}`).set(H).set('Cookie', u.cookie).send({ style: { primary: '#FF0000' } });
    expect(p.body.ok).toBe(true);
  });

  it('تذاكر الدعم والتقييمات الحقيقية', async () => {
    const s = request(h.app.getHttpServer());
    const t = await s.post('/support/tickets').send({ email: 'a@b.co', name: 'علي', category: 'technical', subject: 'مشكلة', message: 'الهدايا لا تظهر في اللعبة' });
    expect(t.body.id).toMatch(/^T-/);
    expect((await s.post('/support/tickets').send({ email: 'x' })).status).toBe(400);
    const u = await register(h, 'rater@example.com');
    expect((await s.get('/catalog/neon-rush/rating')).body).toEqual({ avg: 0, count: 0, mine: null });
    const r = await s.post('/catalog/neon-rush/rating').set(H).set('Cookie', u.cookie).send({ stars: 5 });
    expect(r.body).toEqual({ avg: 5, count: 1, mine: 5 });
    expect((await s.get('/catalog/not-a-product/rating')).status).toBe(404);
  });

  it('منصة المطورين: رفض الملف غير الصالح والكود الخطر، وقبول السليم للمراجعة', async () => {
    const s = request(h.app.getHttpServer());
    const u = await register(h, 'dev@example.com');
    const bad = await s.post('/developer/plugins').set(H).set('Cookie', u.cookie).send({ manifest: { id: 'x' } });
    expect(bad.body.status).toBe('invalid');
    const manifest = { id: 'com.dev.pack', name: { ar: 'حزمة', en: 'Pack' }, version: '1.0.0', developer: { name: 'Dev', email: 'dev@example.com' }, kind: 'effects', game: 'neon-rush', engine: '>=0.1.0', entry: 'index.js', events: ['gift'] };
    const risky = await s.post('/developer/plugins').set(H).set('Cookie', u.cookie).send({ manifest, source: 'eval("x")' });
    expect(risky.body.status).toBe('rejected_scan');
    const good = await s.post('/developer/plugins').set(H).set('Cookie', u.cookie).send({ manifest, source: 'export default {effects:{}}' });
    expect(good.body.status).toBe('pending_review');
  });

  it('الوكالات: تتطلب الباقة، ثم دعوة وقبول', async () => {
    const s = request(h.app.getHttpServer());
    const owner = await register(h, 'agency@example.com');
    expect((await s.post('/agency').set(H).set('Cookie', owner.cookie).send({ name: 'وكالة النجوم' })).status).toBe(402);
    await h.db.query("insert into subscriptions (user_id, plan_id, status, current_period_end) values ($1, 'agency', 'active', now() + interval '1 month')", [owner.id]);
    expect((await s.post('/agency').set(H).set('Cookie', owner.cookie).send({ name: 'وكالة النجوم' })).status).toBe(201);
    const inv = await s.post('/agency/invites').set(H).set('Cookie', owner.cookie).send({ email: 'creator@example.com', role: 'viewer' });
    const creator = await register(h, 'creator@example.com');
    expect((await s.post(`/agency/invites/${inv.body.inviteToken}/accept`).set(H).set('Cookie', creator.cookie)).status).toBe(201);
    const a = await s.get('/agency').set('Cookie', owner.cookie);
    expect(a.body.members).toHaveLength(2);
  });

  it('حالة الخدمات بفحوصات حقيقية', async () => {
    const r = await request(h.app.getHttpServer()).get('/status');
    expect(r.body.ok).toBe(true);
    expect(r.body.components.find((c: { name: string }) => c.name === 'database').detail).toBe('pglite');
  });
});
