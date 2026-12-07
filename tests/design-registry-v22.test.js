// V22: السجل الموحد — كل مؤقتات السابثون ومدة البث في المكتبة، معاينة حقيقية لكل تصميم، استخدام/رابط/مفضلة، والفحص الآلي
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{ const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1};
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}); const p=await (await b.newContext({viewport:{width:1440,height:1000}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const U='file:///home/claude/najd/demo/index.html?v271=0'; await p.goto(U); await p.evaluate(()=>localStorage.clear()); await p.goto(U); await p.waitForTimeout(500);
 const A=await p.evaluate(()=>udrAudit()); ok(A.missing.length===0&&A.dup.length===0&&A.noName.length===0&&A.orphan.length===0,`audit: total ${A.total} (st ${A.bySrc.st}, du ${A.bySrc.du}, clock ${A.bySrc.clock}) — cross-source same ids handled: ${A.crossIds.join(',')}`);
 // كل تصميم في ST_DESIGNS موجود بالسجل — حتى لو أضيف تصميم جديد لاحقاً
 const auto=await p.evaluate(()=>{ ST_DESIGNS.push({...ST_DESIGNS[0],id:"st_zzNew",n:999,name:"New Test"}); const has=udrTimers().some(d=>d.uid==="st:st_zzNew"); ST_DESIGNS.pop(); return has }); ok(auto,'new subathon design appears in the library automatically');
 await p.evaluate(()=>{ S.libTab="clocks"; go("library") }); await p.waitForTimeout(600);
 const cats=await p.$$eval('[data-udrcat]',e=>e.map(x=>x.innerText.replace(/\s+/g,' '))); ok(cats.length===13,'13 categories with counts: '+cats.join(' | '));
 const n=await p.$$eval('[data-udrpv]',e=>e.length); ok(n===A.total,`all ${A.total} designs as cards (got ${n})`);
 // معاينة حقيقية لكل بطاقة: نمرّر على كل الشبكة
 const cards=await p.$$('[data-udrpv]'); let empty=[]; for(let i=0;i<cards.length;i+=6){ await cards[i].scrollIntoViewIfNeeded(); await p.waitForTimeout(120) }
 await p.waitForTimeout(800); for(const c of cards){ await c.scrollIntoViewIfNeeded(); }
 await p.waitForTimeout(1200);
 empty=await p.$$eval('[data-udrpv]',e=>e.filter(x=>!x.__v&&!x.classList.contains('dpv-sk')&&!(x.textContent||'').trim()&&!x.querySelector('.stage')).map(x=>x.dataset.udrpv)); const err=await p.$$eval('[data-udrpv].dpv-err',e=>e.map(x=>x.dataset.udrpv));
 ok(err.length===0,'no preview errors '+err.slice(0,5).join(','));
 // التصفية
 for(const [k,min] of [["subathon",60],["duration",50],["hourglass",1],["clear",5],["royal",5],["new",5],["lux",5]]){ await p.click(`[data-udrcat="${k}"]`); await p.waitForTimeout(150); const c=await p.$$eval('[data-udrpv]',e=>e.length); ok(c>=min,`category ${k}: ${c}`) }
 await p.click('[data-udrcat="duration"]'); await p.waitForTimeout(150); const fillInDu=await p.$$eval('[data-udrpv]',e=>e.filter(x=>/st_(hourglass|liquidTime|batteryTimer)/.test(x.dataset.udrpv)).length); ok(fillInDu===0,'countdown-fill designs not offered for count-up duration');
 // استخدام: تصميم سابثون بدون عنصر → يضاف عنصر سابثون
 await p.click('[data-udrcat="all"]'); await p.waitForTimeout(150);
 const before=await p.evaluate(()=>L().widgets.filter(w=>w.type==="subathon").length);
 await p.click('[data-udruse="st:st_hourglass"]'); await p.waitForTimeout(250);
 const sw=await p.evaluate(()=>L().widgets.filter(w=>w.type==="subathon").map(w=>w.design)); ok(sw.includes("st_hourglass"),'use → applied to subathon widget ('+before+' before) '+sw.join(','));
 await p.click('[data-udruse="du:basicClear"]'); await p.waitForTimeout(250); ok(await p.evaluate(()=>L().widgets.some(w=>w.type==="duration"&&w.design==="basicClear")),'use DU design → duration widget');
 await p.click('[data-udruse="st:st_pureTime"]'); await p.waitForTimeout(250); ok(await p.evaluate(()=>L().widgets.some(w=>w.type==="subathon"&&w.design==="st_pureTime")),'switch subathon design');
 await p.click('[data-udrfav="st:st_pureTime"]'); await p.waitForTimeout(200); await p.click('[data-udrcat="favs"]'); await p.waitForTimeout(150); ok(await p.$$eval('[data-udrpv]',e=>e.length)===1,'favorites');
 await p.click('[data-udrcat="mine"]'); await p.waitForTimeout(150); ok(await p.$$eval('[data-udrpv]',e=>e.length)>=2,'mine = designs used in my scenes');
 const nW=await p.evaluate(()=>L().widgets.length); await p.click('[data-udrcat="all"]'); await p.waitForTimeout(150); await p.click('[data-udradd="st:st_royalEmpire"]').catch(()=>{}); await p.click('[data-udradd="st:st_pureTime"]'); await p.waitForTimeout(200); ok(await p.evaluate(n=>L().widgets.length>n,nW),'add to unified link (new widget in scene)');
 await p.click('[data-udraudit]'); await p.waitForTimeout(4000); const R=await p.evaluate(()=>S.udrAudit); ok(R&&R.ok,`full audit: noPreview ${R&&R.noPreview.length} broken ${R&&R.broken.length} ${(R&&R.broken||[]).slice(0,3).join(' | ')}`);
 // قسم مدة البث: لا يعرض التصاميم التنازلية
 await p.evaluate(()=>go("duration")); await p.waitForTimeout(400); const duFill=await p.$$eval('[data-dupv]',e=>e.filter(x=>/st_(hourglass|liquidTime|batteryTimer|eclipseClock|energyRing|platinumClock|fantasticEvolution)$/.test(x.dataset.dupv)).length); ok(duFill===0,'duration page excludes countdown-fill designs');
 ok(errs.length===0,'no page errors '+errs.slice(0,3).join(' | '));
 await p.evaluate(()=>{ S.libTab="clocks"; go("library") }); await p.waitForTimeout(1500); await p.screenshot({path:'/tmp/v21/udr.png'}); await b.close() })();
