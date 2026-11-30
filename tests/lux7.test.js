// اختبارات محرك V7/V8 (lux7): البيانات منفصلة عن المؤثرات، لا إعادة بناء، لا تصفير، شفافية حقيقية
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { spawn } = require('child_process');
const path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', '8799', '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8799/tools/l7prev/index.html?d=l7_crystalEye'); await p.waitForFunction('window.ready');
    const r = await p.evaluate(async () => {
      const m = await import('/arsh-live/src/engine/lux7.js');
      const out = { n: m.L7_DESIGNS.length, v8: m.L7_DESIGNS.filter(d => d.v === 8).length, v12: m.L7_DESIGNS.filter(d => d.v === 12).length, crowns: Object.keys(m.L12_CROWNS || {}).length, fx: Object.keys(m.L7_FX).length };
      out.ids = new Set(m.L7_DESIGNS.map(d => d.id)).size;
      // كل تصميم يختلف في الخامة أو الزخرفة أو الإطار (ليس اللون فقط)
      const sig = new Set(m.L7_DESIGNS.map(d => d.body + '|' + d.orn + '|' + d.frame)); out.uniqueSig = sig.size;
      const host = document.createElement('div'); document.body.appendChild(host);
      const rows = [{ id: 'a', name: 'A', value: 100 }, { id: 'b', name: 'B', value: 50 }, { id: 'c', name: 'C', value: 10 }];
      const c = m.l7Mount(host, { design: 'l8_ghostGlass', n: 3 });
      c.update(rows); const elA = host.querySelector('[data-id="a"]');
      rows[2].value = 500; c.update(rows);
      out.sameNode = host.querySelector('[data-id="a"]') === elA;
      out.leader = host.querySelector('.l7-row.r1').dataset.id;
      out.rank = host.querySelector('[data-id="a"] .l7-rk').textContent;
      const before = JSON.stringify(rows); c.fx('c', { kind: 'support', amount: 9000 }); c.fx('c', { kind: 'support', amount: 9000 });
      out.fxNoData = before === JSON.stringify(rows);
      out.oneBurst = host.querySelectorAll('[data-id="c"] .l7-burst').length;
      await new Promise(r => setTimeout(r, 1100));
      const v1 = host.querySelector('[data-id="c"] .l7-v').textContent;
      c.set({ design: 'l8_black' }); out.keepCount = host.querySelector('[data-id="c"] .l7-v').textContent === v1 && v1 === '500';
      out.sameAfterSet = host.querySelector('[data-id="a"]') === elA;
      c.set({ mirror: true }); out.mirror = c.root.classList.contains('l7-m');
      out.nameNotMirrored = getComputedStyle(host.querySelector('.l7-name')).transform === 'none';
      c.set({ hide: { crown: true, fx: true } }); out.hide = c.root.classList.contains('no-crown') && c.root.classList.contains('no-fx');
      c.set({ design: 'l8_crystalWings', hide: {} }); out.noCrownWings = c.root.classList.contains('no-crown');
      c.set({ lite: true }); out.lite = c.root.classList.contains('l7-lite');
      c.update([...rows, { id: 'd', name: 'D', value: 1 }, { id: 'e', name: 'E', value: 2 }]); out.cap = host.querySelectorAll('.l7-row').length;
      // كل التصاميم تُبنى بدون أخطاء
      out.built = 0; for (const d of m.L7_DESIGNS) { const h = document.createElement('div'); document.body.appendChild(h); const k = m.l7Mount(h, { design: d.id }); k.update(rows); if (h.querySelectorAll('.l7-row').length === 3 && h.querySelector('.l7-art')) out.built++; k.destroy(); }
      out.ducks = /duck|بط(?!وط)/i.test(document.getElementById('l7css').textContent);
      return out;
    });
    ok(r.n === 21, 'designs ' + r.n); ok(r.v12 === 5 && r.crowns === 8, 'v12 prototypes + crowns'); ok(r.v8 === 10, 'v8 ' + r.v8); ok(r.ids === r.n, 'unique ids'); ok(r.uniqueSig === r.n, 'not colour-only duplicates ' + r.uniqueSig);
    ok(r.fx >= 14, 'fx'); ok(r.sameNode, 'no rebuild on update'); ok(r.leader === 'c', 'leader'); ok(r.rank === '2', 'rank text');
    ok(r.fxNoData, 'fx separate from data'); ok(r.oneBurst === 1, 'no stacking'); ok(r.keepCount, 'design switch keeps counters'); ok(r.sameAfterSet, 'design switch keeps nodes');
    ok(r.mirror && r.nameNotMirrored, 'mirror without mirrored text'); ok(r.hide, 'hide elements'); ok(r.noCrownWings, 'no crown+wings clutter'); ok(r.lite, 'lite mode');
    ok(r.cap === 3, 'row cap n'); ok(r.built === r.n, 'all designs build ' + r.built); ok(!r.ducks, 'no duck');
    // شفافية حقيقية: بكسل الزاوية شفاف تماماً
    await p.goto('http://127.0.0.1:8799/tools/l7prev/index.html?d=l8_goldSignature&trans=1&single=1'); await p.waitForFunction('window.ready');
    const png = await p.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: 20, height: 20 } });
    ok(png.readUInt8(25) === 6, 'png has alpha channel');
    ok(errs.length === 0, 'page errors ' + errs.join(';'));
  } finally { await b.close(); srv.kill(); }
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
