import { Body, Controller, Delete, Get, Inject, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { scanSource, validateManifest } from '@batoot/sdk';
import { emailSchema } from '@batoot/shared';
import { z } from 'zod';
import { AppError, AuthGuard, CurrentUser, DB, Zod, audit, id, sha256, token, type AuthUser } from '../common';
import type { Db } from '../db';
import { AuthService } from './auth';

const ROLES = z.enum(['manager', 'viewer']);

/** لوحة الوكالات: مقاعد، دعوات آمنة، أدوار الموظفين */
@Controller('agency')
@UseGuards(AuthGuard)
export class AgencyController {
  constructor(
    @Inject(DB) private db: Db,
    @Inject(AuthService) private auth: AuthService,
  ) {}

  private async mine(userId: string) {
    return this.db.one<{ id: string; owner_id: string; name: string; seats: number; role: string }>(
      `select a.*, m.role from agencies a join agency_members m on m.agency_id = a.id where m.user_id = $1 limit 1`,
      [userId],
    );
  }

  @Get()
  async get(@CurrentUser() u: AuthUser) {
    const a = await this.mine(u.id);
    if (!a) return { agency: null };
    const members = await this.db.query(
      `select m.user_id as id, u.display_name as name, u.email, m.role, m.joined_at from agency_members m join users u on u.id = m.user_id where m.agency_id = $1 order by m.joined_at`,
      [a.id],
    );
    const invites = a.role === 'viewer' ? [] : await this.db.query('select email, role, expires_at from agency_invites where agency_id = $1 and accepted_at is null and expires_at > now()', [a.id]);
    return { agency: { id: a.id, name: a.name, seats: a.seats, role: a.role }, members, invites };
  }

  @Post()
  async create(@CurrentUser() u: AuthUser, @Body(new Zod(z.object({ name: z.string().trim().min(2).max(60) }))) b: { name: string }) {
    if ((await this.auth.planOf(u.id)).plan !== 'agency') throw new AppError(402, 'PLAN_REQUIRED', 'إنشاء وكالة يتطلب باقة الوكالات');
    if (await this.mine(u.id)) throw new AppError(409, 'EXISTS', 'لديك وكالة بالفعل');
    const aid = id('ag_');
    await this.db.query('insert into agencies (id, owner_id, name) values ($1,$2,$3)', [aid, u.id, b.name]);
    await this.db.query("insert into agency_members (agency_id, user_id, role) values ($1,$2,'owner')", [aid, u.id]);
    await audit(this.db, u.id, 'agency.create', aid);
    return { id: aid };
  }

  @Post('invites')
  async invite(@CurrentUser() u: AuthUser, @Body(new Zod(z.object({ email: emailSchema, role: ROLES.default('viewer') }))) b: { email: string; role: string }) {
    const a = await this.mine(u.id);
    if (!a || a.role === 'viewer') throw new AppError(403, 'FORBIDDEN', 'لا تملك صلاحية الدعوة');
    const used = await this.db.one<{ n: string }>('select count(*)::text as n from agency_members where agency_id = $1', [a.id]);
    if (Number(used?.n) >= a.seats) throw new AppError(400, 'NO_SEATS', 'لا توجد مقاعد متاحة');
    const raw = token(24);
    await this.db.query("insert into agency_invites (token_hash, agency_id, email, role, expires_at) values ($1,$2,$3,$4, now() + interval '7 days')", [sha256(raw), a.id, b.email, b.role]);
    await audit(this.db, u.id, 'agency.invite', a.id, { email: b.email });
    // خدمة البريد غير مفعلة بعد: نعيد رابط الدعوة ليرسله المالك بنفسه
    return { inviteToken: raw, note: 'أرسل رابط الدعوة للمدعو — الإرسال التلقائي بالبريد يتطلب ضبط مزوّد بريد' };
  }

  @Post('invites/:token/accept')
  async accept(@CurrentUser() u: AuthUser, @Param('token') raw: string) {
    const inv = await this.db.one<{ agency_id: string; email: string; role: string }>(
      'select agency_id, email, role from agency_invites where token_hash = $1 and accepted_at is null and expires_at > now()',
      [sha256(raw)],
    );
    if (!inv) throw new AppError(404, 'INVALID_INVITE', 'الدعوة غير صالحة أو منتهية');
    if (inv.email !== u.email) throw new AppError(403, 'WRONG_ACCOUNT', 'الدعوة مرسلة لبريد آخر');
    await this.db.query('insert into agency_members (agency_id, user_id, role) values ($1,$2,$3) on conflict do nothing', [inv.agency_id, u.id, inv.role]);
    await this.db.query('update agency_invites set accepted_at = now() where token_hash = $1', [sha256(raw)]);
    return { ok: true, agencyId: inv.agency_id };
  }

  @Patch('members/:userId')
  async setRole(@CurrentUser() u: AuthUser, @Param('userId') uid: string, @Body(new Zod(z.object({ role: ROLES }))) b: { role: string }) {
    const a = await this.mine(u.id);
    if (!a || a.role !== 'owner') throw new AppError(403, 'FORBIDDEN', 'للمالك فقط');
    await this.db.query("update agency_members set role = $1 where agency_id = $2 and user_id = $3 and role <> 'owner'", [b.role, a.id, uid]);
    return { ok: true };
  }

  @Delete('members/:userId')
  async remove(@CurrentUser() u: AuthUser, @Param('userId') uid: string) {
    const a = await this.mine(u.id);
    if (!a || a.role === 'viewer') throw new AppError(403, 'FORBIDDEN', 'لا تملك الصلاحية');
    await this.db.query("delete from agency_members where agency_id = $1 and user_id = $2 and role <> 'owner'", [a.id, uid]);
    return { ok: true };
  }
}

/** منصة المطورين: إرسال الإضافات للمراجعة بعد التحقق الآلي من ملف التعريف والكود */
@Controller('developer')
@UseGuards(AuthGuard)
export class DeveloperController {
  constructor(@Inject(DB) private db: Db) {}

  @Post('plugins')
  async submit(@CurrentUser() u: AuthUser, @Body() body: { manifest?: unknown; source?: unknown }) {
    const v = validateManifest(body?.manifest);
    if (!v.ok || !v.manifest) return { status: 'invalid', issues: v.issues };
    const scan = typeof body.source === 'string' ? scanSource(body.source.slice(0, 2_000_000), v.manifest) : [];
    const issues = [...v.issues, ...scan];
    if (scan.some((i) => i.severity === 'error')) return { status: 'rejected_scan', issues };
    const existing = await this.db.one<{ id: string; developer_id: string }>("select id, developer_id from plugins where manifest->>'id' = $1", [v.manifest.id]);
    if (existing && existing.developer_id !== u.id) throw new AppError(409, 'ID_TAKEN', 'معرّف الإضافة مستخدم من مطور آخر');
    const pid = existing?.id ?? id('pl_');
    await this.db.query(
      `insert into plugins (id, developer_id, manifest, status, issues) values ($1,$2,$3,'pending_review',$4)
       on conflict (id) do update set manifest = excluded.manifest, status = 'pending_review', issues = excluded.issues, updated_at = now()`,
      [pid, u.id, JSON.stringify(v.manifest), JSON.stringify(issues)],
    );
    await audit(this.db, u.id, 'plugin.submit', pid, { id: v.manifest.id, version: v.manifest.version });
    return { id: pid, status: 'pending_review', issues };
  }

  @Get('plugins')
  mine(@CurrentUser() u: AuthUser) {
    return this.db.query("select id, manifest->>'id' as plugin_id, manifest->>'version' as version, status, issues, review_note, updated_at from plugins where developer_id = $1 order by updated_at desc", [u.id]);
  }
}
