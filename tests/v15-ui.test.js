// V15 واجهة: أزرار الاتصال، نافذة «كيف تريد بدء الاتصال؟»، تجديد العدادات، الإعدادات والسجل
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url = 'file:///home/claude/najd/demo/index.html?v271=0';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m); process.exitCode = 1 } };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 1300, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url); await p.waitForTimeout(600);
  const bar = await p.evaluate(() => [...document.querySelectorAll('[data-ttbar] button')].map(x => x.textContent.trim()));
  ok(bar.includes('🟢 اتصال') && bar.includes('🔄 تجديد العدادات') && bar.includes('⚙️ إعدادات الاتصال'), '1. connection bar: connect + renew + settings ' + bar.join(' | '));
  await p.evaluate(() => { for (let i = 0; i < 5; i++) send({ t: 'sim', ev: { id: 'v' + i, type: 'like', user: { id: 'u' + i, name: 'u' + i }, count: 1000 } }); send({ t: 'sim', ev: { id: 'g1', type: 'gift', user: { id: 'g', name: 'g' }, gift: 'Rose', giftId: 5655, diamonds: 1, value: 10, count: 10 } }) }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => R.D.tot.likes === 5000), 'setup likes 5000');
  // تجديد التكبيس فقط من النافذة
  await p.click('[data-v15reset]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.querySelectorAll('.v15-ks input').length === 14 && document.querySelectorAll('[data-v15p]').length === 3), '2. renew window: 14 counters + 3 quick options');
  await p.click('[data-v15p="likes"]'); await p.click('[data-v15do]'); await p.waitForTimeout(400);
  const r1 = await p.evaluate(() => ({ likes: R.D.tot.likes, gifts: R.D.tot.giftCount, toast: document.getElementById('toast').textContent }));
  ok(r1.likes === 0 && r1.gifts === 10, '3. likes renewed, gifts kept ' + JSON.stringify(r1));
  ok(r1.toast.includes('تم تجديد العدادات بنجاح، ويمكنك متابعة البث دون انقطاع'), '4. success message');
  // الإعدادات + السجل
  await p.click('[data-v15cfg]'); await p.waitForTimeout(200);
  const c1 = await p.evaluate(() => ({ pol: document.querySelectorAll('input[name="v15pol"]').length, def: document.querySelector('input[name="v15pol"]:checked').value, log: document.querySelectorAll('.v15-log tr').length, txt: document.querySelector('.v15-cfg').textContent }));
  ok(c1.pol === 5 && c1.def === 'ask', '5. 5 policies, default = ask');
  ok(c1.log >= 2 && c1.txt.includes('زر تجديد العدادات') && c1.txt.includes('يدوي') && c1.txt.includes('بداية دورة العدادات الحالية'), '6. reset log shows time, counters, reason, manual, cycle start');
  await p.click('input[name="v15pol"][value="reconnect"]'); await p.click('[data-v15save]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => R.C.live.policy === 'reconnect' && R.C.live.auto === true), '7. policy saved on the server state');
  ok(await p.evaluate(() => v15Intent().then(x => x && x.mode === 'new')), '8. policy reconnect → renew automatically on manual connect');
  await p.evaluate(() => document.querySelector('.v15-modal').remove());
  // نافذة الاتصال (سياسة اسألني)
  await p.evaluate(() => send({ t: 'session-op', op: 'config', config: { policy: 'ask' } })); await p.waitForTimeout(200);
  let pr = p.evaluate(() => v15Intent().then(x => JSON.stringify(x))); await p.waitForTimeout(200);
  const ask = await p.evaluate(() => ({ h: document.querySelector('.v15-m h3')?.textContent, n: document.querySelectorAll('[data-v15o]').length }));
  ok(ask.h === 'كيف تريد بدء الاتصال؟' && ask.n === 3, '9. "how do you want to connect?" with 3 options');
  await p.click('[data-v15o="custom"]'); await p.check('[data-v15rem]'); await p.click('[data-v15go]');
  ok(JSON.parse(await pr).mode === 'custom', '10. custom choice returns chosen counters');
  await p.waitForTimeout(200); ok(await p.evaluate(() => R.C.live.policy === 'reconnect' && Array.isArray(R.C.live.rkeys) && R.C.live.rkeys.length > 0), '11. "remember my choice" stored');
  await p.evaluate(() => send({ t: 'session-op', op: 'config', config: { policy: 'ask', rkeys: [] } }));
  pr = p.evaluate(() => v15Intent().then(x => JSON.stringify(x))); await p.waitForTimeout(200); await p.click('[data-v15o="keep"]');
  ok(JSON.parse(await pr).mode === 'keep', '12. continue choice');
  pr = p.evaluate(() => v15Intent().then(x => JSON.stringify(x))); await p.waitForTimeout(200); await p.click('[data-v15x]');
  ok(await pr === 'false', '13. cancel does not connect');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(`${pass} passed, ${fail} failed`);
})();
