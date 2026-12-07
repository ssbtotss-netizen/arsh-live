const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{ let okN=0,badN=0; const ok=(c,m)=>{ c?okN++:badN++; console.log((c?'PASS ':'FAIL ')+m) };
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--proxy-server=direct://','--proxy-bypass-list=*']}); const ctx=await b.newContext({viewport:{width:1440,height:900}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const U='http://127.0.0.1:8787/dash';
 await p.goto(U+'?b=newbuild1234'); await p.evaluate(()=>localStorage.clear()); await p.goto(U+'?b=newbuild1234'); await p.waitForTimeout(3500);
 ok(!!(await p.$('.n71'))&&!!(await p.$('.h71')),'normal creator account (not owner): new sidebar + new home');
 ok(/تجربة مجانية — متبقي 12 يوم/.test(await p.innerText(".h71-hero")),"subscription days left on the home page");
 ok(!(await p.evaluate(()=>/الباقات الجاهزة|باقة الفخامة/.test(document.body.innerText))),'old alert packs not shown');
 ok(!!(await p.$('.v28h-modal')),'welcome window: «بطوط ستريم بحلتها الجديدة!»'); await p.screenshot({path:'/tmp/v28/02_welcome.png'});
 await p.click('[data-v28h="later"]'); await p.waitForTimeout(400); ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('t.settings')||'{}').seenRel==='29.1'),'marked as seen for this release');
 await p.screenshot({path:'/tmp/v28/01_home.png'});
 ok(!!(await p.$('#nav [data-v28win]')),'Windows button at the bottom of the sidebar'); ok(!!(await p.$('.h71 [data-v28win]')),'Windows button on the home page');
 await p.click('#nav [data-v28win]'); await p.waitForTimeout(800); const t=await p.innerText('.v28w');
 ok(/1\.1\.8/.test(t)&&/85\.0 MB/.test(t)&&!!(await p.$('a.v28w-dl[href*="B6O6-Streaming-Setup.exe"]')),'download window: real version, size, direct .exe link'); await p.screenshot({path:'/tmp/v28/03_download.png'});
 await p.evaluate(()=>document.querySelectorAll('.modal').forEach(m=>m.remove()));
 await p.click('#nav [data-v71g="acct"]'); await p.waitForTimeout(300); await p.click('#nav .n71-gi [data-v71i="settings"]'); await p.waitForTimeout(700); ok(!!(await p.$('.v28-acc [data-v28win]')),'Windows button in account settings'); await p.screenshot({path:'/tmp/v28/04_account.png'});
 // مرة واحدة لكل إصدار
 await p.reload(); await p.waitForTimeout(3500); ok(!(await p.$('.v28h-modal')),'welcome does not repeat after reload/login');
 // نسخة قديمة مفتوحة
 const p2=await ctx.newPage(); await p2.goto(U+'?b=oldbuild0000'); await p2.waitForTimeout(3000); await p2.evaluate(()=>document.querySelectorAll('.modal').forEach(m=>m.remove())); await p2.evaluate(()=>document.dispatchEvent(new Event('visibilitychange'))); await p2.waitForTimeout(800);
 ok(!!(await p2.$('#v28-upd')),'old open tab detects new release and shows update bar'); await p2.screenshot({path:'/tmp/v28/05_update_bar.png'});
 const nav=p2.waitForEvent('load',{timeout:5000}).then(()=>true).catch(()=>false); await p2.click('[data-v28reload]'); ok(await nav,'update reloads the latest bundle (no manual cache clearing)');
 // صورة الواجهة لصفحة التحميل
 await p.click('#nav .n71-gi [data-v71i="settings"]').catch(()=>{}); await p.click('#nav [data-v71g="main"]'); await p.waitForTimeout(200); await p.click('#nav .n71-gi [data-v71i="home"]'); await p.waitForTimeout(900); await p.evaluate(()=>{ const t=document.getElementById('toast'); if(t) t.style.display='none' }); await p.screenshot({path:'/home/claude/najd/arsh-live/public/desktop/preview.png'});
 ok(errs.length===0,'no page errors '+errs.slice(0,3).join(' | ')); console.log(okN+' passed, '+badN+' failed'); await b.close() })();
