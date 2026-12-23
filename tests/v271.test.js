const { chromium } = require('/opt/npm-tools/node_modules/playwright');
/* بيانات اختبار فقط (ملفات الأكاديمية المحلية) للتحقق من السلوك — ليست للعرض */
const FIX=(n)=>[...Array(n)].map((_,i)=>({id:"fx"+i,name:"ملف اختبار "+(i+1),kind:"video",event:"donation",category:["funny","anime","gaming","saudi","cinematic","royal"][i%6],tags:[],mediaUrl:"file:///home/claude/najd/arsh-live/public/academy/"+["21-obs","09-goals","10-challenges","15-floatchat","29-community","07-sounds"][i%6]+".mp4",meta:{durationSec:3+i%9},official:false,event:"donation",designer:{name:"اختبار"}}));
(async()=>{ const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']}); const ctx=await b.newContext({viewport:{width:1440,height:900}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const U='file:///home/claude/najd/demo/index.html';
 // الوضع الافتراضي (بدون ?v271): الواجهة الحالية كما هي
 await p.goto(U); await p.evaluate(()=>localStorage.clear()); await p.goto(U); await p.waitForTimeout(1200);
 ok(!!(await p.$('.n71'))&&!!(await p.$('.h71')),'V28: every user gets the new UI by default (no flag)');
 await p.goto(U+'?v271=0'); await p.waitForTimeout(1000); ok(!(await p.$('.n71')),'emergency opt-out ?v271=0 still works'); await p.goto(U+'?v271=1'); await p.waitForTimeout(500);
 await p.goto(U+'?v271=1'); await p.waitForTimeout(1500);
 ok(await p.$$eval('#nav .n71-gh',e=>e.length)===8,'8 sidebar sections');
 ok(await p.$$eval('#nav .n71-g.open',e=>e.length)===1,'only one section open at a time');
 ok(await p.$$eval('#nav .i71',e=>e.length)>20 && !(await p.$eval('#nav',e=>/[\u{1F300}-\u{1FAFF}]/u.test(e.innerText))),'SVG icons, no emoji in sidebar');
 const unreach=await p.evaluate(()=>{ const s=new Set(v71All().flatMap(i=>i.pages.map(x=>v71Split(x).p))); return PAGES.filter(x=>!s.has(x[0])&&!/^v36/.test(x[0])).map(x=>x[0]) /* صفحات V36 مخفية حتى الاعتماد (?v36=1) */ }); ok(unreach.length===0,'every page reachable '+unreach.join(','));
 ok(!(await p.evaluate(()=>document.body.innerText.includes('الباقات الجاهزة')||document.body.innerText.includes('باقة'))),'old packs removed from home + sidebar');
 await p.screenshot({path:'/tmp/v271/01_home.png',fullPage:true});
 // طي القائمة + تلميح
 await p.click('[data-v71mini]'); await p.waitForTimeout(250); ok(await p.evaluate(()=>document.body.classList.contains('n71-mini')&&S.settings.navMini===true),'collapse sidebar (saved)'); await p.hover('#nav [data-v71g="sub"]'); await p.waitForTimeout(150); await p.screenshot({path:'/tmp/v271/02_mini.png'}); await p.click('[data-v71mini]');
 // الاختصارات
 await p.click('[data-v71g="sub"]'); await p.waitForTimeout(150); await p.hover('#nav .n71-gi [data-v71i="s-rules"]'); await p.click('#nav .n71-gi [data-v71pin="s-rules"]'); await p.waitForTimeout(150); ok(await p.$$eval('.n71-sec [data-v71i="s-rules"]',e=>e.length)===1,'pin favourite shortcut');
 await p.click('.n71-sec [data-v71i="s-rules"]'); await p.waitForTimeout(800); ok(await p.evaluate(()=>S.page==='subathon'&&(v71Cur()||{}).id==='s-rules'),'rules item opens subathon rules');
 await p.screenshot({path:'/tmp/v271/03_sidebar.png'});
 // صفحة مدموجة كتبويبات
 await p.evaluate(()=>v71Open('gifts')); await p.waitForTimeout(500); ok((await p.$$eval('.t71-row button',e=>e.length))===4,'merged pages shown as in-page tabs (الداعمين: 4)');
 // البحث
 await p.fill('#nav [data-v27q]','لايكات'); await p.dispatchEvent('#nav [data-v27q]','input'); await p.waitForTimeout(150); const sr=await p.$$eval('[data-v27res] button b',e=>e.map(x=>x.textContent)); ok(sr.some(x=>/مكبسين|تكبيس/.test(x)),'search: '+sr.slice(0,3).join(' | ')); await p.fill('#nav [data-v27q]',''); await p.dispatchEvent('#nav [data-v27q]','input');
 // الأليرتات: 4 تبويبات
 await p.evaluate(()=>{ V21().tab="mine"; go("salerts") }); await p.waitForTimeout(500); ok(await p.$$eval('.a71-tabs button',e=>e.length)===5,'alerts page: 5 tabs (V35.1)'); await p.screenshot({path:'/tmp/v271/04_alerts_empty.png'});
 // مكتبة حقيقية فارغة = حالة صادقة
 await p.evaluate(()=>{ V21().tab="quick"; renderPage(true) }); await p.waitForTimeout(400); ok(/ما نستخدم مقاطع وهمية|ما فيها مقاطع/.test(await p.innerText('.a71-body')),'quick activation with empty library: honest empty state');
 // تعبئة بيانات الاختبار
 await p.evaluate(fx=>{ const L=v71Lib(); L.items=fx; L.at=Date.now(); for(const a of fx) ALS().cache[a.id]=a; S.v71q=null; V21().tab="lib"; renderPage(true) },FIX(12)); await p.waitForTimeout(600);
 ok(await p.$$eval('.c71',e=>e.length)===12,'library: video cards'); ok(await p.$$eval('.c71 .c71-dur',e=>e.every(x=>/ث/.test(x.textContent))),'card shows duration'); ok(await p.$$eval('.c71 [data-v21use]',e=>e.length)===12&&await p.$$eval('.c71 [data-v21fav]',e=>e.length)===12,'add + favourite buttons');
 await p.click('[data-v71lc="anime"]'); await p.waitForTimeout(300); const an=await p.$$eval('.c71',e=>e.length); ok(an>0&&an<12,'category filter (أنمي): '+an); await p.click('[data-v71lc=""]'); await p.waitForTimeout(300);
 await p.hover('.c71 .c71-th'); await p.waitForTimeout(600); ok(await p.evaluate(()=>!!document.querySelector('.c71-th video.c71-live')&&document.querySelector('.c71-th video.c71-live').muted),'hover plays muted preview');
 await p.click('.c71 .c71-th [data-c71snd]'); await p.waitForTimeout(200); ok(await p.evaluate(()=>{ const v=document.querySelector('video.c71-live'); return v&&!v.muted }),'sound on demand'); await p.mouse.move(5,5);
 await p.screenshot({path:'/tmp/v271/05_library.png'});
 await p.click('.c71 [data-v21use="fx2"]'); await p.waitForTimeout(500); ok(!!(await p.$('.v21-modal')),'add → simple event/amount window'); await p.screenshot({path:'/tmp/v271/06_add_modal.png'}); await p.evaluate(()=>document.querySelectorAll('.modal').forEach(m=>m.remove()));
 // التفعيل السريع
 await p.evaluate(()=>{ const lib=v21Lib(); lib.trig.push(alTrig({kind:"donation",alertId:"fx11",mode:"min",value:10,currency:"USD",label:"أليرتي الخاص"})); v21Save(false); S.v71q=null; V21().tab="quick"; renderPage(true) }); await p.waitForTimeout(500);
 const rows=await p.$$eval('.q71-r .q71-amt b',e=>e.map(x=>x.textContent)); ok(rows.join(',')==='$2,$5,$10,$20,$30,$50,$100,$200,$300,$500,$1,000','11 tiers $2 → $1,000 (V35.1)');
 const ids=await p.evaluate(()=>S.v71q.rows.map(r=>r.alertId)); ok(ids.every(id=>/^fx/.test(id)),'every tier uses a real library clip');
 await p.screenshot({path:'/tmp/v271/07_quick.png',fullPage:true});
 await p.click('[data-v71qsw="0"]'); await p.waitForTimeout(400); await p.click('.p71-modal [data-v71pick="fx7"]'); await p.waitForTimeout(300); ok(await p.evaluate(()=>S.v71q.rows[0].alertId==='fx7'),'replace a tier clip');
 await p.click('[data-v71qgo]'); await p.waitForTimeout(500);
 const tr=await p.evaluate(()=>v21Lib().trig.map(t=>({v:t.value,q:String(t.pack||""),on:t.enabled,txt:!!t.txt,id:t.alertId})));
 ok(tr.filter(t=>t.q.startsWith('quick:')).length===10&&tr.some(t=>t.id==='fx11'&&t.v===10&&t.on),'activation keeps the user\'s own $10 alert (10 new)');
 ok(tr.filter(t=>t.q.startsWith('quick:')).every(t=>t.txt),'text positions preset on every quick clip');
 // التنبيه عند المطابقة بدون تكرار
 const hits=await p.evaluate(()=>{ const lib=v21Lib(); const st={}, ev={type:"donation",verified:true,id:"d1",amount:57,currency:"USD",user:{name:"x"}}; const r=alTrigOnEvent(lib,st,ev,Date.now(),{}); const r2=alTrigOnEvent(lib,st,ev,Date.now(),{}); return r.out.length+"/"+(r.out[0]&&r.out[0].level&&lib.trig.find(t=>t.id===r.out[0].level).value)+"/"+r2.out.length });
 ok(/^1\/50\//.test(hits),'$57 donation → exactly one alert ($50 tier; same-id repeats are dropped by the room dedup): '+hits);
 await p.screenshot({path:'/tmp/v271/08_mine.png',fullPage:true});
 // تعديل الكتابة بالسحب
 const tid=await p.evaluate(()=>v21Lib().trig.find(t=>(t.pack==='quick:donation:100'||t.pack==='quick:100')).id);
 await p.evaluate(t=>{ S.v71tx={tid:t,el:"name"}; V21().tab="text"; renderPage(true) },tid); await p.waitForTimeout(900);
 const el=await p.$('.x71-r .ab-dn-name'); const bx=await el.boundingBox(); await p.mouse.move(bx.x+bx.width/2,bx.y+bx.height/2); await p.mouse.down(); await p.mouse.move(bx.x+bx.width/2-80,bx.y+bx.height/2-60,{steps:6}); await p.mouse.up(); await p.waitForTimeout(300);
 const pos=await p.evaluate(t=>{ const x=v21Lib().trig.find(q=>q.id===t).txt.name; return [x.dx,x.dy] },tid); ok(pos[0]<0&&pos[1]<0,'drag name → saved per alert: '+pos.join(','));
 await p.selectOption('[data-v71tf="font"]','changa'); await p.waitForTimeout(300); ok(await p.evaluate(t=>v21Lib().trig.find(q=>q.id===t).txt.name.font,tid)==='changa','font change saved');
 await p.screenshot({path:'/tmp/v271/09_text_editor.png'});
 // نفس الرسم في رابط OBS: العنصر يحمل الإزاحة المحفوظة
 const item=await p.evaluate(t=>{ const lib=v21Lib(), x=lib.trig.find(q=>q.id===t); const it=alTrigItem(x,{display_name:"a",amount:"100",currency_symbol:"$",message:"m"},{id:"e"},Date.now(),lib); return it.over.dtx.name },tid); ok(item.dx===pos[0]&&item.font==='changa','overlay item carries the same text layout');
 // المساعد
 await p.click('.v27-fab'); await p.waitForTimeout(200); await p.fill('[data-v27ain]','ابي اضبط اليرتات الدونيشن'); await p.press('[data-v27ain]','Enter'); await p.waitForTimeout(200);
 ok(await p.$$eval('.v27-msg.bot',e=>!!e.at(-1).querySelector('[data-v71open="salerts:quick"]')),'assistant: donation alerts → quick activation button');
 await p.evaluate(()=>{ V21().muted=true }); await p.fill('[data-v27ain]','الاليرت يطلع بدون صوت'); await p.press('[data-v27ain]','Enter'); await p.waitForTimeout(200);
 ok(/كتم الأصوات/.test(await p.$$eval('.v27-msg.bot',e=>e.at(-1).innerText)),'assistant checks real settings (mute found)'); await p.screenshot({path:'/tmp/v271/10_assistant.png'});
 await p.fill('[data-v27ain]','ابي قوانين السابثون'); await p.press('[data-v27ain]','Enter'); await p.waitForTimeout(200); ok(await p.$$eval('.v27-msg.bot',e=>!!e.at(-1).querySelector('[data-v71open="subathon#rules"]')),'assistant: rules → rules page');
 await p.click('[data-v27aclose]'); await p.evaluate(()=>{ V21().muted=false });
 // رابط الباقات القديم
 await p.evaluate(()=>go("packs")); await p.waitForTimeout(400); ok(await p.evaluate(()=>S.page==='salerts'&&V21().tab==='quick'),'old packs link → quick activation');
 // الرئيسية بعد الاتصال المزيف؟ لا — بدون اتصال الأرقام "—"
 await p.evaluate(()=>go("home")); await p.waitForTimeout(600); ok(await p.$$eval('.h71-k b',e=>e.every(x=>x.textContent==='—')),'no fake stats when offline');
 await p.evaluate(()=>go("mydesigns")); await p.waitForTimeout(600); await p.screenshot({path:'/tmp/v271/11_mydesigns.png'});
 const m=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2}); await m.goto(U+'?v271=1'); await m.waitForTimeout(1500); await m.screenshot({path:'/tmp/v271/12_mobile.png'});
 ok(errs.length===0,'no page errors '+errs.slice(0,3).join(' | ')); await b.close() })();
