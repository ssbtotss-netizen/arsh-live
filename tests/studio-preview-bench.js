// B6O6 STUDIO — قياس المعاينة قبل/بعد: دقة مربع التحديد، كلفة السحب، والبيانات قبل البث.
// يعمل على أي نسخة من الواجهة (يستخدم واجهات ثابتة فقط). الخادم: tests/studio-mock-server.py مع REAL=1
// الاستعمال: STUDIO_URL=http://127.0.0.1:8790 OUT=/tmp/bench.json SHOT=/tmp/shot.png node tests/studio-preview-bench.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const B = process.env.STUDIO_URL || 'http://127.0.0.1:8790';
const PLUGS = [['topLikes', 0], ['topGifts', 0], ['subathon', 1], ['goal', 0], ['levent', 0], ['uchat', 0], ['donGoal', 0], ['srules', 0]];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 960 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  if (process.env.DEMO === '0') await p.addInitScript(() => localStorage.setItem('b6s_demo', '0'));
  await p.goto(B + '/studio/app.html'); await p.waitForSelector('#app:not([hidden])', { timeout: 10000 }); await p.waitForSelector('[data-ready]', { timeout: 5000 }).catch(() => {});
  const hideM = () => p.evaluate(() => { const m = document.querySelector('#modal'); if (m) m.hidden = true; }); await hideM();
  // المشهد: خلفية + 8 إضافات من المكتبة (نفس طريق صانع المحتوى)
  await p.evaluate(() => B6Studio.addSource('bg', 'خلفية', { preset: 'aurora' }, null, { full: true, bottom: true }));
  for (const [id, n] of PLUGS) { await hideM(); await p.click('#openLib'); await p.waitForTimeout(250); const t = p.locator(`[data-lt="${id}"]`); if (!(await t.count())) { await p.keyboard.press('Escape'); continue; } await t.first().click(); await p.waitForTimeout(250); const a = p.locator(`[data-addp="${id}"]`); if (await a.count()) await a.nth(n).click(); else await p.evaluate(() => { document.querySelector('#modal').hidden = true; }); await p.waitForTimeout(250); }
  await p.evaluate(() => { const m = document.querySelector('#modal'); if (m) m.hidden = true; });
  await p.waitForTimeout(5000); // تحميل الإضافات بدون أي بيانات بث
  const st = await p.evaluate(() => B6Studio.state); const sc = st.scenes.find(s => s.id === st.program); const plugItems = sc.items.h.filter(i => st.sources[i.src].type === 'plugin');
  // (3) قبل البث: هل تظهر القوائم بمحتوى؟ (عدد الأسماء/الصفوف المرئية داخل الإضافات)
  const content = await p.evaluate(() => { const d = document.querySelector('iframe.stagefr').contentDocument; return [...d.querySelectorAll('.item iframe')].map(f => { try { const t = (f.contentDocument.body.innerText || '').trim(); return { chars: t.length, demo: /نورة|فهد|سارة|ريم/.test(t) }; } catch (e) { return { chars: -1 }; } }); });
  // (1) دقة مربع التحديد: الإطار مقابل المحتوى المرئي الفعلي داخل الإضافة (بكسل اللوحة)
  const acc = [];
  for (const it of plugItems) {
    await p.click(`#sources [data-it="${it.id}"] .nm`); await p.waitForTimeout(150);
    const r = await p.evaluate((id) => {
      const sfr = document.querySelector('iframe.stagefr'), k = sfr.getBoundingClientRect().width / sfr.offsetWidth, S = sfr.getBoundingClientRect();
      const sel = document.querySelector('.sel'); if (!sel) return null; const sr = sel.getBoundingClientRect();
      const box = sfr.contentDocument.querySelector(`.item[data-id="${id}"]`); const f = box && box.querySelector('iframe'); if (!f) return null;
      const fr = f.getBoundingClientRect(), bw = +f.dataset.bw || f.offsetWidth, bh = +f.dataset.bh || f.offsetHeight, d = f.contentDocument;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0;
      for (const e of d.body.querySelectorAll('*')) { if (e.children.length && !/^(IMG|SVG|CANVAS|VIDEO)$/i.test(e.tagName)) continue; const q = e.getBoundingClientRect(); if (q.width < 1 || q.height < 1) continue; const cs = d.defaultView.getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue; x0 = Math.min(x0, q.left); y0 = Math.min(y0, q.top); x1 = Math.max(x1, q.right); y1 = Math.max(y1, q.bottom); n++; }
      if (!n) return { empty: true };
      const toCv = (x, y) => [(fr.left + x * fr.width / bw), (fr.top + y * fr.height / bh)]; // داخل المسرح (بكسل اللوحة)
      const [cx0, cy0] = toCv(Math.max(0, x0), Math.max(0, y0)), [cx1, cy1] = toCv(Math.min(bw, x1), Math.min(bh, y1));
      const sx0 = (sr.left - S.left) / k, sy0 = (sr.top - S.top) / k, sx1 = (sr.right - S.left) / k, sy1 = (sr.bottom - S.top) / k;
      return { dl: Math.round(sx0 - cx0), dt: Math.round(sy0 - cy0), dr: Math.round(sx1 - cx1), db: Math.round(sy1 - cy1), selH: Math.round(sy1 - sy0), contentH: Math.round(cy1 - cy0) };
    }, it.id);
    acc.push({ name: st.sources[it.src].name, ...(r || { none: true }) });
  }
  const errOf = (a) => a.filter(x => x.dt != null).map(x => Math.max(Math.abs(x.dl), Math.abs(x.dt), Math.abs(x.dr), Math.abs(x.db)));
  // (2) كلفة السحب: 60 حركة ماوس على إضافة — زمن السكربت/التخطيط/الأنماط (CDP) + زمن الإطارات
  const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable');
  const it0 = plugItems[0]; await p.click(`#sources [data-it="${it0.id}"] .nm`); await p.waitForTimeout(200);
  const box = await p.locator('.sel').boundingBox();
  await p.evaluate(() => { window.__fr = []; let l = performance.now(); const f = (t) => { window.__fr.push(t - l); l = t; if (window.__frOn) requestAnimationFrame(f); }; window.__frOn = 1; requestAnimationFrame(f);
    const d = document.querySelector('iframe.stagefr').contentWindow; d.__msgs = 0; d.addEventListener('message', () => d.__msgs++); });
  const m0 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
  const cx = box.x + box.width / 2, cy = box.y + Math.min(box.height / 2, 30); await p.mouse.move(cx, cy); await p.mouse.down();
  const t0 = Date.now(); for (let i = 1; i <= 60; i++) { await p.mouse.move(cx + i * 3, cy + i * 1.5); } await p.mouse.up(); const dragMs = Date.now() - t0; await p.waitForTimeout(400);
  const m1 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
  const fr = await p.evaluate(() => { window.__frOn = 0; const a = window.__fr.slice(2).sort((x, y) => x - y); return { n: a.length, p50: a[a.length >> 1], p95: a[Math.floor(a.length * .95)], max: a[a.length - 1], msgs: document.querySelector('iframe.stagefr').contentWindow.__msgs }; });
  const ms = (k) => Math.round((m1[k] - m0[k]) * 1000);
  const shot = process.env.SHOT; if (shot) await p.screenshot({ path: shot });
  const out = { plugins: plugItems.length, content, selection: acc, selMaxErrPx: errOf(acc), drag: { moves: 60, wallMs: dragMs, scriptMs: ms('ScriptDuration'), layoutMs: ms('LayoutDuration'), styleMs: ms('RecalcStyleDuration'), stageMsgs: fr.msgs, frameP50: +(fr.p50 || 0).toFixed(1), frameP95: +(fr.p95 || 0).toFixed(1), frameMax: +(fr.max || 0).toFixed(1) }, errors: errs.slice(0, 5) };
  console.log(JSON.stringify(out, null, 1)); if (process.env.OUT) require('fs').writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
