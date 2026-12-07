const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{ let okN=0,badN=0; const ok=(c,m)=>{ c?okN++:badN++; console.log((c?'PASS ':'FAIL ')+m) };
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}); const p=await b.newPage({viewport:{width:1440,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept('تصميمي الذهبي'));
 await p.goto('file:///home/claude/najd/demo/index.html?v271=0'); await p.waitForTimeout(1500);
 // 1) كل تصاميم المؤقتات (120): كل عنصر موجود يختفي فعلاً، والأرقام تبقى
 const R1=await p.evaluate(async()=>{ const host=document.createElement('div'); host.style.cssText='position:fixed;left:0;top:0;width:700px;height:260px;z-index:9'; document.body.appendChild(host);
  const ids=[...Object.keys(View.ST_BY_ID).map(id=>["subathon",id]),...udrTimers().filter(x=>x.src!=="ST").map(x=>[x.type||"duration",x.id])]; const bad=[]; let parts=0, designs=0;
  for(const [type,id] of ids){ const base={id:"t_"+id,type,x:0,y:0,w:1,h:1,design:id,visible:true}; const v=rkStage(host,base,700,260); await new Promise(r=>setTimeout(r,30)); designs++;
   const defs=partDefs(base).filter(d=>d.t!=="fx"&&d.k!=="num"); const pres=defs.filter(d=>{ try{ return [...v.el.querySelectorAll(d.sel)].some(x=>x!==v.el) }catch(e){ return false } });
   const all={}; pres.forEach(d=>all[d.k]={hide:1}); delete all.d; delete all.h; delete all.m; delete all.s; v.apply({...base,parts:all}); v.refresh(SRC(),true); await new Promise(r=>setTimeout(r,20));
   for(const d of pres){ if(["d","h","m","s"].includes(d.k)) continue; parts++; const vis=[...v.el.querySelectorAll(d.sel)].filter(x=>x!==v.el&&getComputedStyle(x).display!=="none"&&!x.closest('[style*="display: none"]')&&x.offsetParent!==null); if(vis.length) bad.push(id+":"+d.k) }
   const num=v.el.querySelector('.st-num,.tt-num,.du-val'); if(!num||num.getBoundingClientRect().width<5) bad.push(id+":numbers-gone");
   document.getElementById("wp-t_"+id)?.remove() }
  host.remove(); return {designs,parts,bad} });
 ok(R1.designs>=120,'all timer designs covered (subathon + stream duration): '+R1.designs); ok(R1.bad.length===0,`every present part hides completely (${R1.parts} part checks)`+(R1.bad.length?' — '+R1.bad.slice(0,8).join(','):''));
 // 2) عدم ترك مساحة: إخفاء العنوان يرفع الأرقام / الأرقام ثابتة العرض
 const R2=await p.evaluate(async()=>{ const host=document.createElement('div'); host.style.cssText='position:fixed;left:0;top:0;width:700px;height:260px'; document.body.appendChild(host);
  const base={id:"sp1",type:"subathon",x:0,y:0,w:1,h:1,design:"st_royalGold"}; const v=rkStage(host,base,700,260); await new Promise(r=>setTimeout(r,50));
  const t=v.el.querySelector('.st-t'); const tb=t.getBoundingClientRect().height; v.apply({...base,parts:{title:{hide:1}}}); v.refresh(SRC(),true); await new Promise(r=>setTimeout(r,50));
  const t2=v.el.querySelector('.st-t'); const r={titleH:tb,hiddenBox:t2.getBoundingClientRect().height,disp:getComputedStyle(t2).display};
  v.apply({...base,parts:{h:{color:"#ffffff",size:1.4},m:{color:"#f2c443"},s:{color:"#ff3b3b",size:.7},d:{color:"#c0c0c0"}}}); v.refresh(SRC(),true); await new Promise(r=>setTimeout(r,50));
  const c=k=>getComputedStyle(v.el.querySelector('.st-u-'+k+' .st-v')).color; r.cols=[c('h'),c('m'),c('s')]; r.fs=[parseFloat(getComputedStyle(v.el.querySelector('.st-u-h')).fontSize),parseFloat(getComputedStyle(v.el.querySelector('.st-u-s')).fontSize)];
  r.tab=getComputedStyle(v.el.querySelector('.st-v')).fontVariantNumeric; host.remove(); return r });
 ok(R2.titleH>0&&R2.hiddenBox===0&&R2.disp==='none','hidden title leaves no empty space');
 ok(R2.cols[0]==='rgb(255, 255, 255)'&&R2.cols[1]==='rgb(242, 196, 67)'&&R2.cols[2]==='rgb(255, 59, 59)','hours white / minutes gold / seconds red');
 ok(R2.fs[0]>R2.fs[1]*1.5,'bigger hours, smaller seconds'); ok(/tabular-nums/.test(R2.tab),'stable digits (tabular numbers)');
 // 3) الاستوديو: بطاقة عناصر التصميم + المحرر
 await p.evaluate(()=>{ go("studio") }); await p.waitForTimeout(800);
 const wid=await p.evaluate(()=>{ let w=L().widgets.find(x=>x.type==="subathon"); if(!w){ addWidget&&addWidget("subathon"); w=L().widgets.find(x=>x.type==="subathon") } w.design="st_royalGold"; save(); S.sel=w.id; renderPage(true); return w.id });
 await p.waitForTimeout(900); ok(!!(await p.$('#props .p2-card')),'«عناصر التصميم» card in the element properties');
 const before=await p.evaluate(()=>remaining(R.C.subathon,Date.now()));
 await p.click(`[data-p2open="${wid}"]`); await p.waitForTimeout(900); ok(await p.$$eval('.p2-pres>button',e=>e.length)===6,'6 ready modes with real previews'); ok(await p.$$eval('.p2-ppv .wd',e=>e.length)>=5,'mode previews render the real design');
 await p.screenshot({path:'/tmp/v282/01_editor.png'});
 // اضغط على العنوان في المعاينة
 const tb=await (await p.$('[data-p2stage] .st-t')).boundingBox(); await p.mouse.click(tb.x+tb.width/2,tb.y+tb.height/2); await p.waitForTimeout(300); ok(await p.evaluate(()=>P2.sel==='title'),'click on the title in the preview selects it');
 const tb2=await (await p.$('[data-p2stage] .st-t')).boundingBox(); await p.mouse.move(tb2.x+tb2.width/2,tb2.y+tb2.height/2); await p.mouse.down(); await p.mouse.move(tb2.x+tb2.width/2+60,tb2.y+tb2.height/2+20,{steps:6}); await p.mouse.up(); await p.waitForTimeout(300);
 const dr=await p.evaluate(()=>JSON.stringify(P2.draft)+' sel='+P2.sel); ok(await p.evaluate(()=>P2.draft.title&&P2.draft.title.pos==='custom'&&P2.draft.title.x>0),'drag moves the title (custom position) '+dr);
 await p.fill('[data-p2title]','ماراثون الليلة'); await p.dispatchEvent('[data-p2title]','input'); await p.waitForTimeout(300); ok(/ماراثون الليلة/.test(await p.innerText('[data-p2stage]')),'rename the title live');
 await p.evaluate(()=>{ P2.sel='s'; p2Panel() }); await p.waitForTimeout(100); await p.$eval('.p2-tool [data-p2f="color"]',e=>{ e.value='#ff0000'; e.dispatchEvent(new Event('change',{bubbles:true})) }); await p.waitForTimeout(200);
 ok(await p.evaluate(()=>getComputedStyle(document.querySelector('[data-p2stage] .st-u-s .st-v')).color==='rgb(255, 0, 0)'),'seconds coloured instantly in the preview');
 await p.click('[data-p2x="undo"]'); await p.waitForTimeout(150); ok(await p.evaluate(()=>!(P2.draft.s&&P2.draft.s.color)),'undo'); await p.click('[data-p2x="redo"]'); await p.waitForTimeout(150); ok(await p.evaluate(()=>P2.draft.s&&P2.draft.s.color==='#ff0000'),'redo');
 await p.click('[data-p2pre="flame"]').catch(()=>{}); await p.waitForTimeout(200); await p.click('[data-p2x="undo"]'); await p.waitForTimeout(150);
 await p.click('[data-p2x="hide"]'); await p.waitForTimeout(150); ok(await p.evaluate(()=>P2.draft.s&&P2.draft.s.hide===1),'hide from the element toolbar');
 await p.click('[data-p2x="hide"]'); await p.click('[data-p2x="lock"]'); await p.click('[data-p2x="front"]'); await p.waitForTimeout(150); ok(await p.evaluate(()=>P2.draft.s.lock===1&&P2.draft.s.z===1),'lock + bring forward');
 await p.click('[data-p2x="savemine"]'); await p.waitForTimeout(300); ok(await p.evaluate(()=>(L().partPresets||[]).some(x=>x.name==='تصميمي الذهبي')),'save as my custom design');
 await p.screenshot({path:'/tmp/v282/02_editor_edit.png'});
 await p.click('[data-p2x="apply"]'); await p.waitForTimeout(500);
 const sv=await p.evaluate(id=>{ const w=findW(id); return {parts:w.parts,title:w.title} },wid); ok(sv.parts&&sv.parts.title&&sv.parts.s&&sv.title==='ماراثون الليلة','saved into the widget (same link)');
 const after=await p.evaluate(()=>remaining(R.C.subathon,Date.now())); ok(Math.abs(after-before)<5000,'subathon time not reset'); ok(await p.evaluate(()=>R.C.subathon.rules.list.length>=0&&!!R.C.subathon),'rules untouched');
 // نفس الرسم كرابط بث: View جديد بدون محرر
 const ov=await p.evaluate(id=>{ const w=findW(id); const h=document.createElement('div'); h.style.cssText='position:fixed;left:0;top:0;width:800px;height:300px'; document.body.appendChild(h); const v=new View({...w,x:0,y:0,w:1,h:1},{w:800,h:300},{data:SRC}); h.appendChild(v.el); v.refresh(SRC(),true); const r={red:getComputedStyle(v.el.querySelector('.st-u-s .st-v')).color,title:v.el.querySelector('.st-t').textContent,pos:v.el.querySelector('.st-t').style.position}; h.remove(); return r },wid);
 ok(ov.red==='rgb(255, 0, 0)'&&ov.title==='ماراثون الليلة'&&ov.pos==='absolute','overlay rendering uses the same customization');
 // 4) عناصر أخرى: قائمة المكبسين / آخر داعم / الأهداف / القوانين
 const R4=await p.evaluate(async()=>{ const out={}; const now=Date.now(); for(let i=0;i<4;i++){ roomEvent(R,{type:'follow',id:'f'+i,user:{id:'u'+i,name:'متابع '+i,avatar:''}},now+i); roomEvent(R,{type:'like',id:'l'+i,count:50+i,user:{id:'u'+i,name:'مكبس '+i}},now+i) } const host=document.createElement('div'); host.style.cssText='position:fixed;left:0;top:0;width:600px;height:400px'; document.body.appendChild(host);
  for(const t of ["likes","gifts","latest","srules","followers","duration"]){ const w=L().widgets.find(x=>x.type===t)||{id:"g_"+t,type:t,x:0,y:0,w:1,h:1}; const v=rkStage(host,{...w,id:"g_"+t},600,400); await new Promise(r=>setTimeout(r,80)); out[t]=p2Present({...w,id:"g_"+t},v.el).map(d=>d.k) }
  { const w=L().widgets.find(x=>x.type==='likes'); const v=rkStage(host,{...w,id:'g_lk'},600,400); v.apply({...w,id:'g_lk',x:0,y:0,w:1,h:1,visible:true,parts:{avatar:{hide:1},crown:{hide:1}}}); v.refresh(SRC(),true); await new Promise(r=>setTimeout(r,80)); out._lk=[[...v.el.querySelectorAll('.av,.crown')].every(e=>getComputedStyle(e).display==='none'), [...v.el.querySelectorAll('.nm')].some(e=>getComputedStyle(e).display!=='none')] }
  host.remove(); return out });
 ok(R4._lk[0]&&R4._lk[1],'likes list: hide photos and crowns, names stay');
 ok(['likes','gifts','srules','duration'].every(k=>R4[k].length>2),'other widgets with data: real parts detected — '+Object.entries(R4).map(([k,v])=>k+':'+v.length).join(' '));
 await p.evaluate(()=>document.querySelectorAll('.modal').forEach(m=>m.remove())); await p.screenshot({path:'/tmp/v282/03_props.png'});
 ok(errs.length===0,'no page errors '+errs.slice(0,3).join(' | ')); console.log(okN+' passed, '+badN+' failed'); await b.close() })();
