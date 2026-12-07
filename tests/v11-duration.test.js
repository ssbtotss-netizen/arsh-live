// V11 — Fantastic Live Duration: طرق العرض، الأيام المستقلة، التصاميم، المراحل، الثبات
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url = 'file:///home/claude/najd/demo/index.html?v271=0';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m); process.exitCode = 1 } };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url);
  // 1. صيغ العرض
  const T = await p.evaluate(() => { const H = h => h * 3600e3; const t = (ms, mode, x) => durText(ms, { mode, ...(x || {}) }); const ms181 = (181 * 3600 + 20 * 60 + 38) * 1000;
    return { d24: t(H(24), 'days_only'), d48: t(H(48), 'days_only'), dh181: t(ms181, 'days_hours'), hrs: t(ms181, 'hours'), dhms: t(ms181, 'dhms'), det: t(ms181, 'detail'), min: t(ms181, 'minimal', { lang: 'en' }), dash: t(ms181, 'days_dash', { lang: 'en' }), dual: t(ms181, 'dual'), dec: t(ms181, 'decimal'), big: t(H(1234) + 5000, 'hours'), auto24: t(H(24) + 5000, 'auto'), ord: durDaysText(ms181, { tpl: 'مستمرين لليوم {ord}' }) } });
  ok(T.d24 === 'يوم واحد' && T.d48 === 'يومان', '1. 24h → يوم واحد, 48h → يومان');
  ok(T.dh181 === '7 أيام و13 ساعة' && T.hrs === '181:20:38' && T.dhms === '07:13:20:38', '2. 181h → 7 أيام و13 ساعة / 181:20:38 / 07:13:20:38');
  ok(T.det === '7 أيام و13 ساعة و20 دقيقة و38 ثانية' && T.min === '7D : 13H : 20M : 38S' && T.dash === '7 DAYS — 13:20:38' && T.dual === '181:20:38 — 7 أيام' && T.dec === '7.56 يوم', '3. detail / short / days-dash / dual / decimal ' + JSON.stringify([T.det, T.min, T.dash, T.dual, T.dec]));
  ok(T.big === '1234:00:05' && /يوم/.test(T.auto24), '4. beyond 999h keeps counting (' + T.big + '), no reset after 24h (' + T.auto24 + ')');
  ok(T.ord === 'مستمرين لليوم السابع', '5. custom days title: ' + T.ord);
  // 2. طبقة على المشهد + رابط OBS + بداية مخصصة على الخادم
  await p.evaluate(() => go('duration')); await p.waitForTimeout(800);
  if (!(await p.evaluate(() => L().widgets.some(w => w.type === 'duration')))) { await p.click('[data-add="duration"]'); await p.waitForTimeout(600); await p.evaluate(() => go('duration')); await p.waitForTimeout(800) }
  const wid = await p.evaluate(() => { const w = L().widgets.find(x => x.type === 'duration'); Object.assign(w, { design: 'dv_royalBlue', duMode: 'hours', duMsOn: true, duMs: [{ h: 24, on: true, fx: 'crown', snd: 'none', sec: 3 }] }); save(); pushLayout(); return w.id });
  await p.evaluate(() => send({ t: 'session-op', op: 'durStartAt', at: Date.now() - (24 * 3600e3 - 4000) })); await p.waitForTimeout(700);
  const href = await p.evaluate(id => overlayURL(L(), id), wid);
  const o = await ctx.newPage(); o.on('pageerror', e => errs.push('obs ' + e.message)); await o.setViewportSize({ width: 1280, height: 720 }); await o.goto(href); await o.waitForTimeout(1200);
  const v1 = await o.evaluate(() => document.querySelector('.du-val').textContent);
  ok(/^23:59:5\d$/.test(v1) && await o.evaluate(() => !!document.querySelector('.du-dv_royalBlue .dv-orn')), '6. OBS shows server-side time with Royal Blue (' + v1 + ')');
  await o.waitForTimeout(4200);
  const cel = await o.evaluate(() => ({ on: !!document.querySelector('.dv-cel .wow-fx'), val: document.querySelector('.du-val').textContent }));
  ok(cel.on && /^24:00:0\d$/.test(cel.val), '7. milestone 24h celebrates when crossed live (' + cel.val + ')');
  await o.reload(); await o.waitForTimeout(2500);
  ok(await o.evaluate(() => !document.querySelector('.dv-cel')), '8. reload / reconnect does not repeat the celebration');
  // 3. تغيير طريقة العرض والتصميم أثناء البث لا يغير الوقت
  const before = await o.evaluate(() => document.querySelector('.du-val').textContent);
  await p.evaluate(id => { const w = findW(id); w.duMode = 'days_hours'; w.design = 'dv_liquidGold'; w.duDayPos = 'capsule'; w.duDayTpl = 'مستمرين لليوم {ord}'; save(); pushLayout() }, wid); await o.waitForTimeout(1500);
  const after = await o.evaluate(() => ({ days: (document.querySelector('.dv-days') || {}).textContent, val: document.querySelector('.du-val').textContent, cls: !!document.querySelector('.du-dv_liquidGold .du-box.dpos-capsule') }));
  ok(after.cls && after.days === 'مستمرين لليوم الأول' && /^00:00:0\d$/.test(after.val), '9. switching design/mode/day layout mid-stream keeps the recorded time ' + JSON.stringify([before, after]));
  // 4. الحفظ بعد إغلاق المتصفح وإعادة فتحه
  await p.reload(); await p.waitForTimeout(900);
  const kept = await p.evaluate(id => { const w = findW(id); return [w.design, w.duMode, w.duDayPos, w.duDayTpl, w.duMsOn].join('|') }, wid);
  ok(kept === 'dv_liquidGold|days_hours|capsule|مستمرين لليوم {ord}|true', '10. all customization saved after reopening: ' + kept);
  // 5. المعرض: كل المعاينات حقيقية، لا بطاقات فارغة
  await p.evaluate(() => go('duration')); await p.waitForTimeout(1200);
  const n = await p.evaluate(() => [...document.querySelectorAll('[data-dupv]')].filter(h => !/^(st|tt)_/.test(h.dataset.dupv)).length);
  for (let i = 0; i < n; i += 4) { await p.evaluate(i => [...document.querySelectorAll('[data-dupv]')].filter(h => !/^(st|tt)_/.test(h.dataset.dupv))[i]?.scrollIntoView({ block: 'center' }), i); await p.waitForTimeout(150) }
  await p.waitForTimeout(1500);
  const g = await p.evaluate(() => { const a = [...document.querySelectorAll('[data-dupv]')].filter(h => !/^(st|tt)_/.test(h.dataset.dupv)); return { n: a.length, ok: a.filter(h => h.__v && h.__v.du && h.__v.du.val.textContent.length > 3).length, err: document.querySelectorAll('[data-dupv].dpv-err').length, v11: a.filter(h => /^dv_/.test(h.dataset.dupv)).length } });
  ok(g.n === 60 && g.v11 === 20 && g.ok === g.n && g.err === 0, `11. gallery: ${g.ok}/${g.n} previews rendered (hours + days per design), ${g.err} errors`);
  const hv = '[data-dupv="dv_butterfly"][data-ms="h"]'; await p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), hv); await p.waitForTimeout(1600);
  const still = await p.evaluate(s => document.querySelector(s).classList.contains('dpv-still'), hv); await p.hover(hv); await p.waitForTimeout(200);
  ok(still && await p.evaluate(s => !document.querySelector(s).classList.contains('dpv-still'), hv), '12. preview animates on hover only');
  // 6. الأوضاع الجاهزة
  await p.evaluate(id => { document.querySelector(`[data-dupreset="basic"][data-wid="${id}"]`).click() }, wid); await p.waitForTimeout(300);
  ok(await p.evaluate(id => { const w = findW(id); return w.duFrameOff && w.duBgOff && w.duDecOff }, wid), '13. Basic preset hides frame, background, decorations');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(`${pass} passed, ${fail} failed`);
})();
