// B6O6 STUDIO V32.1 — Smart Setup + مكتبة التوزيعات + حدود البث الذكية + شاهد بثك مثل المشاهد + رتّب بثي تلقائياً
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const B = process.env.STUDIO_URL || 'http://127.0.0.1:8790', SH = process.env.SHOTS || '';
(async () => { let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const p = await (await b.newContext({ viewport: { width: 1600, height: 960 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const shot = async (n) => { if (SH) await p.screenshot({ path: `${SH}/${n}.png` }); };
  await p.goto(B + '/studio/app.html'); await p.waitForSelector('#app:not([hidden])', { timeout: 10000 }); await p.waitForTimeout(1200);
  const nScenes0 = await p.evaluate(() => B6Studio.state.scenes.length);
  // المعالج: أول تشغيل يفتح تلقائياً
  if (!(await p.locator('.wzhello').count())) await p.evaluate(() => B6Studio.openSetup()); await p.waitForTimeout(300);
  ok(await p.locator('.wzhello h2', { hasText: 'يا هلا والله! خلنا نضبط بثك على مزاجك.' }).count() === 1, 'welcome screen with the exact greeting'); ok(await p.locator('[data-wz="skip"]').count() === 1, 'skip option for pros'); await shot('01-welcome');
  await p.click('[data-wz="next"]'); await p.waitForTimeout(200); ok(await p.locator('.wzcard[data-ori] svg').count() >= 3, 'orientation cards with real visual previews (vertical / horizontal / dual)'); await shot('02-orientation');
  await p.click('[data-ori="dual"]'); await p.waitForTimeout(200); ok(await p.locator('.wzcard[data-cat]').count() === 10, 'content types: 10 visual categories'); await shot('03-content');
  await p.click('[data-cat="gaming"]'); await p.waitForTimeout(200); const nl = await p.locator('.wzcard[data-lay]').count(); ok(nl >= 6, `gaming layouts shown with vertical + horizontal previews (${nl})`); await shot('04-layouts');
  await p.click('[data-lay="g_pro"]'); await p.waitForTimeout(200); ok(await p.locator('.wzcard[data-campos]').count() === 11 && await p.locator('.wzcard[data-cs]').count() === 4, 'camera placement library (10 positions + as-layout) and 4 shapes, each with a picture'); 
  await p.click('[data-campos="tr"]'); await p.click('[data-cs="circle"]'); await p.waitForTimeout(200); await shot('05-camera');
  await p.click('[data-wz="next"]'); await p.waitForTimeout(200); ok(await p.locator('.wzcard[data-plug]').count() === 11, 'plugin cards'); await p.click('[data-plug="timer"]'); await shot('06-plugins');
  await p.click('[data-wz="next"]'); await p.waitForTimeout(800); await shot('07-sources'); await p.click('[data-wz="next"]'); await p.waitForTimeout(1500); await shot('08-quality');
  const st = await p.evaluate(() => { const s = B6Studio.state, sc = s.scenes[s.scenes.length - 1]; return { n: s.scenes.length, prog: s.program === sc.id, name: sc.name, h: sc.items.h.map(i => s.sources[i.src].type + ':' + s.sources[i.src].name), v: sc.items.v.map(i => s.sources[i.src].type + ':' + s.sources[i.src].name), von: s.canvases.v.on, hon: s.canvases.h.on, cam: Object.values(s.sources).filter(x => x.type === 'camera').map(x => x.settings.fx && x.settings.fx.shape) }; });
  ok(st.n === nScenes0 + 1, `a NEW scene was added (existing scenes untouched): ${st.name}`); ok(st.von && st.hon && st.v.length >= 4 && st.h.length >= 4, `dual: independent vertical (${st.v.length}) and horizontal (${st.h.length}) layouts`);
  ok(st.v.some(x => /مؤقت السابثون/.test(x)), 'selected extra plugin (subathon timer) placed automatically'); ok(st.cam.includes('circle'), 'circle camera applied');
  await p.click('[data-wz="next"]'); await p.waitForTimeout(300); ok(await p.locator('.wzhello h2', { hasText: 'كفو يا عسل! بثك جاهز، باقي تضغط زر بدء البث.' }).count() === 1 && await p.locator('[data-wz="viewer"],[data-wz="edit"],[data-wz="savename"],[data-wz="go"]').count() === 4, 'finish screen + preview/edit/save/start buttons'); await shot('09-done');
  await p.click('[data-wz="edit"]'); await p.waitForTimeout(1500);
  // الحدود الذكية
  await p.evaluate(() => { B6Studio.cv = 'v'; }); await p.click('[data-cvtab="v"]').catch(() => {}); await p.waitForTimeout(500);
  await p.click('#pvSafe'); await p.waitForTimeout(400);
  const z = await p.evaluate(() => ({ red: document.querySelectorAll('.edit .safez.red').length, yel: document.querySelectorAll('.edit .safez.yellow').length, green: document.querySelectorAll('.edit .safez.green').length, blue: document.querySelectorAll('.edit .srcbound').length }));
  ok(z.red > 0 && z.yel > 0 && z.green > 0 && z.blue > 0, `safe zones: red ${z.red} · yellow ${z.yel} · green ${z.green} · source bounds ${z.blue}`); await shot('10-safe-zones');
  const inOut = await p.evaluate(() => [...document.querySelectorAll('iframe.stagefr')].map(f => { try { return f.contentDocument.querySelectorAll('.safez,.srcbound,.zwarn,.ghost').length; } catch (e) { return -1; } }));
  ok(inOut.every(n => n === 0), 'zones/warnings are NOT inside the output stage (editing layer only)');
  // تنبيه أثناء السحب لمنطقة الشات
  const camIt = await p.evaluate(() => { const L = B6Studio.items(); const it = L.find(i => B6Studio.state.sources[i.src].type === 'camera'); B6Studio.sel = it.id; return it.id; }); await p.waitForTimeout(200);
  const sel = await p.locator('.edit .sel').boundingBox(); const ed = await p.locator('.edit[data-cv="v"]').boundingBox();
  await p.mouse.move(sel.x + sel.width / 2, sel.y + sel.height / 2); await p.mouse.down(); await p.mouse.move(ed.x + ed.width * .3, ed.y + ed.height * .75, { steps: 8 }); await p.waitForTimeout(150);
  const warn = await p.locator('.edit .zwarn').innerText().catch(() => ''); await shot('11-drag-warning'); await p.mouse.up(); await p.waitForTimeout(300);
  ok(/انتبه يا عسل، هذا المكان ممكن يغطيه/.test(warn), `live warning while dragging into the TikTok chat area: «${warn}»`);
  // الإفلات في منطقة آمنة = إطار أخضر
  await p.evaluate((id) => { const it = B6Studio.items().find(i => i.id === id), c = B6Studio.state.canvases.v; it.x = Math.round(c.w * .3); it.y = Math.round(c.h * .2); it.w = Math.round(c.w * .3); it.h = it.w; B6Studio.sel = id; }, camIt); await p.waitForTimeout(300);
  ok(await p.locator('.edit .sel.zok').count() === 1, 'element inside the safe area gets a green frame');
  // المحاذاة التلقائية للمكان الآمن
  await p.evaluate(() => { B6Studio.SZ.snap = true; }); const sb = await p.locator('.edit .sel').boundingBox();
  await p.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2); await p.mouse.down(); await p.mouse.move(sb.x + sb.width / 2, ed.y + ed.height * .02 + sb.height / 2, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(300);
  const hz = await p.evaluate((id) => B6Studio.zoneHit(id), camIt); ok(hz.red < .02, `auto-align on drop moved it out of the covered top bar (red overlap ${(hz.red * 100).toFixed(0)}%)`);
  await p.evaluate(() => { B6Studio.SZ.snap = false; });
  // رتّب بثي تلقائياً
  await p.evaluate(() => { const L = B6Studio.items(); for (const it of L) { it.x = 10; it.y = 1600; } B6Studio.state = B6Studio.state; }); await p.waitForTimeout(400);
  const before = await p.evaluate(() => JSON.stringify(B6Studio.items().map(i => [i.x, i.y])));
  await p.click('#pvSmart'); await p.waitForTimeout(400); ok(await p.locator('#propBar').count() === 1 && await p.locator('.edit .ghost').count() > 0, 'smart layout shows the proposal on the preview first (dashed boxes)'); await shot('12-smart-layout');
  ok(await p.evaluate(() => JSON.stringify(B6Studio.items().map(i => [i.x, i.y]))) === before, 'nothing changes before approval');
  await p.click('#propOk'); await p.waitForTimeout(400); const after = await p.evaluate(() => JSON.stringify(B6Studio.items().map(i => [i.x, i.y])));
  ok(after !== before, 'approve applies the layout'); await p.evaluate(() => B6Studio.undo()); await p.waitForTimeout(300); ok(await p.evaluate(() => JSON.stringify(B6Studio.items().map(i => [i.x, i.y]))) === before, 'undo restores the previous arrangement');
  await p.evaluate(() => B6Studio.redo()); await p.waitForTimeout(300); await shot('13-after-smart');
  // شاهد بثك مثل المشاهد
  await p.click('#pvViewer'); await p.waitForTimeout(2500); ok(await p.locator('.phone iframe.viewerfr').count() === 1 && await p.locator('.tkui .tk-com p').count() === 5, 'viewer preview: phone frame + simulated platform UI over the real program output'); await shot('14-viewer');
  ok(await p.locator('.mbox', { hasText: 'محاكاة تقريبية' }).count() === 1, 'clearly labelled as an approximate simulation');
  await p.click('[data-vdev="2"]'); await p.waitForTimeout(800); await shot('15-viewer-16x9'); await p.uncheck('#vwUi'); await p.waitForTimeout(800); ok(await p.locator('.tkui').count() === 0, 'platform UI can be hidden'); await shot('16-viewer-noui');
  const vv = await p.evaluate(() => { const f = document.querySelector('iframe.viewerfr'); try { return f.contentDocument.querySelectorAll('.item').length; } catch (e) { return -1; } }); ok(vv > 2, `viewer shows the actual scene (${vv} sources rendered)`);
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(`${okN} passed, ${badN} failed`); await b.close(); process.exit(badN ? 1 : 0); })();
