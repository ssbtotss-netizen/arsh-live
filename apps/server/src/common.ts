import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  ArgumentsHost,
  Catch,
  CanActivate,
  ExecutionContext,
  ExceptionFilter,
  HttpException,
  Inject,
  Injectable,
  PipeTransform,
  createParamDecorator,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ZodError, type ZodType } from 'zod';
import type { Db } from './db';

export const DB = Symbol('DB');
export const CONFIG = Symbol('CONFIG');

export interface Config {
  env: 'development' | 'production' | 'test';
  publicApiUrl: string;
  webUrl: string;
  webOrigins: string[];
  moyasarSecret?: string;
  moyasarWebhookSecret?: string;
  bank?: { iban: string; beneficiary: string };
  kickPublicKey?: string;
  adminEmails: string[];
  sellerVatNumber?: string;
  redisUrl?: string;
  rateLimitScale: number;
}

export function loadConfig(env = process.env): Config {
  const webUrl = env.WEB_URL ?? 'http://localhost:3000';
  return {
    env: (env.NODE_ENV as Config['env']) ?? 'development',
    publicApiUrl: env.PUBLIC_API_URL ?? 'http://localhost:4000',
    webUrl,
    webOrigins: (env.WEB_ORIGINS ?? `${webUrl},http://localhost:3000,http://localhost:3100,http://127.0.0.1:47821`).split(',').map((s) => s.trim()).filter(Boolean),
    moyasarSecret: env.MOYASAR_SECRET_KEY || undefined,
    moyasarWebhookSecret: env.MOYASAR_WEBHOOK_SECRET || undefined,
    bank: env.BANK_IBAN ? { iban: env.BANK_IBAN, beneficiary: env.BANK_BENEFICIARY ?? 'Batoot Gaming' } : undefined,
    kickPublicKey: env.KICK_PUBLIC_KEY || undefined,
    adminEmails: (env.ADMIN_EMAILS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
    sellerVatNumber: env.SELLER_VAT_NUMBER || undefined,
    redisUrl: env.REDIS_URL || undefined,
    rateLimitScale: Number(env.RATE_LIMIT_SCALE ?? 1) || 1,
  };
}

/** خطأ موحّد برمز ورسالة عربية واضحة */
export class AppError extends HttpException {
  constructor(status: number, code: string, message: string) {
    super({ code, message }, status);
  }
}

@Catch()
export class ErrorFilter implements ExceptionFilter {
  catch(err: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (err instanceof ZodError) {
      res.status(400).json({ code: 'VALIDATION', message: err.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`) });
      return;
    }
    if (err instanceof HttpException) {
      const body = err.getResponse();
      const status = err.getStatus();
      res.status(status).json(typeof body === 'string' ? { code: `HTTP_${status}`, message: body } : { code: `HTTP_${status}`, ...(body as object) });
      return;
    }
    console.error('[server] unhandled', err);
    res.status(500).json({ code: 'INTERNAL', message: 'خطأ داخلي في الخادم' });
  }
}

export class Zod<T> implements PipeTransform {
  constructor(private schema: ZodType<T>) {}
  transform(v: unknown): T {
    return this.schema.parse(v);
  }
}

export const id = (prefix = '') => prefix + randomBytes(12).toString('base64url');
export const token = (bytes = 32) => randomBytes(bytes).toString('base64url');
export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function cookies(req: Request): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
}

export const SESSION_COOKIE = 'bg_session';

/** يتحقق من الجلسة (كوكي httpOnly للموقع أو Bearer لبرنامج الكمبيوتر) */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(@Inject(DB) private db: Db) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const bearer = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : undefined;
    const raw = bearer ?? cookies(req)[SESSION_COOKIE];
    if (!raw) throw new AppError(401, 'UNAUTHENTICATED', 'يجب تسجيل الدخول');
    // حماية CSRF: الطلبات المعدِّلة بالكوكي يجب أن تحمل ترويسة مخصصة لا تستطيع النماذج الخارجية إرسالها
    if (!bearer && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers['x-requested-with'] !== 'batoot')
      throw new AppError(403, 'CSRF', 'طلب غير موثوق');
    const row = await this.db.one<{ id: string; email: string; display_name: string; role: 'user' | 'admin'; disabled: boolean }>(
      `select u.id, u.email, u.display_name, u.role, u.disabled from sessions s join users u on u.id = s.user_id
       where s.id = $1 and s.expires_at > now()`,
      [sha256(raw)],
    );
    if (!row || row.disabled) throw new AppError(401, 'UNAUTHENTICATED', 'انتهت الجلسة، سجّل الدخول مجدداً');
    req.user = { id: row.id, email: row.email, displayName: row.display_name, role: row.role };
    return true;
  }
}

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    const u = ctx.switchToHttp().getRequest<{ user?: AuthUser }>().user;
    if (u?.role !== 'admin') throw new AppError(403, 'FORBIDDEN', 'صلاحية الإدارة مطلوبة');
    return true;
  }
}

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<{ user: AuthUser }>().user);

/** محدد معدل بسيط لكل IP (في الذاكرة؛ يُستبدل بـ Redis عند تعدد الخوادم) */
const buckets = new Map<string, { n: number; reset: number }>();
let limitScale = 1;
/** مضاعف الحدود (للاختبارات أو البيئات خلف بوابات API) */
export function setRateLimitScale(n: number) {
  limitScale = n > 0 ? n : 1;
}
export function rateLimit(req: Request, key: string, max: number, windowMs: number) {
  // req.ip يحترم إعداد trust proxy (عدد الوسطاء الموثوقين) فلا يستطيع العميل تزوير عنوانه بترويسة X-Forwarded-For
  const ip = req.ip || req.socket?.remoteAddress || 'x';
  const k = `${key}:${ip}`;
  const now = Date.now();
  const b = buckets.get(k);
  if (!b || b.reset < now) {
    buckets.set(k, { n: 1, reset: now + windowMs });
    if (buckets.size > 50_000) for (const [kk, v] of buckets) if (v.reset < now) buckets.delete(kk);
    return;
  }
  if (++b.n > max * limitScale) throw new AppError(429, 'RATE_LIMITED', 'طلبات كثيرة، حاول بعد قليل');
}

export async function audit(db: Db, actorId: string | null, action: string, target?: string, meta?: unknown) {
  await db.query('insert into audit_log (actor_id, action, target, meta) values ($1,$2,$3,$4)', [actorId, action, target ?? null, meta ? JSON.stringify(meta) : null]);
}
