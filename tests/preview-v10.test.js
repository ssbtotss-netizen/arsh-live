// V10 — Visual Preview Engine Fix: لا بطاقات فارغة في أي مكتبة تصاميم (كمبيوتر + جوال)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url = 'file:///home/claude/najd/demo/index.html?v271=0';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m); process.exitCode = 1 } };
async function sweep(p, sel) { // يمرّ على كل البطاقات كما يفعل المستخدم ثم يعدّ الفارغة
  const n = await p.evaluate(s => document.querySelectorAll(s).length, sel);
  for (let i = 0; i < n; i += 3) { await p.evaluate(([s, i]) => { const e = document.querySelectorAll(s)[i]; if (e) e.scrollIntoView({ block: 'center' }) }, [sel, i]); await p.waitForTimeout(140) }
  await p.waitForTimeout(1700);
  return p.evaluate(s => { const all = [...document.querySelectorAll(s)]; const st = h => h.__v && h.__v.el && h.__v.el.isConnected && (h.__v.el.innerHTML.length > 40 || h.__v.kit) ? 'ok' : h.classList.contains('dpv-err') ? 'err' : h.querySelector('.dpv-sk') ? 'sk' : 'empty';
    const r = { n: all.length, ok: 0, err: 0, sk: 0, empty: 0, bad: [] }; for (const h of all) { const k = st(h); r[k]++; if (k === 'empty' || k === 'err') r.bad.push(h.dataset.r6pv || h.dataset.galpv || h.dataset.stpv || h.dataset.goalpv || h.dataset.r6pvold || '?') } r.bad = r.bad.slice(0, 6); return r }, sel);
}
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const [label, vp] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: label === 'mobile' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url);
    // 1. تصاميم أعلى الإعجابات — كل التصاميم (V7/V8 + V5 + الخاصة)
    await p.evaluate(() => go('ranks')); await p.waitForTimeout(700);
    await p.evaluate(() => { const w = rkStore(true); w.rkDesigns = w.rkDesigns || []; w.rkDesigns.unshift({ id: 'my_t1', name: 'تصميمي الخاص', ...RK_DEFAULT, rkFrame: 'galaxy', rkCrown: 'wings' }); save() });
    await p.evaluate(() => r6GalleryOpen('likes')); await p.waitForTimeout(600); await p.click('[data-r6tag=""]'); await p.waitForTimeout(400);
    const g = await sweep(p, '[data-r6pv],[data-r6pvold]');
    ok(g.n >= 77 && g.empty === 0 && g.err === 0 && g.ok === g.n, `${label} 1. ranking gallery: ${g.ok}/${g.n} rendered, ${g.empty} empty, ${g.err} errors ${g.bad.join(',')}`);
    ok(await p.evaluate(() => !!document.querySelector('[data-r6pvold="my_t1"]') && !!document.querySelector('[data-r6pvold="my_t1"]').__v), `${label} 1. user custom design has a real preview`);
    const names = await p.evaluate(() => { const h = document.querySelector('[data-r6pv="l7_crystalEye"]'); return h && h.__v ? [...h.querySelectorAll('.l7-name')].map(x => x.textContent).filter(Boolean).length : -1 });
    ok(names >= 3, `${label} 1. preview shows names/avatars/values from the real engine (${names} names)`);
    // 2. الحركة: متوقفة حتى التمرير، تشتغل عند المرور
    const still = await p.evaluate(() => document.querySelectorAll('.r6g-pv.dpv-still').length);
    const h1 = '[data-r6pv="l7_royalGold"]'; await p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), h1); await p.waitForTimeout(300);
    if (label === 'mobile') await p.tap(h1); else await p.hover(h1); await p.waitForTimeout(200);
    const play = await p.evaluate(s => !document.querySelector(s).classList.contains('dpv-still'), h1);
    ok(still > 20 && play, `${label} 2. previews paused (${still}) and animate on ${label === 'mobile' ? 'tap' : 'hover'}`);
    // 3. تكبير المعاينة + خلفية الشفافية
    await p.evaluate(() => { document.querySelector('[data-r6x="chk"]').click() }); const chk = await p.evaluate(() => document.querySelector('[data-r6grid]').classList.contains('dpv-chk'));
    await p.evaluate(() => r6Zoom('l8_rose')); await p.waitForTimeout(900); const z = await p.evaluate(() => document.querySelectorAll('[data-r6zpv] .l7-row').length);
    ok(chk && z === 5, `${label} 3. checker toggle + zoomed preview renders full list (${z} rows)`);
    await p.evaluate(() => document.querySelectorAll('.modal').forEach(m => m.remove()));
    // 4. التخصيص: تغيير اللون يحدّث المعاينة ويحفظ ويبقى بعد التحديث
    await p.evaluate(() => { const w = rkW('likes'); w.rkD = 'l7_crystalEye'; kitReal(w); l7SettingsOpen('likes') }); await p.waitForTimeout(600);
    await p.evaluate(() => { const i = document.querySelector('[data-l7col="rkNameC"]'); i.value = '#ff0000'; i.dispatchEvent(new Event('input', { bubbles: true })) }); await p.waitForTimeout(700);
    const pvc = await p.evaluate(() => { const n = document.querySelector('[data-l7spv] .l7-name'); return n && getComputedStyle(n).color });
    await p.evaluate(() => document.querySelector('[data-l7x="save"]').click()); await p.waitForTimeout(500);
    await p.reload(); await p.waitForTimeout(800); await p.evaluate(() => go('ranks')); await p.waitForTimeout(1500);
    const after = await p.evaluate(() => { const h = document.querySelector('[data-rkpv="likes"]'); if (h) h.scrollIntoView(); return rkW('likes').rkNameC });
    await p.waitForTimeout(1200); const cardc = await p.evaluate(() => { const n = document.querySelector('[data-rkpv="likes"] .l7-name'); return n && getComputedStyle(n).color });
    ok(pvc === 'rgb(255, 0, 0)' && after === '#ff0000' && cardc === 'rgb(255, 0, 0)', `${label} 4. colour change updates preview, saves, survives reload (${pvc} / ${after} / ${cardc})`);
    // 5. مكتبة مؤقتات السابثون
    await p.evaluate(() => go('stlib')); await p.waitForTimeout(900); const st = await sweep(p, '[data-stpv]');
    ok(st.n >= 50 && st.empty === 0 && st.err === 0, `${label} 5. subathon timer library ${st.ok}/${st.n} rendered`);
    // 6. الأهداف + التصنيفات + التراكبات (بطاقات الصفحة)
    await p.evaluate(() => go('kgoals')); await p.waitForTimeout(900); const go1 = await sweep(p, '[data-goalpv]');
    await p.evaluate(() => go('ranks')); await p.waitForTimeout(900); const rk = await sweep(p, '[data-rkpv]');
    await p.evaluate(() => go('overlays')); await p.waitForTimeout(900); const kt = await sweep(p, '[data-kitpv]');
    ok(go1.n > 0 && go1.empty + go1.err === 0 && rk.n >= 7 && rk.empty + rk.err === 0 && kt.n > 5 && kt.empty + kt.err === 0, `${label} 6. goals ${go1.ok}/${go1.n}, rankings ${rk.ok}/${rk.n}, overlays ${kt.ok}/${kt.n}`);
    // 7. مكتبة تصاميم القوائم PRO (+500)
    await p.evaluate(() => { go('library'); S.libTab = 'gallery'; renderPage(true) }); await p.waitForTimeout(1200);
    const gl = await sweep(p, '[data-galpv]');
    ok(gl.n >= 24 && gl.empty === 0 && gl.err === 0, `${label} 7. PRO library page: ${gl.ok}/${gl.n} rendered, none empty`);
    const live = await p.evaluate(() => document.querySelectorAll('[data-galpv]:not(.dpv-still)').length);
    ok(live <= 2, `${label} 7. not all animated at once (${live} running)`);
    ok(errs.length === 0, `${label} no page errors ${errs.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  await b.close(); console.log(`${pass} passed, ${fail} failed`);
})();
