import { DEFAULT_PLANS } from '@batoot/shared';

/**
 * طبقة قاعدة البيانات: PostgreSQL حقيقي عبر DATABASE_URL في الإنتاج،
 * أو PGlite (PostgreSQL مضمّن) محلياً وفي الاختبارات — نفس SQL ونفس المخطط.
 * كل الاستعلامات مُعلمة ($1, $2) لمنع حقن SQL.
 */
export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  one<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  close(): Promise<void>;
  kind: 'postgres' | 'pglite';
}

export async function openDb(opts: { url?: string; dataDir?: string } = {}): Promise<Db> {
  if (opts.url) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: opts.url, max: 10, ssl: /sslmode=require/.test(opts.url) ? { rejectUnauthorized: false } : undefined });
    const db: Db = {
      kind: 'postgres',
      async query(sql, params) {
        return (await pool.query(sql, params as unknown[])).rows;
      },
      async one(sql, params) {
        return ((await pool.query(sql, params as unknown[])).rows[0] as never) ?? null;
      },
      close: () => pool.end(),
    };
    return db;
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const pg = opts.dataDir ? new PGlite(opts.dataDir) : new PGlite();
  await pg.waitReady;
  return {
    kind: 'pglite',
    async query(sql, params) {
      return (await pg.query(sql, params as unknown[])).rows as never;
    },
    async one(sql, params) {
      return ((await pg.query(sql, params as unknown[])).rows[0] as never) ?? null;
    },
    close: () => pg.close(),
  };
}

const MIGRATIONS: [string, string][] = [
  [
    '0001_init',
    `
create table if not exists users (
  id text primary key, email text unique not null, password_hash text not null, display_name text not null,
  role text not null default 'user', disabled boolean not null default false, created_at timestamptz not null default now());
create table if not exists sessions (
  id text primary key, user_id text not null references users(id) on delete cascade,
  created_at timestamptz not null default now(), expires_at timestamptz not null, user_agent text, ip text);
create index if not exists sessions_user on sessions(user_id);
create table if not exists plans (
  id text primary key, name_ar text not null, name_en text not null, price_monthly integer not null, price_yearly integer not null,
  currency text not null default 'SAR', features jsonb not null, limits jsonb not null, highlight boolean not null default false,
  active boolean not null default true, sort integer not null default 0);
create table if not exists subscriptions (
  user_id text primary key references users(id) on delete cascade, plan_id text not null references plans(id),
  status text not null, current_period_end timestamptz, updated_at timestamptz not null default now());
create table if not exists coupons (
  code text primary key, kind text not null check (kind in ('percent','fixed')), value integer not null check (value > 0),
  max_redemptions integer, redemptions integer not null default 0, expires_at timestamptz, plan_ids jsonb, agency_id text,
  active boolean not null default true, created_at timestamptz not null default now());
create table if not exists orders (
  id text primary key, user_id text not null references users(id), plan_id text not null, period text not null, method text not null,
  status text not null, amount integer not null, net integer not null, vat integer not null, currency text not null,
  coupon_code text, gateway_ref text, reference text unique, invoice_no text unique,
  created_at timestamptz not null default now(), paid_at timestamptz, meta jsonb);
create index if not exists orders_user on orders(user_id);
create index if not exists orders_gateway on orders(gateway_ref);
create table if not exists overlays (
  id text primary key, user_id text not null references users(id) on delete cascade, type text not null, name text not null,
  style jsonb not null, token text not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists tickets (
  id text primary key, user_id text references users(id) on delete set null, email text not null, name text not null,
  category text not null, subject text not null, message text not null, status text not null default 'open',
  created_at timestamptz not null default now());
create table if not exists ratings (
  product_id text not null, user_id text not null references users(id) on delete cascade,
  stars integer not null check (stars between 1 and 5), created_at timestamptz not null default now(), primary key (product_id, user_id));
create table if not exists agencies (
  id text primary key, owner_id text not null references users(id), name text not null, seats integer not null default 10,
  created_at timestamptz not null default now());
create table if not exists agency_members (
  agency_id text not null references agencies(id) on delete cascade, user_id text not null references users(id) on delete cascade,
  role text not null, joined_at timestamptz not null default now(), primary key (agency_id, user_id));
create table if not exists agency_invites (
  token_hash text primary key, agency_id text not null references agencies(id) on delete cascade, email text not null,
  role text not null, expires_at timestamptz not null, accepted_at timestamptz);
create table if not exists plugins (
  id text primary key, developer_id text not null references users(id), manifest jsonb not null, status text not null,
  issues jsonb, review_note text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists kick_connections (broadcaster_user_id bigint primary key, user_id text not null references users(id) on delete cascade);
create table if not exists relay_keys (key_hash text primary key, user_id text not null references users(id) on delete cascade, created_at timestamptz not null default now());
create table if not exists notifications (id text primary key, title text not null, body text not null, audience text not null default 'all', created_at timestamptz not null default now());
create table if not exists settings (key text primary key, value jsonb not null);
create table if not exists audit_log (id bigserial primary key, actor_id text, action text not null, target text, meta jsonb, created_at timestamptz not null default now());
create table if not exists webhook_events (id text primary key, source text not null, received_at timestamptz not null default now());
create table if not exists schema_migrations (id text primary key, applied_at timestamptz not null default now());
`,
  ],
];

export async function migrate(db: Db) {
  await db.query('create table if not exists schema_migrations (id text primary key, applied_at timestamptz not null default now())');
  for (const [id, sql] of MIGRATIONS) {
    const done = await db.one('select id from schema_migrations where id = $1', [id]);
    if (done) continue;
    for (const stmt of sql.split(';').map((s) => s.trim()).filter(Boolean)) await db.query(stmt);
    await db.query('insert into schema_migrations (id) values ($1)', [id]);
  }
}

/** بذرة الباقات (لا تستبدل التعديلات التي أجرتها الإدارة) */
export async function seed(db: Db) {
  let i = 0;
  for (const p of DEFAULT_PLANS) {
    await db.query(
      `insert into plans (id, name_ar, name_en, price_monthly, price_yearly, currency, features, limits, highlight, sort)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict (id) do nothing`,
      [p.id, p.name.ar, p.name.en, p.priceMonthly, p.priceYearly, p.currency, JSON.stringify(p.features), JSON.stringify(p.limits), !!p.highlight, i++],
    );
  }
  await db.query(`insert into settings (key, value) values ('revenue_share_percent', '70') on conflict (key) do nothing`);
}
