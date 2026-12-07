// V16 Universal Color Customization: تصميم 31 «زجاج متراكب» + العائلات + الحفظ والاستعادة والتراجع + الرابط الفعلي
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url = 'file:///home/claude/najd/demo/index.html?v271=0';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m); process.exitCode = 1 } };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url); await p.waitForTimeout(500);
  ok(await p.evaluate(() => R6_DESIGNS[30].name === 'زجاج متراكب' && R6_DESIGNS[30].id === 'r6_sGlass'), '0. design #31 is «زجاج متراكب»');
  await p.evaluate(() => { go('ranks') }); await p.waitForTimeout(600);
  await p.evaluate(() => { const w = rkW('likes'); Object.assign(w, { rkD: 'r6_sGlass', rkSrc: 'likes', rkN: 5 }); kitReal(w); afSettingsOpen('likes') }); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !!document.querySelector('.afs-m [data-ckrank="likes"]')), '1. «تخصيص» window of #31 now has «🎨 تخصيص الألوان»');
  await p.click('.afs-m [data-ckrank="likes"]'); await p.waitForTimeout(500);
  const ui = await p.evaluate(() => ({ roles: document.querySelectorAll('.cku-r').length, tabs: document.querySelectorAll('[data-cktab]').length, pre: document.querySelectorAll('[data-ckp]').length, btns: [...document.querySelectorAll('[data-cka]')].map(x => x.dataset.cka).join(',') }));
  ok(ui.roles === 15 && ui.tabs === 6 && ui.pre === 9, '2. 15 color roles, all + 5 ranks, 9 presets ' + JSON.stringify(ui));
  ok(/save/.test(ui.btns) && /mine/.test(ui.btns) && /link/.test(ui.btns) && /undo/.test(ui.btns) && /reset/.test(ui.btns), '3. save / save as mine / copy link / undo / restore');
  await p.click('[data-ckp="royalGold"]'); await p.waitForTimeout(400);
  const pv = await p.evaluate(() => { const h = document.querySelector('[data-ckpv]'); const m = h.querySelector('.ck-m'); return { on: !!h.querySelector('.ck-on'), mf: m && getComputedStyle(m).filter, mbg: m && getComputedStyle(m).backgroundImage.slice(0, 30), nm: getComputedStyle(h.querySelector('.r6-nm')).color } });
  ok(pv.on && /url/.test(pv.mf) && /gradient/.test(pv.mbg), '4. live preview: glass material kept (gradient + blur) and recolored by gradient map ' + JSON.stringify(pv));
  ok(pv.nm === 'rgb(255, 241, 184)', '5. name color applied instantly in preview ' + pv.nm);
  // لكل مركز
  await p.click('[data-ckq="ranks"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => CKU.st.ck.r[1].glass.c[0] === '#e8b53c' && CKU.st.ck.r[3].glass.c[0] === '#cd7f45' && CKU.st.ck.r[5].glass.c[0] === '#8b5cf6'), '6. per-rank colors gold/silver/bronze/blue/purple');
  await p.click('[data-cktab="2"]'); await p.waitForTimeout(100);
  await p.click('[data-ckm="name"][data-n="2"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => CKU.st.ck.r[2].name.c.length === 2), '7. 2-color gradient on rank 2 name');
  await p.click('[data-cka="undo"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => !CKU.st.ck.r[2].name), '8. undo last change');
  // حفظ → يصل للرابط الفعلي
  await p.click('[data-cka="save"]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => { const w = rkW('likes'); return !!(w.ck && w.ck.all.glass && w.ck.r[1].glass) }), '9. saved to the real widget');
  const link = await p.evaluate(() => kitURL(rkW('likes')));
  const ov = await ctx.newPage(); await ov.goto(link); await ov.waitForTimeout(1200); await p.evaluate(() => { for (let i = 0; i < 4; i++) send({ t: 'sim', ev: { id: 'ck' + i, type: 'like', user: { id: 'u' + i, name: 'مكبس' + i }, count: 100 * (i + 1) } }) }); await ov.waitForTimeout(1200);
  const o1 = await ov.evaluate(() => ({ on: !!document.querySelector('.r6.ck-on'), m: document.querySelectorAll('.r6 .ck-m').length, it: document.querySelectorAll('.r6 .r6-it').length, mat: document.querySelector('.r6').classList.contains('ck-mat'), split: (document.getElementById('b6o6-ck-split')||{}).textContent?.length||0, f: document.querySelectorAll('filter[id^="ckf-"]').length }));
  ok(o1.on && o1.f > 0 && o1.m >= 4 && o1.m === o1.it, '10. overlay link renders the custom colors ' + JSON.stringify(o1));
  // استعادة الأصل
  await p.click('[data-cka="reset"]'); await p.click('[data-cka="save"]'); await p.waitForTimeout(800);
  ok(await p.evaluate(() => !rkW('likes').ck), '11. restore original design (ck removed, nothing else touched)');
  await ov.waitForTimeout(1000); ok(await ov.evaluate(() => !document.querySelector('.r6.ck-on')), '12. overlay back to original live, same link');
  // عائلات أخرى: V7/V8 + قوائم الاستوديو
  const fam = await p.evaluate(() => { const out = {}; const t = (w) => { const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:400px'; document.body.appendChild(box); const v = new View(w, { w: 400, h: 400 }, { data: SRC, rkDemo: true }); box.appendChild(v.el); v.refresh && v.refresh(SRC(), true); return v };
    const c = { all: { glass: { c: ['#7a3cff'] }, name: { c: ['#ff4f9a'] } } };
    const a = t(newWidget('rank', { id: 'f1', rkD: 'l7_royalGold', rkN: 5, x: 0, y: 0, w: 1, h: 1, visible: true, ck: c })); out.l7 = ckFamily(a.el);
    const b2 = t(newWidget('likes', { id: 'f2', x: 0, y: 0, w: 1, h: 1, visible: true, ck: c })); out.board = ckFamily(b2.el);
    const old = t(newWidget('rank', { id: 'f3', rkD: 'r6_sGlass', rkN: 5, x: 0, y: 0, w: 1, h: 1, visible: true })); out.untouched = !old.el.classList.contains('ck-on');
    return out });
  ok(fam.l7 === 'l7' && fam.board === 'board', '13. same system works for V7/V8 rankings and studio lists ' + JSON.stringify(fam));
  ok(fam.untouched, '14. designs without customization unchanged (old links safe)');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(`${pass} passed, ${fail} failed`);
})();
