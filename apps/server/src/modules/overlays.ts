import { Body, Controller, Delete, Get, Inject, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { overlayConfigSchema, overlayStyleSchema } from '@batoot/shared';
import { z } from 'zod';
import { AppError, AuthGuard, CurrentUser, DB, Zod, id, safeEqual, token, type AuthUser } from '../common';
import type { Db } from '../db';
import { RealtimeService } from './realtime';

const patchSchema = z.object({ name: z.string().trim().min(1).max(60).optional(), style: overlayStyleSchema.optional() });

interface Row {
  id: string;
  user_id: string;
  type: string;
  name: string;
  style: unknown;
  token: string;
}

/** أوفرلاي سحابية: رابط مستقل لكل أوفرلاي بمفتاح وصول قابل للتغيير، والتعديل يُدفع فوراً للبث */
@Controller('overlays')
export class OverlaysController {
  constructor(
    @Inject(DB) private db: Db,
    @Inject(RealtimeService) private rt: RealtimeService,
  ) {}

  @Get()
  @UseGuards(AuthGuard)
  list(@CurrentUser() u: AuthUser) {
    return this.db.query('select id, type, name, style, token, updated_at from overlays where user_id = $1 order by created_at desc', [u.id]);
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@CurrentUser() u: AuthUser, @Body(new Zod(overlayConfigSchema)) b: z.infer<typeof overlayConfigSchema>) {
    const count = await this.db.one<{ n: string }>('select count(*)::text as n from overlays where user_id = $1', [u.id]);
    if (Number(count?.n) >= 100) throw new AppError(400, 'LIMIT', 'الحد الأقصى 100 أوفرلاي');
    const oid = id('ov_');
    const tk = token(24);
    await this.db.query('insert into overlays (id, user_id, type, name, style, token) values ($1,$2,$3,$4,$5,$6)', [oid, u.id, b.type, b.name, JSON.stringify(b.style), tk]);
    return { id: oid, token: tk };
  }

  @Patch(':id')
  @UseGuards(AuthGuard)
  async update(@CurrentUser() u: AuthUser, @Param('id') oid: string, @Body(new Zod(patchSchema)) b: z.infer<typeof patchSchema>) {
    const o = await this.db.one<Row>('select * from overlays where id = $1 and user_id = $2', [oid, u.id]);
    if (!o) throw new AppError(404, 'NOT_FOUND', 'الأوفرلاي غير موجود');
    const name = b.name ?? o.name;
    const style = b.style ?? o.style;
    await this.db.query('update overlays set name = $1, style = $2, updated_at = now() where id = $3', [name, JSON.stringify(style), oid]);
    const pushed = this.rt.toOverlay(oid, { t: 'overlayConfig', id: oid, config: { type: o.type, name, style } });
    return { ok: true, pushed };
  }

  @Post(':id/rotate')
  @UseGuards(AuthGuard)
  async rotate(@CurrentUser() u: AuthUser, @Param('id') oid: string) {
    const tk = token(24);
    const r = await this.db.query('update overlays set token = $1 where id = $2 and user_id = $3 returning id', [tk, oid, u.id]);
    if (!r.length) throw new AppError(404, 'NOT_FOUND', 'الأوفرلاي غير موجود');
    return { token: tk };
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  async remove(@CurrentUser() u: AuthUser, @Param('id') oid: string) {
    await this.db.query('delete from overlays where id = $1 and user_id = $2', [oid, u.id]);
    return { ok: true };
  }

  /** قراءة عامة للصفحة نفسها في OBS — تتطلب المفتاح */
  @Get(':id/public')
  async pub(@Param('id') oid: string, @Query('k') k = '') {
    const o = await this.db.one<Row>('select * from overlays where id = $1', [oid]);
    if (!o || !safeEqual(o.token, k)) throw new AppError(404, 'NOT_FOUND', 'الرابط غير صالح');
    return { type: o.type, name: o.name, style: o.style };
  }
}
