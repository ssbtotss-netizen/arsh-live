// الاختبارات الإلزامية: تطوير الاستوديو — التراكبات + التصنيفات + شريط الاتصال
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url='file:///home/claude/najd/demo/index.html';
(async()=>{
 let pass=0, fail=0; const ok=(c,m)=>{ if(c){pass++;console.log('PASS '+m)} else {fail++;console.log('FAIL '+m);process.exitCode=1} };
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 const ctx=await b.newContext({viewport:{width:1440,height:900}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
 await p.goto(url); await p.evaluate(()=>localStorage.clear()); await p.goto(url);
 const sim=ev=>p.evaluate(ev=>window.__arsh.send({t:'sim',ev}),ev);
 const obs=async wid=>{ const href=await p.evaluate(id=>{ const l=kitLay(); const w=[...Object.values(S.kitV||{}),...Object.values(S.rkV||{}),...l.widgets].find(x=>x.id===id); if(w&&!kitIsReal(w)) kitReal(w); return overlayURL(kitLay(),id) },wid); const o=await ctx.newPage(); o.on('pageerror',e=>errs.push('obs '+e.message)); await o.setViewportSize({width:1280,height:720}); await o.goto(href); await o.waitForTimeout(700); return o };

 // 1. شريط الاتصال العلوي
 await p.evaluate(()=>go('home')); await p.waitForTimeout(300);
 const tb=await p.evaluate(()=>{ const b=document.querySelector('[data-ttbar]'); return b&&!!b.querySelector('input[data-set="tiktok"]')&&!!b.querySelector('[data-tiktok]')&&b.textContent });
 ok(!!tb&&/وضع التجربة|غير متصل/.test(tb),'1. TikTok bar with username + اتصال and real status ('+String(tb).trim().slice(0,30)+')');
 await p.fill('[data-ttbar] input','b6o6_test'); await p.dispatchEvent('[data-ttbar] input','change'); await p.waitForTimeout(200);
 ok(await p.evaluate(()=>S.settings.tiktok==='b6o6_test'),'1. username saved from the top bar');

 // 2. صفحة التراكبات
 await p.evaluate(()=>go('overlays')); await p.waitForTimeout(800);
 const cards=await p.evaluate(()=>[...document.querySelectorAll('[data-kitcard]')].map(c=>c.dataset.kitcard));
 ok(cards.length===14&&['wow','follow','like','join','share','gift','jar','ticker','hearts','fireworks','brb','neon','fcount'].every(k=>cards.includes(k)),'2. 14 overlay cards incl. WOW ('+cards.join(',')+')');
 const btns=await p.evaluate(()=>[...document.querySelectorAll('[data-kitcard]')].every(c=>c.querySelector('[data-kitx="cfg"]')&&c.querySelector('[data-kitx="save"]')&&c.querySelector('[data-kitx="demo"]')&&c.querySelector('[data-kitx="copy"]')&&c.querySelector('.kit-url')));
 ok(btns,'2. every card has settings / save / ▶ / link / copy');
 const ids=await p.evaluate(()=>{ const l=kitLay(); return {follow:kitW('follow').id,like:kitW('like').id,jar:kitW('jar').id,gift:kitW('gift').id,hearts:kitW('hearts').id,lay:l.id,act:S.active,n:L().widgets.length} });
 ok(ids.lay!==ids.act&&await p.evaluate(()=>!S.layouts.some(l=>l.kit)),'2. overlays live in their own scene, created only on first save (main layout untouched)');
 const u0=await p.evaluate(()=>document.querySelector('[data-kiturl="follow"]').value); await p.click('[data-kitx="save"][data-k="follow"]'); await p.waitForTimeout(300); const u1=await p.evaluate(()=>document.querySelector('[data-kiturl="follow"]').value);
 ok(!u0&&/overlay/.test(u1)&&await p.evaluate(()=>S.layouts.filter(l=>l.kit).length===1&&kitLayReal().widgets.length===1),'2. «حفظ» creates the real link (1 widget saved, others stay virtual)');

 // 3. تنبيه متابعة حقيقي في OBS
 const of=await obs(ids.follow);
 await sim({id:'f1',type:'follow',user:{name:'منيرة',id:'uf1'}}); await of.waitForTimeout(900);
 const fa=await of.evaluate(()=>{ const a=document.querySelector('.kit-follow .kt-al'); return a?a.querySelector('.kt-nm').textContent+'|'+a.querySelector('.kt-badge').textContent:'' });
 ok(/منيرة\|متابع جديد/.test(fa),'3. real follow alert in OBS ('+fa+')');

 // 4. التجربة لا تلمس البيانات
 const before=await p.evaluate(()=>({f:window.__arsh.R().D.tot.follows,h:window.__arsh.R().H.length,g:window.__arsh.R().D.tot.gifts}));
 await p.click('[data-kitx="demo"][data-k="follow"]'); await of.waitForTimeout(500); await of.waitForTimeout(5200);
 const demoSeen=await of.evaluate(()=>!!document.querySelector('.kit-follow .kt-al')||window.__seen);
 const after=await p.evaluate(()=>({f:window.__arsh.R().D.tot.follows,h:window.__arsh.R().H.length,g:window.__arsh.R().D.tot.gifts}));
 ok(JSON.stringify(before)===JSON.stringify(after),'4. ▶ demo does not change follows/gifts/history '+JSON.stringify(after));
 const ojar=await obs(ids.jar);
 await p.click('[data-kitx="demo"][data-k="jar"]'); await ojar.waitForTimeout(2200);
 const jd=await ojar.evaluate(()=>document.querySelectorAll('.kt-pile .kt-g').length);
 ok(jd>0,'4. demo reaches the OBS link ('+jd+' demo gifts dropped)');
 const after2=await p.evaluate(()=>({f:window.__arsh.R().D.tot.follows,h:window.__arsh.R().H.length,g:window.__arsh.R().D.tot.gifts}));
 ok(after2.h===before.h&&after2.g===before.g,'4. jar demo not saved'); await ojar.waitForTimeout(10500); /* انتهاء التجربة (12 ث) */
 await ojar.reload(); await ojar.waitForTimeout(800); ok(await ojar.evaluate(()=>document.querySelectorAll('.kt-pile .kt-g').length)===0,'4. after reload the demo gifts are gone (empty jar)');

 // 5. الجرة ببيانات حقيقية + بقاء بعد إعادة التحميل + التصفير
 await sim({id:'jg1',type:'gift',giftId:5655,gift:'Rose',diamonds:1,count:5,value:5,repeatEnd:true,user:{name:'سارة',id:'ua'}});
 await sim({id:'jg2',type:'gift',giftId:1,gift:'Galaxy',diamonds:1000,count:1,value:1000,repeatEnd:true,user:{name:'فهد',id:'ub'}}); await ojar.waitForTimeout(1800);
 const j1=await ojar.evaluate(()=>({n:document.querySelectorAll('.kt-pile .kt-g').length,tot:document.querySelector('.kt-jtot').textContent,top:document.querySelector('.kt-tnm').textContent}));
 ok(j1.n===6&&/1,005/.test(j1.tot)&&j1.top==='فهد','5. jar fills with real gifts, total and top supporter tag '+JSON.stringify(j1));
 await ojar.reload(); await ojar.waitForTimeout(900); const j2=await ojar.evaluate(()=>document.querySelectorAll('.kt-pile .kt-g').length); ok(j2===6,'5. jar restored after OBS reload ('+j2+')');
 await p.click('[data-kitx="save"][data-k="jar"]'); await p.waitForTimeout(300); await p.click('[data-kitx="reset"][data-k="jar"]'); await ojar.waitForTimeout(900); const j3=await ojar.evaluate(()=>({n:document.querySelectorAll('.kt-pile .kt-g').length,tag:getComputedStyle(document.querySelector('.kt-tag')).display}));
 const gl=await p.evaluate(()=>window.__arsh.R().D.tot.gifts); ok(j3.n===0&&j3.tag==='none'&&gl>=1005,'5. reset empties the jar only (leaderboards keep '+gl+')');

 // 6. الإعدادات: لون + شكل الجرة + المادة
 await p.click('[data-kitx="cfg"][data-k="jar"]'); await p.waitForTimeout(400); await p.click('[data-kseg="jar"][data-v="gold"]'); await p.click('[data-kseg="tag"][data-v="marbleB"]'); await p.click('[data-kitx="cfgsave"][data-k="jar"]'); await ojar.waitForTimeout(900);
 const jc=await ojar.evaluate(()=>document.querySelector('.kt-jar').className+' '+document.querySelector('.kt-tag').className); ok(/kt-j-gold/.test(jc)&&/kt-tg-marbleB/.test(jc),'6. jar shape + tag material saved to OBS');
 await p.click('[data-kitx="cfg"][data-k="follow"]'); await p.waitForTimeout(400); await p.evaluate(()=>{ const c=document.querySelector('[data-kitmodal] input[data-kf="color"]'); c.value='#22c55e'; c.dispatchEvent(new Event('change',{bubbles:true})) }); await p.click('[data-kitmodal] [data-kseg="dir"][data-v="ltr"]'); await p.click('[data-kitx="cfgsave"][data-k="follow"]'); await of.waitForTimeout(900);
 const fc=await of.evaluate(()=>{ const e=document.querySelector('.kit-follow'); return e.style.getPropertyValue('--kc')+'|'+e.dataset.kdir }); ok(fc==='#22c55e|ltr','6. follow alert colour + direction in OBS ('+fc+')');
 await p.selectOption('[data-kitshape="follow"]','banner'); await of.waitForTimeout(800); ok(await of.evaluate(()=>document.querySelector('.kit-follow').classList.contains('kt-s-banner')),'6. «اختر شكل» changes the alert shape');

 // 7. تنبيه الإعجاب: تجميع وحد أدنى
 const ol=await obs(ids.like); await sim({id:'lk1',type:'like',count:5,user:{name:'هيا',id:'uh'}}); await ol.waitForTimeout(500); const l0=await ol.evaluate(()=>document.querySelectorAll('.kit-like .kt-al').length);
 await sim({id:'lk2',type:'like',count:12,user:{name:'هيا',id:'uh'}}); await ol.waitForTimeout(700); const l1=await ol.evaluate(()=>{ const a=document.querySelector('.kit-like .kt-al'); return a?a.textContent:'' });
 ok(l0===0&&/هيا/.test(l1)&&/17/.test(l1),'7. like alert waits for the minimum and sums likes ('+l1.replace(/\s+/g,' ')+')');

 // 8. القلوب
 const oh=await obs(ids.hearts); await sim({id:'lk3',type:'like',count:30,user:{name:'هيا',id:'uh'}}); await oh.waitForTimeout(400); ok(await oh.evaluate(()=>document.querySelectorAll('.kt-heart').length)>0,'8. heart fountain reacts to real likes');

 // 9. التصنيفات
 for(let i=0;i<6;i++) await sim({id:'rl'+i,type:'like',count:(6-i)*100,user:{name:'م'+i,id:'ur'+i}});
 for(let i=0;i<5;i++) await sim({id:'sh'+i,type:'share',user:{name:i<3?'ريم':'تركي',id:i<3?'us1':'us2'}});
 await p.evaluate(()=>go('ranks')); await p.waitForTimeout(800);
 const rc=await p.evaluate(()=>[...document.querySelectorAll('[data-rkcard]')].map(c=>c.dataset.rkcard).join(',')); ok(rc==='likes,gifts,combo,shares,don,lastgift,weekgift','9. seven ranking cards incl. donations ('+rc+')');
 const rid=await p.evaluate(()=>({likes:rkW('likes').id,shares:rkW('shares').id,gifts:rkW('gifts').id}));
 const orl=await obs(rid.likes); const names=await orl.evaluate(()=>[...document.querySelectorAll('.r6-it,.l7-row')].map(x=>({r:x.classList.contains('l7-row')?+x.querySelector('.l7-rk').textContent:+x.dataset.r,n:(x.querySelector('.r6-nm,.l7-name')||{}).textContent,v:(x.querySelector('.r6-v em,.l7-v')||{}).textContent})).sort((a,b)=>a.r-b.r).map(x=>x.n));
 const real=await p.evaluate(()=>Object.values(window.__arsh.R().D.likes).sort((a,b)=>b.v-a.v).map(x=>x.name));
 ok(names.length>=3&&names.every((n,i)=>n===real[i]),'9. likes ranking = real data order ('+names.join(',')+')');
 const ors=await obs(rid.shares); await ors.waitForTimeout(900); const sh=await ors.evaluate(()=>[...document.querySelectorAll('.r6-it,.l7-row')].map(x=>({r:x.classList.contains('l7-row')?+x.querySelector('.l7-rk').textContent:+x.dataset.r,n:(x.querySelector('.r6-nm,.l7-name')||{}).textContent,v:(x.querySelector('.r6-v em,.l7-v')||{}).textContent})).sort((a,b)=>a.r-b.r).map(x=>x.n+':'+x.v).join(','));
 ok(sh==='ريم:3,تركي:2','9. shares ranking counts real shares ('+sh+')');
 await p.click('[data-rkx="designs"][data-s="likes"]'); await p.waitForTimeout(700); await p.click('[data-r6tag=""]'); await p.waitForTimeout(300); await p.click('[data-r6x="use"][data-id="r6_kTrophy"]'); await p.evaluate(()=>document.querySelectorAll('.modal').forEach(m=>m.remove())); await orl.waitForTimeout(900);
 const dl=await orl.evaluate(()=>({cls:document.querySelector('.rk').className,n:document.querySelectorAll('.r6-it').length,fr:!!document.querySelector('.r6-trophy')}));
 ok(/r6-kTrophy/.test(dl.cls)&&dl.fr&&dl.n===3,'9. design picker applies preset (podium, fire frame, capped at 5 places) '+JSON.stringify(dl));
 await p.click('[data-rkx="wizard"][data-s="gifts"]'); await p.waitForTimeout(400); await p.fill('[data-rkname]','توب تجربة'); for(let i=0;i<2;i++){ await p.click('[data-rkwz="next"]'); await p.waitForTimeout(200) }
 await p.click('[data-rkset="rkFrame"][data-v="galaxy"]'); await p.click('[data-rkset="rkCrown"][data-v="wings"]'); await p.click('[data-rkset="rkEdge"][data-v="rgb"]'); for(let i=0;i<3;i++){ await p.click('[data-rkwz="next"]'); await p.waitForTimeout(200) } await p.click('[data-rkwz="next"]'); await p.waitForTimeout(500);
 const wz=await p.evaluate(()=>{ const d=rksDesigns()[0]; const w=rkW('gifts'); return d&&d.name==='توب تجربة'&&w.rkDesign===d.id&&w.rkFrame==='galaxy'&&w.rkCrown==='wings'&&w.rkEdge==='rgb' }); ok(wz,'9. «اصنع الشكل بنفسك» saves a named design and applies it');
 const D0=await p.evaluate(()=>JSON.stringify(window.__arsh.R().D.likes)); await p.click('[data-rkx="demo"][data-s="likes"]'); await orl.waitForTimeout(600); const dm=await orl.evaluate(()=>[...document.querySelectorAll('.r6-nm,.l7-name')].map(x=>x.textContent).join(','));
 ok(/نورة/.test(dm)&&D0===await p.evaluate(()=>JSON.stringify(window.__arsh.R().D.likes)),'9. ranking ▶ demo shows dummy names in OBS without touching data '+dm);
 await p.click('[data-rkx="reset"][data-s="shares"]'); await ors.waitForTimeout(900); ok(await ors.evaluate(()=>!!document.querySelector('.r6-empty,.l7-empty')),'9. reset (after confirm) clears only shares');
 ok(await p.evaluate(()=>Object.keys(window.__arsh.R().D.likes).length)>0,'9. likes kept after shares reset');

 // 10. حفظ بعد إعادة تحميل اللوحة
 await p.reload(); await p.waitForTimeout(800); const keep=await p.evaluate(()=>{ const l=S.layouts.find(x=>x.kit); const f=l.widgets.find(w=>w.kind==='follow'); const r=l.widgets.find(w=>w.type==='rank'&&w.rkSrc==='likes'); return JSON.stringify([f.color,f.shape,r.rkD]) }); console.log(keep); ok(keep==='["#22c55e","banner","r6_kTrophy"]','10. overlay + ranking settings persist');

 ok(!errs.length,'no page errors '+errs.slice(0,3).join(' | '));
 console.log(`\n${pass} passed, ${fail} failed`); await b.close() })();
