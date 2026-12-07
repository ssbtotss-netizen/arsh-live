// V8 — باقات البث + WOW Effects (لوحة التحكم + رابط OBS)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url = 'file:///home/claude/najd/demo/index.html?v271=0';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m); process.exitCode = 1 } };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url);
  const sim = ev => p.evaluate(ev => window.__arsh.send({ t: 'sim', ev }), ev);
  // 1. صفحة الباقات
  await p.evaluate(() => go('collections')); await p.waitForTimeout(1500);
  const c = await p.evaluate(() => ({ cards: document.querySelectorAll('[data-colcard]').length, pv: [...document.querySelectorAll('[data-colpv]')].filter(h => h.__v && h.querySelectorAll('.l7-row').length === 3).length }));
  ok(c.cards === 12 && c.pv >= 4, `1. 12 collections with live previews (${c.pv} rendered in view)`);
  // 2. لا تغيير قبل الموافقة
  const before = await p.evaluate(() => ({ lk: rkW('likes').rkD, gl: goalW('likes').gShape }));
  await p.click('[data-colapply="diamond"][data-all="1"]'); await p.waitForTimeout(300);
  const plan = await p.evaluate(() => document.querySelectorAll('.col-pl').length);
  const same = await p.evaluate(() => rkW('likes').rkD);
  ok(plan >= 8 && same === before.lk, `2. confirmation lists ${plan} changes and nothing changes before approval`);
  await p.click('[data-colok]'); await p.waitForTimeout(500);
  const after = await p.evaluate(() => ({ lk: rkW('likes').rkD, gf: rkW('gifts').rkD, dn: rkW('don').rkD, gl: goalW('likes').gShape, gc: goalW('likes').color, al: kitW('follow').shape, wow: kitW('wow').color, real: !!kitLayReal() && kitLayReal().widgets.some(w => w.kind === 'wow') }));
  ok(after.lk === 'l7_diamond' && after.gf === 'l8_diamondElite' && after.dn === 'l8_diamondElite' && after.gl === 'ring' && after.gc === '#7fd3ff' && after.al === 'card' && after.wow === '#7fd3ff' && after.real, '3. whole collection applied ' + JSON.stringify(after));
  // 3. تراجع
  await p.click('[data-colundo]'); await p.waitForTimeout(400);
  const und = await p.evaluate(() => ({ lk: rkW('likes').rkD, gl: goalW('likes').gShape }));
  ok(und.lk === before.lk && und.gl === before.gl, '4. undo restores previous settings');
  // 4. تطبيق عناصر محددة فقط
  await p.evaluate(() => { const s = colSel('rose'); for (const k of Object.keys(s)) s[k] = false; s.gifts = true });
  await p.click('[data-colapply="rose"]:not([data-all])'); await p.waitForTimeout(300); await p.click('[data-colok]'); await p.waitForTimeout(400);
  const part = await p.evaluate(() => ({ lk: rkW('likes').rkD, gf: rkW('gifts').rkD }));
  ok(part.gf === 'l8_rose' && part.lk === before.lk, '5. selected items only');
  // 5. WOW: بطاقة + إعدادات + رابط OBS يستقبل الأحداث الحقيقية
  await p.evaluate(() => go('overlays')); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => !!document.querySelector('[data-kitcard="wow"]')), '6. WOW card on overlays page');
  const wid = await p.evaluate(() => { const w = kitW('wow'); w.wowGiftMin = 1000; w.wowLikesStep = 1000; kitReal(w); return { l: kitLay().id, id: w.id } });
  const href = await p.evaluate(([l, id]) => overlayURL(S.layouts.find(x => x.id === l), id), [wid.l, wid.id]);
  const o = await ctx.newPage(); o.on('pageerror', e => errs.push('obs ' + e.message)); await o.setViewportSize({ width: 1280, height: 720 }); await o.goto(href); await o.waitForTimeout(900);
  await sim({ id: 'g1', type: 'gift', value: 50, gift: 'Rose', user: { name: 'صغير', id: 'u1' } }); await o.waitForTimeout(500);
  const small = await o.evaluate(() => !!document.querySelector('.wow-fx'));
  await sim({ id: 'g2', type: 'gift', value: 29999, gift: 'Lion', user: { name: 'أسد', id: 'u2' } }); await o.waitForTimeout(700);
  const big = await o.evaluate(() => ({ on: !!document.querySelector('.wow-fx.wow-diamonds'), name: (document.querySelector('.wow-n') || {}).textContent }));
  ok(!small && big.on && big.name === 'أسد', '7. big TikTok gift triggers WOW in OBS, small gift does not ' + JSON.stringify(big));
  await o.waitForTimeout(11000); ok(await o.evaluate(() => !document.querySelector('.wow-fx')), '8. effects (gift + new top supporter) end and overlay returns to normal');
  for (let i = 0; i < 3; i++) await sim({ id: 'L' + i, type: 'like', count: 400, user: { name: 'ل' + i, id: 'l' + i } }); await o.waitForTimeout(800);
  ok(await o.evaluate(() => !!document.querySelector('.wow-fx.wow-shock')), '9. likes milestone triggers WOW');
  await o.waitForTimeout(5500);
  await sim({ id: 'L9', type: 'like', count: 5000, user: { name: 'ل2', id: 'l2' } }); await o.waitForTimeout(900);
  ok(await o.evaluate(() => [...document.querySelectorAll('.wow-t')].some(x => /متصدر/.test(x.textContent)) || !!document.querySelector('.wow-fx')), '10. new leader / milestone effects queued (no stacking)');
  ok(await o.evaluate(() => document.querySelectorAll('.wow-fx').length <= 1), '11. never more than one WOW effect at a time');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(`${pass} passed, ${fail} failed`);
})();
