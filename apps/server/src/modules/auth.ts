import { Body, Controller, Get, HttpCode, Inject, Injectable, Post, Req, Res, UseGuards } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { loginSchema, registerSchema } from '@batoot/shared';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { AppError, AuthGuard, CONFIG, CurrentUser, DB, SESSION_COOKIE, Zod, audit, cookies, id, rateLimit, sha256, token, type AuthUser, type Config } from '../common';
import type { Db } from '../db';

const SESSION_DAYS = 30;
const DUMMY_HASH = hash(token(24));

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private db: Db,
    @Inject(CONFIG) private cfg: Config,
  ) {}

  async createSession(userId: string, req: Request) {
    const raw = token(32);
    await this.db.query(`insert into sessions (id, user_id, expires_at, user_agent, ip) values ($1,$2, now() + interval '${SESSION_DAYS} days', $3, $4)`, [
      sha256(raw),
      userId,
      String(req.headers['user-agent'] ?? '').slice(0, 200),
      req.socket.remoteAddress ?? null,
    ]);
    return raw;
  }

  setCookie(res: Response, raw: string) {
    res.cookie(SESSION_COOKIE, raw, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.cfg.env === 'production',
      maxAge: SESSION_DAYS * 86400_000,
      path: '/',
    });
  }

  /** الباقة الفعلية للمستخدم: من جدول الاشتراكات إذا كانت سارية وإلا المجانية */
  async planOf(userId: string): Promise<{ plan: string; expiresAt: string | null }> {
    const s = await this.db.one<{ plan_id: string; current_period_end: Date | null; status: string }>(
      'select plan_id, current_period_end, status from subscriptions where user_id = $1',
      [userId],
    );
    if (s && s.status === 'active' && s.current_period_end && new Date(s.current_period_end) > new Date())
      return { plan: s.plan_id, expiresAt: new Date(s.current_period_end).toISOString() };
    return { plan: 'free', expiresAt: null };
  }

  async me(u: AuthUser) {
    const row = await this.db.one<{ created_at: Date }>('select created_at from users where id = $1', [u.id]);
    const p = await this.planOf(u.id);
    return { id: u.id, email: u.email, displayName: u.displayName, role: u.role, plan: p.plan, planExpiresAt: p.expiresAt, createdAt: row?.created_at };
  }
}

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(DB) private db: Db,
    @Inject(CONFIG) private cfg: Config,
    @Inject(AuthService) private auth: AuthService,
  ) {}

  @Post('register')
  async register(@Body(new Zod(registerSchema)) body: z.infer<typeof registerSchema>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    rateLimit(req, 'register', 10, 60 * 60_000);
    const exists = await this.db.one('select 1 from users where email = $1', [body.email]);
    if (exists) throw new AppError(409, 'EMAIL_TAKEN', 'البريد مسجّل مسبقاً');
    const uid = id('u_');
    const role = this.cfg.adminEmails.includes(body.email) ? 'admin' : 'user';
    await this.db.query('insert into users (id, email, password_hash, display_name, role) values ($1,$2,$3,$4,$5)', [
      uid,
      body.email,
      await hash(body.password),
      body.displayName,
      role,
    ]);
    await audit(this.db, uid, 'user.register', uid);
    const raw = await this.auth.createSession(uid, req);
    this.auth.setCookie(res, raw);
    return { user: await this.auth.me({ id: uid, email: body.email, displayName: body.displayName, role }), token: raw };
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body(new Zod(loginSchema)) body: z.infer<typeof loginSchema>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    rateLimit(req, 'login', 20, 15 * 60_000);
    const u = await this.db.one<{ id: string; password_hash: string; display_name: string; role: 'user' | 'admin'; disabled: boolean }>(
      'select id, password_hash, display_name, role, disabled from users where email = $1',
      [body.email],
    );
    // نتحقق دائماً (حتى لو البريد غير موجود) لمنع كشف وجود الحساب عبر فرق التوقيت
    const ok = await verify(u?.password_hash ?? (await DUMMY_HASH), body.password).catch(() => false);
    if (!u || !ok) throw new AppError(401, 'BAD_CREDENTIALS', 'البريد أو كلمة المرور غير صحيحة');
    if (u.disabled) throw new AppError(403, 'DISABLED', 'الحساب موقوف');
    const raw = await this.auth.createSession(u.id, req);
    this.auth.setCookie(res, raw);
    return { user: await this.auth.me({ id: u.id, email: body.email, displayName: u.display_name, role: u.role }), token: raw };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const raw = cookies(req)[SESSION_COOKIE] ?? (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : undefined);
    if (raw) await this.db.query('delete from sessions where id = $1', [sha256(raw)]);
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    return { ok: true };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() u: AuthUser) {
    return this.auth.me(u);
  }
}
