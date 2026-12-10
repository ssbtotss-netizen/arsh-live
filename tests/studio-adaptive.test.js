// SMART ADAPTIVE WORKSPACE — الواجهة تتكيف مع اتجاه/حجم الشاشة بدون لمس البث
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const B = process.env.STUDIO_URL || 'http://127.0.0.1:8790', SH = process.env.SHOTS || '';
(async () => { let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + '/studio/app.html'); await p.waitForSelector('#app:not([hidden])'); await p.waitForTimeout(900);
  await p.evaluate(async () => { localStorage.setItem('b6s_setup_done', '1'); const m = document.querySelector('#modal'); if (m) m.hidden = true; B6Studio.state.canvases.v.on = true; await B6Studio.applyLayout('g_classic', { cvs: ['v', 'h'] }); }); await p.waitForTimeout(1200);
  const snap = () => p.evaluate(() => { const S = B6Studio.state; return JSON.stringify({ cv: S.canvases, sc: S.scenes.map((s) => [s.id, s.items]), out: S.outputs, enc: S.encoder || null }); });
  const before = await snap();
  await p.evaluate(() => { for (const f of document.querySelectorAll('iframe.stagefr')) f.contentWindow.__alive = 1; });
  const geo = () => p.evaluate(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, b: b.bottom }; }; const used = Math.max(...['#dockControls', '#canvases', '#mixer', '#dockTabs', '#dockChatX', '#dockScenes', '#dockSources'].map((s) => (r(s) || { b: 0 }).b)); return { layout: document.body.dataset.layout, st: r('#status'), cv: r('#canvases'), used, H: innerHeight, W: innerWidth, ctl: r('#dockControls'), chat: r('#dockChatX'), tabs: r('#dockTabs') }; });
  const sizes = [[1920, 1080, 'landscape'], [1080, 1920, 'portrait'], [1440, 2560, 'portrait'], [2560, 1440, 'landscape'], [3840, 2160, 'landscape'], [3440, 1440, 'landscape'], [1200, 1920, 'portrait'], [1920, 1080, 'landscape']];
  for (const [w, h, want] of sizes) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500); const g = await geo();
    const filled = g.H - g.used < 60; ok(g.layout === want && filled && g.st.b <= g.H + 1, `${w}×${h} → ${g.layout}, panels fill the screen (empty ${Math.round(g.H - g.used)}px)`);
    if (want === 'portrait') { ok(g.ctl.y < g.cv.y && g.cv.h > h * 0.25 && g.chat && g.chat.y > g.cv.y, `${w}×${h} portrait order: controls → big preview (${Math.round(g.cv.h)}px) → … → chat`); if (SH) await p.screenshot({ path: `${SH}/adaptive-${w}x${h}.png` }); }
    if (SH && (w === 1920 || w === 3440)) await p.screenshot({ path: `${SH}/adaptive-${w}x${h}.png` }); }
  ok(await snap() === before, 'stream resolution, orientation, scenes, sources and outputs unchanged after all screen changes');
  ok(await p.evaluate(() => [...document.querySelectorAll('iframe.stagefr')].every((f) => f.contentWindow.__alive === 1)), 'previews never reloaded (no source restart)');
  // حفظ ترتيب كل اتجاه لحاله
  await p.setViewportSize({ width: 1080, height: 1920 }); await p.waitForTimeout(400);
  await p.evaluate(() => { const P = B6Studio.pGet(); localStorage.setItem('b6s_ws_portrait', JSON.stringify({ ...P, pv: 64, order: ['ctl', 'pv', 'chat', 'bar', 'scenes', 'mixer', 'tabs'] })); B6Studio.adapt(true); }); await p.waitForTimeout(300);
  let g = await geo(); ok(g.chat.y < g.tabs.y && g.cv.h > 820, 'portrait custom order + bigger preview applied');
  await p.evaluate(() => localStorage.setItem('b6s_ws', JSON.stringify({ name: 'custom', s: 300, e: 420, chat: 'tabs' }))); await p.setViewportSize({ width: 1920, height: 1080 }); await p.waitForTimeout(500);
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.work')).gridTemplateColumns.startsWith('300px')), 'landscape keeps its own saved layout');
  await p.setViewportSize({ width: 1080, height: 1920 }); await p.waitForTimeout(500); g = await geo(); ok(g.chat.y < g.tabs.y && g.cv.h > 820, 'back to portrait → its saved layout is restored');
  // سحب حجم المعاينة
  const h0 = g.cv.h; const rz = await p.evaluate(() => { const r = document.querySelector('.rowrz').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await p.mouse.move(rz[0], rz[1]); await p.mouse.down(); await p.mouse.move(rz[0], rz[1] - 300, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(300); g = await geo(); ok(g.cv.h < h0 - 150, `resize preview by dragging (${Math.round(h0)} → ${Math.round(g.cv.h)})`);
  // تثبيت + إخفاء قسم + الوضع اليدوي
  await p.click('#btnLock'); await p.waitForTimeout(200); ok(await p.locator('.rowrz').count() === 0, 'lock panels hides resize handles');
  await p.click('#btnLock');
  await p.evaluate(() => { const P = B6Studio.pGet(); localStorage.setItem('b6s_ws_portrait', JSON.stringify({ ...P, hidden: ['mixer'] })); B6Studio.adapt(true); }); await p.waitForTimeout(300); ok(!(await p.locator('#mixer').isVisible()), 'hide unused panel (mixer)');
  await p.evaluate(() => B6Studio.setUiMode('landscape')); await p.waitForTimeout(400); ok((await geo()).layout === 'landscape', 'forced landscape mode works on a portrait screen');
  await p.evaluate(() => B6Studio.setUiMode('auto')); await p.waitForTimeout(400); ok((await geo()).layout === 'portrait', 'auto mode returns to portrait');
  // نافذة الترتيب
  await p.click('#btnWs'); await p.waitForTimeout(400); ok(await p.locator('[data-uim]').count() === 9 && await p.locator('.pord li').count() === 7, 'workspace window: 9 UI modes + drag-to-reorder list'); if (SH) await p.screenshot({ path: `${SH}/adaptive-settings.png` });
  for (const dpr of [1.25, 1.5, 2]) { const c = await b.newContext({ viewport: { width: Math.round(1080 / dpr), height: Math.round(1920 / dpr) }, deviceScaleFactor: dpr }); const q = await c.newPage(); await q.goto(B + '/studio/app.html'); await q.waitForSelector('#app:not([hidden])'); await q.waitForTimeout(900);
    const r = await q.evaluate(() => ({ l: document.body.dataset.layout, st: document.querySelector('#status').getBoundingClientRect().bottom, H: innerHeight })); ok(r.l === 'portrait' && Math.abs(r.st - r.H) < 2, `Windows scaling ${dpr * 100}% on a 1080×1920 screen → portrait, fills the window`); await c.close(); }
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(`${okN} passed, ${badN} failed`); await b.close(); process.exit(badN ? 1 : 0); })();
