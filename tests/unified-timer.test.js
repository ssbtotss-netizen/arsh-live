// Fantastic Unified Timer System: تصاميم السابثون لمدة البث والمؤقتات، أكثر من مؤقت، صيغ جديدة، إضافة مدة سابقة، تصفير
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url = 'file:///home/claude/najd/demo/index.html?v271=0';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m); process.exitCode = 1 } };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url);
  const T = await p.evaluate(() => { const H = h => h * 3600e3, f = (h, mode, x) => durText(H(h) + 38e3, { mode, ...(x || {}) });
    return [f(24, 'hours_word'), f(48, 'days_only'), f(100, 'hours'), f(181, 'hours_word'), f(181, 'cur_day'), f(181, 'dual_words'), f(181.5, 'en_dh', { lang: 'en' }), f(1000, 'hours'), f(1000, 'days_hours')] });
  ok(T[0] === '24 ساعة' && T[1] === 'يومان' && T[2] === '100:00:38' && T[3] === '181 ساعة', '1. 24h / 48h / 100h / 181 ساعة ' + T.slice(0, 4).join(' · '));
  ok(T[4] === 'اليوم الثامن' && T[5] === '181 ساعة — 7 أيام' && T[6] === '7 DAYS — 13 HOURS', '2. current day / dual / English ' + T.slice(4, 7).join(' · '));
  ok(T[7] === '1000:00:38' && T[8] === '41 يوماً و16 ساعة', '3. 1000 hours ' + T[7] + ' · ' + T[8]);
  // مؤقتان لمدة البث بتصميمين وطريقتين — نفس وقت البداية
  await p.evaluate(() => { L().widgets = L().widgets.filter(w => w.type !== 'duration'); save(); go('duration') }); await p.waitForTimeout(700);
  await p.evaluate(() => document.querySelector('[data-dupick="st_royalGold"]').click()); await p.waitForTimeout(400);
  await p.evaluate(() => { addWidget('duration', { design: 'dv_crystalText', duMode: 'cur_day' }); const ws = L().widgets.filter(w => w.type === 'duration'); ws[0].duMode = 'hours'; save(); pushLayout(); send({ t: 'session-op', op: 'durStartAt', at: Date.now() - (181 * 3600 + 20 * 60) * 1000 }) }); await p.waitForTimeout(700);
  const ids = await p.evaluate(() => L().widgets.filter(w => w.type === 'duration').map(w => w.id));
  const o1 = await ctx.newPage(), o2 = await ctx.newPage(); for (const o of [o1, o2]) o.on('pageerror', e => errs.push('obs ' + e.message));
  await o1.goto(await p.evaluate(id => overlayURL(L(), id), ids[0])); await o2.goto(await p.evaluate(id => overlayURL(L(), id), ids[1])); await o1.waitForTimeout(1500); await o2.waitForTimeout(300);
  const a = await o1.evaluate(() => ({ st: !!document.querySelector('.stw.st_royalGold.lt-duration'), n: document.querySelector('.st-num').textContent.replace(/\D/g, '') }));
  const c = await o2.evaluate(() => (document.querySelector('.du-val') || {}).textContent);
  ok(ids.length === 2 && a.st && /^18120\d\d$/.test(a.n) && c === 'اليوم الثامن', '4. two duration timers, separate links/designs, same start: ' + a.n + ' | ' + c);
  // تغيير التصميم بين المكتبات لا يغير الوقت + شفاف بالكامل
  await p.evaluate(id => { const w = findW(id); w.design = 'st_diamondOrbit'; w.duTextOnly = true; save(); pushLayout() }, ids[0]); await o1.waitForTimeout(1500);
  const a2 = await o1.evaluate(() => ({ d: !!document.querySelector('.stw.st_diamondOrbit'), to: document.querySelector('.stw').classList.contains('st-textonly'), n: document.querySelector('.st-num').textContent.replace(/\D/g, '') }));
  ok(a2.d && a2.to && /^18120\d\d$/.test(a2.n), '5. switching to another timer design keeps time, text-only mode works (' + a2.n + ')');
  // المؤقت التنازلي بتصميم من المكتبة المركزية
  await p.evaluate(() => { addWidget('timer', {}); const w = L().widgets.filter(x => x.type === 'timer').pop(); w.design = 'st_royalGold'; save(); pushLayout() }); await p.waitForTimeout(500);
  const tid = await p.evaluate(() => L().widgets.filter(w => w.type === 'timer').pop().id);
  const o3 = await ctx.newPage(); await o3.goto(await p.evaluate(id => overlayURL(L(), id), tid)); await o3.waitForTimeout(1500);
  ok(await o3.evaluate(() => !!document.querySelector('.stw.lt-timer .st-num') && /\d\d/.test(document.querySelector('.st-num').textContent)), '6. countdown/break timer uses the shared design library');
  // المعرض المركزي
  await p.evaluate(() => go('duration')); await p.waitForTimeout(1200);
  const n = await p.evaluate(() => document.querySelectorAll('[data-dupv]').length);
  for (let i = 0; i < n; i += 4) { await p.evaluate(i => document.querySelectorAll('[data-dupv]')[i].scrollIntoView({ block: 'center' }), i); await p.waitForTimeout(110) }
  await p.waitForTimeout(1500);
  const g = await p.evaluate(() => { const a = [...document.querySelectorAll('[data-dupv]')]; return { n: a.length, st: a.filter(h => /^(st|tt)_/.test(h.dataset.dupv)).length, ok: a.filter(h => h.__v && (h.__v.du || h.__v.st || h.__v.tt)).length, err: document.querySelectorAll('.dpv-err').length } });
  const empty = await p.evaluate(() => [...document.querySelectorAll('[data-dupv]')].filter(h => !h.__v && !h.querySelector('.dpv-sk')).length);
  await p.evaluate(() => document.querySelectorAll('[data-dupv]')[0].scrollIntoView({ block: 'center' })); await p.waitForTimeout(1200);
  const back = await p.evaluate(() => { const h = document.querySelectorAll('[data-dupv]')[0]; return !!(h.__v && (h.__v.du || h.__v.st || h.__v.tt)) });
  ok(g.n === 166 && g.st === 106 && g.ok >= 90 && empty === 0 && g.err === 0 && back, `7. duration gallery includes the 53 count-up-safe subathon designs (7 countdown-fill excluded, V22): ${g.ok}/${g.n} live (rest kept as loading placeholders, max 96 mounted), ${empty} empty, ${g.err} errors, re-renders on scroll back: ${back}`);
  // الإضافة السابقة والتصفير
  const ms0 = await p.evaluate(() => durOf(R.C, Date.now()).ms);
  await p.evaluate(() => send({ t: 'session-op', op: 'durAddPrev', ms: 5 * 3600e3 })); await p.waitForTimeout(300);
  const ms1 = await p.evaluate(() => durOf(R.C, Date.now()).ms);
  await p.evaluate(() => send({ t: 'session-op', op: 'durReset' })); await p.waitForTimeout(300);
  const ms2 = await p.evaluate(() => durOf(R.C, Date.now()).ms);
  ok(Math.abs(ms1 - ms0 - 5 * 3600e3) < 3000 && ms2 < 3000, '8. add previous duration (+5h) and manual reset');
  const sa = await p.evaluate(() => !!R.C.subathon); ok(sa, '9. subathon state untouched by duration ops');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(`${pass} passed, ${fail} failed`);
})();
