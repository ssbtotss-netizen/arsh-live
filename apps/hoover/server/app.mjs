// خادم الإنتاج: الصفحات، الحسابات، واجهات API، WebSocket لكل صانع محتوى، النسخ الاحتياطي
import http from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync, readdirSync, unlinkSync, statSync, createReadStream } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import crypto from 'node:crypto';
import { WebSocketServer } from 'ws';
import { openDb } from './db.mjs';
import { CreatorHub, VERSION } from './hub.mjs';
import { normalizeTlc, TIKTOK_PROVIDERS, TIKTOOL_API, probeLive } from './providers.mjs';
import * as S from './security.mjs';
import { catalogApi } from './catalog.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const COOKIE = 'bh_session';
const SESSION_DAYS = 30;

export async function createApp(opts = {}) {
  const production = opts.production ?? process.env.NODE_ENV === 'production';
  const dataDir = opts.dataDir ?? process.env.HOOVER_DATA ?? join(here, '..', 'data');
  const distDir = opts.distDir ?? join(here, '..', 'dist');
  const trustProxy = opts.trustProxy ?? process.env.TRUST_PROXY === '1';
  const publicUrl = (opts.publicUrl ?? process.env.PUBLIC_URL ?? '').replace(/\/$/, '');
  mkdirSync(dataDir, { recursive: true });
  const key = S.loadSecret(dataDir, production);
  const db = await openDb({ url: opts.databaseUrl ?? process.env.DATABASE_URL, dataDir: opts.memoryDb ? undefined : join(dataDir, 'pg') });

  const catalog = catalogApi(db);
  /* ───── مفتاح الربط المركزي (يُضبط مرة واحدة من لوحة الإدارة أو متغير البيئة TIKTOOL_API_KEY) ───── */
  const central = {
    cache: undefined,
    at: 0,
    async get() {
      if (this.cache !== undefined && Date.now() - this.at < 30_000) return this.cache;
      let key = null;
      try {
        const r = await db.one(`select value from app_meta where key = 'tiktok_central'`);
        if (r?.value?.enc) key = S.decrypt(key0(), r.value.enc).apiKey;
      } catch {
        key = null;
      }
      this.cache = key || process.env.TIKTOOL_API_KEY || null;
      this.at = Date.now();
      return this.cache;
    },
    async info() {
      const r = await db.one(`select value from app_meta where key = 'tiktok_central'`).catch(() => null);
      const k = await this.get();
      return { configured: !!k, source: r?.value?.enc ? 'admin' : process.env.TIKTOOL_API_KEY ? 'env' : null, hint: k ? `••••${k.slice(-4)}` : null, tier: r?.value?.tier ?? null, savedAt: r?.value?.savedAt ?? null };
    },
    reset() {
      this.cache = undefined;
    },
  };
  const key0 = () => key;
  let lastProbe = null;
  async function isAdmin(user) {
    const list = String(process.env.ADMIN_EMAILS || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (list.length) return list.includes(String(user.email).toLowerCase());
    // بدون ADMIN_EMAILS: أول حساب أُنشئ على المنصة هو المدير
    const first = await db.one('select id from users order by created_at asc, id asc limit 1');
    return first?.id === user.id;
  }
  async function reconnectAllTikTok() {
    const rows = await db.query(`select user_id from integrations where kind = 'tiktok' and enabled = true`);
    for (const r of rows) {
      const h = await hubFor('user', r.user_id);
      if (h) void h.connectTikTok();
    }
    return rows.length;
  }
  /* ───── سياق الغرف ───── */
  const hubs = new Map();
  let logQueue = [];
  const ctx = {
    dbKind: db.kind,
    streamlabsBase: opts.streamlabsBase,
    logEvent(userId, ev) {
      logQueue.push([userId, ev]);
      if (logQueue.length > 5000) logQueue.splice(0, logQueue.length - 5000);
    },
    async getIntegration(userId, kind) {
      const r = await db.one('select config_enc, enabled from integrations where user_id = $1 and kind = $2', [userId, kind]);
      if (!r) return null;
      try {
        return S.decrypt(key, r.config_enc);
      } catch {
        return null;
      }
    },
    async enabledIntegrations(userId) {
      const rows = await db.query('select kind from integrations where user_id = $1 and enabled = true', [userId]);
      return Object.fromEntries(rows.map((r) => [r.kind, true]));
    },
    saveOnboarding: (userId, o) => db.query('update creators set onboarding = $2, updated_at = now() where user_id = $1', [userId, JSON.stringify(o)]).catch(logErr),
    saveSettings: (userId, s) => db.query('update creators set settings = $2, updated_at = now() where user_id = $1', [userId, JSON.stringify(s)]).catch(logErr),
    saveState: (userId, st) => db.query('update creators set state = $2, updated_at = now() where user_id = $1', [userId, JSON.stringify(st)]).catch(logErr),
    discoverGift: (g) => catalog.discover(g).catch((e) => (logErr(e), false)),
    getCentralKey: () => central.get(),
  };
  let closing = false;
  const logErr = (e) => !closing && console.error('[db]', e.message);
  const flushLog = async () => {
    if (!logQueue.length) return;
    const batch = logQueue.splice(0, 500);
    const vals = [];
    const params = [];
    batch.forEach(([u, e], i) => {
      const b = i * 6;
      vals.push(`($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5},$${b + 6})`);
      params.push(u, e.source, e.kind, e.name, e.summary, e.real);
    });
    await db.query(`insert into event_log (user_id, source, kind, name, summary, real) values ${vals.join(',')}`, params).catch(logErr);
  };
  const logTimer = setInterval(flushLog, 2000);

  async function hubFor(where, value) {
    for (const h of hubs.values()) {
      if (where === 'user' && h.userId === value) return h;
      if (where === 'stream' && h.streamKey && S.safeEq(h.streamKey, value)) return h;
      if (where === 'viewer' && h.viewerSlug === value) return h;
      if (where === 'relay' && S.safeEq(h.relayKey, value)) return h;
    }
    const col = { user: 'user_id', stream: 'stream_key', viewer: 'viewer_slug', relay: 'relay_key' }[where];
    const row = await db.one(`select * from creators where ${col} = $1`, [value]);
    if (!row) return null;
    if (hubs.has(row.user_id)) return hubs.get(row.user_id);
    const h = new CreatorHub(ctx, row);
    hubs.set(row.user_id, h);
    return h;
  }

  /* ───── الجلسات ───── */
  async function currentUser(req) {
    const t = S.parseCookies(req.headers.cookie)[COOKIE];
    if (!t || t.length > 100) return null;
    const r = await db.one('select u.id, u.email, u.name from sessions s join users u on u.id = s.user_id where s.id_hash = $1 and s.expires_at > now()', [S.sha256(t)]);
    return r;
  }
  async function startSession(res, userId, secure) {
    const t = S.token(32);
    await db.query(`insert into sessions (id_hash, user_id, expires_at) values ($1, $2, now() + interval '${SESSION_DAYS} days')`, [S.sha256(t), userId]);
    res.setHeader('Set-Cookie', S.sessionCookie(COOKIE, t, { secure, maxAge: SESSION_DAYS * 86400 }));
  }
  const clientIp = (req) => (trustProxy ? String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() : '') || req.socket.remoteAddress || '?';
  const isSecure = (req) => production || req.headers['x-forwarded-proto'] === 'https';
  const origin = (req) => publicUrl || `${isSecure(req) ? 'https' : 'http'}://${req.headers.host}`;

  async function me(user, req) {
    const c = await db.one('select stream_key, viewer_slug, relay_key, tiktok_username, onboarding from creators where user_id = $1', [user.id]);
    const integ = await db.query('select kind, config_enc, enabled from integrations where user_id = $1', [user.id]);
    const info = {};
    for (const r of integ) {
      let cfg = {};
      try {
        cfg = S.decrypt(key, r.config_enc);
      } catch {
        /* */
      }
      info[r.kind] =
        r.kind === 'tiktok'
          ? { provider: cfg.provider, username: cfg.username, hasKey: !!cfg.apiKey, keyHint: cfg.apiKey ? `••••${cfg.apiKey.slice(-4)}` : null, urlTemplate: cfg.provider === 'custom' ? cfg.urlTemplate : undefined, enabled: r.enabled }
          : { hasToken: !!cfg.token, tokenHint: cfg.token ? `••••${cfg.token.slice(-4)}` : null, enabled: r.enabled };
    }
    const base = origin(req);
    const hub = hubs.get(user.id);
    return {
      user,
      creator: {
        tiktokUsername: c.tiktok_username,
        links: { game: `${base}/play`, stream: `${base}/s/${c.stream_key}`, overlay: `${base}/o/${c.stream_key}`, viewer: `${base}/v/${c.viewer_slug}` },
        relay: { url: `${base}/api/relay`, key: c.relay_key },
        onboarding: c.onboarding,
        readiness: hub ? hub.readiness() : readinessOf(c.onboarding),
      },
      integrations: info,
      providers: Object.fromEntries(Object.entries(TIKTOK_PROVIDERS).map(([k, v]) => [k, v.name])),
      isAdmin: await isAdmin(user),
      central: { configured: !!(await central.get()) },
      version: VERSION,
    };
  }
  const readinessOf = (o = {}) => {
    const c = { tiktok: !!o.realTikTokAt, stream: !!o.streamSeenAt, gift: !!o.realGiftAt, streamlabs: !!o.realDonationAt };
    return { ...c, ready: c.tiktok && c.stream && c.gift };
  };

  /* ───── الصفحات ───── */
  const pages = {};
  function page(name) {
    const f = join(distDir, `${name}.html`);
    if (!existsSync(f)) return null;
    const m = statSync(f).mtimeMs;
    if (!pages[name] || pages[name].m !== m) {
      const raw = readFileSync(f);
      pages[name] = { m, raw, gz: gzipSync(raw, { level: 9 }), etag: `"${crypto.createHash('sha1').update(raw).digest('base64url').slice(0, 20)}"` };
    }
    return pages[name];
  }
  function sendPage(req, res, name, extra = {}) {
    const p = page(name);
    if (!p) return send(res, 500, 'build missing — run: pnpm --filter @batoot/hoover build', 'text/plain; charset=utf-8');
    if (req.headers['if-none-match'] === p.etag) return res.writeHead(304, { etag: p.etag }).end();
    const gz = /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', etag: p.etag, vary: 'accept-encoding', ...(gz ? { 'content-encoding': 'gzip' } : {}), ...extra });
    res.end(gz ? p.gz : p.raw);
  }
  function send(res, code, body, type = 'application/json; charset=utf-8', req) {
    const raw = typeof body === 'string' ? body : JSON.stringify(body);
    if (req && raw.length > 32_000 && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))) {
      res.writeHead(code, { 'content-type': type ?? 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-encoding': 'gzip', vary: 'accept-encoding' });
      return res.end(gzipSync(raw));
    }
    res.writeHead(code, { 'content-type': type ?? 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(raw);
  }
  const readBody = (req, limit = 512 * 1024) =>
    new Promise((resolve, reject) => {
      let n = 0;
      const chunks = [];
      req.on('data', (c) => {
        n += c.length;
        if (n > limit) {
          reject(Object.assign(new Error('too large'), { code: 413 }));
          req.destroy();
        } else chunks.push(c);
      });
      req.on('end', () => {
        try {
          resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
        } catch {
          reject(Object.assign(new Error('bad json'), { code: 400 }));
        }
      });
      req.on('error', reject);
    });

  /* ───── HTTP ───── */
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x');
    const p = u.pathname;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (production) res.setHeader('Strict-Transport-Security', 'max-age=15552000');
    try {
      if (p.startsWith('/api/')) return await api(req, res, u);
      const deny = { 'x-frame-options': 'DENY', 'referrer-policy': 'same-origin' };
      if (p === '/healthz') return send(res, 200, { ok: true, version: VERSION, db: db.kind, uptime: Math.round(process.uptime()) });
      if (p === '/' || p === '/login' || p === '/signup' || p.startsWith('/dashboard') || p.startsWith('/guide') || p === '/live' || p === '/admin') return sendPage(req, res, 'site', deny);
      if (p === '/play') {
        const user = await currentUser(req);
        if (!user) return res.writeHead(302, { location: '/login?next=/play' }).end();
        return sendPage(req, res, 'game', deny);
      }
      let m;
      if ((m = /^\/s\/([A-Za-z0-9_-]{20,64})$/.exec(p))) {
        if (!(await hubFor('stream', m[1]))) return notFound(req, res);
        return sendPage(req, res, 'game', { 'referrer-policy': 'no-referrer' });
      }
      if ((m = /^\/o\/([A-Za-z0-9_-]{20,64})$/.exec(p))) {
        if (!(await hubFor('stream', m[1]))) return notFound(req, res);
        return sendPage(req, res, 'overlay', { 'referrer-policy': 'no-referrer' });
      }
      if ((m = /^\/v\/([a-z0-9-]{3,40})$/.exec(p))) {
        if (!(await hubFor('viewer', m[1]))) return notFound(req, res);
        return sendPage(req, res, 'viewer', { 'referrer-policy': 'same-origin' });
      }
      if (p === '/favicon.ico') return res.writeHead(204).end();
      if ((m = /^\/media\/([a-z0-9-]{1,60}\.(png|jpg|mp4|webm|svg))$/.exec(p))) {
        const f = join(distDir, 'media', m[1]);
        if (!existsSync(f)) return notFound(req, res);
        const type = { png: 'image/png', jpg: 'image/jpeg', mp4: 'video/mp4', webm: 'video/webm', svg: 'image/svg+xml' }[m[2]];
        const st = statSync(f);
        const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
        if (range && (m[2] === 'mp4' || m[2] === 'webm')) {
          const start = range[1] ? Number(range[1]) : 0;
          const end = range[2] ? Math.min(Number(range[2]), st.size - 1) : st.size - 1;
          res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${start}-${end}/${st.size}`, 'accept-ranges': 'bytes', 'content-length': end - start + 1, 'cache-control': 'public, max-age=86400' });
          return createReadStream(f, { start, end }).pipe(res);
        }
        res.writeHead(200, { 'content-type': type, 'content-length': st.size, 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=86400' });
        return createReadStream(f).pipe(res);
      }
      return notFound(req, res);
    } catch (e) {
      if (!res.headersSent) send(res, e.code === 413 ? 413 : e.code === 400 ? 400 : 500, { error: e.code ? e.message : 'خطأ في الخادم' });
      if (!e.code) console.error('[http]', e);
    }
  });
  const notFound = (req, res) => {
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><meta charset="utf-8"><title>غير موجود</title><body style="background:#0b0d10;color:#e8eef3;font-family:system-ui;text-align:center;padding:80px" dir="rtl"><h1>الرابط غير موجود</h1><p>ربما أُعيد توليد الرابط من لوحة التحكم.</p><a style="color:#2ee6a8" href="/">BATOOT GAMING</a></body>');
  };

  async function api(req, res, u) {
    const p = u.pathname;
    const method = req.method;
    // حماية CSRF: الطلبات المغيّرة يجب أن تأتي من نفس الأصل وبصيغة JSON
    if (method !== 'GET' && method !== 'HEAD' && p !== '/api/relay') {
      const o = req.headers.origin;
      if (o && new URL(o).host !== req.headers.host) return send(res, 403, { error: 'أصل غير مسموح' });
      if (!/application\/json/.test(String(req.headers['content-type'] || ''))) return send(res, 415, { error: 'JSON فقط' });
    }
    const ip = clientIp(req);
    if (p === '/api/health') return send(res, 200, { ok: true, version: VERSION, db: db.kind });

    /* الحسابات */
    if (p === '/api/auth/signup' && method === 'POST') {
      if (S.limited(`signup:${ip}`, 8, 3600_000)) return send(res, 429, { error: 'محاولات كثيرة — حاول لاحقاً' });
      const b = await readBody(req, 8192);
      const email = String(b.email ?? '').trim().toLowerCase();
      const name = S.cleanText(b.name, 40);
      if (!S.validEmail(email)) return send(res, 400, { error: 'بريد إلكتروني غير صالح' });
      if (!S.validPassword(b.password)) return send(res, 400, { error: 'كلمة المرور: 10 أحرف على الأقل وتحتوي حروفاً وأرقاماً' });
      if (!name) return send(res, 400, { error: 'اكتب اسمك أو اسم قناتك' });
      if (await db.one('select 1 from users where email = $1', [email])) return send(res, 409, { error: 'هذا البريد مسجل — سجّل الدخول' });
      const id = crypto.randomUUID();
      await db.query('insert into users (id, email, pass_hash, name) values ($1, $2, $3, $4)', [id, email, await S.hashPassword(b.password), name]);
      const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) || 'live';
      let slug = `${slugBase}-${crypto.randomBytes(3).toString('hex')}`;
      await db.query('insert into creators (user_id, stream_key, viewer_slug, relay_key) values ($1, $2, $3, $4)', [id, S.token(24), slug, S.token(24)]);
      await startSession(res, id, isSecure(req));
      return send(res, 201, { ok: true });
    }
    if (p === '/api/auth/login' && method === 'POST') {
      const b = await readBody(req, 8192);
      const email = String(b.email ?? '').trim().toLowerCase();
      if (S.limited(`login:${ip}`, 30, 900_000) || S.limited(`login:${email}`, 10, 900_000)) return send(res, 429, { error: 'محاولات كثيرة — انتظر 15 دقيقة' });
      const user = await db.one('select id, pass_hash from users where email = $1', [email]);
      const ok = await S.verifyPassword(user?.pass_hash ?? S.DUMMY_HASH, String(b.password ?? ''));
      if (!user || !ok) return send(res, 401, { error: 'البريد أو كلمة المرور غير صحيحة' });
      await startSession(res, user.id, isSecure(req));
      return send(res, 200, { ok: true });
    }
    if (p === '/api/auth/logout' && method === 'POST') {
      const t = S.parseCookies(req.headers.cookie)[COOKIE];
      if (t) await db.query('delete from sessions where id_hash = $1', [S.sha256(t)]);
      res.setHeader('Set-Cookie', S.sessionCookie(COOKIE, '', { secure: isSecure(req), maxAge: 0 }));
      return send(res, 200, { ok: true });
    }

    /* مصدر مصرّح (Relay): أداة تعمل لدى صانع المحتوى ترسل أحداث البث مع مفتاحه */
    if (p === '/api/relay' && method === 'POST') {
      const auth = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      if (auth.length < 20) return send(res, 401, { error: 'unauthorized' });
      if (S.limited(`relay:${auth}`, 80, 1000)) return send(res, 429, { error: 'rate' });
      const hub = await hubFor('relay', auth);
      if (!hub) return send(res, 401, { error: 'unauthorized' });
      const b = await readBody(req, 262144);
      let n = 0;
      for (const item of (Array.isArray(b.events) ? b.events : [b]).slice(0, 100)) {
        const e = item?.event ? normalizeTlc(item.event, item.data) : null;
        if (e && hub.realEvent(e)) n++;
      }
      if (n && !hub.tiktok.status.live) hub.tiktok.set({ state: 'connected', live: true, provider: 'relay', message: 'CONNECTED – LIVE (Relay)' });
      return send(res, 200, { accepted: n });
    }

    if (p === '/api/public/status' && method === 'GET') {
      // الشارة العامة LIVE – READY TO PLAY لا تظهر إلا بعد اجتياز اختبار حقيقي كامل لدى صانع محتوى واحد على الأقل
      const r = await db.one(`select count(*)::int as n from creators where onboarding ? 'realTikTokAt' and onboarding ? 'realGiftAt' and onboarding ? 'streamSeenAt'`);
      return send(res, 200, { hooverReady: (r?.n ?? 0) > 0, version: VERSION });
    }
    if (p === '/api/public/viewer' && method === 'GET') {
      const slug = String(u.searchParams.get('v') || '');
      const hub = /^[a-z0-9-]{3,40}$/.test(slug) ? await hubFor('viewer', slug) : null;
      if (!hub) return send(res, 404, { error: 'not found' });
      return send(res, 200, hub.publicView());
    }

    /* كل ما بعد هذا يحتاج تسجيل دخول */
    const user = await currentUser(req);
    if (!user) return send(res, 401, { error: 'سجّل الدخول' });
    const hub = await hubFor('user', user.id);

    if (p === '/api/me' && method === 'GET') return send(res, 200, await me(user, req));
    if (p === '/api/creator/profile' && method === 'POST') {
      const b = await readBody(req, 4096);
      const username = String(b.tiktokUsername ?? '').trim().replace(/^@/, '');
      if (username && !/^[A-Za-z0-9._]{2,24}$/.test(username)) return send(res, 400, { error: 'يوزر تيك توك غير صالح (حروف إنجليزية وأرقام و . و _)' });
      await db.query('update creators set tiktok_username = $2, updated_at = now() where user_id = $1', [user.id, username || null]);
      hub.tiktokUsername = username;
      if (b.name) await db.query('update users set name = $2 where id = $1', [user.id, S.cleanText(b.name, 40)]);
      return send(res, 200, { ok: true });
    }
    if (p === '/api/creator/onboarding' && method === 'POST') {
      const b = await readBody(req, 4096);
      const step = String(b.step ?? '');
      if (!/^[a-zA-Z]{2,30}$/.test(step)) return send(res, 400, { error: 'bad step' });
      hub.onboarding[`step_${step}`] = b.done === false ? undefined : new Date().toISOString();
      ctx.saveOnboarding(user.id, hub.onboarding);
      return send(res, 200, { ok: true, onboarding: hub.onboarding });
    }
    if (p === '/api/creator/regenerate' && method === 'POST') {
      const b = await readBody(req, 1024);
      const col = b.what === 'relay' ? 'relay_key' : b.what === 'stream' ? 'stream_key' : null;
      if (!col) return send(res, 400, { error: 'bad' });
      const v = S.token(24);
      await db.query(`update creators set ${col} = $2, updated_at = now() where user_id = $1`, [user.id, v]);
      if (col === 'stream_key') {
        hub.streamKey = v;
        for (const c of hub.clients) if (c.role === 'screen' || c.role === 'overlay') c.close(4001, 'key rotated');
      } else hub.relayKey = v;
      return send(res, 200, { ok: true });
    }
    if (p === '/api/creator/settings') {
      if (method === 'GET') return send(res, 200, { settings: hub.settings });
      if (method === 'PUT') {
        const b = await readBody(req, 450_000);
        if (!b.settings || typeof b.settings !== 'object') return send(res, 400, { error: 'bad settings' });
        hub.message({ role: 'control' }, { t: 'settings', s: b.settings });
        return send(res, 200, { ok: true });
      }
    }
    /* الربط الموحد: يوزر + اتصال فقط */
    if (p === '/api/tiktok/connect' && method === 'POST') {
      const b = await readBody(req, 4096);
      const username = String(b.username ?? hub.tiktokUsername ?? '').trim().replace(/^@/, '');
      if (!/^[A-Za-z0-9._]{2,24}$/.test(username)) return send(res, 400, { error: 'اكتب يوزر تيك توك صحيحاً (حروف إنجليزية وأرقام و . و _ بدون @)' });
      if (S.limited(`tkconnect:${user.id}`, 20, 60_000)) return send(res, 429, { error: 'محاولات كثيرة — انتظر دقيقة' });
      await db.query('update creators set tiktok_username = $2, updated_at = now() where user_id = $1', [user.id, username]);
      hub.tiktokUsername = username;
      await db.query(
        `insert into integrations (user_id, kind, config_enc, enabled) values ($1, 'tiktok', $2, true)
         on conflict (user_id, kind) do update set config_enc = excluded.config_enc, enabled = true, updated_at = now()`,
        [user.id, S.encrypt(key, { provider: 'central', username })],
      );
      await hub.connectTikTok();
      return send(res, 200, { ok: true, status: hub.tiktok.status, central: !!(await central.get()) });
    }
    if (p === '/api/tiktok/disconnect' && method === 'POST') {
      await db.query(`update integrations set enabled = false where user_id = $1 and kind = 'tiktok'`, [user.id]);
      hub.tiktok.disconnect();
      return send(res, 200, { ok: true });
    }
    /* لوحة إدارة المنصة */
    if (p.startsWith('/api/admin/')) {
      if (!(await isAdmin(user))) return send(res, 403, { error: 'للإدارة فقط' });
      if (p === '/api/admin/overview' && method === 'GET') {
        const creators = await db.query(`select c.user_id, u.name, c.tiktok_username, i.enabled from creators c join users u on u.id = c.user_id left join integrations i on i.user_id = c.user_id and i.kind = 'tiktok' order by u.created_at asc limit 500`);
        const list = creators.map((c) => {
          const h = hubs.get(c.user_id);
          return { name: c.name, username: c.tiktok_username, enabled: !!c.enabled, state: h?.tiktok.status.state ?? 'idle', live: !!h?.tiktok.status.live, message: h?.tiktok.status.message ?? null, lastGift: h?.stats.lastGift ? { gift: h.stats.lastGift.gift, count: h.stats.lastGift.count, at: h.stats.lastGift.at } : null, received: h?.stats.received ?? 0 };
        });
        return send(res, 200, { central: await central.info(), creators: list, live: list.filter((x) => x.live).length, enabled: list.filter((x) => x.enabled).length, lastProbe, admins: process.env.ADMIN_EMAILS ? 'ADMIN_EMAILS' : 'first-account', version: VERSION });
      }
      if (p === '/api/admin/tiktok-key' && method === 'POST') {
        const b = await readBody(req, 4096);
        const apiKey = String(b.apiKey ?? '').trim();
        if (apiKey.length < 8 || apiKey.length > 300 || /\s/.test(apiKey)) return send(res, 400, { error: 'الصق مفتاح API كاملاً' });
        let tier = null;
        try {
          const r = await fetch(`${TIKTOOL_API()}/webcast/rate_limits`, { headers: { 'x-api-key': apiKey, accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
          if (r.status === 401 || r.status === 403) return send(res, 400, { error: 'مزود الربط رفض المفتاح — تأكد من نسخه كاملاً من لوحة TikTool' });
          const j = await r.json().catch(() => ({}));
          tier = j?.tier ?? j?.plan ?? j?.data?.tier ?? j?.data?.plan ?? null;
          if (typeof tier !== 'string') tier = tier ? JSON.stringify(tier).slice(0, 60) : null;
        } catch (e) {
          console.error('[admin] key check failed:', e.message);
        }
        await db.query(`insert into app_meta (key, value) values ('tiktok_central', $1) on conflict (key) do update set value = excluded.value`, [JSON.stringify({ enc: S.encrypt(key, { apiKey }), tier, savedAt: Date.now() })]);
        central.reset();
        const n = await reconnectAllTikTok();
        console.log(`[admin] central TikTok key saved (tier: ${tier ?? 'unknown'}); reconnecting ${n} creator(s)`);
        return send(res, 200, { ok: true, tier, reconnecting: n, central: await central.info() });
      }
      if (p === '/api/admin/tiktok-key' && method === 'DELETE') {
        await db.query(`delete from app_meta where key = 'tiktok_central'`);
        central.reset();
        return send(res, 200, { ok: true, central: await central.info() });
      }
      if (p === '/api/admin/test-live' && method === 'POST') {
        const b = await readBody(req, 4096);
        const k = await central.get();
        if (!k) return send(res, 400, { error: 'اضبط مفتاح الربط المركزي أولاً' });
        if (S.limited(`probe:${user.id}`, 6, 600_000)) return send(res, 429, { error: 'انتظر قليلاً قبل اختبار جديد' });
        let username = String(b.username ?? '').trim().replace(/^@/, '');
        if (!username) {
          try {
            const r = await fetch(`${TIKTOOL_API()}/api/live/top-channels`, { headers: { 'x-api-key': k }, signal: AbortSignal.timeout(15000) });
            const j = await r.json();
            const list = j?.channels ?? j?.data?.channels ?? j?.data ?? [];
            username = (Array.isArray(list) ? list : []).map((c) => c?.uniqueId ?? c?.unique_id ?? c?.username).find((u) => typeof u === 'string' && /^[A-Za-z0-9._]{2,24}$/.test(u)) ?? '';
          } catch (e) {
            console.error('[admin] top-channels failed:', e.message);
          }
          if (!username) return send(res, 400, { error: 'لم أجد بثاً مباشراً تلقائياً — اكتب يوزر حساب مباشر الآن' });
        }
        if (!/^[A-Za-z0-9._]{2,24}$/.test(username)) return send(res, 400, { error: 'يوزر غير صالح' });
        const ms = Math.max(10_000, Math.min(45_000, Number(b.seconds) * 1000 || 25_000));
        const r = await probeLive(username, k, ms);
        lastProbe = { ...r, at: Date.now() };
        console.log(`[tiktok-test] @${username}: connected=${r.connected} live=${r.live} events=${r.events} gifts=${r.byType.gift ?? 0}${r.gifts.length ? ` (${r.gifts.map((g) => `${g.name}x${g.count}`).join(', ')})` : ''}${r.error ? ` error=${r.error}` : ''}`);
        return send(res, 200, lastProbe);
      }
      return send(res, 404, { error: 'not found' });
    }
    if (p === '/api/integrations/tiktok' && method === 'POST') {
      const b = await readBody(req, 8192);
      const provider = String(b.provider ?? '');
      if (!['tiktool', 'custom', 'relay'].includes(provider)) return send(res, 400, { error: 'اختر مزود الربط' });
      const username = String(b.username ?? hub.tiktokUsername ?? '').trim().replace(/^@/, '');
      if (provider !== 'relay' && !/^[A-Za-z0-9._]{2,24}$/.test(username)) return send(res, 400, { error: 'يوزر تيك توك غير صالح' });
      const prev = (await ctx.getIntegration(user.id, 'tiktok')) ?? {};
      const cfg = { provider, username };
      if (provider === 'tiktool') {
        const apiKey = String(b.apiKey ?? '').trim() || (prev.provider === 'tiktool' ? prev.apiKey : '');
        if (!apiKey || apiKey.length < 8 || apiKey.length > 200) return send(res, 400, { error: 'أدخل مفتاح API الخاص بك من TikTool' });
        cfg.apiKey = apiKey;
      }
      if (provider === 'custom') {
        const t = String(b.urlTemplate ?? '').trim();
        try {
          const test = new URL(t.replaceAll('{username}', 'x'));
          if (!/^wss?:$/.test(test.protocol)) throw 0;
        } catch {
          return send(res, 400, { error: 'رابط المصدر يجب أن يبدأ بـ wss:// ويحتوي {username}' });
        }
        cfg.urlTemplate = t.slice(0, 500);
      }
      await db.query(
        `insert into integrations (user_id, kind, config_enc, enabled) values ($1, 'tiktok', $2, true)
         on conflict (user_id, kind) do update set config_enc = excluded.config_enc, enabled = true, updated_at = now()`,
        [user.id, S.encrypt(key, cfg)],
      );
      if (username) {
        await db.query('update creators set tiktok_username = $2 where user_id = $1', [user.id, username]);
        hub.tiktokUsername = username;
      }
      if (b.connect !== false) await hub.connectTikTok();
      return send(res, 200, { ok: true, status: hub.tiktok.status });
    }
    if (p === '/api/integrations/tiktok/connect' && method === 'POST') {
      await db.query(`update integrations set enabled = true where user_id = $1 and kind = 'tiktok'`, [user.id]);
      await hub.connectTikTok();
      return send(res, 200, { ok: true, status: hub.tiktok.status });
    }
    if (p === '/api/integrations/tiktok/disconnect' && method === 'POST') {
      await db.query(`update integrations set enabled = false where user_id = $1 and kind = 'tiktok'`, [user.id]);
      hub.tiktok.disconnect();
      return send(res, 200, { ok: true });
    }
    if (p === '/api/integrations/streamlabs' && method === 'POST') {
      const b = await readBody(req, 8192);
      const prev = (await ctx.getIntegration(user.id, 'streamlabs')) ?? {};
      const token = String(b.token ?? '').trim() || prev.token || '';
      if (token.length < 20 || token.length > 2000 || /\s/.test(token)) return send(res, 400, { error: 'الصق Socket API Token كاملاً من Streamlabs' });
      await db.query(
        `insert into integrations (user_id, kind, config_enc, enabled) values ($1, 'streamlabs', $2, true)
         on conflict (user_id, kind) do update set config_enc = excluded.config_enc, enabled = true, updated_at = now()`,
        [user.id, S.encrypt(key, { token })],
      );
      await hub.connectStreamlabs();
      return send(res, 200, { ok: true, status: hub.streamlabs.status });
    }
    if (p === '/api/integrations/streamlabs/disconnect' && method === 'POST') {
      await db.query(`update integrations set enabled = false where user_id = $1 and kind = 'streamlabs'`, [user.id]);
      hub.streamlabs.disconnect();
      return send(res, 200, { ok: true });
    }
    if (p === '/api/integrations' && method === 'DELETE') {
      const kind = u.searchParams.get('kind');
      if (kind !== 'tiktok' && kind !== 'streamlabs') return send(res, 400, { error: 'bad' });
      await db.query('delete from integrations where user_id = $1 and kind = $2', [user.id, kind]);
      (kind === 'tiktok' ? hub.tiktok : hub.streamlabs).disconnect();
      return send(res, 200, { ok: true });
    }
    /* مكتبة الهدايا */
    if (p === '/api/gifts/catalog' && method === 'GET') return send(res, 200, await catalog.list(user.id), undefined, req);
    if (p === '/api/gifts/refresh' && method === 'POST') {
      if (S.limited(`giftrefresh:${user.id}`, 6, 3600_000)) return send(res, 429, { error: 'تحديث المكتبة متاح 6 مرات في الساعة' });
      const cfg = await ctx.getIntegration(user.id, 'tiktok');
      if (cfg?.provider !== 'tiktool' || !cfg.apiKey) return send(res, 400, { error: 'تحديث الكتالوج من المزود يحتاج ربط TikTool بمفتاحك. الهدايا المكتشفة من البث والإضافة اليدوية تعمل بدونه.' });
      const r = await catalog.refreshFromProvider(cfg.apiKey);
      return send(res, r.ok ? 200 : 502, r);
    }
    if (p === '/api/gifts/manual' && method === 'POST') {
      const b = await readBody(req, 400_000);
      const name = S.cleanText(b.name, 60);
      if (!name) return send(res, 400, { error: 'اكتب اسم الهدية' });
      const coins = b.coins === '' || b.coins === null || b.coins === undefined ? null : Math.max(0, Math.min(1e7, Math.round(Number(b.coins) || 0)));
      const img = typeof b.image === 'string' && (/^data:image\/(png|jpeg|webp|gif);base64,/.test(b.image) ? b.image.length < 350_000 : /^https:\/\//.test(b.image)) ? b.image : undefined;
      const id = typeof b.id === 'string' && /^manual:[a-z0-9-]{6,40}$/.test(b.id) ? b.id : `manual:${crypto.randomUUID()}`;
      await catalog.prefs(user.id, (pr) => {
        pr.manual ??= {};
        if (Object.keys(pr.manual).length >= 200 && !pr.manual[id]) throw Object.assign(new Error('حد الهدايا اليدوية 200'), { code: 400 });
        pr.manual[id] = { id, name, nameAr: S.cleanText(b.nameAr, 60) || undefined, coins, image: img, tags: Array.isArray(b.tags) ? b.tags.filter((t) => /^event:[a-z0-9-]{2,20}$/.test(t)).slice(0, 4) : [], source: 'manual', verified: false, firstSeen: Date.now(), updatedAt: Date.now() };
        return pr;
      });
      return send(res, 200, { ok: true, id });
    }
    if (p === '/api/gifts/manual' && method === 'DELETE') {
      const id = u.searchParams.get('id') || '';
      await catalog.prefs(user.id, (pr) => {
        if (pr.manual) delete pr.manual[id];
        return pr;
      });
      return send(res, 200, { ok: true });
    }
    if (p === '/api/gifts/pref' && method === 'POST') {
      const b = await readBody(req, 8192);
      const id = String(b.id ?? '').slice(0, 60);
      if (!id) return send(res, 400, { error: 'bad id' });
      const next = await catalog.prefs(user.id, (pr) => {
        if (typeof b.nameAr === 'string') {
          pr.nameAr ??= {};
          const v = S.cleanText(b.nameAr, 60);
          if (v) pr.nameAr[id] = v;
          else delete pr.nameAr[id];
        }
        if (typeof b.favorite === 'boolean') {
          const f = new Set(pr.fav ?? []);
          if (b.favorite) f.add(id);
          else f.delete(id);
          pr.fav = [...f].slice(0, 500);
        }
        return pr;
      });
      return send(res, 200, { ok: true, fav: next.fav ?? [] });
    }
    if (p === '/api/gifts/seen' && method === 'POST') {
      await catalog.prefs(user.id, (pr) => ((pr.seenAt = Date.now()), pr));
      return send(res, 200, { ok: true });
    }
    if (p === '/api/monitor' && method === 'GET') return send(res, 200, hub.snapshot());
    if (p === '/api/events' && method === 'GET') {
      const rows = await db.query('select at, source, kind, name, summary, real from event_log where user_id = $1 order by id desc limit 100', [user.id]);
      return send(res, 200, { events: rows });
    }
    if (p === '/api/account' && method === 'DELETE') {
      const b = await readBody(req, 4096);
      const row = await db.one('select pass_hash from users where id = $1', [user.id]);
      if (!(await S.verifyPassword(row.pass_hash, String(b.password ?? '')))) return send(res, 401, { error: 'كلمة المرور غير صحيحة' });
      hub.close();
      hubs.delete(user.id);
      await db.query('delete from users where id = $1', [user.id]);
      res.setHeader('Set-Cookie', S.sessionCookie(COOKIE, '', { secure: isSecure(req), maxAge: 0 }));
      return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: 'not found' });
  }

  /* ───── WebSocket ───── */
  const wss = new WebSocketServer({ noServer: true, maxPayload: 2 * 1024 * 1024 });
  server.on('upgrade', async (req, sock, head) => {
    try {
      const u = new URL(req.url, 'http://x');
      if (u.pathname !== '/ws') return sock.destroy();
      const role = u.searchParams.get('role');
      let hub = null;
      if (role === 'control') {
        const o = req.headers.origin;
        if (!o || new URL(o).host !== req.headers.host) return sock.destroy();
        const user = await currentUser(req);
        if (!user) return sock.end('HTTP/1.1 401 Unauthorized\r\n\r\n');
        hub = await hubFor('user', user.id);
      } else if (role === 'screen' || role === 'overlay') {
        const k = u.searchParams.get('k') || '';
        hub = /^[A-Za-z0-9_-]{20,64}$/.test(k) ? await hubFor('stream', k) : null;
      } else if (role === 'viewer') {
        const v = u.searchParams.get('v') || '';
        hub = /^[a-z0-9-]{3,40}$/.test(v) ? await hubFor('viewer', v) : null;
      }
      if (!hub) return sock.end('HTTP/1.1 404 Not Found\r\n\r\n');
      if (S.limited(`ws:${clientIp(req)}`, 120, 60_000)) return sock.end('HTTP/1.1 429 Too Many Requests\r\n\r\n');
      wss.handleUpgrade(req, sock, head, (ws) => {
        ws.role = role;
        ws.engineCapable = role === 'control' && u.searchParams.get('engine') === '1';
        ws.connectedAt = Date.now();
        ws.ready = false;
        ws.alive = true;
        let budget = 0;
        let budgetT = Date.now();
        ws.on('pong', () => (ws.alive = true));
        ws.on('message', (buf) => {
          const now = Date.now();
          if (now - budgetT > 1000) (budget = 0), (budgetT = now);
          if (++budget > 300) return;
          if (role === 'viewer' || role === 'overlay') return; // للعرض فقط
          let m;
          try {
            m = JSON.parse(String(buf));
          } catch {
            return;
          }
          hub.message(ws, m);
        });
        ws.on('close', () => hub.remove(ws));
        ws.on('error', () => undefined);
        hub.add(ws);
      });
    } catch (e) {
      console.error('[ws]', e.message);
      sock.destroy();
    }
  });
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) {
        ws.terminate();
        continue;
      }
      ws.alive = false;
      ws.ping();
    }
  }, 25_000);

  /* ───── تنظيف ونسخ احتياطي ───── */
  async function maintenance() {
    await db.query('delete from sessions where expires_at < now()').catch(logErr);
    await db.query(`delete from event_log where at < now() - interval '30 days'`).catch(logErr);
    if (opts.memoryDb) return;
    try {
      const dir = join(dataDir, 'backups');
      mkdirSync(dir, { recursive: true });
      const day = new Date().toISOString().slice(0, 10);
      const file = join(dir, `backup-${day}.json.gz`);
      if (!existsSync(file)) {
        const dump = {
          version: VERSION,
          at: new Date().toISOString(),
          users: await db.query('select id, email, pass_hash, name, created_at from users'),
          creators: await db.query('select * from creators'),
          integrations: await db.query('select * from integrations'),
        };
        writeFileSync(file, gzipSync(JSON.stringify(dump)), { mode: 0o600 });
        const files = readdirSync(dir).filter((f) => f.startsWith('backup-')).sort();
        for (const f of files.slice(0, Math.max(0, files.length - 14))) unlinkSync(join(dir, f));
      }
    } catch (e) {
      console.error('[backup]', e.message);
    }
  }
  const maintT = setInterval(maintenance, 6 * 3600_000);
  setTimeout(maintenance, 5000).unref?.();

  // إعادة الاتصال تلقائياً بعد إعادة تشغيل الخادم لمن كان ربطه مفعلاً خلال آخر 12 ساعة
  if (!opts.noAutoResume) {
    const rows = await db.query(`select distinct c.user_id from creators c join integrations i on i.user_id = c.user_id where i.enabled = true and c.updated_at > now() - interval '12 hours'`).catch(() => []);
    for (const r of rows) {
      const h = await hubFor('user', r.user_id);
      void h?.autoConnect();
    }
  }

  return {
    server,
    db,
    hubs,
    listen: (port, host = '0.0.0.0') => new Promise((r) => server.listen(port, host, () => r(server.address().port))),
    async close() {
      closing = true;
      clearInterval(heartbeat);
      clearInterval(logTimer);
      clearInterval(maintT);
      await flushLog();
      for (const h of hubs.values()) h.close();
      for (const ws of wss.clients) ws.terminate();
      await new Promise((r) => server.close(() => r()));
      await db.close();
    },
  };
}
