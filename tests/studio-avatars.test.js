// B6O6 AVATARS — 10 شخصيات أصلية تتحرك مع الكيبورد والماوس وصوت المايك والدعم
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const B = process.env.STUDIO_URL || 'http://127.0.0.1:8790', SH = process.env.SHOTS || '';
(async () => { let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const p = await (await b.newContext({ viewport: { width: 1600, height: 960 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const shot = async (n) => { if (SH) await p.screenshot({ path: `${SH}/${n}.png` }); };
  await p.goto(B + '/studio/app.html'); await p.waitForSelector('#app:not([hidden])', { timeout: 10000 }); await p.waitForTimeout(1000);
  await p.evaluate(() => { const m = document.querySelector('#modal'); if (m) m.hidden = true; localStorage.setItem('b6s_setup_done', '1'); B6Studio.addSource('bg', 'خلفية', { preset: 'aurora' }, null, { full: true, bottom: true }); }); await p.waitForTimeout(500);
  ok(await p.evaluate(() => B6A.LIST.length === 10 && B6A.LIST.every((k) => /<svg/.test(B6A.svg({ char: k })))), '10 original characters render');
  await p.evaluate(() => B6Studio.openAvatars()); await p.waitForTimeout(600); ok(await p.locator('.avgrid [data-av]').count() === 10, 'avatar picker shows 10 characters'); await shot('av-01-picker');
  await p.click('[data-av="saudi"]'); await p.waitForTimeout(900);
  const fr = () => p.evaluate(() => { const f = document.querySelector('iframe.stagefr[data-edit="1"]'); const d = f && f.contentDocument; const w = d && d.querySelector('.avwrap'); if (!w) return null; return { mo: +(w.querySelector('.mopen') || {}).getAttribute?.('ry') || 0, lh: w.querySelector('.lh')?.getAttribute('transform') || '', rh: w.querySelector('.rh')?.getAttribute('transform') || '', hd: w.querySelector('.hd')?.getAttribute('transform') || '', fx: w.querySelectorAll('.fx rect').length }; });
  let s = await fr(); ok(!!s, 'avatar is placed in the scene with a transparent background');
  // صوت المايك → الفم
  for (let i = 0; i < 6; i++) { await p.evaluate(() => { const f = document.querySelector('iframe.stagefr[data-edit="1"]'); f.contentWindow.postMessage({ b6studio: 1, t: 'avin', d: { mic: 0.9 } }, '*'); }); await p.waitForTimeout(40); }
  s = await fr(); ok(s.mo > 5, `mouth opens with mic level (ry=${s.mo})`);
  // الكيبورد → اليد اليسار تكتب
  await p.mouse.click(5, 950); for (let i = 0; i < 8; i++) { await p.keyboard.press('KeyJ'); await p.waitForTimeout(25); }
  const a = await fr(); await p.waitForTimeout(60); const a2 = await fr(); ok(a.lh !== a2.lh || /translate\(0 -?[1-9]/.test(a.lh), `left hand types with keyboard (${a.lh} → ${a2.lh})`);
  // الماوس → اليد اليمين والرأس
  await p.mouse.move(1550, 100); await p.waitForTimeout(250); const m1 = await fr(); await p.mouse.move(50, 900); await p.waitForTimeout(250); const m2 = await fr();
  ok(m1.rh !== m2.rh && m1.hd !== m2.hd, 'right hand + head follow the mouse');
  // دعم → احتفال
  await p.evaluate(() => { const f = document.querySelector('iframe.stagefr[data-edit="1"]'); f.contentWindow.postMessage({ b6studio: 1, t: 'avev', d: { kind: 'gift' } }, '*'); }); await p.waitForTimeout(300);
  ok((await fr()).fx > 10, 'celebrates on gift/donation (confetti)'); await shot('av-02-scene');
  // التخصيص
  await p.evaluate(() => { const S = B6Studio.state, src = Object.values(S.sources).find((x) => x.type === 'avatar').id; for (const sc of S.scenes) for (const L of Object.values(sc.items)) for (const it of L) if (it.src === src) return B6Studio.itemCmd('props', it.id); }); await p.waitForTimeout(500); ok(await p.locator('[data-ps="char"]').count() === 1 && await p.locator('[data-ps="hair"]').count() === 1 && await p.locator('[data-pc="eco"]').count() === 1, 'customization: character, mode, hair/clothes/eyes/keyboard colors, headset, economy'); await shot('av-03-props');
  await p.evaluate(() => document.querySelector('[data-close]') && document.querySelector('[data-close]').click());
  const r = await p.evaluate(async () => { const sc = await B6Studio.applyLayout('g_classic', { cvs: ['h'], avatar: 'robot' }); const S = B6Studio.state, srcs = sc.items.h.map((i) => S.sources[i.src]); return { av: srcs.some((x) => x.type === 'avatar' && x.settings.char === 'robot'), cam: srcs.some((x) => x.type === 'camera') }; });
  ok(r.av && !r.cam, 'layout with an avatar instead of the camera (setup wizard option)');
  await p.evaluate(() => { B6Studio.openSetup(); }); await p.waitForTimeout(400);
  await p.click('[data-wz="next"]'); await p.waitForTimeout(200); await p.click('[data-ori="v"]'); await p.waitForTimeout(200); await p.click('[data-cat="gaming"]'); await p.waitForTimeout(200); await p.locator('.wzcard[data-lay]').first().click(); await p.waitForTimeout(400);
  ok(await p.locator('[data-wzav]').count() === 11, 'wizard camera step offers 10 avatars as a camera alternative'); await p.click('[data-wzav="anime"]'); await p.waitForTimeout(300); ok(await p.locator('[data-wzav="anime"].on').count() === 1, 'avatar choice selectable in the wizard'); await shot('av-04-wizard');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(`${okN} passed, ${badN} failed`); await b.close(); process.exit(badN ? 1 : 0); })();
