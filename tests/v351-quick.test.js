// V35.1: التفعيل السريع — كل قسم ياخذ مقاطعه فقط (بيانات اختبار محلية للتحقق من السلوك فقط)
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const SH = process.env.SHOTS || '';
const VID = 'file:///home/claude/arsh-live/arsh-live/public/academy/' + require('fs').readdirSync('/home/claude/arsh-live/arsh-live/public/academy').find((f) => /\.mp4$/.test(f));
const mk = (ev, n, pre) => [...Array(n)].map((_, i) => ({ id: pre + i, name: `${pre} مقطع ${i + 1}`, kind: 'video', event: ev, category: 'gaming', mediaUrl: VID, meta: { durationSec: 3 + i * 2, width: 1080, height: 1920 }, uses: i, designerName: 'اختبار' }));
const FIX = [...mk('donation', 4, 'don'), ...mk('love', 5, 'love'), ...mk('like_total', 5, 'lk'), ...mk('follow', 3, 'fol'), ...mk('', 2, 'old'), ...mk('gift_value', 3, 'gv')];
(async () => { let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] }); const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 } })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file:///home/claude/arsh-live/demo/index.html'); await p.evaluate(() => localStorage.clear()); await p.goto('file:///home/claude/arsh-live/demo/index.html'); await p.waitForTimeout(1500);
  await p.evaluate((F) => { const L = v71Lib(); L.items = F; L.at = Date.now(); for (const a of F) ALS().cache[a.id] = a; v21Lib().trig = [alTrig({ kind: 'donation', mode: 'min', value: 10, currency: 'USD', alertId: 'love0', pack: 'quick:10', label: '$10 — قديم' })]; V21().tab = 'quick'; go('salerts') }, FIX); await p.waitForTimeout(800);
  ok(await p.$$eval('.a71-tabs button', (e) => e.length) === 5, 'الأليرتات: 5 تبويبات (أليرتاتي، المكتبة، التفعيل السريع، الكتابة والصوت، الاختبار)');
  const rows = await p.evaluate(() => S.v71q.rows.map((r) => [r.v, r.alertId]));
  ok(rows.map((r) => r[0]).join() === '2,5,10,20,30,50,100,200,300,500,1000', 'مبالغ الدونيشن: 2 إلى 1000$ (11 مبلغ)');
  const used = rows.filter((r) => r[1]).map((r) => r[1]);
  ok(used.every((id) => /^don/.test(id)), 'تجهيز الدونيشن ياخذ مقاطع الدونيشن فقط ' + used.join(','));
  ok(new Set(used).size === used.length, 'بدون تكرار لنفس المقطع');
  ok(rows.filter((r) => !r[1]).length === 7 && rows.slice(-4).every((r) => r[1]), 'المقاطع الناقصة ما تنسد من أقسام ثانية — الخانات الأقل فاضية والأعلى تاخذ الأقوى');
  ok(await p.locator('.q71-warn', { hasText: 'خانة فاضية' }).count() === 1, 'تنبيه واضح: اختر مقطع بنفسك للخانات الناقصة'); if (SH) await p.screenshot({ path: SH + '/quick-donation.png', fullPage: true });
  await p.click('[data-v351k="likes"]'); await p.waitForTimeout(300); const lk = await p.evaluate(() => S.v71q.rows.filter((r) => r.alertId).map((r) => r.alertId)); ok(lk.length > 0 && lk.every((id) => /^lk/.test(id)), 'تجهيز التكبيس ياخذ مقاطع التكبيس فقط');
  await p.click('[data-v351k="love"]'); await p.waitForTimeout(300); ok(await p.evaluate(() => S.v71q.rows.length === 1 && /^love/.test(S.v71q.rows[0].alertId)), 'تجهيز أحبني: أليرت واحد من مقاطع أحبني');
  await p.click('[data-v351k="sub"]'); await p.waitForTimeout(300); ok(await p.evaluate(() => S.v71q.rows.every((r) => !r.alertId)), 'الاشتراكات: ما فيه مقاطع مصنفة → ما نسد من الفولو');
  ok(await p.evaluate(() => !v71Lib().items.filter((a) => a.event === '').some((a) => JSON.stringify(S.v71q).includes(a.id))), 'المقاطع القديمة بدون تصنيف ما تدخل التفعيل التلقائي');
  // إضافة وحذف مبلغ مخصص
  await p.click('[data-v351k="donation"]'); await p.waitForTimeout(300); await p.fill('[data-v351add]', '75'); await p.click('[data-v351addb]'); await p.waitForTimeout(200); await p.click('[data-v351del="0"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => S.v71q.rows.map((r) => r.v).join() === '5,10,20,30,50,75,100,200,300,500,1000'), 'إضافة مبلغ مخصص (75$) وحذف مبلغ (2$)');
  // الاعتماد: يضيف قواعد دونيشن فقط ويحذف مجموعة التفعيل السريع القديمة الخاطئة
  await p.click('[data-v71qgo]'); await p.waitForTimeout(400); const T = await p.evaluate(() => v21Lib().trig.map((t) => [t.kind, t.alertId, t.value, t.pack]));
  ok(T.every((t) => t[0] === 'donation' && /^don/.test(t[1])) && !T.some((t) => t[1] === 'love0'), 'الاعتماد: قواعد دونيشن بمقاطع دونيشن فقط، والقديمة الخاطئة (أحبني على 10$) انشالت ' + T.length);
  ok(T.length === 4, 'اعتماد 4 أليرتات = عدد مقاطع الدونيشن المتوفرة (بدون تكرار) ' + T.length);
  // الفحص والتصحيح
  await p.evaluate(() => { v21Lib().trig.push(alTrig({ kind: 'donation', mode: 'min', value: 2, currency: 'USD', alertId: 'lk0', pack: 'quick:2', label: 'خطأ' }), alTrig({ kind: 'likes', value: 5000, alertId: 'fol0', label: 'خطأ 2' })); V21().tab = 'mine'; renderPage(true) }); await p.waitForTimeout(300);
  await p.click('[data-v351audit]'); await p.waitForTimeout(300); ok(await p.locator('.q351-ar').count() === 2, 'فحص وتصحيح: يكتشف الأليرتات المربوطة بتصنيف خاطئ (2)'); if (SH) await p.screenshot({ path: SH + '/audit.png' });
  await p.evaluate(() => document.querySelectorAll('[data-v351fx]').forEach((c) => c.checked = true)); await p.click('[data-v351fix]'); await p.waitForTimeout(300);
  const T2 = await p.evaluate(() => v21Lib().trig.map((t) => [t.kind, t.alertId, t.enabled]));
  ok(T2.some((t) => t[0] === 'likes' && /^lk/.test(t[1])) && !T2.some((t) => t[1] === 'lk0' && t[0] === 'donation' && t[2]), 'التصحيح: التكبيس صار بمقطع تكبيس، والدونيشن الغلط انبدل أو توقف — بدون حذف مقاطع');
  ok(await p.evaluate(() => v71Lib().items.length) === FIX.length, 'ما انحذف أي مقطع من مقاطع المستخدمين');
  ok(!errs.length, 'بدون أخطاء ' + errs.join(' | ')); console.log(`${okN} passed, ${badN} failed`); await b.close(); process.exit(badN ? 1 : 0); })();
