// B6O6 STUDIO — الواجهة (وضع الويب مع مسارح حقيقية داخل iframes): المشاهد، المصادر، التحرير المباشر، إضافات بطوط ستريم، المزامنة، الإعدادات، المكسر
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const B = process.env.STUDIO_URL || 'http://127.0.0.1:8790';
(async () => { let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 960 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept(d.type() === 'prompt' ? 'مشهد السوالف' : undefined));
  await p.goto(B + '/studio/app.html'); await p.waitForSelector('#app:not([hidden])', { timeout: 8000 });
  ok(await p.locator('#subChip').innerText().then(t => /باقي 9 يوم/.test(t)), 'subscription shown from the server (days left)');
  // أول تشغيل: معالج الإعداد الذكي (V32.1) — نتخطاه ونفتح المشاهد الجاهزة (لسا متاحة)
  await p.waitForSelector('.wzhello', { timeout: 4000 }); ok(await p.locator('.wzhello h2', { hasText: 'يا هلا والله' }).count() === 1, 'first run opens B6O6 Smart Setup'); await p.click('[data-wz="skip"]'); await p.waitForTimeout(300); await p.click('#readyScenes');
  await p.waitForSelector('[data-ready]', { timeout: 3000 }); ok(await p.locator('[data-ready]').count() === 10, 'first run offers 10 ready-made scenes');
  await p.click('[data-ready="subathon"]'); await p.waitForTimeout(1500);
  const st = await p.evaluate(() => B6Studio.state);
  const sc = st.scenes.find(s => s.name === 'السابثون'); ok(sc && sc.items.h.length === 3, 'ready subathon scene: background + timer plugin + rules plugin (' + (sc && sc.items.h.length) + ')');
  ok(st.plugins.widgets.some(w => w.type === 'subathon') && st.plugins.widgets.some(w => w.type === 'srules'), 'plugin widgets stored in the studio profile');
  ok(st.program === sc.id, 'new scene is on program');
  await p.waitForTimeout(800);
  ok(await p.evaluate(() => { const f = document.querySelector('iframe.stagefr'); const d = f.contentDocument; return d.querySelectorAll('.scene').length >= 2 && d.querySelectorAll('.item iframe').length >= 2; }), 'the real stage renders the scene with live plugin frames');
  ok(await p.evaluate(() => [...document.querySelector('iframe.stagefr').contentDocument.querySelectorAll('.item iframe')].every(f => /\/overlay\/roomtok123\?layout=studio&only=w_/.test(f.src))), 'plugins load the creator\'s overlay automatically (no copied links)');
  // مصدر نص + تحرير مباشر بالسحب
  await p.evaluate(() => B6Studio.addSource('text', 'عنوان', { text: 'اختبار', size: 80, color: '#fff' }, [800, 200])); await p.waitForTimeout(300);
  const sel = await p.evaluate(() => B6Studio.sel); const it0 = await p.evaluate(id => B6Studio.state.scenes.find(s => s.id === B6Studio.state.program).items.h.find(i => i.id === id), sel);
  const box = await p.locator('.sel').boundingBox(); await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); await p.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 60, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(300);
  const it1 = await p.evaluate(id => B6Studio.state.scenes.find(s => s.id === B6Studio.state.program).items.h.find(i => i.id === id), sel);
  ok(it1.x > it0.x + 100 && it1.y > it0.y + 40, `drag in preview moves the source (${it0.x},${it0.y} → ${it1.x},${it1.y})`);
  ok(await p.evaluate(id => { const e = document.querySelector('iframe.stagefr').contentDocument.querySelector(`.item[data-id="${id}"]`); return Math.abs(parseFloat(e.style.left) - B6Studio.state.scenes.find(s => s.id === B6Studio.state.program).items.h.find(i => i.id === id).x) < 1 }, sel), 'the stage follows the edit live');
  const hb = await p.locator('.hdl').nth(4).boundingBox(); await p.mouse.move(hb.x + 5, hb.y + 5); await p.mouse.down(); await p.mouse.move(hb.x + 85, hb.y + 25, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(200);
  const it2 = await p.evaluate(id => B6Studio.state.scenes.find(s => s.id === B6Studio.state.program).items.h.find(i => i.id === id), sel);
  ok(it2.w > it1.w + 60 && Math.abs(it2.w / it2.h - it1.w / it1.h) < .05, `corner resize keeps aspect (${it1.w}×${it1.h} → ${it2.w}×${it2.h})`);
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('Shift+ArrowDown'); await p.waitForTimeout(100);
  const it3 = await p.evaluate(id => B6Studio.state.scenes.find(s => s.id === B6Studio.state.program).items.h.find(i => i.id === id), sel); ok(it3.x === it2.x + 1 && it3.y === it2.y + 10, 'arrow keys nudge');
  // الطبقات/الإخفاء/القفل
  await p.click(`[data-lock="${sel}"]`); await p.click(`[data-eye="${sel}"]`); await p.waitForTimeout(200);
  const it4 = await p.evaluate(id => B6Studio.state.scenes.find(s => s.id === B6Studio.state.program).items.h.find(i => i.id === id), sel); ok(it4.locked && it4.hidden, 'lock + hide from the sources list');
  ok(await p.evaluate(id => getComputedStyle(document.querySelector('iframe.stagefr').contentDocument.querySelector(`.item[data-id="${id}"]`)).display === 'none', sel), 'hidden item hidden on stage');
  // مكتبة الإضافات: من تخطيطاتك + إضافة جديدة بتصميم
  await p.click('#openLib'); await p.waitForTimeout(600);
  ok(await p.locator("[data-addmine]").count() === 6, 'library: the creator\'s existing dashboard widgets listed with live previews');
  await p.click('[data-lt="subathon"]'); await p.waitForTimeout(800);
  const nD = await p.locator('[data-addp="subathon"]').count(); ok(nD >= 50, 'subathon designs with real previews: ' + nD);
  ok(await p.evaluate(() => [...document.querySelectorAll('#dgrid iframe')].filter(f => f.src).length > 0), 'previews load lazily');
  await p.locator('[data-addp="subathon"]').nth(3).click(); await p.waitForTimeout(700);
  const st2 = await p.evaluate(() => B6Studio.state); const pl = Object.values(st2.sources).filter(s => s.type === 'plugin'); ok(pl.length === 3, 'design added to the scene with one click');
  const neww = st2.plugins.widgets[st2.plugins.widgets.length - 1]; ok(neww.design && neww.type === 'subathon', 'widget design stored: ' + neww.design);
  await p.click('#openLib'); await p.waitForTimeout(400); await p.click('[data-addmine="l_main|w_top"]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => Object.values(B6Studio.state.sources).some(s => s.type === 'plugin' && s.settings.lid === 'l_main' && s.settings.wid === 'w_top')), 'existing dashboard widget linked (edits in the platform show automatically)');
  // المشاهد + الانتقال + وضع الاستوديو
  await p.click('#addScene'); await p.waitForTimeout(300); ok(await p.locator('#scenes li').count() >= 3, 'add scene');
  await p.click('#btnStudio'); await p.waitForTimeout(800); ok(await p.locator('.cvwrap').count() === 2 && await p.locator('.tag.p').count() === 1, 'studio mode: preview + program side by side');
  const prog0 = await p.evaluate(() => B6Studio.state.program); await p.click('#scenes li >> nth=0'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => B6Studio.state.program) === prog0, 'in studio mode clicking a scene only changes preview');
  await p.click('#btnTransition'); await p.waitForTimeout(400); ok(await p.evaluate(() => B6Studio.state.program) !== prog0, 'transition sends preview to program');
  await p.click('#btnStudio'); await p.waitForTimeout(400);
  // اللوحتين
  await p.evaluate(() => B6Studio.openSettings('cv')); await p.waitForTimeout(200); await p.check('[data-c="v.on"]'); await p.waitForTimeout(800); await p.click('[data-close]');
  ok(await p.locator('.cvwrap').count() === 2 && await p.locator('[data-cvt]').count() === 2, 'dual canvas: horizontal + vertical previews side by side');
  await p.click('[data-cvt="v"]'); await p.evaluate(() => B6Studio.addSource('text', 'طولي فقط', { text: 'TikTok' }, [600, 200])); await p.waitForTimeout(300);
  const st3 = await p.evaluate(() => B6Studio.state); const cur = st3.scenes.find(s => s.id === st3.program); ok(cur.items.v.length === 1 && !cur.items.h.some(i => st3.sources[i.src].name === 'طولي فقط'), 'independent layout per canvas');
  // منصات البث
  await p.evaluate(() => B6Studio.openSettings('out')); await p.click('[data-oadd="youtube"]'); await p.click('[data-oadd="tiktok"]'); await p.waitForTimeout(300);
  const outs = await p.evaluate(() => B6Studio.state.outputs); ok(outs.length === 2 && outs[0].url.startsWith('rtmp://a.rtmp.youtube.com') && outs[1].canvas === 'v', 'add YouTube (horizontal) + TikTok (vertical) outputs');
  ok(await p.locator('text=صلاحية البث').count() > 0, 'TikTok shows the honest stream-key requirement');
  await p.click('[data-close]');
  // المكسر
  await p.evaluate(() => B6Studio.addSource('desktop', 'صوت الكمبيوتر', {})); await p.waitForTimeout(300);
  ok(await p.locator('.ch').count() >= 3, 'mixer channels (desktop audio + plugins with audio + master)');
  // الحفظ والمزامنة مع الحساب
  await p.waitForTimeout(1500); const rev = await p.evaluate(() => B6Studio.rev); ok(rev >= 3, 'saved to the account (rev ' + rev + ')');
  await p.reload(); await p.waitForSelector('#app:not([hidden])'); await p.waitForTimeout(800);
  const st4 = await p.evaluate(() => B6Studio.state); ok(st4.scenes.length === st3.scenes.length + 0 || st4.scenes.length >= 3, 'scenes restored after reload'); ok(st4.outputs.length === 2 && st4.canvases.v.on, 'outputs and dual canvas restored');
  ok(!JSON.stringify(st4).includes('"key"'), 'no stream key in the synced profile');
  // تعارض: جهاز ثاني عدّل
  const p2 = await b.newPage(); await p2.goto(B + '/studio/app.html'); await p2.waitForSelector('#app:not([hidden])'); await p2.evaluate(() => { const s = B6Studio.state; s.scenes.push({ id: 'sc_other', name: 'من الجهاز الثاني', items: { h: [], v: [] }, u: Date.now() }); B6Studio.state = s; }); await p2.evaluate(() => B6Studio.save()); await p2.waitForTimeout(800);
  await p.evaluate(() => B6Studio.addSource('text', 'من الأول', { text: 'x' }, [300, 100])); await p.waitForTimeout(2500);
  const st5 = await p.evaluate(() => B6Studio.state); ok(st5.scenes.some(s => s.id === 'sc_other') && Object.values(st5.sources).some(s => s.name === 'من الأول'), 'conflict merge keeps both devices\' edits');
  await p.screenshot({ path: '/tmp/studio/01_ui.png' });
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(okN + ' passed, ' + badN + ' failed'); process.exit(badN ? 1 : 0) })();
