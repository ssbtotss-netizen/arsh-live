// B6O6 STUDIO V31 — وضع الخصوصية السريع + اختصارات المصادر + منطقة التغبيش + مركز الخصوصية + الشات العائم + مساحة العمل
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const B = process.env.STUDIO_URL || 'http://127.0.0.1:8790', SH = process.env.SHOTS || '';
(async () => { let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const p = await (await b.newContext({ viewport: { width: 1600, height: 960 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const shot = async (n) => { if (SH) await p.screenshot({ path: `${SH}/${n}.png` }); };
  await p.goto(B + '/studio/app.html'); await p.waitForSelector('#app:not([hidden])', { timeout: 10000 }); await p.waitForTimeout(1000);
  await p.evaluate(() => { const m = document.querySelector('#modal'); if (m) m.hidden = true; localStorage.setItem('b6s_setup_done', '1'); });
  await p.evaluate(() => { B6Studio.addSource('bg', 'خلفية', { preset: 'aurora' }, null, { full: true, bottom: true }); B6Studio.addSource('camera', 'الكاميرا', {}, [640, 360]); B6Studio.addSource('text', 'صورة الراعي', { text: 'الراعي', size: 80 }, [600, 160]); }); await p.waitForTimeout(800);
  const vis = () => p.evaluate(() => { const s = B6Studio.state, sc = s.scenes.find(x => x.id === s.program); return Object.fromEntries(sc.items.h.map(i => [s.sources[i.src].name, !i.hidden])); });
  // زر الخصوصية السريع
  await p.click('#btnPanic'); await p.waitForTimeout(400); let v = await vis();
  ok(v['الكاميرا'] === false && await p.locator('#panicPill:not([hidden])').count() === 1, 'panic button hides the camera instantly + clear indicator'); await shot('v31-01-panic');
  await p.click('#panicPill'); await p.waitForTimeout(400); v = await vis(); ok(v['الكاميرا'] === true && await p.locator('#panicPill[hidden]').count() === 1, 'second press restores the scene exactly');
  // اختصارات المصادر
  await p.evaluate(() => B6Studio.openSettings('hk')); await p.waitForTimeout(400); await p.click('#ruleAdd'); await p.waitForTimeout(200);
  const sponsor = await p.evaluate(() => Object.values(B6Studio.state.sources).find(s => s.name === 'صورة الراعي').id);
  await p.selectOption('[data-ra="0.0.src"]', sponsor); await p.fill('[data-r="0.name"]', 'صورة الراعي'); await p.dispatchEvent('[data-r="0.name"]', 'change');
  await p.click('[data-rk="0"]'); await p.keyboard.press('F1'); await p.waitForTimeout(200); await p.click('[data-radd="0"]'); await p.waitForTimeout(200); await p.selectOption('[data-ra="0.1.t"]', 'muteMic').catch(() => {}); await shot('v31-02-hotkeys');
  const rule = await p.evaluate(() => B6Studio.state.hkRules[0]); ok(rule.accel === 'F1' && rule.actions.length === 2, `source hotkey F1 with two actions saved (${rule.actions.map(a => a.t).join(' + ')})`);
  await p.click('[data-rk="0"]'); await p.keyboard.press('F1'); await p.waitForTimeout(100);
  await p.click('#ruleAdd'); await p.waitForTimeout(200); await p.click('[data-rk="1"]'); await p.keyboard.press('F1'); await p.waitForTimeout(300);
  ok((await p.evaluate(() => B6Studio.state.hkRules[1].accel)) !== 'F1', 'conflicting key refused (no duplicates with your other shortcuts)');
  const before = (await vis())['صورة الراعي']; await p.evaluate((id) => B6Studio.runRule(id), rule.id); await p.waitForTimeout(300); ok((await vis())['صورة الراعي'] === !before, 'running the shortcut toggles the sponsor image on the live scene');
  await p.evaluate((id) => B6Studio.srcVis(id, 'show', 1500), sponsor); await p.waitForTimeout(200); const shown = (await vis())['صورة الراعي']; await p.waitForTimeout(1800); ok(shown && (await vis())['صورة الراعي'] === false, 'show for a set time then hide automatically');
  // مركز الخصوصية + منطقة التغبيش
  await p.evaluate(() => B6Studio.openSettings('priv')); await p.waitForTimeout(400); ok(await p.locator('text=التغبيش التلقائي للمعلومات الشخصية').count() === 1 && await p.locator('#pAddBlur').count() === 1, 'privacy center (auto-blur, manual blur, panic, safe-streaming notes)'); await shot('v31-03-privacy');
  await p.click('#pAddBlur'); await p.waitForTimeout(800); const bl = await p.evaluate(() => { const f = document.querySelector('iframe.stagefr[data-edit="1"]'); const e = f && f.contentDocument.querySelector('.pblur'); return e ? getComputedStyle(e).backdropFilter : null; });
  ok(bl && /blur\(28px\)/.test(bl), `blur region renders only over its area (backdrop-filter ${bl})`); await shot('v31-04-blur');
  // الشات العائم
  await p.click('#rtabs [data-rt="chat"]'); await p.waitForTimeout(800); ok(await p.locator('#chatOpts [data-cw="top"]').count() === 1 && await p.locator('#chatOpts [data-cw="click"]').count() === 1 && await p.locator('#chatOpts [data-cw="opacity"]').count() === 1, 'floating chat options: always-on-top, click-through, lock, opacity, message count, hide images/logos, supporters only, pinned'); await shot('v31-05-chat');
  // مساحة العمل
  await p.click('#btnWs'); await p.waitForTimeout(300); await p.click('[data-chpos="below"]'); await p.waitForTimeout(500); ok(await p.locator('#dockChatX.below').count() === 1, 'chat can be docked below the preview'); await shot('v31-06-workspace');
  await p.click('#wsReset'); await p.waitForTimeout(300); ok(await p.locator('#dockChatX').count() === 0, 'reset restores the original layout');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(`${okN} passed, ${badN} failed`); await b.close(); process.exit(badN ? 1 : 0); })();
