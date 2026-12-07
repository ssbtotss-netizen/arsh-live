// الاختبارات الإلزامية: V5 المرحلة 1-2 — Design Quality Registry + 60 تصميم ترتيب + Avatar Motion (50 إطار)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url='file:///home/claude/najd/demo/index.html?v271=0';
(async()=>{
 let pass=0, fail=0; const ok=(c,m)=>{ if(c){pass++;console.log('PASS '+m)} else {fail++;console.log('FAIL '+m);process.exitCode=1} };
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 const ctx=await b.newContext({viewport:{width:1440,height:900}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
 await p.goto(url); await p.evaluate(()=>localStorage.clear()); await p.goto(url);
 const sim=ev=>p.evaluate(ev=>window.__arsh.send({t:'sim',ev}),ev);
 // 1. السجل
 const reg=await p.evaluate(()=>({n:R6_DESIGNS.length,g:Object.keys(R6_GROUPS).map(g=>R6_DESIGNS.filter(d=>d.grp===g).length).join(','),dup:r6Audit().length,comps:new Set(R6_DESIGNS.map(d=>d.comp)).size,motions:new Set(R6_DESIGNS.map(d=>d.motion)).size,leads:new Set(R6_DESIGNS.map(d=>d.lead)).size,maxSim:Math.max(...R6_DESIGNS.flatMap((a,i)=>R6_DESIGNS.slice(i+1).map(b=>r6Similarity(a,b))))}));
 ok(reg.n===60&&reg.g==='10,10,10,10,10,10','1. 60 ranking designs in 6 groups ×10');
 ok(reg.dup===0&&reg.comps===60&&reg.maxSim<=6,'1. registry: 60 unique compositions, max similarity '+reg.maxSim+'/10, no duplicates');
 ok(reg.motions>=10&&reg.leads>=9,'1. '+reg.motions+' reorder motions and '+reg.leads+' leader effects in use');
 // 2. 50 إطاراً ببصمات مختلفة فعلياً
 const fr=await p.evaluate(()=>{ const box=document.createElement('div'); box.style.cssText='position:fixed;left:0;top:0'; document.body.appendChild(box); const sig={};
  for(const f of AF_FRAMES){ box.innerHTML=afHTML(f.id,avatar('ب'),{}); const el=box.firstElementChild; const parts=[...el.querySelectorAll('*')].map(x=>{ const cs=getComputedStyle(x), pb=getComputedStyle(x,'::before'); return x.tagName+':'+cs.animationName+':'+pb.animationName+':'+(cs.backgroundImage||'').slice(0,20)+':'+cs.borderTopStyle }).join('|'); sig[f.id]=parts }
  box.remove(); const v=Object.values(sig); return {n:AF_FRAMES.length,u:new Set(v).size,g:Object.keys(AF_GROUPS).map(g=>AF_FRAMES.filter(f=>f.grp===g).length).join(','),anim:Object.values(sig).filter(s=>/af-|r6-/.test(s)).length} });
 ok(fr.n===50&&fr.g==='10,10,10,10,10','2. 50 avatar frames in 5 groups ×10');
 ok(fr.u===50&&fr.anim===50,'2. 50 distinct structural+motion fingerprints, all animated ('+fr.u+')');
 // 3. القائمة الحقيقية + تغيير الترتيب بحركة + مؤثر التصدر
 await p.evaluate(()=>go('ranks')); await p.waitForTimeout(700);
const lay=await p.evaluate(()=>{ const w=rkW('likes'); w.rkD='r6_aUnderline'; kitReal(w); return {l:kitLay().id,id:w.id} });
 const href=await p.evaluate(([l,id])=>overlayURL(S.layouts.find(x=>x.id===l),id),[lay.l,lay.id]); const o=await ctx.newPage(); o.on('pageerror',e=>errs.push('obs '+e.message)); await o.setViewportSize({width:1280,height:720}); await o.goto(href); await o.waitForTimeout(900);
 for(let i=0;i<5;i++) await sim({id:'L'+i,type:'like',count:(5-i)*100,user:{name:'م'+i,id:'m'+i}}); await o.waitForTimeout(900);
 const names=()=>o.evaluate(()=>[...document.querySelectorAll('.r6-it')].sort((a,b)=>+a.dataset.r-+b.dataset.r).map(x=>x.querySelector('.r6-nm').textContent).join(','));
 ok((await names())==='م0,م1,م2,م3,م4','3. V5 list in OBS follows real likes order');
 await o.evaluate(()=>{ window.__anim=0; const oa=Element.prototype.animate; Element.prototype.animate=function(k,op){ if(this.classList&&this.classList.contains('r6-it')) window.__anim++; return oa.call(this,k,op) } });
 await sim({id:'L9',type:'like',count:1000,user:{name:'م4',id:'m4'}}); await o.waitForTimeout(500);
 const st=await o.evaluate(()=>({anim:window.__anim,lead:!!document.querySelector('.r6-lead,.r6-crowned'),hot:[...document.querySelectorAll('.af')].some(a=>+a.dataset.hot>0)}));
 ok((await names()).startsWith('م4,')&&st.anim>=4,'3. #5 jumps to #1 and cards animate to new places ('+st.anim+' moves)');
 ok(st.lead,'3. leader effect when a new #1 takes the top'); ok(st.hot,'3. tapper avatar energises with tapping');
 await o.waitForTimeout(900); const val=await o.evaluate(()=>document.querySelector('.r6-it[data-r="1"] .r6-v em').textContent); ok(val==='1.1K','3. counter animates to the real value ('+val+')');
 // 4. كل التصاميم الستين تعرض بدون أخطاء في OBS
 const bad=await o.evaluate(()=>{ const out=[]; const host=document.createElement('div'); host.style.cssText='position:fixed;left:0;top:0;width:960px;height:540px'; document.body.appendChild(host);
  for(const d of R6_DESIGNS){ host.innerHTML=''; const w=newWidget('rank',{rkSrc:'gifts',rkD:d.id,rkN:5,x:0,y:0,w:1,h:1}); const v=new View(w,{w:960,h:540},{data:()=>({D:{gifts:{}}}),rkDemo:true}); host.appendChild(v.el); v.refresh({D:{}},true); const n=v.el.querySelectorAll('.r6-it').length; if(n!==Math.min(5,d.maxN)) out.push(d.id+':'+n) } host.remove(); return out });
 ok(!bad.length,'4. all 60 designs render their places '+bad.join(','));
 // 5. معرض التصاميم
 await p.click('[data-rkx="designs"][data-s="likes"]'); await p.waitForTimeout(900); await p.click('[data-r6tag=""]'); await p.waitForTimeout(500);
 const g=await p.evaluate(()=>({cards:document.querySelectorAll('[data-r6card]').length,paused:document.querySelectorAll('.r6g-pv.r6-paused,.r6g-pv.dpv-still').length}));
 ok(g.cards>=76&&g.paused>=55,'5. gallery shows all designs with paused previews until hover ('+g.cards+')');
 await p.click('[data-r6tag="crown"]'); await p.waitForTimeout(300); const nc=await p.evaluate(()=>document.querySelectorAll('[data-r6card]').length); ok(nc>=10&&await p.evaluate(()=>[...document.querySelectorAll('[data-r6card]')].every(c=>R6_BY_ID[c.dataset.r6card].tags.includes('crown'))),'5. filter «تتويج» shows only coronation-tagged designs ('+nc+')');
 await p.click('[data-r6x="use"][data-id="r6_kTrophy"]'); await o.waitForTimeout(900);
 ok(await o.evaluate(()=>!!document.querySelector('.r6-kTrophy .r6-trophy')),'5. «استخدام» switches OBS to the trophy design with the same link');
 await p.click('[data-r6x="full"]'); await p.waitForTimeout(400); ok(await p.evaluate(()=>!!document.querySelector('.r6g-full')),'5. full-screen «معرض التصاميم»');
 await p.evaluate(()=>document.querySelectorAll('.modal').forEach(m=>m.remove()));
 // 6. إعدادات الإطارات: إطار لكل مركز + التطور
 await p.click('[data-rkx="motion"][data-s="likes"]'); await p.waitForTimeout(500); await p.click('[data-afslot="2"]'); await p.click('[data-afpick="lightning"]'); await p.click('[data-afx="save"]'); await o.waitForTimeout(900);
 ok(await o.evaluate(()=>!!document.querySelector('.r6-it[data-r="2"] .af-lightning')),'6. per-place frame (#2 lightning) applied in OBS');
 await p.click('[data-rkx="motion"][data-s="likes"]'); await p.waitForTimeout(400); await p.click('[data-afset="afEvo"][data-v="true"]'); await p.click('[data-afx="save"]'); await o.waitForTimeout(900);
 const evo=await o.evaluate(()=>[...document.querySelectorAll('.r6-it')].sort((a,b)=>+a.dataset.r-+b.dataset.r).map(x=>(x.querySelector('.af').className.match(/af-(\w+)/g)||[])[0]).join(','));
 ok(/af-corners/.test(evo)&&/af-lightArc/.test(evo),'6. Avatar Evolution picks frames by likes level ('+evo+')');
 // 7. نقل التصاميم القديمة بأمان
 const leg=await p.evaluate(()=>{ const w=newWidget('rank',{rkSrc:'gifts',rkDesign:'kingFlame',x:0,y:0,w:1,h:1}); const v=new View(w,{w:960,h:540},{data:SRC}); return v.el.className });
 ok(/r6-kTrophy/.test(leg),'7. legacy preset widgets map to their V5 replacement');
 // 8. الدونيشن + صوت التتويج
 await sim({id:'d1',type:'donation',provider:'test',name:'ماجد',amount:50,currency:'USD',test:true}); await p.waitForTimeout(300);
 const don=await p.evaluate(()=>rkRows({rkSrc:'don',rkN:5},SRC()).map(r=>r.name).join(',')); ok(/ماجد/.test(don),'8. donations ranking source ('+don+')');
 ok(await p.evaluate(()=>!!SND_EVENTS.rank_top&&!!window.__arsh.R().TOP),'8. «تغيّر المتصدّر» sound event + top tracking');
 // 9. الجودة والأداء
 const q=await p.evaluate(()=>{ const w=newWidget('rank',{rkSrc:'gifts',rkD:'r6_kB6O6',rkQ:'basic',x:0,y:0,w:1,h:1}); const v=new View(w,{w:960,h:540},{data:SRC,rkDemo:true}); document.body.appendChild(v.el); v.refresh(SRC(),true); const r=getComputedStyle(v.el.querySelector('.r6-d')).display; v.el.remove(); return v.el.className.includes('q-basic')+'|'+r });
 ok(q==='true|none','9. Basic quality hides heavy decorations');
 ok(!errs.length,'no page errors '+errs.slice(0,3).join(' | '));
 console.log(`\n${pass} passed, ${fail} failed`); await b.close() })();
