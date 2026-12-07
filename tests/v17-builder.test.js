// V17 Advanced Custom Ranking Studio — العدد مستقل عن الشكل، المعاينة = التراكب، الحفظ وإعادة الفتح
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url = 'file:///home/claude/najd/demo/index.html?v271=0';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m); process.exitCode = 1 } };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1500, height: 950 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url); await p.waitForTimeout(500);
  await p.evaluate(() => go('ranks')); await p.waitForTimeout(500);
  await p.evaluate(() => rkbOpen('likes')); await p.waitForTimeout(400);
  const cl = a => { const s = [...a].sort((x, y) => x - y); let c = 1; for (let i = 1; i < s.length; i++) if (s[i] - s[i - 1] > (s.length > 12 ? 6 : 40)) c++; return c };
  const cnt = () => p.evaluate(() => document.querySelectorAll('[data-rkbpv] .r6-it').length);
  ok(await p.evaluate(() => document.querySelectorAll('[data-rkbgo]').length === 9), '1. 9 builder steps');
  await p.fill('[data-rkbname]', 'توب 10 الذهبي'); await p.click('[data-rkbn="next"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelectorAll('.rkb-c').length === 6 && !!document.querySelector('[data-rkbnum]')), '2. counts 1/3/5/10/15/20 + custom');
  // التصحيح: قائمة توب 10 = عشرة مراكز عمودية (وليس 3 دوائر)
  await p.click('[data-rkbs="rkN"][data-v="10"]'); await p.waitForTimeout(300); await p.click('[data-rkbn="next"]'); await p.click('[data-rkbs="rkLay"][data-v="vlist"]'); await p.waitForTimeout(500);
  const v10 = await p.evaluate(() => { const its = [...document.querySelectorAll('[data-rkbpv] .r6-it')]; const r = its.map(e => e.getBoundingClientRect()); const names = new Set(its.map(e => e.querySelector('.r6-nm').textContent)); return { n: its.length, names: names.size, vertical: r.every((x, i) => !i || x.top > r[i - 1].top - 1) && Math.abs(r[0].left - r[9].left) < 40 } });
  ok(v10.n === 10 && v10.names === 10 && v10.vertical, 'FIX: «قائمة توب 10» shows 10 different ranks stacked vertically ' + JSON.stringify(v10));
  ok(await p.evaluate(() => document.querySelectorAll('.rkb-l').length === 12), '3. 12 independent layouts');
  const lay = async (l, n) => { await p.evaluate(([l, n]) => { S.rkb.vals.rkN = n; rkbSet('rkLay', l) }, [l, n]); await p.waitForTimeout(450); return p.evaluate(() => { const its = [...document.querySelectorAll('[data-rkbpv] .r6-it')]; const r = its.map(e => e.getBoundingClientRect()); return { n: its.length, xs: r.map(x => Math.round(x.left + x.width / 2)), ys: r.map(x => Math.round(x.top + x.height / 2)), circ: document.querySelector('[data-rkbpv] .r6').classList.contains('r6-circ') } }) };
  let r = await lay('hlist', 5); ok(r.n === 5 && cl(r.ys) === 1 && new Set(r.xs).size === 5, 'horizontal list top 5');
  r = await lay('hcirc', 10); ok(r.n === 10 && r.circ && cl(r.ys) === 1, 'circles top 10 (horizontal)');
  r = await lay('vcirc', 10); ok(r.n === 10 && r.circ && r.ys.every((y, i) => !i || y > r.ys[i - 1]), 'circles top 10 (vertical)');
  r = await lay('podium', 3); ok(r.n === 3 && r.ys[0] < r.ys[1] && r.ys[0] < r.ys[2] && r.xs[1] !== r.xs[2], 'podium top 3 (first highest, center)');
  r = await lay('zig', 5); ok(r.n === 5 && r.xs[0] !== r.xs[1] && r.xs[0] === r.xs[2], 'zigzag top 5 (right/left)');
  r = await lay('grid2', 20); ok(r.n === 20 && await p.evaluate(() => getComputedStyle(document.querySelector('[data-rkbpv] .r6-list')).gridTemplateRows.split(' ').length === 2), 'grid of 2 rows top 20');
  r = await lay('grid3', 15); ok(r.n === 15 && await p.evaluate(() => getComputedStyle(document.querySelector('[data-rkbpv] .r6-list')).gridTemplateRows.split(' ').length === 3), 'grid of 3 rows top 15');
  r = await lay('pyramid', 10); ok(r.n === 10 && cl(r.ys) === 4, 'pyramid top 10 (1-2-3-4)');
  r = await lay('circle', 8); ok(r.n === 8, 'circular top 8');
  r = await lay('semi', 7); ok(r.n === 7, 'semi-circle top 7');
  // تغيير العدد أثناء التخصيص بدون فقدان الألوان والإطارات
  await p.evaluate(() => { S.rkb.vals.ck = { all: { glass: { c: ['#7a3cff'] }, name: { c: ['#ffd56a'] } } }; S.rkb.vals.afR = { 1: 'goldWings' }; rkbSet('rkLay', 'vlist'); rkbSet('rkN', 15) }); await p.waitForTimeout(500);
  const keep = await p.evaluate(() => ({ n: document.querySelectorAll('[data-rkbpv] .r6-it').length, ck: !!document.querySelector('[data-rkbpv] .ck-on'), fr: !!document.querySelector('[data-rkbpv] .r6-it.first .af-goldWings'), nm: getComputedStyle(document.querySelector('[data-rkbpv] .r6-nm')).color }));
  ok(keep.n === 15 && keep.ck && keep.fr && keep.nm === 'rgb(255, 213, 106)', 'change count & shape keeps colors and frames ' + JSON.stringify(keep));
  await p.evaluate(() => { S.rkb.vals.rkBgA = 0.3; rkbPv() }); await p.waitForTimeout(400);
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('[data-rkbpv] .r6-it .ck-m')).opacity === '0.3'), 'background transparency works on the real material layer');
  await p.evaluate(() => { S.rkb.vals.rkBgA = 1 });
  // الرجوع للخطوات لا يفقد الإعدادات
  await p.click('[data-rkbgo="1"]'); await p.click('[data-rkbgo="7"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => S.rkb.vals.rkN === 15 && S.rkb.vals.rkLay === 'vlist' && S.rkb.vals.ck.all.glass), 'going back/forward keeps all settings');
  // التصميم الحر: سحب مركز
  await p.evaluate(() => { rkbSet('rkN', 5); rkbSet('rkLay', 'free'); S.rkb.mode = 'rank' }); await p.waitForTimeout(400);
  const it = await p.evaluate(() => { const r = document.querySelector('[data-rkbpv] .r6-it[data-r="2"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] });
  await p.mouse.move(it[0], it[1]); await p.mouse.down(); await p.mouse.move(it[0] - 120, it[1] + 30, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400);
  ok(await p.evaluate(() => { const q = S.rkb.vals.rkFree.pos[2]; return q[0] < 45 }), 'free design: drag a rank with the mouse (saved coordinates)');
  await p.evaluate(() => { S.rkb.mode = 'el'; S.rkb.scope = 'all'; rkbFreeHint() });
  const nmB = await p.evaluate(() => { const r = document.querySelector('[data-rkbpv] .r6-it[data-r="1"] .r6-nm').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] });
  await p.mouse.move(nmB[0], nmB[1]); await p.mouse.down(); await p.mouse.move(nmB[0], nmB[1] - 25, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(400);
  ok(await p.evaluate(() => { const t = S.rkb.vals.rkFree.el.all.nm; return t && t[1] < 0 }), 'free design: move the name element for all ranks');
  // الحفظ وإعادة الفتح
  await p.evaluate(() => { rkbSet('rkLay', 'vlist'); rkbSet('rkN', 10); S.rkb.step = 8; rkbRender() }); await p.click('[data-rkbn="next"]'); await p.waitForTimeout(600);
  const sv = await p.evaluate(() => { const w = rkW('likes'); return { n: w.rkN, lay: w.rkLay, ck: !!w.ck, legacy: w.rkLegacy, des: (rksDesigns()[0] || {}).v17 } });
  ok(sv.n === 10 && sv.lay === 'vlist' && sv.ck && sv.legacy === 0 && sv.des === 1, 'saved: count, layout, colors (not reverted to 3 circles) ' + JSON.stringify(sv));
  await p.reload(); await p.waitForTimeout(600); await p.evaluate(() => go('ranks')); await p.waitForTimeout(500);
  ok(await p.evaluate(() => { const w = rkW('likes'); return w.rkN === 10 && w.rkLay === 'vlist' }), 'after reopening the page the design is unchanged');
  // التراكب الفعلي = نفس الشكل + استقبال تكبيس وتغير الترتيب
  const link = await p.evaluate(() => kitURL(rkW('likes'))); const ov = await ctx.newPage(); await ov.goto(link); await ov.waitForTimeout(1000);
  await p.evaluate(() => { for (let i = 0; i < 10; i++) send({ t: 'sim', ev: { id: 'b' + i, type: 'like', user: { id: 'x' + i, name: 'مكبس ' + i }, count: (i + 1) * 100 } }) }); await ov.waitForTimeout(1300);
  const o = await ov.evaluate(() => ({ n: document.querySelectorAll('.r6-it').length, lay: !!document.querySelector('.r6.r6-lay-vlist'), ck: !!document.querySelector('.r6.ck-on'), top: document.querySelector('.r6-it[data-r="1"] .r6-nm').textContent }));
  ok(o.n === 10 && o.lay && o.ck && o.top === 'مكبس 9', 'overlay link shows the same design with 10 live ranks ' + JSON.stringify(o));
  await p.evaluate(() => send({ t: 'sim', ev: { id: 'b99', type: 'like', user: { id: 'x0', name: 'مكبس 0' }, count: 5000 } })); await ov.waitForTimeout(1200);
  ok(await ov.evaluate(() => document.querySelector('.r6-it[data-r="1"] .r6-nm').textContent === 'مكبس 0'), 'likes arrive and ranks change in the overlay');
  // المراكز الفارغة في البث
  await p.evaluate(() => { const w = rkW('likes'); w.rkEmpty = 'wait'; w.rkN = 15; kitReal(w) }); await ov.waitForTimeout(1200);
  ok(await ov.evaluate(() => document.querySelectorAll('.r6-it').length === 15 && [...document.querySelectorAll('.r6-emp .r6-nm')].some(x => x.textContent === 'بانتظار المنافس')), 'empty ranks: «بانتظار المنافس» fills to top 15');
  await p.evaluate(() => { const w = rkW('likes'); w.rkEmpty = 'hide'; kitReal(w) }); await ov.waitForTimeout(1200);
  ok(await ov.evaluate(() => document.querySelectorAll('.r6-it').length === 10), 'empty ranks hidden when chosen');
  // التصاميم القديمة لا تتغير
  ok(await p.evaluate(() => { const v = new View(newWidget('rank', { id: 'old', rkD: 'r6_sGlass', rkN: 5, x: 0, y: 0, w: 1, h: 1, visible: true }), { w: 400, h: 400 }, { data: SRC, rkDemo: true }); v.refresh(SRC(), true); return !v.el.classList.contains('r6-cu') && v.el.querySelectorAll('.r6-it').length === 5 }), 'old designs keep their original behavior');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(`${pass} passed, ${fail} failed`);
})();
