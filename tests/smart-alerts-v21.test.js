// V21 الأليرتات الذكية: الأقسام، «استخدام» ← «متى تريد تشغيل هذا الأليرت؟»، الحفظ، أليرتاتي المفعلة، التجربة، لوحة التحكم
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{
 const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1};
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const p=await (await b.newContext({viewport:{width:1440,height:1000}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const U='file:///home/claude/najd/demo/index.html?v271=0'; await p.goto(U); await p.evaluate(()=>localStorage.clear()); await p.goto(U);
 await p.click('.nav [data-go="salerts"]'); await p.waitForTimeout(700);
 const secs=await p.$$eval('[data-v21sec]',e=>e.map(x=>x.dataset.v21sec)); ok(secs.length===12&&secs.includes('coins')&&secs.includes('strong')&&secs.includes('favs'),'library sections: '+secs.join(','));
 const cards=await p.$$('[data-v21use]'); ok(cards.length>0,'cards with «استخدام»: '+cards.length);
 ok(await p.$('[data-v21pv]')&&await p.$('[data-v21snd]')&&await p.$('[data-v21cus]')&&await p.$('[data-v21fav]'),'card buttons: preview / sound / customize / favorite');
 ok(await p.$$eval('[data-v21ctl]',e=>e.length)===6,'live control panel (6 buttons)');
 const id=await p.getAttribute('[data-v21use]','data-v21use');
 await p.click(`[data-v21use="${id}"]`); await p.waitForTimeout(300);
 ok(/متى تريد تشغيل هذا الأليرت/.test(await p.textContent('.v21-modal')),'use → «متى تريد تشغيل هذا الأليرت؟» directly (no page change)');
 ok(await p.$$eval('.v21-kind',e=>e.length)===8,'8 event kinds');
 await p.click('.v21-kind[data-v="donation"]'); await p.waitForTimeout(100);
 const dp=await p.$$eval('[data-v21set="value"]',e=>e.map(x=>x.dataset.v)); ok(dp.join(',')==='2,5,10,20,30,40,50,100,200,300,500,1000','donation presets');
 await p.click('[data-v21set="value"][data-v="100"]'); await p.waitForTimeout(80); await p.click('[data-v21save]'); await p.waitForTimeout(300);
 let T=await p.evaluate(()=>S.bots.alerts.lib.trig); ok(T.length===1&&T[0].kind==="donation"&&T[0].value===100&&T[0].mode==="min"&&T[0].alertId,'saved: donation ≥ $100');
 // نفس الأليرت لنوع آخر (كوينز 5000 كومبو)
 await p.click(`[data-v21use="${id}"]`); await p.waitForTimeout(250); await p.click('.v21-kind[data-v="coins"]'); await p.waitForTimeout(80);
 ok((await p.$$eval('[data-v21set="value"]',e=>e.length))===12,'coins presets (12)');
 await p.click('[data-v21set="value"][data-v="5000"]'); await p.selectOption('[data-v21in="scope"]','combo'); await p.waitForTimeout(100);
 await p.click('[data-v21adv] summary'); await p.selectOption('[data-v21in="prio"]','9'); await p.click('[data-v21save]'); await p.waitForTimeout(300);
 T=await p.evaluate(()=>S.bots.alerts.lib.trig); ok(T.length===2&&T[1].kind==="coins"&&T[1].value===5000&&T[1].scope==="combo"&&T[1].prio===9,'same alert, second rule: coins 5000 combo, priority 9');
 // هدية بالاسم (بدون ربط) + العدد
 await p.click(`[data-v21use="${id}"]`); await p.waitForTimeout(250); await p.click('.v21-kind[data-v="gift"]'); await p.waitForTimeout(80);
 const hasCat=await p.$('.v21-gift'); if(hasCat){ await p.click('.v21-gift') } else { await p.fill('[data-v21gname]','Rose'); await p.click('[data-v21gadd]') } await p.waitForTimeout(80);
 await p.fill('[data-v21in="count"]','30'); await p.click('[data-v21save]'); await p.waitForTimeout(300);
 T=await p.evaluate(()=>S.bots.alerts.lib.trig); ok(T.length===3&&T[2].kind==="gift"&&T[2].gifts.length===1&&T[2].count===30,'gift rule × 30');
 // أليرتاتي المفعلة
 await p.click('[data-v21tab="active"]'); await p.waitForTimeout(250);
 const rows=await p.$$eval('.v21-tr:not(.v21-th)',e=>e.map(x=>x.innerText.replace(/\s+/g,' '))); ok(rows.length===3&&/\$100 فأكثر/.test(rows[0])&&/5,000 كوين فأكثر \(كومبو\)/.test(rows[1])&&/× 30/.test(rows[2]),'active table rows: '+rows.map(r=>r.slice(0,60)).join(' | '));
 await p.click(`[data-v21on="${T[0].id}"]`); await p.waitForTimeout(200); ok(await p.evaluate(()=>S.bots.alerts.lib.trig[0].enabled===false),'disable from table');
 await p.click(`[data-v21edit="${T[1].id}"]`); await p.waitForTimeout(200); await p.click('[data-v21set="value"][data-v="10000"]'); await p.click('[data-v21save]'); await p.waitForTimeout(250);
 ok(await p.evaluate(()=>S.bots.alerts.lib.trig[1].value===10000&&S.bots.alerts.lib.trig.length===3),'edit value in place');
 p.once('dialog',d=>d.accept()); await p.click(`[data-v21del="${T[2].id}"]`); await p.waitForTimeout(250); ok(await p.evaluate(()=>S.bots.alerts.lib.trig.length===2),'delete rule');
 // حفظ بعد إعادة التحميل
 await p.reload(); await p.waitForTimeout(500); ok(await p.evaluate(()=>(S.bots.alerts.lib.trig||[]).length===2),'rules persist after reload');
 // التجربة
 await p.click('.nav [data-go="salerts"]'); await p.waitForTimeout(300); await p.click('[data-v21tab="test"]'); await p.waitForTimeout(300);

 ok(await p.$('#v21-pv')!==null&&/لا تُحتسب دعماً/.test(await p.textContent('#pg')),'test tab with preview + clear test label');
 ok(errs.length===0,'no page errors '+errs.slice(0,3).join(' | '));
 await p.screenshot({path:'/tmp/v21/test.png'}); await p.click('[data-v21tab="lib"]'); await p.waitForTimeout(400); await p.screenshot({path:'/tmp/v21/lib.png'});
 await p.click(`[data-v21cus="${id}"]`); await p.waitForTimeout(300); await p.click('.v21-kind[data-v="donation"]'); await p.waitForTimeout(150); await p.screenshot({path:'/tmp/v21/modal.png'});
 await p.keyboard.press('Escape'); await p.evaluate(()=>document.querySelectorAll('.modal').forEach(m=>m.remove())); await p.click('[data-v21tab="active"]'); await p.waitForTimeout(250); await p.screenshot({path:'/tmp/v21/active.png'});
 await b.close() })();
