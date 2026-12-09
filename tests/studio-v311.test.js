// B6O6 STUDIO V31.1 — ترتيب المصادر بالسحب والإفلات + أعلى/أسفل مباشرة + إعادة تسمية + نسخ لمشهد + التراجع + فحص صحة البرنامج
// الخادم: REAL=1 PORT=8790 python3 tests/studio-mock-server.py
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const B = process.env.STUDIO_URL || 'http://127.0.0.1:8790';
(async () => { let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1600, height: 960 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); let promptVal = null; p.on('dialog', d => d.accept(promptVal || undefined));
  await p.goto(B + '/studio/app.html'); await p.waitForSelector('#app:not([hidden])', { timeout: 10000 }); await p.waitForTimeout(1000);
  await p.evaluate(() => { const m = document.querySelector('#modal'); if (m) m.hidden = true; });
  for (const [t, n] of [['bg', 'خلفية'], ['text', 'نص 1'], ['text', 'نص 2'], ['text', 'نص 3']]) await p.evaluate(([t, n]) => B6Studio.addSource(t, n, t === 'text' ? { text: n, size: 60 } : { preset: 'gold' }, t === 'text' ? [400, 100] : null), [t, n]);
  await p.waitForTimeout(600);
  const order = () => p.evaluate(() => [...document.querySelectorAll('#sources li[data-it] .nm')].map(e => e.textContent));
  const layer = () => p.evaluate(() => B6Studio.items().map(i => B6Studio.state.sources[i.src].name));
  ok(JSON.stringify(await order()) === JSON.stringify(['نص 3', 'نص 2', 'نص 1', 'خلفية']), 'list order = front-to-back (top of list is in front)');
  ok(await p.locator('#sources li[data-it] .dg').count() === 4, 'every source has its own drag handle ⠿ (separate from 👁/🔒)');
  // سحب «خلفية» (آخر القائمة) إلى أعلى القائمة
  const drag = async (fromName, toIdx) => { const h = p.locator('#sources li[data-it]', { hasText: fromName }).locator('.dg'); const hb = await h.boundingBox(); const tgt = await p.locator('#sources li[data-it]').nth(toIdx).boundingBox();
    await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await p.mouse.down(); await p.mouse.move(hb.x + 2, tgt.y + 6, { steps: 6 });
    const line = await p.locator('.dropline').count(); await p.mouse.up(); await p.waitForTimeout(300); return line; };
  const ln = await drag('خلفية', 0); ok(ln === 1, 'visible drop line while dragging');
  ok(JSON.stringify(await order()) === JSON.stringify(['خلفية', 'نص 3', 'نص 2', 'نص 1']), 'dragged «خلفية» straight to the top in one move');
  ok((await layer()).at(-1) === 'خلفية', 'layer order updated: dragged to top = in front of everything in the scene');
  await p.waitForTimeout(900); const z = await p.evaluate(() => { const f = document.querySelector('iframe.stagefr[data-edit="1"]'); const st = B6Studio.state; const bgIt = B6Studio.items().find(i => st.sources[i.src].name === 'خلفية'); const e = f && f.contentDocument.querySelector(`.item[data-id="${bgIt.id}"]`); return e ? +e.style.zIndex : -1; });
  ok(z === 4, `preview updates immediately (z-index ${z})`);
  await drag('نص 3', 3); console.log('  order after drag down:', JSON.stringify(await order())); ok(JSON.stringify(await order()) === JSON.stringify(['خلفية', 'نص 2', 'نص 3', 'نص 1']), 'drag down: «نص 3» moved near the bottom (behind the ones above it)');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300); ok(JSON.stringify(await order()) === JSON.stringify(['خلفية', 'نص 3', 'نص 2', 'نص 1']), 'Ctrl+Z restores the previous order');
  // أعلى/أسفل مباشرة (والأسهم باقية)
  await p.locator('#sources li[data-it]', { hasText: 'نص 1' }).locator('.nm').click(); await p.click('[data-z="top"]'); await p.waitForTimeout(200);
  ok((await order())[0] === 'نص 1', '⤒ moves the selected source straight to the top'); await p.click('[data-z="bottom"]'); await p.waitForTimeout(200); ok((await order()).at(-1) === 'نص 1', '⤓ moves it straight to the bottom');
  ok(await p.locator('[data-z="up"]').count() === 1 && await p.locator('[data-z="down"]').count() === 1, 'the original ▲ ▼ arrows are kept');
  // إعادة تسمية ونسخ لمشهد ثاني
  const sel = await p.evaluate(() => B6Studio.sel); promptVal = 'عنوان البث'; await p.evaluate((id) => B6Studio.itemCmd('rename', id), sel); await p.waitForTimeout(200);
  ok((await order()).includes('عنوان البث'), 'rename source'); promptVal = null;
  await p.evaluate(() => { const st = B6Studio.state; st.scenes.push({ id: 'sc2', name: 'استراحة', items: { h: [], v: [] } }); B6Studio.state = st; }); await p.waitForTimeout(300);
  await p.evaluate((id) => B6Studio.itemCmd('toscene:sc2', id), await p.evaluate(() => B6Studio.sel)); await p.waitForTimeout(200);
  ok(await p.evaluate(() => B6Studio.state.scenes.find(s => s.id === 'sc2').items.h.length === 1), 'copy a source to another scene (same position & size)');
  // فحص صحة البرنامج
  await p.evaluate(() => B6Studio.runHealth()); await p.waitForSelector('table.hc', { timeout: 15000 });
  const rows = await p.evaluate(() => [...document.querySelectorAll('table.hc tr')].map(r => r.innerText.replace(/\s+/g, ' ')));
  ok(rows.length >= 6, `health check shows ${rows.length} real rows`); ok(rows.some(r => /الإنترنت/.test(r) && /سليم/.test(r)), 'internet/server row measured live (real latency)');
  ok(rows.some(r => /غير قابل للفحص/.test(r)), 'things that cannot be checked from here say so (no fake «سليم»)');
  ok(rows.some(r => /الميكروفون/.test(r) && /مراجعة/.test(r)), 'missing microphone flagged');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(`${okN} passed, ${badN} failed`); await b.close(); process.exit(badN ? 1 : 0); })();
