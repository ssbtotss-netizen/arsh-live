// B6O6 STUDIO V31 — المعاينة قبل البث، البيانات التجريبية المعزولة، دقة مربع التحديد، التحكم مثل OBS، وضع الاستوديو بمسودة، اختبار الإضافات، الأداء
// الخادم: REAL=1 PORT=8790 python3 tests/studio-mock-server.py (الإضافات بمحرك التجربة الحقيقي)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const B = process.env.STUDIO_URL || 'http://127.0.0.1:8790';
(async () => { let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 960 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto(B + '/studio/app.html'); await p.waitForSelector('#app:not([hidden])', { timeout: 10000 }); await p.waitForSelector('[data-ready]', { timeout: 5000 }).catch(() => {});
  const hideM = () => p.evaluate(() => { const m = document.querySelector('#modal'); if (m) m.hidden = true; }); await hideM();
  const S = () => p.evaluate(() => B6Studio.state); const cur = async () => { const s = await S(); return s.scenes.find(x => x.id === s.program); };
  const addLib = async (id, n) => { await hideM(); await p.click('#openLib'); await p.waitForTimeout(250); await p.locator(`[data-lt="${id}"]`).first().click(); await p.waitForTimeout(250); await p.locator(`[data-addp="${id}"]`).nth(n || 0).click(); await p.waitForTimeout(400); await hideM(); };
  await p.evaluate(() => B6Studio.addSource('bg', 'خلفية', { preset: 'aurora' }, null, { full: true, bottom: true }));
  await addLib('topLikes'); await addLib('topGifts'); await addLib('subathon', 1); await addLib('uchat');
  await p.waitForTimeout(4500);
  const fr = () => p.evaluateHandle(() => document.querySelector('iframe.stagefr[data-edit="1"]'));
  // نص قوائم المكبسين/الداعمين فقط (الشات الموحد يعرض أمثلة في تصميمه الفارغ أصلاً)
  const plugText = (role) => p.evaluate((role) => { const f = document.querySelector(`iframe.stagefr[data-role="${role}"]`), st = B6Studio.state; return [...f.contentDocument.querySelectorAll('.item')].filter(e => { for (const sc of st.scenes) for (const k of ['h', 'v']) { const it = (sc.items[k] || []).find(i => i.id === e.dataset.id); if (it) return /المكبسين|الداعمين|السابثون/.test(st.sources[it.src].name); } return false; }).map(e => { const x = e.querySelector('iframe'); try { return x.contentDocument.body.innerText; } catch (er) { return ''; } }).join(' | '); }, role);
  // ===== 4+5: المعاينة قبل البث + البيانات التجريبية =====
  const t0 = await plugText('program');
  ok(/نورة/.test(t0) && /فهد/.test(t0), 'before going live: tapper/supporter lists show demo names in the preview');
  ok(await p.locator('[data-demotag]:not([hidden])').count() === 1, 'clear badge: «بيانات تجريبية — للمعاينة فقط»');
  ok(/:/.test(t0), 'subathon timer shows a demo countdown in the preview');
  const st0 = await S(); ok(!JSON.stringify(st0).includes('pvdemo'), 'demo data never saved into the account profile');
  // ===== 2: مربع التحديد يطابق المحتوى المرئي =====
  const selErr = async (id, cv) => p.evaluate(([id, cv]) => { const sfr = document.querySelector(`iframe.stagefr[data-edit="1"][data-cv="${cv}"]`), Sr = sfr.getBoundingClientRect(), k = Sr.width / sfr.offsetWidth; const sel = document.querySelector(`.edit[data-cv="${cv}"] .sel`); if (!sel) return 999; const sr = sel.getBoundingClientRect();
    const f = sfr.contentDocument.querySelector(`.item[data-id="${id}"] iframe`), fr = f.getBoundingClientRect(), bw = +f.dataset.bw, bh = +f.dataset.bh, d = f.contentDocument; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const e of d.body.querySelectorAll('*')) { if (e.children.length && !/^(IMG|SVG|CANVAS)$/i.test(e.tagName)) continue; const q = e.getBoundingClientRect(); if (q.width < 1 || q.height < 1) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue; x0 = Math.min(x0, q.left); y0 = Math.min(y0, q.top); x1 = Math.max(x1, q.right); y1 = Math.max(y1, q.bottom); }
    const c = (x, y) => [fr.left + x * fr.width / bw, fr.top + y * fr.height / bh]; const [a, bb] = c(Math.max(0, x0), Math.max(0, y0)), [cc, dd] = c(Math.min(bw, x1), Math.min(bh, y1));
    return Math.max(Math.abs((sr.left - Sr.left) / k - a), Math.abs((sr.top - Sr.top) / k - bb), Math.abs((sr.right - Sr.left) / k - cc), Math.abs((sr.bottom - Sr.top) / k - dd)); }, [id, cv || 'h']);
  let sc = await cur(); const plug = sc.items.h.filter(i => st0.sources[i.src] && st0.sources[i.src].type === 'plugin'); const L1 = plug[0];
  await p.click(`#sources [data-it="${L1.id}"] .nm`); await p.waitForTimeout(1300);
  const e1 = await selErr(L1.id); ok(e1 <= 10, `selection frame hugs the tapper list (max edge error ${e1.toFixed(1)}px, was ~300px)`);
  // النقر على المساحة الشفافة أسفل القائمة لا يحدد القائمة
  const vr = await p.evaluate((id) => B6Studio.vis(id), L1.id); const it1 = sc.items.h.find(i => i.id === L1.id);
  ok(vr.h < it1.h - 50, `transparent area excluded: visible ${Math.round(vr.h)}px of a ${it1.h}px box`);
  // تغيير حجم النافذة → المربع يبقى مطابق
  await p.setViewportSize({ width: 1280, height: 800 }); await p.waitForTimeout(700); ok(await selErr(L1.id) <= 10, 'still exact after resizing the app window');
  await p.setViewportSize({ width: 1600, height: 960 }); await p.waitForTimeout(700);
  // ===== 3: سحب مع خطوط المحاذاة الذكية =====
  const box = await p.locator('.sel').boundingBox(); const k = await p.evaluate(() => { const s = document.querySelector('.cvs[data-role="program"]'); return s.getBoundingClientRect().width / B6Studio.state.canvases.h.w; });
  const vr0 = await p.evaluate((id) => B6Studio.vis(id), L1.id); const want = (960 - (vr0.x + vr0.w / 2)) * k;
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); await p.mouse.move(box.x + box.width / 2 + want * .5, box.y + box.height / 2, { steps: 4 }); await p.mouse.move(box.x + box.width / 2 + want + 3, box.y + box.height / 2, { steps: 4 });
  const guides = await p.locator('.edit .guide.v').count(); const midDrag = await p.evaluate((id) => { const f = document.querySelector('iframe.stagefr[data-edit="1"]').contentDocument.querySelector(`.item[data-id="${id}"]`); return parseFloat(f.style.left); }, L1.id);
  await p.mouse.up(); await p.waitForTimeout(300);
  const vr1 = await p.evaluate((id) => B6Studio.vis(id), L1.id); ok(guides >= 1 && Math.abs(vr1.x + vr1.w / 2 - 960) < 10, `smart guide at the canvas center + snapped (center ${Math.round(vr1.x + vr1.w / 2)})`);
  ok(Math.abs(midDrag - (await cur()).items.h.find(i => i.id === L1.id).x) < 2, 'the stage follows the mouse live during the drag (no lag behind the frame)');
  // ===== تراجع/إعادة =====
  const xAfter = (await cur()).items.h.find(i => i.id === L1.id).x; await p.keyboard.press('Control+z'); await p.waitForTimeout(200);
  const xU = (await cur()).items.h.find(i => i.id === L1.id).x; ok(xU === it1.x, `undo restores the position (${xAfter} → ${xU})`);
  await p.keyboard.press('Control+y'); await p.waitForTimeout(200); ok((await cur()).items.h.find(i => i.id === L1.id).x === xAfter, 'redo re-applies');
  // ===== تكبير من زاوية: الزاوية المقابلة ثابتة والحجم المرئي يتغير =====
  await p.click(`#sources [data-it="${L1.id}"] .nm`); await p.waitForTimeout(200); const vA = await p.evaluate((id) => B6Studio.vis(id), L1.id);
  const hb = await p.locator('.sel .hdl').nth(4).boundingBox(); await p.mouse.move(hb.x + 5, hb.y + 5); await p.mouse.down(); await p.mouse.move(hb.x + 65, hb.y + 45, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(500);
  const vB = await p.evaluate((id) => B6Studio.vis(id), L1.id), iA = (await cur()).items.h.find(i => i.id === L1.id); ok(vB.h > vA.h + 40 && Math.abs(vB.x - vA.x) < 3 && Math.abs(vB.y - vA.y) < 3 && Math.abs(iA.w / iA.h - it1.w / it1.h) < .02, `corner resize: visible ${Math.round(vA.w)}×${Math.round(vA.h)} → ${Math.round(vB.w)}×${Math.round(vB.h)}, opposite corner fixed, aspect kept`);
  ok(await selErr(L1.id) <= 10, 'frame still matches the content after resizing');
  // ===== قائمة زر يمين: توسيط، ملاءمة، تمديد، ترتيب، قفل =====
  await p.evaluate((id) => B6Studio.itemCmd('al:center', id), L1.id); const vC = await p.evaluate((id) => B6Studio.vis(id), L1.id); ok(Math.abs(vC.x + vC.w / 2 - 960) < 1 && Math.abs(vC.y + vC.h / 2 - 540) < 1, 'center on screen (by the visible content)');
  await p.evaluate((id) => B6Studio.itemCmd('al:left', id), L1.id); ok(Math.abs((await p.evaluate((id) => B6Studio.vis(id), L1.id)).x) < 1, 'align left');
  await p.evaluate((id) => B6Studio.itemCmd('fit', id), L1.id); const vF = await p.evaluate((id) => B6Studio.vis(id), L1.id); ok(Math.abs(vF.h - 1080) < 2 || Math.abs(vF.w - 1920) < 2, 'fit to screen');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(150);
  const sel1 = await p.locator('.edit').first().boundingBox(); await p.mouse.click(sel1.x + 30, sel1.y + 30, { button: 'right' }); ok(await p.locator('#ctx').count() === 1, 'right-click menu in the preview'); await p.keyboard.press('Escape');
  await p.evaluate((id) => B6Studio.itemCmd('back', id), L1.id); ok((await cur()).items.h[0].id === L1.id, 'send to back'); await p.evaluate((id) => B6Studio.itemCmd('front', id), L1.id); ok((await cur()).items.h.slice(-1)[0].id === L1.id, 'bring to front');
  await p.evaluate((id) => B6Studio.itemCmd('lock', id), L1.id); await p.click(`#sources [data-it="${L1.id}"] .nm`); const bL = await p.locator('.sel').boundingBox(); const xL = (await cur()).items.h.find(i => i.id === L1.id).x;
  await p.mouse.move(bL.x + bL.width / 2, bL.y + bL.height / 2); await p.mouse.down(); await p.mouse.move(bL.x + bL.width / 2 + 80, bL.y + bL.height / 2, { steps: 4 }); await p.mouse.up(); ok((await cur()).items.h.find(i => i.id === L1.id).x === xL, 'locked item does not move'); await p.evaluate((id) => B6Studio.itemCmd('lock', id), L1.id);
  // ===== تدوير: النقر داخل العنصر المدوّر يحدده =====
  await p.evaluate(() => B6Studio.addSource('text', 'نص مدور', { text: 'B6O6', size: 120 }, [600, 160])); await p.waitForTimeout(400); const tid = await p.evaluate(() => B6Studio.sel);
  await p.evaluate((id) => { const it = B6Studio.items().find(i => i.id === id); it.rot = 90; it.x = 100; it.y = 300; B6Studio.renderAll(); }, tid); await p.waitForTimeout(1200);
  await p.evaluate(() => { B6Studio.sel = null; }); const edB = await p.locator('.edit').first().boundingBox();
  const tv = await p.evaluate((id) => { const it = B6Studio.items().find(i => i.id === id); return { cx: it.x + it.w / 2, cy: it.y + it.h / 2 }; }, tid);
  await p.mouse.click(edB.x + tv.cx * k, edB.y + (tv.cy - 120) * k); await p.waitForTimeout(150); ok(await p.evaluate(() => B6Studio.sel) === tid, 'click on a rotated item (outside its unrotated box) selects it');
  // ===== وضع الاستوديو: المسودة لا تصل للبث قبل «تطبيق على البث» =====
  await p.click('#btnStudio'); await p.waitForTimeout(2500);
  ok(await p.locator('iframe.stagefr[data-role="preview"][data-edit="1"]').count() === 1 && await p.locator('iframe.stagefr[data-role="program"][data-edit="0"]').count() === 1, 'studio mode: editable Preview + Program');
  const tp = await plugText('program'), tv2 = await plugText('preview'); ok(!/نورة|فهد|سارة/.test(tp) && /نورة/.test(tv2), 'demo data only in Preview — Program (what viewers see) has none');
  const progX = () => p.evaluate((id) => parseFloat(document.querySelector('iframe.stagefr[data-role="program"]').contentDocument.querySelector(`.item[data-id="${id}"]`).style.left), L1.id);
  const px0 = await progX(); await p.click(`#sources [data-it="${L1.id}"] .nm`); await p.waitForTimeout(150); const bs = await p.locator('.sel').boundingBox();
  await p.mouse.move(bs.x + bs.width / 2, bs.y + bs.height / 2); await p.mouse.down(); await p.mouse.move(bs.x + bs.width / 2 - 120, bs.y + bs.height / 2 + 40, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(500);
  ok(Math.abs((await progX()) - px0) < 1, 'editing in Preview does not touch the live Program');
  ok(await p.locator('#btnTransition').innerText() === 'تطبيق على البث ⇢', 'button «تطبيق على البث»');
  await p.click('#btnTransition'); await p.waitForTimeout(700); ok(Math.abs((await progX()) - px0) > 60, 'apply → Program updated with the Preview arrangement');
  // ===== 7: اختبار الإضافات (معزول) =====
  const vals = (role) => p.evaluate((role) => { const f = document.querySelector(`iframe.stagefr[data-role="${role}"]`); return [...f.contentDocument.querySelectorAll('.item iframe')].map(x => { try { return x.contentDocument.body.innerText; } catch (e) { return ''; } }).join('|'); }, role);
  const pv0 = await vals('preview'), pg0 = await vals('program'); await p.click('#pvTest'); ok(await p.locator('[data-test]').count() === 11, 'tests panel: 11 plugin tests');
  await p.click('[data-test="likes"]'); await p.waitForTimeout(2400); await p.click('[data-test="chat"]'); await p.waitForTimeout(1500); await p.click('[data-test="sa_add"]'); await p.waitForTimeout(800);
  const pv1 = await vals('preview'), pg1 = await vals('program'); ok(pv1 !== pv0, 'tests change the Preview (tappers/chat/timer)'); ok(/تجربة رسالة من المعاينة/.test(pv1) && !/تجربة رسالة من المعاينة/.test(pg1), 'test chat message visible only in Preview');
  ok(!JSON.stringify(await S()).includes('pvdemo'), 'tests never stored in the account');
  await p.click('[data-close]'); await p.waitForTimeout(200);
  await p.click('#btnStudio'); await p.waitForTimeout(1500);
  // ===== إيقاف البيانات التجريبية =====
  await p.click('#pvDemo'); await p.waitForTimeout(3500); ok(!/نورة|فهد/.test(await plugText('program')) && await p.locator('[data-demotag]:not([hidden])').count() === 0, 'demo off → only real data (none yet), badge hidden');
  await p.click('#pvDemo'); await p.waitForTimeout(2500); ok(/نورة/.test(await plugText('program')), 'demo on again');
  // ===== 8: إيقاف المعاينة + الإعدادات =====
  await p.click('#pvPause'); await p.waitForTimeout(400); ok(await p.locator('.pvpause').count() >= 1 && await p.locator('iframe.stagefr').count() === 0, 'pause preview: stage unloaded (saves resources)');
  await p.click('[data-pvresume]'); await p.waitForTimeout(1500); ok(await p.locator('iframe.stagefr').count() >= 1, 'resume preview');
  await p.evaluate(() => B6Studio.openSettings('perf')); await p.waitForTimeout(200); ok(await p.locator('[data-pf="profile"] option').count() === 4 && await p.locator('[data-pf="fps"] option').count() === 3 && await p.locator('[data-pf="q"]').count() === 1 && await p.locator('[data-pf="paused"]').count() === 1, 'performance settings: auto/low/balanced/high, 30/60 FPS, quality, pause');
  await p.selectOption('[data-pf="profile"]', 'low'); await p.waitForTimeout(200); ok(await p.evaluate(() => JSON.parse(localStorage.getItem('b6s_perf')).profile === 'low' && B6Studio.perf.q === 'low'), 'profile saved on this device');
  await p.selectOption('[data-pf="profile"]', 'auto'); await hideM();
  ok(/المعاينة/.test(await p.locator('#status').innerText()) && /تأخير الإضافات/.test(await p.locator('#status').innerText()), 'status bar: real preview FPS + plugin processing delay');
  // ===== الطولي: التحديد دقيق أيضاً =====
  await p.evaluate(() => B6Studio.openSettings('cv')); await p.check('[data-c="v.on"]'); await p.waitForTimeout(300); await p.click('#copyLayout'); await p.waitForTimeout(400); await hideM();
  await p.click('[data-cvt="v"]'); await p.waitForTimeout(3500); const scv = await cur(); const lv = scv.items.v.find(i => st0.sources[i.src] && st0.sources[i.src].type === 'plugin' && /المكبسين/.test(st0.sources[i.src].name));
  await p.click(`#sources [data-it="${lv.id}"] .nm`); await p.waitForTimeout(400);
  const eV = await selErr(lv.id, 'v');
  ok(eV <= 12, `vertical (TikTok) canvas: frame matches the list (max vertical error ${eV.toFixed(1)}px)`);
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  console.log(`${okN} passed, ${badN} failed`); await b.close(); process.exit(badN ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
