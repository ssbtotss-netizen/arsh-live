// B6O6 STUDIO V32 — إعدادات جودة البث: الوضع السهل لكل منصة (من متطلباتها الرسمية) + الوضع الاحترافي + تنبيهات + ضبط الجودة الذكي + جودة التسجيل المستقلة
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const B = process.env.STUDIO_URL || 'http://127.0.0.1:8790';
(async () => { let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 1500, height: 950 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(B + '/studio/app.html'); await p.waitForSelector('#app:not([hidden])', { timeout: 10000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { const st = B6Studio.state; st.outputs = []; st.canvases.v.on = true; B6Studio.state = st; });
  const out = () => p.evaluate(() => B6Studio.state.outputs.map(o => ({ p: o.platform, res: o.res, fps: o.fps, br: o.bitrate, q: o.q })));
  await p.evaluate(() => B6Studio.openSettings('out')); await p.waitForTimeout(300);
  for (const k of ['tiktok', 'youtube', 'twitch']) { await p.click(`[data-oadd="${k}"]`); await p.waitForTimeout(250); }
  const lvl = async (i, lv) => { await p.click(`[data-olevel="${i}.${lv}"]`); await p.waitForTimeout(250); return (await out())[i]; };
  let o = await lvl(0, 'high'); const toastT = await p.evaluate(() => [...document.querySelectorAll('.toast,#toast')].map(e => e.textContent).join(' '));
  ok(o.res === '1080x1920' && o.br === 8000 && (o.fps === 60 || (o.fps === 30 && /بدون ترميز كرت شاشة/.test(toastT))), `TikTok «عالية» = 1080×1920 · 8000 kbps (TikTok's official table); 60fps only when the PC can (this test PC: 2 cores, no GPU → ${o.fps} + explained)`);
  o = await lvl(0, 'eco'); ok(o.res === '720x1280' && o.fps === 30 && o.br === 3200, 'TikTok «اقتصادية» = 720×1280 · 30 · 3200');
  o = await lvl(1, 'high'); ok(o.res === '1920x1080' && o.br === 12000, `YouTube «عالية» = 1080p · 12000 kbps (YouTube's 1080p60 recommendation) → ${o.br}`);
  o = await lvl(1, 'ultra'); ok(o.res === '' && o.br <= 12000, 'YouTube «فائقة» (1440p) on a 1080p canvas: no fake upscaling — stays at canvas size');
  o = await lvl(2, 'ultra'); ok(o.br === 6000 && o.res === '1920x1080', 'Twitch «فائقة» capped at Twitch max 6000 kbps');
  // تنبيه تجاوز حد المنصة
  await p.evaluate(() => { const st = B6Studio.state; st.outputs[2].bitrate = 9000; B6Studio.state = st; B6Studio.openSettings('out'); }); await p.waitForTimeout(300);
  ok(await p.locator('.qwarn', { hasText: 'Twitch أقصى حد 6000' }).count() === 1, 'warning when bitrate exceeds the platform limit');
  // الوضع الاحترافي
  await p.check('[data-oq="1.adv"]'); await p.waitForTimeout(300);
  const adv = await p.evaluate(() => [...document.querySelectorAll('.qadv label')].map(l => l.textContent.trim().replace(/\s*\(\?\)/, '')));
  ok(['الصيغة', 'التحكم بالـBitrate', 'الإطار المفتاحي (ث)', 'سرعة الترميز', 'Profile', 'B-Frames', 'التحجيم', 'الألوان'].every(x => adv.includes(x)), `pro mode shows the advanced settings with Arabic hints: ${adv.join(' · ')}`);
  ok(await p.locator('.qadv [title]').count() >= 6, 'each advanced option has a simple Arabic explanation');
  await p.selectOption('[data-oq="1.scaler"]', 'lanczos'); await p.waitForTimeout(300);
  ok((await out())[1].q.scaler === 'lanczos', 'advanced choices are saved');
  ok(await p.locator('[data-oq="0.adv"]').isChecked() === false, 'beginners are not forced into the advanced settings (off by default)');
  // ضبط الجودة الذكي
  await p.click('#sqRun'); await p.waitForSelector('#sqApply', { timeout: 15000 });
  const txt = await p.locator('#sqOut').innerText(); ok(/سرعة الرفع/.test(txt) && /المعالج/.test(txt) && /المقترح/.test(txt), 'smart quality check shows real measurements + a per-platform proposal');
  await p.click('#sqApply'); await p.waitForTimeout(400); const after = await out(); ok(after.every(x => x.q.level), 'one click applies the proposal: ' + after.map(x => x.p + '=' + x.q.level).join(', '));
  // التسجيل المستقل
  await p.evaluate(() => B6Studio.openSettings('rec')); await p.waitForTimeout(300);
  await p.selectOption('[data-r="rc"]', 'cqp'); await p.fill('[data-r="cq"]', '17'); await p.dispatchEvent('[data-r="cq"]', 'change'); await p.fill('[data-r="res"]', '2560x1440'); await p.dispatchEvent('[data-r="res"]', 'change'); await p.waitForTimeout(300);
  const r = await p.evaluate(() => B6Studio.state.rec); ok(r.rc === 'cqp' && r.cq === 17 && r.res === '2560x1440', 'recording quality independent from the stream (constant quality 17, 1440p)');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(`${okN} passed, ${badN} failed`); await b.close(); process.exit(badN ? 1 : 0); })();
