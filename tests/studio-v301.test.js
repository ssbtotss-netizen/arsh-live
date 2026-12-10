// B6O6 STUDIO V30.1 — التحكم الكامل: النص يكبر بالماوس، تكرار/نسخ/لصق، شكل وألوان وكروما الكاميرا، شات المشاهدين داخل البث، المناطق الآمنة، فحص جودة البث، حفظ موثوق
// الخادم: REAL=1 PORT=8790 python3 tests/studio-mock-server.py
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
const B = process.env.STUDIO_URL || 'http://127.0.0.1:8790';
const VID = 'data:video/webm;base64,' + fs.readFileSync(process.env.VID || '/tmp/green.webm').toString('base64');
const IMG = 'data:image/png;base64,' + fs.readFileSync(process.env.IMG || '/tmp/img.png').toString('base64');
(async () => { let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 960 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto(B + '/studio/app.html'); await p.waitForSelector('#app:not([hidden])', { timeout: 10000 }); await p.waitForTimeout(1200);
  const hideM = () => p.evaluate(() => { const m = document.querySelector('#modal'); if (m) m.hidden = true; }); await hideM();
  await p.evaluate(() => { const S = B6Studio; S.state = { ...S.state, scenes: [{ id: 'sc1', name: 'x', items: { h: [], v: [] } }], program: 'sc1' }; });
  const S = () => p.evaluate(() => B6Studio.state); const item = (id) => p.evaluate((id) => B6Studio.items().find(i => i.id === id), id);
  const sfr = (sel) => p.evaluate((sel) => { const d = document.querySelector('iframe.stagefr[data-edit="1"]').contentDocument; const e = d.querySelector(sel); return e ? { r: e.getBoundingClientRect().toJSON(), cs: { filter: getComputedStyle(e).filter, br: getComputedStyle(e).borderRadius, tf: getComputedStyle(e).transform }, txt: e.textContent, tag: e.tagName } : null; }, sel);
  // ===== النص: سحب الزاوية يكبر الخط نفسه =====
  await p.evaluate(() => B6Studio.addSource('text', 'ترحيب', { text: 'ارحبوا مليون', size: 64, color: '#ffffff' }, [800, 200])); await p.waitForTimeout(1500);
  let tid = await p.evaluate(() => B6Studio.sel); let t0 = await item(tid);
  ok(t0.nat && Math.abs(t0.w - t0.nat[0]) < 2 && Math.abs(t0.h - t0.nat[1]) < 2, `text box = the text itself (${t0.w}×${t0.h}), not an empty frame`);
  const g0 = await sfr(`.item[data-id="${tid}"] .txt2`); ok(g0 && g0.txt === 'ارحبوا مليون', 'Arabic text intact (not reversed/split)');
  const hb = await p.locator('.sel .hdl').nth(4).boundingBox(); await p.mouse.move(hb.x + 5, hb.y + 5); await p.mouse.down(); await p.mouse.move(hb.x + 120, hb.y + 40, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(1200);
  const st1 = await S(), t1 = await item(tid), fs1 = st1.sources[t1.src].settings.size; const g1 = await sfr(`.item[data-id="${tid}"] .txt2`);
  ok(fs1 > 64 * 1.2, `corner drag enlarges the font itself: 64px → ${fs1}px`);
  ok(Math.abs(g1.r.height / g0.r.height - fs1 / 64) < .12, `rendered glyphs scaled ×${(g1.r.height / g0.r.height).toFixed(2)} (font ×${(fs1 / 64).toFixed(2)})`);
  ok(Math.abs(t1.w - t1.nat[0]) < 3, 'after resize the frame still hugs the text (no empty box)');
  // جانب: عرض السطر بدون تغيير الخط
  await p.click(`#sources [data-it="${tid}"] .nm`); const sb = await p.locator('.sel .hdl').nth(3).boundingBox(); const side = await p.evaluate(() => [...document.querySelectorAll('.sel .hdl')].map(h => h.dataset.h));
  const ri = side.indexOf('1,0.5'), lb = await p.locator('.sel .hdl').nth(ri).boundingBox(); await p.mouse.move(lb.x + 5, lb.y + 5); await p.mouse.down(); await p.mouse.move(lb.x - 150, lb.y + 5, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(1200);
  const st2 = await S(), t2 = await item(tid); ok(st2.sources[t2.src].settings.size === fs1 && st2.sources[t2.src].settings.wrap > 0 && t2.h > t1.h, `side handle = line width (wrap ${st2.sources[t2.src].settings.wrap}px, lines wrap, font stays ${fs1}px)`);
  // ===== تكرار / نسخ / لصق / حذف =====
  const n0 = (await p.evaluate(() => B6Studio.items().length)); await p.keyboard.press('Control+d'); await p.waitForTimeout(300); const st3 = await S(), it3 = await p.evaluate(() => B6Studio.items().slice(-1)[0]);
  ok((await p.evaluate(() => B6Studio.items().length)) === n0 + 1 && it3.src !== t2.src && st3.sources[it3.src].settings.text === 'ارحبوا مليون', 'Ctrl+D duplicates the text as an independent source');
  await p.keyboard.press('Control+c'); await p.keyboard.press('Control+v'); await p.waitForTimeout(300); ok((await p.evaluate(() => B6Studio.items().length)) === n0 + 2, 'Ctrl+C / Ctrl+V');
  await p.keyboard.press('Delete'); await p.waitForTimeout(300); ok((await p.evaluate(() => B6Studio.items().length)) === n0 + 1, 'Delete removes the selected source from the scene');
  await p.evaluate(() => { B6Studio.perfCfg = { editKeys: false }; }); await p.keyboard.press('Control+d'); await p.waitForTimeout(200); ok((await p.evaluate(() => B6Studio.items().length)) === n0 + 1, 'editing shortcuts can be turned off (no conflict with user hotkeys)'); await p.evaluate(() => { B6Studio.perfCfg = { editKeys: true }; });
  // ===== صورة: الجوانب تحافظ على النسبة + استعادة الحجم الأصلي + الشكل والألوان =====
  await p.evaluate((u) => B6Studio.addSource('image', 'صورة', { url: u }, [400, 200]), IMG); await p.waitForTimeout(1200); const iid = await p.evaluate(() => B6Studio.sel); const i0 = await item(iid);
  const hs = await p.evaluate(() => [...document.querySelectorAll('.sel .hdl')].map(h => h.dataset.h)); const bb = await p.locator('.sel .hdl').nth(hs.indexOf('0.5,1')).boundingBox();
  await p.mouse.move(bb.x + 5, bb.y + 5); await p.mouse.down(); await p.mouse.move(bb.x + 5, bb.y + 60, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(300); const i1 = await item(iid);
  ok(i1.h > i0.h + 20 && Math.abs(i1.w / i1.h - i0.w / i0.h) < .02, `image: bottom handle keeps the aspect (${i0.w}×${i0.h} → ${i1.w}×${i1.h}) — no distortion`);
  await p.keyboard.down('Shift'); const bb2 = await p.locator('.sel .hdl').nth(hs.indexOf('0.5,1')).boundingBox(); await p.mouse.move(bb2.x + 5, bb2.y + 5); await p.mouse.down(); await p.mouse.move(bb2.x + 5, bb2.y + 50, { steps: 4 }); await p.mouse.up(); await p.keyboard.up('Shift'); const i2 = await item(iid);
  ok(Math.abs(i2.w - i1.w) < 1 && i2.h > i1.h + 15, 'Shift + drag = free dimensions');
  await p.evaluate((id) => B6Studio.itemCmd('orig', id), iid); const i3 = await item(iid); ok(i3.w === 400 && i3.h === 200, 'restore original size (400×200)');
  await p.evaluate((id) => { const st = B6Studio.state; const it = B6Studio.items().find(i => i.id === id); st.sources[it.src].settings.fx = { bright: 1.5, sat: 0, shape: 'circle', borderW: 6, borderColor: '#ffd166', flipH: true }; B6Studio.state = st; }, iid); await p.waitForTimeout(500);
  const ig = await sfr(`.item[data-id="${iid}"] .media`), ib = await sfr(`.item[data-id="${iid}"]`), bd = await sfr(`.item[data-id="${iid}"] .bd`);
  ok(/brightness\(1\.5\)/.test(ig.cs.filter) && /saturate\(0\)/.test(ig.cs.filter), 'brightness / saturation applied in the real stage'); ok(ib.cs.br.includes('50%') && bd, 'circle shape + frame border'); ok(/matrix\(-1/.test(ig.cs.tf), 'flip');
  // ===== كروما (الخلفية الخضراء) =====
  await p.evaluate((u) => B6Studio.addSource('video', 'فيديو أخضر', { url: u, loop: true }, [640, 360]), VID); await p.waitForTimeout(800); const vid = await p.evaluate(() => B6Studio.sel);
  await p.evaluate((id) => { const st = B6Studio.state; const it = B6Studio.items().find(i => i.id === id); st.sources[it.src].settings.fx = { chroma: { on: true, color: '#00ff00', sim: .4, smooth: .08, spill: .1 } }; B6Studio.state = st; }, vid); await p.waitForTimeout(2500);
  const ck = await p.evaluate((id) => { const d = document.querySelector('iframe.stagefr[data-edit="1"]').contentDocument; const c = d.querySelector(`.item[data-id="${id}"] canvas.media`); if (!c || !c.width) return null; const x = d.createElement('canvas'); x.width = c.width; x.height = c.height; const g = x.getContext('2d'); g.drawImage(c, 0, 0); const a = (px, py) => g.getImageData(px, py, 1, 1).data; return { bg: [...a(10, 10)], box: [...a(160, 90)] }; }, vid);
  ok(ck && ck.bg[3] < 30 && ck.box[3] > 200 && ck.box[0] > 180, `chroma key removes the green and keeps the subject (bg alpha ${ck && ck.bg[3]}, subject alpha ${ck && ck.box[3]})`);
  // ===== شات المشاهدين داخل البث =====
  await p.click('#addSource'); await p.waitForTimeout(200); ok(await p.locator('[data-add="chat"]').count() === 1, '«شات المشاهدين داخل البث» in the add menu'); await p.click('[data-add="chat"]'); await p.waitForTimeout(1500);
  const st4 = await S(); const cw = st4.plugins.widgets.find(w => w.type === 'uchat'); const citem = (await p.evaluate(() => B6Studio.items())).find(i => st4.sources[i.src] && st4.sources[i.src].settings.wid === cw.id);
  ok(cw && citem, 'chat added as a real stream source (same engine as the platform overlay)'); ok(await p.locator('[data-uc="fontScale"]').count() === 1 && await p.locator('[data-uc="avSize"]').count() === 1 && await p.locator('[data-uc="gap"]').count() === 1 && await p.locator('[data-uc="holdSec"]').count() === 1 && await p.locator('[data-ucb="showLogo"]').count() === 1, 'full chat settings: size, avatars, gap, duration, logo…');
  await p.locator('[data-uc="avSize"]').fill('3'); await p.locator('[data-uc="avSize"]').dispatchEvent('change'); await p.locator('[data-uc="gap"]').fill('20'); await p.locator('[data-uc="gap"]').dispatchEvent('change'); await p.waitForTimeout(3500);
  const cdom = await p.evaluate((id) => { const d = document.querySelector('iframe.stagefr[data-edit="1"]').contentDocument; const f = d.querySelector(`.item[data-id="${id}"] iframe`); const e = f && f.contentDocument.querySelector('.ucw'); return e ? { cls: e.className, txt: f.contentDocument.body.innerText.slice(0, 3000) } : null; }, citem.id);
  ok(cdom && /uc-avs/.test(cdom.cls) && /uc-gap/.test(cdom.cls), 'chat settings applied live in the stream source'); ok(cdom && /السلام عليكم|بث أسطوري/.test(cdom.txt), 'chat shows demo messages in the preview before going live');
  ok((await S()).plugins.widgets.find(w => w.id === cw.id).avSize === 3, 'chat settings saved to the account');
  await hideM();
  // ===== المناطق الآمنة للطولي =====
  await p.evaluate(() => { const st = B6Studio.state; st.canvases.v.on = true; B6Studio.state = st; B6Studio.perfCfg = { safe: true }; }); await p.waitForTimeout(300); await p.click('[data-cvt="v"]'); await p.waitForTimeout(500);
  ok(await p.locator('.edit[data-cv="v"] .safez.red').count() >= 3, 'TikTok safe zones shown on the vertical preview (editor only, not in the stream)');
  ok(await p.evaluate(() => !document.querySelector('iframe.stagefr[data-cv="v"]').contentDocument.querySelector('.safez')), 'safe zones are not part of the stream output');
  // ===== فحص جودة البث =====
  await p.evaluate(() => B6Studio.openQuality()); await p.waitForTimeout(1300); const q = await p.locator('#qbody').innerText();
  ok(/المعاينة/.test(q) && /يحتاج برنامج/.test(q) && !/NaN|undefined/.test(q), 'stream quality check: real values only (unavailable items say so)'); await hideM();
  // ===== حفظ موثوق: تعديل وقت انقطاع الحفظ ثم إعادة فتح البرنامج =====
  await p.route('**/api/studio/profile', (r) => r.request().method() === 'PUT' ? r.abort() : r.continue());
  await p.click('[data-cvt="h"]'); await p.waitForTimeout(300); await p.evaluate(() => { const it = B6Studio.items()[0]; it.x = 777; B6Studio.itemCmd('lock', it.id); B6Studio.itemCmd('lock', it.id); }); await p.waitForTimeout(1500);
  await p.unroute('**/api/studio/profile'); const p2 = await ctx.newPage(); await p.close(); await p2.goto(B + '/studio/app.html'); await p2.waitForSelector('#app:not([hidden])'); await p2.waitForTimeout(2500);
  ok(await p2.evaluate(() => B6Studio.items().some(i => i.x === 777)), 'unsaved edit restored after reopening (local backup → synced)');
  await p2.waitForTimeout(1500); const r = await (await fetch(B + '/api/studio/profile')).json().catch(() => null); ok(r && JSON.stringify(r.data).includes('"x":777'), 'and saved to the account');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(`${okN} passed, ${badN} failed`); await b.close(); process.exit(badN ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
