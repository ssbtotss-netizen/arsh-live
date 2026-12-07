// V13 Luxury Typography: 10 نماذج أرقام فاخرة مشتركة بين السابثون ومدة البث والمؤقتات
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url = 'file:///home/claude/najd/demo/index.html?v271=0';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m); process.exitCode = 1 } };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url); await p.waitForTimeout(600);
  const lib = await p.evaluate(() => ({ n: ST_DESIGNS.filter(d => d.tt).length, hg: ST_DESIGNS.filter(d => d.kind === 'hourglass').length, all: ST_DESIGNS.length }));
  ok(lib.n === 10 && lib.hg === 2 && lib.all === 60, '1. 10 V13 prototypes (2 hourglasses) inside shared library: ' + JSON.stringify(lib));
  await p.evaluate(() => { S.stG = 'g0'; go('stlib') }); await p.waitForTimeout(1500);
  const pv = await p.evaluate(() => [...document.querySelectorAll('[data-stpv]')].filter(x => x.querySelector('.tt-num .tt-c')).length);
  ok(pv === 10, '2. gallery shows 10 V13 live previews (' + pv + ')');
  // سابثون
  await p.evaluate(() => { stUse('tt_hgGold', true); save(); pushLayout() }); await p.waitForTimeout(300);
  const sid = await p.evaluate(() => stTgt().id);
  const o1 = await ctx.newPage(); await o1.goto(await p.evaluate(id => overlayURL(L(), id), sid)); await o1.waitForTimeout(1500);
  const s1 = await o1.evaluate(() => ({ hg: !!document.querySelector('.ttw.tt_hgGold .tt-hg'), d: document.querySelectorAll('.tt-num .tt-c').length, txt: document.querySelector('.tt-num').textContent }));
  ok(s1.hg && s1.d >= 4 && /\d/.test(s1.txt), '3. subathon overlay renders hourglass + digits ' + s1.txt);
  const w1 = await o1.evaluate(() => [...document.querySelectorAll('.tt-num .tt-c')].map(c => Math.round(c.getBoundingClientRect().width)));
  await o1.waitForTimeout(2200);
  const w2 = await o1.evaluate(() => [...document.querySelectorAll('.tt-num .tt-c')].map(c => Math.round(c.getBoundingClientRect().width)));
  ok(JSON.stringify(w1) === JSON.stringify(w2) && new Set(w1).size === 1, '4. fixed-width digit cells (no jitter) ' + w1.join(','));
  await o1.evaluate(() => { const v = window.__views ? Object.values(window.__views)[0] : null; const el = document.querySelector('.ttw'); (v || {}).ttDelta ? v.ttDelta({ deltaMs: 300000 }) : 0 });
  // مدة البث
  await p.evaluate(() => { addWidget('duration', { design: 'tt_silver' }); save(); pushLayout(); send({ t: 'session-op', op: 'durStartAt', at: Date.now() - 3723e3 }) }); await p.waitForTimeout(500);
  const did = await p.evaluate(() => L().widgets.filter(w => w.type === 'duration').pop().id);
  const o2 = await ctx.newPage(); await o2.goto(await p.evaluate(id => overlayURL(L(), id), did)); await o2.waitForTimeout(1500);
  await o2.waitForTimeout(600); const d2 = await o2.evaluate(() => ({ ok: !!document.querySelector('.ttw.tt_silver'), n: [...document.querySelectorAll('.tt-num .tt-c b:not(.tt-roll-out)')].map(x=>x.textContent).join('') }));
  ok(d2.ok && /\d/.test(d2.n), '5. live duration uses V13 design ' + d2.n);
  // مؤقت
  await p.evaluate(() => { addWidget('timer', {}); const w = L().widgets.filter(x => x.type === 'timer').pop(); w.design = 'tt_crystal'; save(); pushLayout() }); await p.waitForTimeout(400);
  const tid = await p.evaluate(() => L().widgets.filter(w => w.type === 'timer').pop());
  ok(tid.design === 'tt_crystal', '6. timer keeps V13 design after migrate');
  const o3 = await ctx.newPage(); await o3.goto(await p.evaluate(id => overlayURL(L(), id), tid.id)); await o3.waitForTimeout(1500);
  ok(await o3.evaluate(() => !!document.querySelector('.ttw.tt_crystal .tt-num')), '7. countdown timer renders V13 crystal');
  // استوديو التخصيص + أرقام عربية
  await p.evaluate(id => { const w = findW(id); w.ttArabic = true; w.ttSep = '·'; save(); pushLayout() }, sid); await o1.waitForTimeout(1500);
  const ar = await o1.evaluate(() => document.querySelector('.tt-num').textContent);
  ok(/[٠-٩]/.test(ar) && ar.includes('·'), '8. Arabic digits + custom separator ' + ar);
  const studio = await p.evaluate(() => { go('subathon'); return document.body.innerHTML.includes('استوديو الأرقام') || stPropsHTML(stTgt(), (f) => `<i>${f}</i>`, (f) => `<i>${f}</i>`).includes('استوديو الأرقام') });
  ok(studio, '9. customization studio available');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(`${pass} passed, ${fail} failed`);
})();
