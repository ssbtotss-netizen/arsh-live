// V14 Fantastic Unified Stream Studio: شاشة معاينة، مقاسات المنصات، 20 تخطيطاً، مناطق آمنة، محرر، رابط موحد، تجربة بث معزولة
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url = 'file:///home/claude/najd/demo/index.html?v271=0';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m); process.exitCode = 1 } };
const PNG1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1500, height: 950 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url); await p.waitForTimeout(500);
  await p.evaluate(() => go('studio')); await p.waitForTimeout(700);
  const u1 = await p.evaluate(() => ({ plats: document.querySelectorAll('[data-s14plat] option').length, mock: document.querySelectorAll('#stage .s14-mock .s14-mb').length, safe: document.querySelectorAll('#stage .s14-z').length, adds: document.querySelectorAll('[data-s14add]').length, lib: !!document.querySelector('.s14-lib'), side: !!document.querySelector('.s14-side #layers') && !!document.querySelector('.s14-side #props') }));
  ok(u1.plats === 11 && u1.mock === 2 && u1.safe >= 4 && u1.adds >= 18 && u1.lib && u1.side, '1. studio: 11 platform sizes, camera+game preview, TikTok safe zones, add library, layers/props side ' + JSON.stringify(u1));
  await p.click('[data-s14tab="tpl"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.querySelectorAll('[data-s14tpl] svg').length) === 20, '2. 20 templates with visual thumbnails');
  // الكاميرا فوق واللعبة تحت → مقاسات المواصفات بالضبط
  await p.evaluate(() => { addWidget('gifts'); save(); pushLayout() }); await p.click('[data-s14tab="tpl"]');
  await p.click('[data-s14tpl="v_camTop"]'); await p.waitForTimeout(300);
  const g1 = await p.evaluate(() => s14Guide(s14Plat(), CV(), s14Scene()).rows.map(r => `${r.name}:${r.w}x${r.h}@${r.x},${r.y}`).join(' | '));
  ok(g1.includes('الكاميرا:1080x720@0,0') && g1.includes('اللعبة:1080x1200@0,720') && g1.includes('الرابط الموحد:1080x1920@0,0'), '3. camera/game/link sizes computed: ' + g1);
  const gw = await p.evaluate(() => { const w = L().widgets.find(x => x.type === 'gifts'); return [w.x, w.y, w.w, w.h].join(',') });
  ok(gw === '0.6,0.02,0.38,0.22', '4. template places existing widgets (gifts slot) ' + gw);
  // المنصة: OBS أفقي
  await p.selectOption('[data-s14plat]', 'obs_h'); await p.waitForTimeout(400);
  const c2 = await p.evaluate(() => ({ cv: CV(), plat: s14Plat(), txt: s14Guide(s14Plat(), CV(), s14Scene()).text }));
  ok(c2.cv.w === 1920 && c2.cv.h === 1080 && c2.plat === 'obs_h' && /Base \(Canvas\) Resolution: 1920×1080/.test(c2.txt) && /Browser Source/.test(c2.txt), '5. OBS horizontal 1920×1080 + OBS instructions');
  await p.selectOption('[data-s14plat]', 'kick_h'); await p.waitForTimeout(300);
  ok(/1920×1080/.test(await p.evaluate(() => s14Guide(s14Plat(), CV(), s14Scene()).text)), '6. Kick note (max 1920×1080)');
  await p.selectOption('[data-s14plat]', 'tt_v'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => CV().w === 1080 && CV().h === 1920 && /Link/.test(s14Guide('tt_v', CV(), s14Scene()).text)), '7. TikTok LIVE Studio vertical + Link source instructions');
  // مقاس مخصص
  await p.selectOption('[data-s14plat]', 'custom'); await p.waitForTimeout(300); await p.fill('[data-s14cw]', '1440'); await p.fill('[data-s14ch]', '2560'); await p.click('[data-s14custom]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => CV().w === 1440 && CV().h === 2560), '8. custom size 1440×2560');
  await p.selectOption('[data-s14plat]', 'tt_v'); await p.waitForTimeout(300); await p.click('[data-s14tab="tpl"]'); await p.click('[data-s14tpl="v_camTop"]'); await p.waitForTimeout(300);
  // القص بدون تشويه
  const cr = await p.evaluate(() => s14Crop(1920, 1080, 1080, 720));
  ok(cr.left === 150 && cr.right === 150 && cr.top === 0 && cr.bottom === 0, '9. crop camera 1920×1080 → 1080×720 without distortion: ' + JSON.stringify(cr));
  // المنطقة الآمنة
  const wid = await p.evaluate(() => L().widgets.find(x => x.type === 'gifts').id);
  await p.evaluate(id => { const w = findW(id); w.x = .02; w.y = .66; w.w = .4; w.h = .2; save(); pushLayout(); renderPage() }, wid); await p.waitForTimeout(400);
  ok(await p.evaluate(id => !!document.querySelector(`#layers [data-selw="${id}"].s14-warn`) && s14Warnings(L().widgets, 'tt_v').some(x => x.id === id && x.zones.includes('منطقة التعليقات')), wid), '10. safe-zone warning when a list sits in the comments area');
  // خانات البكسل + تراجع/إعادة
  await p.evaluate(id => select(id), wid); await p.waitForTimeout(200);
  await p.fill('[data-s14px="x"]', '540'); await p.dispatchEvent('[data-s14px="x"]', 'change'); await p.waitForTimeout(300);
  const x1 = await p.evaluate(id => Math.round(findW(id).x * 1080), wid);
  await p.waitForTimeout(700); await p.keyboard.press('Control+z'); await p.waitForTimeout(400);
  const x2 = await p.evaluate(id => Math.round(findW(id).x * 1080), wid);
  await p.keyboard.press('Control+y'); await p.waitForTimeout(400);
  const x3 = await p.evaluate(id => Math.round(findW(id).x * 1080), wid);
  ok(x1 === 540 && x2 === 22 && x3 === 540, `11. manual px input + undo/redo (${x1} → ${x2} → ${x3})`);
  // نسخ ولصق + تحديد متعدد + تجميع + محاذاة
  await p.evaluate(id => select(id), wid); const n0 = await p.evaluate(() => L().widgets.length);
  await p.keyboard.press('Control+c'); await p.keyboard.press('Control+v'); await p.waitForTimeout(400);
  const n1 = await p.evaluate(() => L().widgets.length);
  ok(n1 === n0 + 1 && await p.evaluate(() => new Set(L().widgets.map(w => w.id)).size === L().widgets.length), '12. copy/paste creates an independent copy');
  const ids = await p.evaluate(() => L().widgets.filter(w => w.type === 'gifts').map(w => w.id));
  await p.evaluate(ids => { S.sel = ids[0]; S14.multi = new Set(ids); s14Group(); }, ids); await p.waitForTimeout(300);
  ok(await p.evaluate(ids => { const g = ids.map(id => findW(id).group); return g[0] && g[0] === g[1] }, ids), '13. multi-select + group');
  await p.evaluate(ids => { S14.multi = new Set(ids); s14Align('t') }, ids); await p.waitForTimeout(200);
  ok(await p.evaluate(ids => findW(ids[0]).y === findW(ids[1]).y, ids), '14. align selected to top');
  await p.evaluate(ids => { S14.multi = new Set(ids); s14Ungroup() }, ids);
  ok(await p.evaluate(ids => !findW(ids[0]).group, ids), '15. ungroup');
  // الرابط: لا صور تجريبية، شفاف، ومطابقة المواقع
  const ov = await ctx.newPage(); await ov.setViewportSize({ width: 540, height: 960 });
  await ov.goto(await p.evaluate(() => overlayURL(L()))); await ov.waitForTimeout(1500);
  const o1 = await ov.evaluate(id => { const e = document.querySelector(`[data-id="${id}"]`), r = e && e.getBoundingClientRect(); return { mock: !!document.querySelector('.s14-mock,.s14-mb,.s14-safe,.s14-z'), img: [...document.querySelectorAll('*')].some(e => /LAP%202|KM%2FH|ffcf9a/.test((e.style ? e.style.backgroundImage : '') + (e.getAttribute && e.getAttribute('src') || ''))), bg: getComputedStyle(document.body).backgroundColor, r: r && [r.left, r.top, r.width, r.height].map(Math.round) } }, wid);
  const ed = await p.evaluate(id => { const w = findW(id); return [w.x * 540, w.y * 960, w.w * 540, w.h * 960].map(Math.round) }, wid);
  ok(!o1.mock && !o1.img, '16. link has no demo camera/game images or safe zones ' + JSON.stringify([o1.mock, o1.img]));
  ok(/rgba\(0, 0, 0, 0\)|transparent/.test(o1.bg), '17. link background is transparent: ' + o1.bg);
  ok(o1.r && o1.r.every((v, i) => Math.abs(v - ed[i]) <= 2), `18. positions match editor ↔ link (${o1.r} vs ${ed})`);
  // تحديث مباشر بدون إعادة تحميل
  await p.evaluate(id => select(id), wid); await p.fill('[data-s14px="y"]', '960'); await p.dispatchEvent('[data-s14px="y"]', 'change'); await ov.waitForTimeout(900);
  const top2 = await ov.evaluate(id => Math.round(document.querySelector(`[data-id="${id}"]`).getBoundingClientRect().top), wid);
  ok(Math.abs(top2 - 480) <= 2, '19. link updates live without reload (top=' + top2 + ')');
  // تجربة البث معزولة
  const before = await p.evaluate(() => JSON.stringify(R.D.gifts));
  await p.click('[data-s14sb]'); await p.waitForTimeout(500);
  await p.click('[data-s14demo="gift"]'); await p.click('[data-s14demo="sub"]'); await p.click('[data-s14demo="follow"]'); await p.waitForTimeout(500);
  const sb = await p.evaluate(() => ({ demo: Object.keys(S14.sb.D.gifts).filter(k => k.startsWith('s14demo_')).length, real: JSON.stringify(R.D.gifts), names: [...document.querySelectorAll('#stage .wd')].map(e => e.textContent).join(' ') }));
  ok(sb.demo >= 5 && sb.real === before, '20. demo stream uses separate data (real data untouched)');
  ok(/سارة|فهد|نورة/.test(sb.names), '21. demo supporters visible in studio preview');
  const ovNames = await ov.evaluate(() => [...document.querySelectorAll('.wd')].map(e => e.textContent).join(' '));
  ok(!/سارة|فهد|نورة|خالد|ريم|تركي|لمى|سلطان|جود/.test(ovNames) && await p.evaluate(() => !Object.keys(R.D.gifts).some(k => k.startsWith('s14demo_'))), '22. demo events never reach the link');
  await p.click('[data-s14sb]'); await p.waitForTimeout(300);
  // صور المستخدم: محلية، واختيارياً داخل الرابط
  await p.evaluate(src => { localStorage.setItem('b6o6.s14img.cam', src); S14.tab = 'scene'; renderPage() }, PNG1); await p.waitForTimeout(400);
  ok(await p.evaluate(src => document.querySelector('#stage .s14-cam').style.backgroundImage.includes(src.slice(0, 30)), PNG1), '23. own camera image in preview');
  await p.check('[data-s14inlink]'); await p.waitForTimeout(400);
  const bgw = await p.evaluate(() => L().widgets.filter(w => w.s14bg).map(w => [w.s14bg, w.locked, w.z < Math.min(...L().widgets.filter(x => !x.s14bg).map(x => x.z))]));
  ok(bgw.length === 1 && bgw[0][0] === 'cam' && bgw[0][1] && bgw[0][2], '24. optional: show own image inside link as locked bottom layer');
  await ov.waitForTimeout(900); ok(await ov.evaluate(() => !!document.querySelector('.rc-m')), '25. link shows own image only when enabled');
  await p.uncheck('[data-s14inlink]'); await p.waitForTimeout(300); ok(await p.evaluate(() => !L().widgets.some(w => w.s14bg)), '26. disabling removes it');
  // عكس الترتيب + ترتيب الكاميرا بالسحب
  const sw = await p.evaluate(() => { const a = JSON.stringify(s14Scene().cam); s14Swap(s14Scene()); return a !== JSON.stringify(s14Scene().cam) && s14Scene().cam.y > 0 });
  ok(sw, '27. swap camera/game');
  await p.click('[data-s14t="mock"]'); await p.waitForTimeout(200);
  const box = await p.evaluate(() => { const r = document.querySelector('#stage .s14-game').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] });
  const y0 = await p.evaluate(() => s14Scene().game.y);
  await p.mouse.move(box[0], box[1]); await p.mouse.down(); await p.mouse.move(box[0], box[1] + 60, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(200);
  ok(await p.evaluate(y0 => s14Scene().game.y !== y0, y0), '28. drag camera/game regions in edit mode');
  // الحفظ: مشهد المعاينة محفوظ في التخطيط
  await p.reload(); await p.waitForTimeout(600);
  ok(await p.evaluate(() => { const l = S.layouts.find(x => x.id === S.active); return !!(l.scene && l.scene.cam && l.scene.plat === 'tt_v') }), '29. scene saved with the layout');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(`${pass} passed, ${fail} failed`);
})();
