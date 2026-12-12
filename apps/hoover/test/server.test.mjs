import { describe, expect, it } from 'vitest';
import http from 'node:http';
import { openDb } from '../server/db.mjs';
import { catalogApi, parseProviderGifts } from '../server/catalog.mjs';
import { encrypt, decrypt, validPassword } from '../server/security.mjs';
import { normalizeTlc, normalizeDonation } from '../server/providers.mjs';
import crypto from 'node:crypto';

describe('الخادم', () => {
  it('تشفير التوكنات AES-256-GCM ويرفض التلاعب', () => {
    const k = crypto.randomBytes(32);
    const enc = encrypt(k, { token: 'secret-123' });
    expect(enc).not.toContain('secret');
    expect(decrypt(k, enc).token).toBe('secret-123');
    const bad = enc.slice(0, -3) + (enc.endsWith('A') ? 'B' : 'A') + enc.slice(-2);
    expect(() => decrypt(k, bad)).toThrow();
    expect(() => decrypt(crypto.randomBytes(32), enc)).toThrow();
  });
  it('كلمات المرور', () => {
    expect(validPassword('short1')).toBe(false);
    expect(validPassword('onlyletterslong')).toBe(false);
    expect(validPassword('letters12345')).toBe(true);
  });
  it('توحيد أحداث TikTok المتداخلة (user داخل data) والتبرعات', () => {
    const e = normalizeTlc('gift', { msgId: '1', giftId: 5655, giftName: 'Rose', diamondCount: 1, repeatCount: 2, giftType: 1, groupId: 'g', user: { userId: 'u', nickname: 'نوره', profilePictureUrl: 'https://a/b.png' } });
    expect(e.user.name).toBe('نوره');
    expect(e.gift.id).toBe('5655');
    expect(e.gift.streakId).toBe('u:5655:g');
    const d = normalizeDonation({ _id: 'x1', from: 'سارة', amount: '7.5', currency: 'usd', message: 'مساعدة' });
    expect(d.amount).toEqual({ value: 7.5, currency: 'USD' });
    expect(d.id).toBe('streamlabs:x1');
    expect(normalizeDonation({ _id: 'x2', amount: 0 })).toBeNull();
  });
  it('كتالوج الهدايا: تحليل المزود، الاكتشاف، الحفاظ على بيانات المزود، التفضيلات', async () => {
    const db = await openDb({});
    await db.query("insert into users (id,email,pass_hash,name) values ('u1','a@b.c','x','A')");
    await db.query("insert into creators (user_id,stream_key,viewer_slug,relay_key) values ('u1','k1xxxxxxxxxxxxxxxxxxxx','s1','r1xxxxxxxxxxxxxxxxxxxx')");
    const parsed = parseProviderGifts({ data: { gifts: [{ id: 5655, name: 'Rose', diamond_count: 1, icon: { url_list: ['https://cdn/rose.png'] } }, { id: 7319, name: 'Galaxy', diamond_count: 1000, icon: 'https://cdn/galaxy.png' }, { name: 'no id' }] } });
    expect(parsed.map((g) => g.id)).toEqual(['5655', '7319']);
    const srv = http.createServer((req, res) => {
      if (req.headers['x-api-key'] !== 'good') return res.writeHead(403).end();
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ data: { gifts: [{ id: 5655, name: 'Rose', diamond_count: 1, icon: 'https://cdn/rose.png' }, { id: 7319, name: 'Galaxy', diamond_count: 1000, icon: 'https://cdn/galaxy.png' }] } }));
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${srv.address().port}`;
    const cat = catalogApi(db);
    expect((await cat.refreshFromProvider('bad', base)).ok).toBe(false);
    const r = await cat.refreshFromProvider('good', base);
    expect(r).toMatchObject({ ok: true, added: 2, total: 2 });
    // حدث حقيقي لهدية موجودة لا يغيّر بيانات المزود، وهدية جديدة تُكتشف
    expect(await cat.discover({ id: '5655', name: 'Rose (old)', coins: 5 })).toBe(false);
    expect(await cat.discover({ id: '8888', name: 'New Gift', coins: 50, image: 'https://cdn/new.png' })).toBe(true);
    await cat.prefs('u1', (p) => ((p.nameAr = { 5655: 'وردة' }), (p.fav = ['7319']), p));
    const list = await cat.list('u1');
    const rose = list.gifts.find((g) => g.id === '5655');
    expect(rose.name).toBe('Rose');
    expect(rose.coins).toBe(1);
    expect(rose.nameAr).toBe('وردة');
    expect(list.gifts.find((g) => g.id === '7319').favorite).toBe(true);
    expect(list.gifts.find((g) => g.id === '8888').source).toBe('event');
    expect(list.meta.source).toContain('TikTool');
    expect(list.meta.providerTotal).toBe(2);
    srv.close();
    await db.close();
  });
});
