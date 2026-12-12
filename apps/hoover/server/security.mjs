// الأمان: تشفير التوكنات AES-256-GCM، كلمات المرور Argon2id، الجلسات، الكوكيز، تحديد المعدل
import crypto from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { hash, verify } from '@node-rs/argon2';

export const token = (n = 24) => crypto.randomBytes(n).toString('base64url');
export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const safeEq = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/** مفتاح التشفير: HOOVER_SECRET (32 بايت base64) في الإنتاج — يُولَّد ويُحفظ محلياً في التطوير فقط */
export function loadSecret(dataDir, production) {
  const env = process.env.HOOVER_SECRET;
  if (env) {
    const k = Buffer.from(env, 'base64');
    if (k.length >= 32) return k.subarray(0, 32);
    return crypto.createHash('sha256').update(env).digest();
  }
  if (production) throw new Error('HOOVER_SECRET مطلوب في الإنتاج (32 بايت base64)');
  mkdirSync(dataDir, { recursive: true });
  const f = join(dataDir, 'secret.key');
  if (!existsSync(f)) writeFileSync(f, crypto.randomBytes(32).toString('base64'), { mode: 0o600 });
  return Buffer.from(readFileSync(f, 'utf8'), 'base64');
}

export function encrypt(key, obj) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return `v1.${iv.toString('base64url')}.${c.getAuthTag().toString('base64url')}.${data.toString('base64url')}`;
}
export function decrypt(key, s) {
  const [v, iv, tag, data] = String(s).split('.');
  if (v !== 'v1') throw new Error('bad payload');
  const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'));
  d.setAuthTag(Buffer.from(tag, 'base64url'));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(data, 'base64url')), d.final()]).toString('utf8'));
}

export const hashPassword = (p) => hash(p, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
export const verifyPassword = (h, p) => verify(h, p).catch(() => false);
// تجزئة وهمية لتوحيد زمن الاستجابة عند بريد غير موجود
export const DUMMY_HASH = '$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHRzb21lc2FsdA$Zr1y5C2hX6Y3Wk7k3xZ2V3m1qvJb4t7hYcQfS5mY2nY';

export function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
export function sessionCookie(name, value, { secure, maxAge }) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

const buckets = new Map();
export function limited(key, max, windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || now - b.t > windowMs) buckets.set(key, (b = { n: 0, t: now }));
  b.n++;
  if (buckets.size > 50000) for (const [k, v] of buckets) if (now - v.t > windowMs) buckets.delete(k);
  return b.n > max;
}

export const validEmail = (e) => typeof e === 'string' && e.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
export const validPassword = (p) => typeof p === 'string' && p.length >= 10 && p.length <= 200 && /[A-Za-z؀-ۿ]/.test(p) && /\d/.test(p);
export const cleanText = (s, n = 60) => String(s ?? '').replace(/[\u0000-\u001F\u007F‎‏‪-‮⁦-⁩]/g, '').trim().slice(0, n);
