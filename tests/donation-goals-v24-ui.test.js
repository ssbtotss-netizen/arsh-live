// V24 الواجهة: بطاقة هدف الدونيشن في صفحة الأهداف، التصاميم الثلاثون، الحفظ، الإعدادات، صمّم بنفسك، المكتبة
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{ const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1};
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}); const p=await (await b.newContext({viewport:{width:1440,height:1000}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const U='file:///home/claude/najd/demo/index.html?v271=0'; await p.goto(U); await p.evaluate(()=>localStorage.clear()); await p.goto(U); await p.waitForTimeout(500);
 await p.evaluate(()=>go("kgoals")); await p.waitForTimeout(900);
 const cards=await p.$$eval('[data-goalcard]',e=>e.map(x=>x.dataset.goalcard)); ok(cards.join(',')==='follow,love,gifts,likes,don','donation card added after existing goals (order kept): '+cards.join(','));
 ok(await p.$eval('[data-goalcard="don"]',e=>/هدف الدونيشن/.test(e.textContent)&&!!e.querySelector('.dg-sum')&&!!e.querySelector('.dg-mini')),'card: name, current/target, bar, %');
 ok(await p.$$eval('[data-dgdesign] option',e=>e.length)===30,'30 designs');
 await p.waitForTimeout(500); ok(await p.$eval('[data-dgpv]',e=>!!e.querySelector('.dg')),'live preview renders');
 await p.click('[data-goalcard="don"] [data-dgx="save"]'); await p.waitForTimeout(400);
 const s1=await p.evaluate(()=>({goals:S.donCfg.goals.filter(g=>g.v24).length,w:kitLay().widgets.filter(w=>w.type==="donGoal"&&w.dgCard).length,url:document.querySelector('[data-goalcard="don"] .kit-url').value}));
 ok(s1.goals===1&&s1.w===1&&/overlay/.test(s1.url),'save → goal + widget + independent link '+s1.url.slice(0,40));
 await p.selectOption('[data-dgdesign]','dg_water'); await p.waitForTimeout(300); ok(await p.evaluate(()=>dgW().design)==='dg_water','design change');
 ok(await p.evaluate(()=>dgGoal().id===dgW().goalId),'design change keeps the same goal (no reset)');
 // الإعدادات
 await p.click('[data-goalcard="don"] [data-dgx="cfg"]'); await p.waitForTimeout(300); ok(await p.$$eval('[data-dgtab]',e=>e.length)===4,'settings tabs');
 const pres=await p.$$eval('[data-dgamt]',e=>e.map(x=>x.dataset.dgamt).join(',')); ok(pres==='10,20,50,100,200,300,500,1000,2000,5000','presets: '+pres);
 ok(!(await p.$$eval('[data-dgg="currency"] option',e=>e.map(x=>x.value))).includes('SAR'),'no SAR (official currency USD)');
 await p.click('[data-dgamt="500"]'); await p.waitForTimeout(250); ok(await p.evaluate(()=>dgGoal().target)===500,'preset sets target');
 await p.click('[data-dgtab="seq"]'); await p.waitForTimeout(200); await p.check('[data-dgg="seq"]'); await p.waitForTimeout(200); ok(await p.evaluate(()=>dgGoal().seq===true),'sequential goals on');
 await p.click('[data-dgtab="fx"]'); await p.waitForTimeout(200); ok(await p.$$eval('[data-dgmile]',e=>e.length)===4,'milestones 25/50/75/100');
 await p.click('[data-dgtab="look"]'); await p.waitForTimeout(200); ok(await p.$('[data-dgw="dgCurC"]')&&await p.$('[data-dgw="dgFill"]')&&await p.$('[data-dgw="dgShowRem"]'),'customization: colors, fill mode, show/hide');
 await p.evaluate(()=>document.querySelectorAll('.modal').forEach(m=>m.remove()));
 // صمّم بنفسك
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR42mP8z8DwnwEIGBkYGBgYGQAb9gP7m5eBqQAAAABJRU5ErkJggg==','base64');
 await p.setInputFiles('[data-dgupload]',{name:'car.png',mimeType:'image/png',buffer:png}); await p.waitForTimeout(800);
 const im=await p.evaluate(()=>({d:dgW().design,img:(dgW().dgImg||'').slice(0,15)})); ok(im.d==='dg_diy'&&/^data:image/.test(im.img),'DIY upload → image goal '+JSON.stringify(im));
 // التعبئة تعتمد على النسبة: محاكاة دونيشن حقيقي محلي
 await p.evaluate(()=>{ dgW().design="dg_gold"; save(); }); await p.evaluate(()=>go("kgoals")); await p.waitForTimeout(600);
 const pc=await p.evaluate(()=>{ const box=document.createElement('div'); document.body.appendChild(box); const w={...dgW(),id:'tt'}; const v=new View(w,{w:900,h:260},{data:SRC}); box.appendChild(v.el); v.refresh(SRC(),true); const f=v.el.querySelector('.dg-fill'); return {w:f&&f.style.width,cur:v.el.querySelector('.dg-c')&&v.el.querySelector('.dg-c').textContent} }); ok(pc.w!=null,'real-progress fill width '+JSON.stringify(pc));
 // المكتبة
 await p.evaluate(()=>{ S.libTab="dgoal"; go("library") }); await p.waitForTimeout(800); for(const c of await p.$$('[data-dglpv]')) await c.scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
 const L=await p.$$eval('[data-dglpv]',e=>({n:e.length,empty:e.filter(x=>!x.querySelector('.dg')).map(x=>x.dataset.dglpv)})); ok(L.n===30&&L.empty.length===0,'library tab: 30 live previews '+L.empty.join(','));
 ok(errs.length===0,'no page errors '+errs.slice(0,3).join(' | '));
 await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(600); await p.screenshot({path:'/tmp/v21/dg_lib.png'}); await p.evaluate(()=>go("kgoals")); await p.waitForTimeout(1200); await p.screenshot({path:'/tmp/v21/dg_page.png',fullPage:false});
 await b.close() })();
