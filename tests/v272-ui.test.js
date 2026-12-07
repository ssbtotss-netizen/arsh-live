const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{ let okN=0,badN=0; const ok=(c,m)=>{ c?okN++:badN++; console.log((c?'PASS ':'FAIL ')+m) };
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}); const p=await b.newPage({viewport:{width:1440,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
 await p.goto('file:///home/claude/najd/demo/index.html'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{ clockOp("subathon","start"); go("subathon") }); await p.waitForTimeout(700);
 ok(await p.$$eval('.sa2-bar .sa2-b',e=>e.length)===3,'subathon page: three buttons');
 await p.screenshot({path:'/tmp/v272/01_subathon.png'});
 // الحماية
 await p.click('[data-sa2="shield"]'); await p.waitForTimeout(300); ok(!!(await p.$('.sh2')),'shield window opens');
 await p.click('[data-sh2ms="180000"]'); await p.waitForTimeout(200); await p.click('.sh2-main .m71-sw'); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>R.C.subathon.shield.on&&R.C.subathon.shield.ms===180000),'enable shield last 3 min (saved on the subathon)');
 await p.click('.sh2-adv summary'); await p.waitForTimeout(150); await p.screenshot({path:'/tmp/v272/02_shield.png',fullPage:false});
 await p.click('[data-sh2custom]'); await p.fill('[data-sh2n]','45'); await p.selectOption('[data-sh2u]','1000'); await p.click('[data-sh2set]'); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>R.C.subathon.shield.ms===45000),'custom duration 45 s'); await p.click('[data-sh2ms="180000"]'); await p.waitForTimeout(200);
 await p.evaluate(()=>document.querySelectorAll('.modal').forEach(m=>m.remove()));
 // الاختصارات
 await p.click('[data-sa2="keys"]'); await p.waitForTimeout(300); ok(!!(await p.$('.hk2-board')),'visual keyboard');
 await p.click('[data-hk2a="add"]'); await p.waitForTimeout(200); ok(await p.evaluate(()=>S.hkCapture===true),'step 1: waiting for key');
 await p.keyboard.press('F1'); await p.waitForTimeout(200); ok(await p.evaluate(()=>S.hk2e.b.combo==='F1'),'captured F1');
 await p.fill('[data-hk2f="n"]','5'); await p.dispatchEvent('[data-hk2f="n"]','change'); await p.screenshot({path:'/tmp/v272/03_editor.png'}); await p.click('[data-hk2save]'); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>hk2Set().keys.some(k=>k.combo==='F1'&&k.act==='sa_add'&&k.n===5)),'saved F1 = +5 min into the account (bots.hotkeys)');
 await p.click('.hk2 details summary'); await p.click('[data-hk2a="preset"]'); await p.waitForTimeout(300); ok(await p.evaluate(()=>hk2Set().keys.length===10),'suggested F1–F10 added without duplicating F1');
 await p.screenshot({path:'/tmp/v272/04_hotkeys.png'});
 await p.evaluate(()=>document.querySelectorAll('.modal').forEach(m=>m.remove()));
 // التنفيذ
 const r0=await p.evaluate(()=>remaining(R.C.subathon,Date.now())); await p.keyboard.press('F1'); await p.waitForTimeout(400);
 const r1=await p.evaluate(()=>remaining(R.C.subathon,Date.now())); ok(r1-r0>4.9*60000,'pressing F1 adds 5 min');
 ok(await p.$$eval('.hk2-t',e=>e.some(x=>/F1/.test(x.textContent))),'small toast for the creator'); await p.screenshot({path:'/tmp/v272/05_toast.png'});
 await p.keyboard.down('F1'); for(let i=0;i<6;i++){ await p.keyboard.down('F1') } await p.keyboard.up('F1'); await p.waitForTimeout(300);
 const r2=await p.evaluate(()=>remaining(R.C.subathon,Date.now())); ok(r2-r1<5.5*60000,'holding F1 adds once only');
 await p.evaluate(()=>{ const i=document.createElement('input'); i.id='tx'; document.body.appendChild(i) }); await p.focus('#tx'); await p.keyboard.press('F1'); await p.waitForTimeout(300);
 const r3=await p.evaluate(()=>remaining(R.C.subathon,Date.now())); ok(Math.abs(r3-r2)<2000,'no hotkeys while typing in a field'); await p.evaluate(()=>document.getElementById('tx').remove());
 // حماية + اختصار إنقاص
 await p.evaluate(()=>{ const s=R.C.subathon; s.endsAt=Date.now()+150000; roomTick(R,Date.now()); renderPage(true) }); await p.waitForTimeout(300);
 await p.keyboard.press('F5'); await p.waitForTimeout(400); const r4=await p.evaluate(()=>remaining(R.C.subathon,Date.now())); ok(r4>145000,'F5 −1 min blocked by shield at 02:30');
 ok(await p.$$eval('.hk2-t',e=>e.some(x=>/محمي/.test(x.textContent))),'toast: الوقت محمي');
 await p.click('.sa2-log summary'); await p.waitForTimeout(1700); ok(await p.$$eval('.sa2-t tr',e=>e.length)>3,'control log with key/before/after'); await p.screenshot({path:'/tmp/v272/06_log.png',fullPage:true});
 // البث: شارة + القوانين
 const ov=await p.evaluate(async()=>{ const s=R.C.subathon; s.rules.list.push(newRule("gift",{giftName:"وردة",giftId:"5655",ms:-60000,enabled:true})); roomTick(R,Date.now());
  const host=document.createElement('div'); host.style.cssText='position:fixed;inset:80px 200px auto auto;width:640px;height:520px;z-index:99999;background:#111;padding:40px'; host.id='ovt'; document.body.appendChild(host);
  const h1=document.createElement('div'); h1.style.cssText='position:relative;width:560px;height:150px;margin:0 auto 30px'; host.appendChild(h1);
  const h2=document.createElement('div'); h2.style.cssText='position:relative;width:560px;height:260px;margin:auto'; host.appendChild(h2);
  rkStage(h1,{id:"t1",type:"subathon",x:0,y:0,w:1,h:1,design:"neon",title:"السابثون"},560,150); rkStage(h2,{id:"r1",type:"srules",x:0,y:0,w:1,h:1,mode:"list",design:"royalGold"},560,260);
  await new Promise(r=>setTimeout(r,900)); const v1={el:h1}, v2={el:h2};
  return {badge:!!v1.el.querySelector('.shb.on'),lock:!!v2.el.querySelector('.rb-lk'),shieldIn:s.shieldIn} }); await p.waitForTimeout(800);
 ok(ov.shieldIn&&ov.badge,'overlay: shield badge beside the subathon timer'); ok(ov.lock,'overlay: decreasing rule shows a lock');
 await (await p.$('#ovt')).screenshot({path:'/tmp/v272/07_overlay.png'});
 ok(errs.length===0,'no page errors '+errs.slice(0,3).join(' | ')); console.log(okN+' passed, '+badN+' failed'); await b.close() })();
