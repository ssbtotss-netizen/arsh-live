// V23: القوانين المتبدلة — التبديل المستمر بلا فراغ، الجدول، المدد، العشوائي، إظهار القانون عند الدعم، المكتبة، الربط أسفل المؤقت
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{ const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1};
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}); const p=await (await b.newContext({viewport:{width:1440,height:1000}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const U='file:///home/claude/najd/demo/index.html?v271=0'; await p.goto(U); await p.evaluate(()=>localStorage.clear()); await p.goto(U); await p.waitForTimeout(500);
 const T=await p.evaluate(()=>[rrTime(5000),rrTime(30000),rrTime(60000),rrTime(180000),rrTime(300000),rrTime(120000),rrTime(90000),rrTime(-60000),rrTime(3600000)]);
 ok(T.join('|')==='+5 ثوانٍ|+30 ثانية|+دقيقة|+3 دقائق|+5 دقائق|+دقيقتان|+دقيقة و30 ثانية|−دقيقة|+ساعة','Arabic time text: '+T.join(' | '));
 const S1=await p.evaluate(()=>{ const it=[1,2,3,4,5].map(i=>({id:"r"+i})); const w={rrCount:1,rrDur:5,rrDurs:{r2:10}}; const seq=[]; for(let t=0;t<30000;t+=1000){ seq.push(rrSchedule(w,it,1e12-(1e12%30000)+t).items[0].id) } const w2={rrCount:2,rrDur:3}; const pg=rrSchedule(w2,it,0).items.length;
  const wr={rrCount:1,rrDur:3,rrOrder:"random"}; const a=[],c=[]; for(let t=0;t<15000;t+=3000){ a.push(rrSchedule(wr,it,6e11+t).items[0].id); c.push(rrSchedule(wr,it,6e11+t).items[0].id) } return {seq:seq.join(''),pg,rand:a.join(','),same:a.join()===c.join(),uniq:new Set(a).size} });
 ok(/r1{5}r2{10}r3{5}r4{5}r5{5}/.test(S1.seq.replace(/r(\d)/g,'r$1')) || S1.seq.includes('r2r2r2r2r2r2r2r2r2r2'),'per-rule duration (r2 = 10s): '+S1.seq.slice(0,60)); ok(S1.pg===2,'two rules per page'); ok(S1.same&&S1.uniq===5,'random order: deterministic per cycle, every rule shown: '+S1.rand);
 // المكتبة
 await p.evaluate(()=>{ S.libTab="rrot"; go("library") }); await p.waitForTimeout(1500);
 const n=await p.$$eval('[data-rrpv]',e=>e.length); ok(n===20,'20 designs in library tab «قوانين السابثون المتبدلة»: '+n);
 const tab=await p.$eval('[data-libtab="rrot"]',e=>e.textContent); ok(/المتبدلة \(20\)/.test(tab),'library tab: '+tab);
 for(const c of await p.$$('[data-rrpv]')) await c.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
 const pv=await p.$$eval('[data-rrpv]',e=>e.map(x=>({id:x.dataset.rrpv,t:(x.querySelector('.rr-row')||{}).textContent||''}))); const empty=pv.filter(x=>!x.t.trim()); ok(empty.length===0,'every preview shows a real rule row '+empty.map(x=>x.id).join(','));
 const shapes=await p.$$eval('[data-rrpv] .rr-row',e=>new Set(e.map(x=>{ const s=getComputedStyle(x); return [s.backgroundImage.slice(0,40),s.backgroundColor,s.borderRadius,s.clipPath.slice(0,20),s.borderTopWidth].join('|') })).size); ok(shapes>=18,'designs differ in material/shape (distinct computed styles): '+shapes);
 // استخدام → ودجت جديد mode rrot
 await p.click('[data-rruse="rr_goldBar"]'); await p.waitForTimeout(300); const W=await p.evaluate(()=>L().widgets.filter(w=>w.type==="srules"&&w.mode==="rrot").map(w=>({id:w.id,d:w.rrDesign}))); ok(W.length===1&&W[0].d==="rr_goldBar",'use → rotating rules widget');
 // التبديل المستمر في الاستوديو بدون فراغ
 await p.evaluate(id=>{ const w=findW(id); w.rrDur=1; w.rrSpeed=1; save(); S.sel=id; go("studio") },W[0].id); await p.waitForTimeout(800);
 const samp=await p.evaluate(async id=>{ const seen=new Set(); let blank=0, n=0; const t0=Date.now(); while(Date.now()-t0<4200){ const st=document.querySelector(`.stage [data-id="${id}"] .rr-stage, #stage .rr-stage`); const txt=st?[...st.querySelectorAll('.rr-pg')].map(x=>x.textContent).join('|'):''; if(!txt.trim()) blank++; else seen.add(st.querySelector('.rr-pg:last-child').textContent); n++; await new Promise(r=>setTimeout(r,40)) } return {blank,n,seen:[...seen]} },W[0].id);
 ok(samp.seen.length>=3&&samp.blank===0,`continuous rotation, no blank frame (${samp.n} samples, ${samp.seen.length} different rules)`);
 ok(await p.$('.rrp')!==null,'studio props: rotating rules panel');
 // المدة والإعدادات تُحفظ
 await p.click('[data-rrdur="10"]'); await p.waitForTimeout(200); await p.selectOption('[data-rrf="rrCount"]','2'); await p.waitForTimeout(200); await p.selectOption('[data-rrf="rrTr"]','wave'); await p.waitForTimeout(200);
 await p.reload(); await p.waitForTimeout(600); const sv=await p.evaluate(id=>{ const w=findW(id); return [w.rrDur,w.rrCount,w.rrTr].join(',') },W[0].id); ok(sv==='10,2,wave','settings persist after reload: '+sv);
 // السحب والإفلات
 await p.evaluate(id=>{ S.sel=id; go("studio") },W[0].id); await p.waitForTimeout(500); const before=await p.$$eval('[data-rrit]',e=>e.map(x=>x.dataset.rrit));
 if(before.length>=2){ await p.evaluate(([a,z])=>{ const src=document.querySelector(`[data-rrit="${a}"]`), dst=document.querySelector(`[data-rrit="${z}"]`), dt=new DataTransfer(); src.dispatchEvent(new DragEvent("dragstart",{bubbles:true,dataTransfer:dt})); dst.dispatchEvent(new DragEvent("dragover",{bubbles:true,cancelable:true,dataTransfer:dt})); dst.dispatchEvent(new DragEvent("drop",{bubbles:true,cancelable:true,dataTransfer:dt})) },[before[before.length-1],before[0]]); await p.waitForTimeout(300); const ids=await p.evaluate(id=>findW(id).rrIds,W[0].id); ok(ids&&ids[0]===before[before.length-1],'drag & drop reorder: '+before.join(',')+' → '+(ids||[]).join(',')) } else ok(false,'need rules');
 // إظهار القانون عند الدعم: عرض فقط بلا تغيير للمؤقت
 const hit=await p.evaluate(async id=>{ const box=document.createElement("div"); document.body.appendChild(box); const v=new View({...findW(id),id:"t_hit"},{w:640,h:120},{data:SRC,mute:true}); box.appendChild(v.el); v.refresh(SRC(),true); const sa=JSON.stringify([R.C.subathon.remainingMs,R.C.subathon.endsAt,R.C.subathon.totalAddedMs]); const it=v.rrItems.find(x=>x.ms>0); v.ruleHit({ruleId:it.rid||it.id,kind:"gift",deltaMs:it.ms}); v.ruleHit({ruleId:it.rid||it.id,kind:"gift",deltaMs:it.ms}); await new Promise(r=>setTimeout(r,900)); const t=v.el.querySelector('.rr-hit'); return {txt:t?t.textContent:'',same:sa===JSON.stringify([R.C.subathon.remainingMs,R.C.subathon.endsAt,R.C.subathon.totalAddedMs])} },W[0].id);
 ok(/تمت إضافة/.test(hit.txt)&&/×2/.test(hit.txt),'support arrival shows actual added time (grouped ×2): '+hit.txt); ok(hit.same,'hit display does not change the subathon timer');
 // الربط أسفل المؤقت
 const sn=await p.evaluate(id=>{ const w=findW(id); const t=L().widgets.find(x=>x.type==="subathon")||addWidget("subathon",{}); S.saW=t.id; rrSnap(w); return {ok:Math.abs(w.x-t.x)<1e-6&&Math.abs(w.w-t.w)<1e-6&&w.y>=t.y+t.h&&w.y<t.y+t.h+.02, att:w.rrAttach===t.id} },W[0].id); ok(sn.ok&&sn.att,'attach under subathon timer: same width, directly below');
 // قسم السابثون
 await p.evaluate(()=>go("subathon")); await p.waitForTimeout(500); ok(/القوانين المتبدلة تلقائياً/.test(await p.textContent('#pg')),'rotating rules card in subathon section');
 // الشفافية: نص فقط
 const tx=await p.evaluate(id=>{ const w=findW(id); w.rrTextOnly=true; refreshView(w); const v=[...liveViews].find(x=>x.w&&x.w.id===id)||null; return true },W[0].id); 
 ok(errs.length===0,'no page errors '+errs.slice(0,3).join(' | '));
 await p.evaluate(()=>{ S.libTab="rrot"; go("library") }); await p.waitForTimeout(1500); for(const c of (await p.$$('[data-rrpv]')).slice(0,9)) await c.scrollIntoViewIfNeeded(); await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(900); await p.screenshot({path:'/tmp/v21/rr.png'});
 await b.close() })();
