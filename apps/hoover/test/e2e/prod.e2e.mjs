// اختبار شامل لنسخة الإنتاج محلياً: حسابات + ربط (مزودات وهمية) + محرك اللعبة + الحفظ والاستعادة + العزل
// تشغيل: node apps/hoover/test/e2e/prod.e2e.mjs   (يحتاج Playwright + Chromium)
// ملاحظة: المزودات هنا وهمية — نجاح هذا الاختبار لا يُعتبر دليلاً على الاتصال الحقيقي بتيك توك أو Streamlabs.
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../../server/app.mjs';
import { mockTikTok, mockStreamlabs } from './mocks.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/home/claude/.npm-global/lib/node_modules/playwright');
const results = [];
const ok = (name, cond, extra = '') => {
  results.push({ name, pass: !!cond, extra });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 15000, step = 200) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try {
      const v = await fn();
      if (v) return v;
    } catch {
      /* */
    }
    await sleep(step);
  }
  return null;
}

const tk = await mockTikTok();
const sl = await mockStreamlabs();
process.env.TIKTOOL_WS_BASE = tk.ws;
process.env.TIKTOOL_API_BASE = tk.api;
process.env.TIKTOK_WAIT_RETRY_MS = '1500';
const dataDir = mkdtempSync(join(tmpdir(), 'hoover-e2e-'));
const app = await createApp({ dataDir, memoryDb: true, noAutoResume: true, streamlabsBase: sl.base, production: false });
const port = await app.listen(0, '127.0.0.1');
const base = `http://127.0.0.1:${port}`;
console.log('server', base);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
const errors = [];
ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(`${p.url()}: ${e.message}`)));
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push(`dash: ${e.message}`));

/* 1) إنشاء حساب من الواجهة */
await page.goto(`${base}/signup`);
await page.fill('input[name=name]', 'Abdulrahman');
await page.fill('input[name=email]', 'creator1@example.com');
await page.fill('input[name=password]', 'secret12345');
await page.click('button[type=submit]');
await page.waitForURL(/\/dashboard/, { timeout: 15000 });
ok('signup → dashboard', await page.locator('text=خطوات البداية').isVisible());
const me = await page.evaluate(() => fetch('/api/me').then((r) => r.json()));
ok('links issued', /\/s\/[A-Za-z0-9_-]{20,}/.test(me.creator.links.stream) && /\/v\//.test(me.creator.links.viewer));

/* 2) أول حساب = مدير المنصة: مفتاح الربط المركزي يُضبط مرة واحدة */
ok('first account is platform admin', me.isAdmin === true);
await page.goto(`${base}/admin`);
await page.fill('input[placeholder="مفتاح API من لوحة TikTool"]', 'wrong-key');
await page.getByRole('button', { name: 'حفظ وتفعيل' }).click();
ok('admin: invalid provider key rejected', await until(async () => (await page.locator('.err').first().innerText()).includes('رفض')));
await page.fill('input[placeholder="مفتاح API من لوحة TikTool"]', 'good-key');
await page.getByRole('button', { name: 'حفظ وتفعيل' }).click();
ok('admin: central key saved', await until(async () => (await page.locator('body').innerText()).includes('الربط مفعّل للمنصة')));
const meNoKey = await page.evaluate(() => fetch('/api/me').then((r) => r.json()));
ok('central key never returned to browser', !JSON.stringify(meNoKey).includes('good-key'));

/* 3) صانع المحتوى: يوزر + اتصال فقط — الحساب غير مباشر ثم يبدأ البث */
tk.offline.add('batoot.live');
await page.goto(`${base}/dashboard#connect`);
await page.locator('input[placeholder="يوزر تيك توك بدون @"]').first().fill('batoot.live');
await page.getByRole('button', { name: 'اتصال', exact: true }).first().click();
ok('offline account → «بانتظار بدء البث» (no false LIVE)', await until(async () => (await page.locator('#tk').innerText()).includes('بانتظار بدء البث')));
tk.offline.delete('batoot.live');
ok('auto-connect when the stream starts → CONNECTED – LIVE', await until(async () => (await page.locator('#tk').innerText()).includes('CONNECTED – LIVE'), 20000));
ok('username saved for future connections', await until(() => page.evaluate(() => fetch('/api/me').then((r) => r.json()).then((j) => j.creator.tiktokUsername === 'batoot.live'))));
await page.goto(`${base}/dashboard#connect`);
await page.fill('input[placeholder="Socket API Token"]', 'eyJmock-socket-token-1234567890');
await page.getByRole('button', { name: 'حفظ واتصال' }).first().click();
ok('streamlabs connected (official socket protocol, mock)', await until(async () => (await page.locator('#sl').innerText()).includes('متصل') && sl.open > 0));
ok('streamlabs token reached socket', sl.token === 'eyJmock-socket-token-1234567890');
const meAfter = await page.evaluate(() => fetch('/api/me').then((r) => r.json()));
ok('secrets never returned to browser', !JSON.stringify(meAfter).includes('eyJmock-socket-token') && meAfter.integrations.streamlabs.tokenHint === '••••7890');

/* 4) رابط البث = المحرك */
const stream = await ctx.newPage();
await stream.goto(me.creator.links.stream);
ok('stream page loads game', await until(() => stream.evaluate(() => !!window.__game?.ready), 40000));
const mon1 = await until(() => page.evaluate(() => fetch('/api/monitor').then((r) => r.json()).then((m) => (m.engine?.ready ? m : null))));
ok('engine = stream URL', mon1?.engine?.role === 'screen');

/* 5) هدايا حقيقية (وهمية المصدر): وردة + سلسلة كومبو + تكرار مقصود */
const helpers = () => stream.evaluate(() => window.__game.fleet.list.length + window.__game.fleet.queue.length);
const h0 = await helpers();
tk.emit('gift', { msgId: 'm1', giftId: '5655', giftName: 'Rose', diamondCount: 1, repeatCount: 1, repeatEnd: true, giftType: 1, groupId: 'g0', user: { userId: 'u1', uniqueId: 'noura', nickname: 'نوره' } });
for (const [i, n] of [[2, 1], [3, 2], [4, 3]]) tk.emit('gift', { msgId: `m${i}`, giftId: '5655', giftName: 'Rose', diamondCount: 1, repeatCount: n, repeatEnd: n === 3, giftType: 1, groupId: 'g1', user: { userId: 'u2', uniqueId: 'fahad', nickname: 'Fahad' } });
tk.emit('gift', { msgId: 'm4', giftId: '5655', giftName: 'Rose', diamondCount: 1, repeatCount: 3, repeatEnd: true, giftType: 1, groupId: 'g1', user: { userId: 'u2', uniqueId: 'fahad', nickname: 'Fahad' } });
const h1 = await until(async () => ((await helpers()) - h0 >= 4 ? (await helpers()) - h0 : null), 10000);
await sleep(1500);
const added = (await helpers()) - h0;
ok('1 + combo(3) roses → exactly 4 helpers (no double count)', added === 4, `added=${added}`);
const mon2 = await until(() => page.evaluate(() => fetch('/api/monitor').then((r) => r.json()).then((m) => (m.executed >= 4 ? m : null))));
ok('server dedup + acks', mon2 && mon2.duplicates >= 1 && mon2.lastGift?.name === 'Fahad', `executed=${mon2?.executed} dup=${mon2?.duplicates}`);
ok('readiness: real TikTok event + gift executed + stream', mon2?.readiness?.ready === true);
void h1;

/* 6) تبرع Streamlabs بكلمة «مساعدة» و X2 مرة واحدة */
await stream.evaluate(() => window.__game.command('pause', false));
const d0 = await stream.evaluate(() => window.__game.dirt.total);
sl.donate({ _id: 'don1', name: 'سارة', from: 'سارة', amount: 5, formatted_amount: '$5.00', currency: 'USD', message: 'مساعدة يا بطل' });
const board = await until(() => page.evaluate(() => fetch('/api/monitor').then((r) => r.json()).then((m) => (m.lastDonation ? m : null))));
ok('donation received', board?.lastDonation?.amount === 5);
await sleep(800);
const d1 = await stream.evaluate(() => window.__game.dirt.total);
const removedPct = Math.round(((d0 - d1) / d0) * 100);
ok('help donation removes ~20% (5 × 2% × X2 once)', removedPct >= 17 && removedPct <= 23, `removed=${removedPct}%`);
sl.donate({ _id: 'don1', name: 'سارة', from: 'سارة', amount: 5, currency: 'USD', message: 'مساعدة يا بطل' });
await sleep(800);
const d2 = await stream.evaluate(() => window.__game.dirt.total);
ok('same donation id not applied twice', Math.abs(d2 - d1) < d0 * 0.01);
sl.donate({ _id: 'don2', name: 'Majed', from: 'Majed', amount: 3, currency: 'USD', message: 'تخريب' });
await sleep(800);
const d3 = await stream.evaluate(() => window.__game.dirt.total);
ok('sabotage donation adds dirt', d3 > d2);

/* 7) قوائم الدعم وصفحة المشاهدين */
const overlay = await ctx.newPage();
await overlay.goto(me.creator.links.overlay);
ok('overlay shows real supporters', await until(async () => (await overlay.locator('#ov').innerText()).includes('Fahad')));
const viewer = await ctx.newPage();
await viewer.goto(me.creator.links.viewer);
ok('viewer page: live + gifts + teams', await until(async () => {
  const t = await viewer.locator('body').innerText();
  return t.includes('LIVE') && t.includes('هدايا المساعدة') && t.includes('Fahad');
}));
ok('viewer has no controls', (await viewer.locator('button').count()) === 0);
const vhtml = await viewer.content();
ok('viewer leaks no keys', !vhtml.includes(me.creator.relay.key) && !vhtml.includes(me.creator.links.stream.split('/s/')[1]));

/* 8) حفظ الحالة واستعادتها بعد تحديث الصفحة */
await page.evaluate(() => 0);
const ws2 = await page.evaluateHandle(() => true);
void ws2;
await stream.evaluate(() => window.__game.command('level', 3));
await sleep(1200);
await stream.evaluate(() => window.__game.command('pause', false));
await sleep(600);
await stream.reload();
ok('state restored after refresh (level 3)', await until(() => stream.evaluate(() => window.__game?.ready && window.__game.levelN === 3), 40000));

/* 9) صفحة اللعب تتحول لقيادة عن بُعد + القيادة تصل للمحرك */
const play = await ctx.newPage();
await play.goto(`${base}/play`);
ok('play page = remote while stream runs', await until(async () => (await play.locator('.remote').count()) > 0, 20000));
const pos0 = await stream.evaluate(() => [window.__game.main.mover.x, window.__game.main.mover.z]);
await stream.evaluate(() => {
  window.__game.settings.vacuum.autoClean = false;
});
await play.keyboard.down('KeyW');
await sleep(1500);
await play.keyboard.up('KeyW');
const pos1 = await stream.evaluate(() => [window.__game.main.mover.x, window.__game.main.mover.z]);
ok('remote driving moves the stream vacuum', Math.hypot(pos1[0] - pos0[0], pos1[1] - pos0[1]) > 0.3, `moved=${Math.hypot(pos1[0] - pos0[0], pos1[1] - pos0[1]).toFixed(2)}m`);

/* 10) إغلاق رابط البث ← صفحة اللعب تصبح المحرك */
await stream.close();
ok('handover: play page becomes engine', await until(() => play.evaluate(() => !!window.__game?.ready), 40000));

/* 11) انقطاع المزود وإعادة الاتصال بدون تكرار */
const before = tk.connects;
tk.dropAll();
ok('auto-reconnect to provider', await until(() => tk.connects > before && tk.open > 0, 20000));
const execBefore = (await page.evaluate(() => fetch('/api/monitor').then((r) => r.json()))).executed;
tk.emit('gift', { msgId: 'm4', giftId: '5655', giftName: 'Rose', diamondCount: 1, repeatCount: 3, repeatEnd: true, giftType: 1, groupId: 'g1', user: { userId: 'u2', nickname: 'Fahad' } });
tk.emit('gift', { msgId: 'm9', giftId: '5655', giftName: 'Rose', diamondCount: 1, repeatCount: 1, repeatEnd: true, giftType: 1, groupId: 'g9', user: { userId: 'u3', nickname: 'ريم' } });
const execAfter = await until(() => page.evaluate(() => fetch('/api/monitor').then((r) => r.json()).then((m) => m.executed)).then((n) => (n > execBefore ? n : null)));
await sleep(800);
const execFinal = (await page.evaluate(() => fetch('/api/monitor').then((r) => r.json()))).executed;
ok('after reconnect: new gift executed once, replayed one ignored', execFinal - execBefore === 1, `delta=${execFinal - execBefore}`);
void execAfter;

/* 11b) مكتبة الهدايا المرئية: اكتشاف هدية حقيقية جديدة ← إشعار ← اختيار بالصورة ← تخصيص ← قوائم البث */
await page.goto(`${base}/dashboard#game`);
await page.waitForSelector('text=هدايا المكنسة الخارقة');
tk.emit('gift', { msgId: 'm20', giftId: '7312', giftName: 'Corgi', diamondCount: 299, repeatCount: 1, repeatEnd: true, giftType: 0, user: { userId: 'u7', nickname: 'جود' } });
ok('new real gift → discovered + creator notified', await until(async () => (await page.locator('.gtoast').count()) > 0 && (await page.locator('.gtoast').innerText()).includes('Corgi')));
await page.locator('.gtoast button').click();
await page.waitForSelector('.gmodal .gcardx');
await page.fill('.gmodal input[type=search]', 'corgi');
await sleep(300);
const cardTxt = await page.locator('.gmodal .gcardx').first().innerText();
ok('picker card: name + coins + Gift ID + new tag', cardTxt.includes('Corgi') && cardTxt.includes('299') && cardTxt.includes('7312') && cardTxt.includes('جديدة'), cardTxt.replace(/\n/g, ' | '));
await page.fill('.gmodal input[type=search]', '200-300');
await sleep(200);
ok('search by coin range', (await page.locator('.gmodal .gcardx').count()) >= 1 && (await page.locator('.gmodal .gcardx').first().innerText()).includes('Corgi'));
await page.locator('.gmodal .gcardx').first().click();
await page.waitForSelector('.gmodal .gedhead');
ok('editor: SMART suggestion for 299 coins', (await page.locator('.gmodal').innerText()).includes('SMART GIFT SETUP'));
await page.getByRole('button', { name: 'حفظ وإضافة' }).click();
const saved = await until(() => page.evaluate(() => fetch('/api/creator/settings').then((r) => r.json()).then((j) => j.settings?.gifts?.find((g) => g.giftId === '7312'))));
ok('gift added to game with Gift ID + verified coins', saved && saved.coins === 299 && saved.verified === true && saved.effect === 'helper');
const ovOk = await until(async () => (await overlay.locator('#ov').innerText()).includes('Corgi'));
ok('overlay help-gifts list updates automatically', ovOk, ovOk ? '' : (await overlay.locator('#ov').innerText()).replace(/\n/g, ' | ').slice(0, 400));
await page.getByRole('button', { name: 'AUTO GIFT SETUP – إعداد الهدايا تلقائياً' }).click();
await page.waitForSelector('.gmodal .giftlist');
const autoRows = await page.locator('.gmodal .giftlist .hrow').count();
ok('AUTO GIFT SETUP preview from library', autoRows >= 1, `rows=${autoRows}`);
await page.getByRole('button', { name: 'دمج مع القائمة الحالية' }).click();
ok('auto setup merged', await until(() => page.evaluate(() => fetch('/api/creator/settings').then((r) => r.json()).then((j) => j.settings.gifts.length >= 13))));

/* 12) عزل الحسابات */
const ctx2 = await browser.newContext();
const p2 = await ctx2.newPage();
await p2.goto(`${base}/signup`);
await p2.fill('input[name=name]', 'Other');
await p2.fill('input[name=email]', 'creator2@example.com');
await p2.fill('input[name=password]', 'another12345');
await p2.click('button[type=submit]');
await p2.waitForURL(/\/dashboard/);
const m2 = await p2.evaluate(() => fetch('/api/monitor').then((r) => r.json()));
const me2 = await p2.evaluate(() => fetch('/api/me').then((r) => r.json()));
ok('account isolation: second creator sees nothing from first', m2.executed === 0 && !m2.lastGift && me2.creator.links.stream !== me.creator.links.stream);
const cross = await p2.evaluate((k) => fetch('/api/creator/settings').then((r) => r.json()).then((j) => JSON.stringify(j).includes(k)), 'Fahad');
ok('account isolation: settings not shared', !cross);

/* 12b) عدة صناع محتوى في نفس الوقت بمفتاح مركزي واحد — بدون تداخل الهدايا */
const c2 = await p2.evaluate(() => fetch('/api/tiktok/connect', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'other.creator' }) }).then((r) => r.json()));
ok('second creator connects with username only', c2.ok === true && c2.central === true);
ok('both creators connected concurrently', await until(() => tk.open >= 2, 15000));
const rec1 = (await page.evaluate(() => fetch('/api/monitor').then((r) => r.json()))).received;
tk.emit('gift', { msgId: 'iso1', giftId: '6064', giftName: 'GG', diamondCount: 1, repeatCount: 1, repeatEnd: true, giftType: 1, groupId: 'iso', user: { userId: 'z1', nickname: 'زائر' } }, 'other.creator');
const m2b = await until(() => p2.evaluate(() => fetch('/api/monitor').then((r) => r.json()).then((m) => (m.lastGift ? m : null))));
const rec1b = (await page.evaluate(() => fetch('/api/monitor').then((r) => r.json()))).received;
ok('gift reaches only its creator', m2b?.lastGift?.gift === 'GG' && rec1b === rec1, `creator1 received ${rec1}→${rec1b}`);
const adminOnly = await p2.evaluate(() => fetch('/api/admin/overview').then((r) => r.status));
ok('admin API forbidden for normal creators', adminOnly === 403);
const probe = await page.evaluate(() => fetch('/api/admin/test-live', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ seconds: 10 }) }).then((r) => r.json()));
ok('admin reception probe counts gifts from a live stream', probe.username === 'toplive' && probe.live && (probe.byType.gift ?? 0) > 3, `gifts=${probe.byType?.gift}`);

/* 13) الأمان */
const anon = await browser.newContext();
const pa = await anon.newPage();
await pa.goto(`${base}/`);
const r401 = await pa.evaluate((b) => fetch(`${b}/api/me`).then((r) => r.status), base);
ok('API requires login', r401 === 401);
const playRedirect = await pa.goto(`${base}/play`);
ok('/play redirects to login', pa.url().includes('/login'));
void playRedirect;
const csrf = await pa.evaluate((b) => fetch(`${b}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{}' }).then((r) => r.status), base);
ok('non-JSON state change rejected', csrf === 415);

ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
await app.close();
await tk.close();
await sl.close();
const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
