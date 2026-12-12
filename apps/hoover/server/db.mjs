// قاعدة البيانات: PostgreSQL عبر DATABASE_URL في الإنتاج، أو PGlite (PostgreSQL مضمّن) على قرص دائم — نفس SQL.
// كل الاستعلامات مُعلمة ($1..) — بيانات كل صانع محتوى معزولة بـ user_id.
import { mkdirSync } from 'node:fs';
import { CATALOG_SQL } from './catalog.mjs';

const MIGRATIONS = [
  [
    '0001_init',
    `
    create table if not exists users (
      id text primary key,
      email text unique not null,
      pass_hash text not null,
      name text not null,
      created_at timestamptz not null default now()
    );
    create table if not exists sessions (
      id_hash text primary key,
      user_id text not null references users(id) on delete cascade,
      expires_at timestamptz not null,
      created_at timestamptz not null default now()
    );
    create index if not exists sessions_user on sessions(user_id);
    create table if not exists creators (
      user_id text primary key references users(id) on delete cascade,
      stream_key text unique not null,
      viewer_slug text unique not null,
      relay_key text unique not null,
      tiktok_username text,
      settings jsonb,
      state jsonb,
      onboarding jsonb not null default '{}'::jsonb,
      first_real_event_at timestamptz,
      updated_at timestamptz not null default now()
    );
    create table if not exists integrations (
      user_id text not null references users(id) on delete cascade,
      kind text not null,
      config_enc text not null,
      enabled boolean not null default true,
      updated_at timestamptz not null default now(),
      primary key (user_id, kind)
    );
    create table if not exists event_log (
      id bigserial primary key,
      user_id text not null references users(id) on delete cascade,
      at timestamptz not null default now(),
      source text not null,
      kind text not null,
      name text not null,
      summary text not null,
      category text,
      real boolean not null
    );
    create index if not exists event_log_user on event_log(user_id, id desc);
    `,
  ],
  ['0002_gift_library', CATALOG_SQL],
];

export async function openDb({ url, dataDir } = {}) {
  let db;
  if (url) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: url, max: 8, ssl: /sslmode=require|render\.com/.test(url) ? { rejectUnauthorized: false } : undefined });
    db = {
      kind: 'postgres',
      query: async (sql, params) => (await pool.query(sql, params)).rows,
      one: async (sql, params) => (await pool.query(sql, params)).rows[0] ?? null,
      exec: async (sql) => void (await pool.query(sql)),
      close: () => pool.end(),
    };
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    if (dataDir) mkdirSync(dataDir, { recursive: true });
    const pg = dataDir ? new PGlite(dataDir) : new PGlite();
    await pg.waitReady;
    db = {
      kind: 'pglite',
      query: async (sql, params) => (await pg.query(sql, params)).rows,
      one: async (sql, params) => (await pg.query(sql, params)).rows[0] ?? null,
      exec: async (sql) => void (await pg.exec(sql)),
      close: () => pg.close(),
    };
  }
  await db.exec('create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now())');
  for (const [v, sql] of MIGRATIONS) {
    const done = await db.one('select version from schema_migrations where version = $1', [v]);
    if (done) continue;
    await db.exec(sql);
    await db.query('insert into schema_migrations (version) values ($1)', [v]);
  }
  return db;
}
