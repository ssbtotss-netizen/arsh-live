// الاختبارات الإلزامية: تطوير الاستوديو (الجزء 2) — الأهداف + مكتبة الأليرتات + الإجراءات والشاشات
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url='file:///home/claude/najd/demo/index.html?v271=0';
(async()=>{
 let pass=0, fail=0; const ok=(c,m)=>{ if(c){pass++;console.log('PASS '+m)} else {fail++;console.log('FAIL '+m);process.exitCode=1} };
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 const ctx=await b.newContext({viewport:{width:1440,height:900}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
 await p.goto(url); await p.evaluate(()=>localStorage.clear()); await p.goto(url);
 const sim=ev=>p.evaluate(ev=>window.__arsh.send({t:'sim',ev}),ev);
 const obsOf=async(lay,wid)=>{ const href=await p.evaluate(([l,id])=>overlayURL(S.layouts.find(x=>x.id===l)||kitLay(),id),[lay,wid]); const o=await ctx.newPage(); o.on('pageerror',e=>errs.push('obs '+e.message)); await o.setViewportSize({width:1280,height:720}); await o.goto(href); await o.waitForTimeout(700); return o };

 // 1. صفحة الأهداف
 await p.evaluate(()=>go('kgoals')); await p.waitForTimeout(700);
 const cards=await p.evaluate(()=>[...document.querySelectorAll('[data-goalcard]')].map(c=>c.dataset.goalcard).join(',')); ok(cards==='follow,love,gifts,likes,don','1. goal cards incl. V24 donation ('+cards+')');
 await p.click('[data-gx="save"][data-s="follow"]'); await p.click('[data-gx="save"][data-s="love"]'); await p.waitForTimeout(300);
 const ids=await p.evaluate(()=>({f:goalW('follow').id,l:goalW('love').id,lay:kitLay().id}));
 const of=await obsOf(ids.lay,ids.f), ol=await obsOf(ids.lay,ids.l);
 for(let i=0;i<4;i++) await sim({id:'gf'+i,type:'follow',user:{name:'ف'+i,id:'gf'+i}});
 await sim({id:'hm1',type:'gift',giftId:7934,gift:'Heart Me',diamonds:1,count:5,value:5,repeatEnd:true,user:{name:'س',id:'s1'}});
 await sim({id:'rs1',type:'gift',giftId:5655,gift:'Rose',diamonds:1,count:9,value:9,repeatEnd:true,user:{name:'س',id:'s1'}}); await of.waitForTimeout(900);
 const fv=await of.evaluate(()=>document.querySelector('.kg-v').textContent+'/'+document.querySelector('.kg-tg').textContent); const lv=await ol.evaluate(()=>document.querySelector('.kg-v').textContent);
 ok(fv==='4/100','2. follow goal counts real follows in OBS ('+fv+')'); ok(lv==='5','2. «أحبني» counts only Heart Me ('+lv+', roses ignored)');
 // 3. الإعدادات + الوصول + الزيادة التلقائية
 await p.click('[data-gx="cfg"][data-s="follow"]'); await p.waitForTimeout(300); await p.fill('[data-goalmodal] [data-gf="gTarget"]','5'); await p.fill('[data-goalmodal] [data-gf="gStep"]','5'); await p.fill('[data-goalmodal] [data-gf="gTitle"]','هدف الليلة'); await p.click('[data-gx="cfgsave"][data-s="follow"]'); await of.waitForTimeout(800);
 await sim({id:'gf9',type:'follow',user:{name:'ج',id:'gf9'}}); await of.waitForTimeout(800);
 const f2=await of.evaluate(()=>document.querySelector('.kg-t').textContent+'|'+document.querySelector('.kg-v').textContent+'/'+document.querySelector('.kg-tg').textContent); ok(f2==='هدف الليلة|5/10','3. title + target saved; reaching 5 auto-raises to 10 ('+f2+')');
 // 4. ابدأ من الصفر لا يمسح البيانات
 const fol0=await p.evaluate(()=>window.__arsh.R().D.tot.follows); await p.click('[data-gx="cfg"][data-s="follow"]'); await p.waitForTimeout(300); await p.click('[data-gx="zero"][data-s="follow"]'); await of.waitForTimeout(800);
 const f3=await of.evaluate(()=>document.querySelector('.kg-v').textContent), fol1=await p.evaluate(()=>window.__arsh.R().D.tot.follows); ok(f3==='0'&&fol1===fol0,'4. «ابدأ من الصفر» resets the goal only (follows still '+fol1+')');
 // 5. الأشكال + «صمّم بنفسك» من صورة
 await p.selectOption('[data-gshape="follow"]','heart'); await of.waitForTimeout(700); ok(await of.evaluate(()=>!!document.querySelector('.kgs-heart .kg-lvl')),'5. shape picker → heart');
 const png='iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAGklEQVQYV2NkYGD4z0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC';
 await p.setInputFiles('[data-gupload="likes"]',{name:'cup.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')}); await p.waitForTimeout(600);
 const lk=await p.evaluate(()=>{ const w=goalW('likes'); return w.gShape+'|'+/^data:image\/png/.test(w.gImg||'') }); ok(lk==='image|true','5. «صمّم بنفسك» stores the uploaded image as the goal shape');
 const oi=await obsOf(ids.lay,await p.evaluate(()=>goalW('likes').id)); ok(await oi.evaluate(()=>!!document.querySelector('.kgs-image .kg-im img')),'5. OBS renders the custom image fill');
 // 6. التجربة لا تحفظ
 const d0=await p.evaluate(()=>JSON.stringify(window.__arsh.R().D.tot)); await p.click('[data-gx="demo"][data-s="love"]'); await ol.waitForTimeout(3000);
 const lv2=+(await ol.evaluate(()=>document.querySelector('.kg-v').textContent)); ok(lv2>5&&d0===await p.evaluate(()=>JSON.stringify(window.__arsh.R().D.tot)),'6. goal ▶ demo fills in OBS ('+lv2+') without touching data');

 // 7. مكتبة الأليرتات → نموذج إجراء معبّأ
 await p.evaluate(()=>go('alib')); await p.waitForTimeout(900);
 const n=await p.evaluate(()=>document.querySelectorAll('[data-alibuse]').length); ok(n>10,'7. alert library grid ('+n+' alerts) with hover preview hooks');
 const first=await p.evaluate(()=>{ const b=document.querySelector('[data-alibuse]'); return b.dataset.alibuse }); await p.click(`[data-alibuse="${first}"]`); await p.waitForTimeout(400); await p.click(`[data-v21act="${first}"]`); await p.waitForTimeout(400); /* V21: «استخدام» يفتح النافذة الذكية — والإجراء المتقدم من زرها */
 const pre=await p.evaluate(()=>{ const m=document.querySelector('.alib-m'); const v=k=>m.querySelector(`[data-af2="${k}"]`).value; return {name:v('name'),dur:v('dur'),scr:v('screen')} });
 ok(!!pre.name&&+pre.dur>0&&pre.scr==='__new','7. form auto-filled with name + duration; screen defaults to new '+JSON.stringify(pre));
 await p.selectOption('.alib-m [data-af2="ttype"]','gift'); await p.fill('.alib-m [data-af2="tval"]','Rose'); await p.fill('.alib-m [data-af2="group"]','الورود'); await p.fill('.alib-m [data-af2="ucd"]','30'); await p.click('.alib-m [data-af2="tts"]');
 await p.click('[data-alibsave]'); await p.waitForTimeout(700);
 const rule=await p.evaluate(()=>{ const r=S.bots.actions[S.bots.actions.length-1]; return {pg:S.page,name:r.name,t:r.trigger.type,g:r.trigger.giftId,grp:r.group,ucd:r.userCooldownSec,scr:!!actScreens().find(x=>x.w.id===r.screen),acts:r.actions.map(a=>a.t).join(','),aid:r.actions[0].alertId} });
 ok(rule.pg==='actions'&&rule.t==='gift'&&rule.g==='Rose'&&rule.grp==='الورود'&&rule.ucd===30&&rule.scr&&rule.acts==='alert,tts'&&rule.aid===first,'8. saved rule (trigger, group, per-user cooldown, new screen, alert+TTS) '+JSON.stringify(rule));
 // 9. التشغيل الحقيقي على الشاشة + انتظار لكل مستخدم
 const scr=await p.evaluate(()=>{ const r=S.bots.actions[S.bots.actions.length-1]; const it=actScreens().find(x=>x.w.id===r.screen); return {lay:it.l.id,id:it.w.id} });
 const os=await obsOf(scr.lay,scr.id); await os.evaluate(()=>{ window.__ab=[]; const o=View.prototype.aboxPush; View.prototype.aboxPush=function(items){ window.__ab.push(...items.map(i=>i.alertId+'|'+(i.screen||'')+'|'+(i.vars&&i.vars.display_name))); return o.call(this,items) } });
 await sim({id:'ar1',type:'gift',giftId:5655,gift:'Rose',diamonds:1,count:1,value:1,repeatEnd:true,user:{name:'عبير',id:'ab1'}}); await sim({id:'ar2',type:'gift',giftId:5655,gift:'Rose',diamonds:1,count:1,value:1,repeatEnd:true,user:{name:'عبير',id:'ab1'}}); await sim({id:'ar3',type:'gift',giftId:5655,gift:'Rose',diamonds:1,count:1,value:1,repeatEnd:true,user:{name:'نوف',id:'ab2'}}); await os.waitForTimeout(700);
 const got=await os.evaluate(()=>window.__ab); ok(got.length===2&&got[0].startsWith(first+'|'+scr.id+'|عبير')&&got[1].includes('نوف'),'9. Rose → alert on its screen; same user blocked by 30s per-user cooldown ('+JSON.stringify(got)+')');
 // 10. أدوات صفحة الإجراءات
 await p.fill('[data-actq]','لا يوجد'); await p.waitForTimeout(300); const none=await p.evaluate(()=>document.querySelectorAll('.act-rule').length); await p.fill('[data-actq]',''); await p.waitForTimeout(300);
 await p.click('[data-actfilter="g:الورود"]'); await p.waitForTimeout(300); const g1=await p.evaluate(()=>document.querySelectorAll('.act-rule').length);
 ok(none===0&&g1===1,'10. search + group filter on the actions list');
 const st=await p.evaluate(()=>[...document.querySelectorAll('.act-tools ~ .card table tr')].length); ok(st>=2,'10. screens table with link/status/rules count');
 await p.click(`[data-scrtoggle="${scr.id}"]`); await p.waitForTimeout(600); await sim({id:'ar4',type:'gift',giftId:5655,gift:'Rose',diamonds:1,count:1,value:1,repeatEnd:true,user:{name:'هند',id:'ab3'}}); await os.waitForTimeout(600);
 ok((await os.evaluate(()=>window.__ab.length))===2||(await os.evaluate(()=>document.querySelectorAll('.ab-item,.abx').length))===0,'10. paused screen ignores new alerts');
 ok(!errs.length,'no page errors '+errs.slice(0,3).join(' | '));
 console.log(`\n${pass} passed, ${fail} failed`); await b.close() })();
