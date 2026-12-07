// Donation Alert — Text Only: بدون صورة، الاسم + المبلغ + الرسالة، الرسالة تظهر فعلاً، تخصيص كل عنصر، نفس المحرك في المعاينة وOBS
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m); process.exitCode = 1 } };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const U = 'file:///home/claude/najd/demo/index.html?v271=0'; await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.goto(U); await p.waitForTimeout(400);
  // 1) مسار البيانات: نموذج الدونيشن → الحدث → عنصر التنبيه (الرسالة كانت تُفقد هنا: طبقة الرسالة مخفية افتراضياً ولا يفعّلها قسم الدونيشن)
  const it = await p.evaluate(() => { const cfg = { enabled: true, lib: alLib({ don: { currency: 'USD', levels: [{ id: 'd5', min: 5, clips: [{ id: 'c', alertId: 'x1' }] }] } }) }; const out = alertsOnEvent(cfg, alNewState(), { type: 'donation', test: true, id: 'e1', name: 'سارة', amount: 25, currency: 'USD', message: 'شكراً على البث 🌟' }, Date.now()); return out[0] });
  ok(it && it.vars.message === 'شكراً على البث 🌟' && it.vars.display_name === 'سارة' && it.over.hideAv && it.over.dtx && it.over.dshow.msg, '1. message travels from the donation to the alert item (text-only settings attached)');
  // 2) المحرك الفعلي (نفسه في OBS): مقطع صورة/فيديو + مؤثرات
  const r = await p.evaluate(async (png) => { AB_DEFS.x1 = { id: 'x1', kind: 'image', mediaUrl: png, durationSec: 3, config: { fx: 'confetti', avatar: { show: true }, msg: { show: false } } };
    const v = new View(newWidget('abox', { id: 'ab1' }), { w: 640, h: 360 }, { mute: true }); v.el.style.cssText = 'position:fixed;left:0;top:0;width:640px;height:360px'; document.body.appendChild(v.el); v.applyAbox && v.applyAbox(v.w, 640, 360);
    const item = alertsOnEvent({ enabled: true, lib: alLib({ don: { currency: 'USD', levels: [{ id: 'd5', min: 5, clips: [{ id: 'c', alertId: 'x1' }] }] } }) }, alNewState(), { type: 'donation', test: true, id: 'e2', name: 'سارة', amount: 25, currency: 'USD', message: 'والله إنك مبدع وأتابعك من أول بث، استمر ولا توقف أبداً، وهذا دعم بسيط 🌟💛' }, Date.now())[0];
    const cur = {}; v.aboxPlay(item, cur); await new Promise(r => setTimeout(r, 1200));
    const q = s => v.el.querySelector(s), dn = q('.ab-dn'), fx = q('.ab-fx');
    return { av: !!q('.ab-av'), dn: !!dn, n: q('.ab-dn-name')?.textContent, a: q('.ab-dn-amount')?.textContent, m: q('.ab-dn-msg')?.textContent, z: dn && +getComputedStyle(dn).zIndex, fx: !!fx, nc: getComputedStyle(q('.ab-dn-name')).color, ac: getComputedStyle(q('.ab-dn-amount')).color, ms: getComputedStyle(q('.ab-dn-msg')).webkitTextStrokeWidth, mo: getComputedStyle(q('.ab-dn-msg')).opacity, bg: getComputedStyle(dn).backgroundColor, ta: getComputedStyle(dn).alignItems, mvis: (() => { const a = q('.ab-dn-msg').getBoundingClientRect(); return a.width > 50 && a.height > 10 })() } }, PNG);
  ok(!r.av, '2. no supporter photo / default avatar / frame in the alert');
  ok(r.dn && r.n === 'سارة' && r.a === '$25' && /مبدع/.test(r.m), '3. only name + amount + message are shown ' + JSON.stringify([r.n, r.a, (r.m || '').slice(0, 20)]));
  ok(r.mvis && r.mo === '1', '4. message is actually visible (long text + emoji)');
  ok(r.fx && r.z >= 30, '5. texts above the animated effects layer (z ' + r.z + ')');
  ok(r.nc === 'rgb(255, 255, 255)' && r.ac === 'rgb(242, 196, 67)' && parseFloat(r.ms) > 0 && r.ta === 'center' && r.bg === 'rgba(0, 0, 0, 0)', '6. defaults: white name, gold amount, white message with soft black outline, centered, transparent');
  // 3) قالب رسمي (القوالب القوية): تُخفى صورة القالب ونصه وتبقى مؤثراته
  const t = await p.evaluate(async () => { AB_DEFS.t1 = { id: 't1', kind: 'template', durationSec: 3, config: { template: 'royal' } };
    const v = new View(newWidget('abox', { id: 'ab2' }), { w: 640, h: 360 }, { mute: true }); v.el.style.cssText = 'position:fixed;left:0;top:400px;width:640px;height:360px'; document.body.appendChild(v.el); v.applyAbox && v.applyAbox(v.w, 640, 360);
    v.aboxPlay({ id: 'x', alertId: 't1', event: 'donation', vars: { display_name: 'فهد', amount: '100', currency_symbol: 'ر.س', message: 'كفو يا بطل' }, over: { hideAv: true } }, {}); await new Promise(r => setTimeout(r, 1200));
    const av = v.el.querySelector('.fa-av'); return { dn: v.el.querySelector('.ab-dn-msg')?.textContent, a: v.el.querySelector('.ab-dn-amount')?.textContent, avHidden: !av || getComputedStyle(av).display === 'none' } });
  ok(t.dn === 'كفو يا بطل' && t.a === '100 ر.س' && t.avHidden, '7. official/strong templates: text-only with message, Arabic currency after the number ' + JSON.stringify(t));
  // 4) لوحة التخصيص: كل عنصر مستقل + المعاينة بنفس المحرك
  await p.click('.nav [data-go="alerts"]'); await p.waitForTimeout(300); await p.click('[data-mlsec="don"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !document.querySelector('[data-mlf="show.avatar"][data-s="don"]') && !!document.querySelector('[data-mlf="show.message"]')), '8. level options: no photo option, «رسالة الداعم» toggle');
  await p.click('[data-dtxdet] summary'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => document.querySelectorAll('.dtx-el').length === 3 && !!document.querySelector('[data-dtxpv] .ab-dn-msg')), '9. text studio: name/amount/message panels + live preview with message');
  await p.fill('.dtx-el:nth-of-type(3) .dtx-hex, [data-dtx="msg.color"].dtx-hex', '#7dd3fc'); await p.dispatchEvent('[data-dtx="msg.color"].dtx-hex', 'input'); await p.waitForTimeout(300);
  await p.evaluate(() => { const i = document.querySelector('[data-dtx="name.show"]'); i.checked = false; i.dispatchEvent(new Event('change', { bubbles: true })) }); await p.waitForTimeout(300);
  const c = await p.evaluate(() => ({ cfg: mlLib().don.txt, mc: getComputedStyle(document.querySelector('[data-dtxpv] .ab-dn-msg')).color, nm: !!document.querySelector('[data-dtxpv] .ab-dn-name') }));
  ok(c.cfg.msg.color === '#7dd3fc' && c.mc === 'rgb(125, 211, 252)', '10. message color saved and preview updates instantly');
  ok(c.cfg.name.show === false && !c.nm, '11. hide the name independently');
  // 5) تطبيق الإعدادات المحفوظة على التنبيه الفعلي
  const live = await p.evaluate(async () => { const L = JSON.parse(JSON.stringify(mlLib())); L.don.levels.forEach(l => l.clips = [{ id: 'c', alertId: 'x1' }]); const it = alertsOnEvent({ enabled: true, lib: alLib(L) }, alNewState(), { type: 'donation', test: true, id: 'e9', name: 'سارة', amount: 7, currency: 'USD', message: 'hello' }, Date.now())[0]; return it && it.over.dtx.msg.color === '#7dd3fc' && it.over.dtx.name.show === false });
  ok(live, '12. saved text settings go to the real alert (OBS / unified link)');
  // 6) ودجت «تنبيهات الدونيشن» في الاستوديو: بدون صورة والرسالة ظاهرة
  const chip = await p.evaluate(() => { const v = new View(newWidget('donAlert', { id: 'da' }), { w: 800, h: 200 }, { mute: true }); const h = v.donChip({ id: 'z', name: 'سارة', amount: 10, currency: 'USD', avatar: 'https://example.com/a.png', message: 'رسالة الداعم' }, defaultDonCfg(), 'دعم', null, true); return { av: /av2/.test(h), msg: /رسالة الداعم/.test(h) } });
  ok(!chip.av && chip.msg, '13. studio «تنبيهات الدونيشن» widget: no photo, message shown');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(`${pass} passed, ${fail} failed`);
})();
