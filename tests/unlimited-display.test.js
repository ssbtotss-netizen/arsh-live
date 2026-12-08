// V29.2: عرض الساعات الطويلة في كل تصاميم مؤقت السابثون بدون قص أو خروج عن الإطار
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{ let okN=0,badN=0; const ok=(c,m)=>{ c?okN++:badN++; console.log((c?'PASS ':'FAIL ')+m) };
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}); const p=await b.newPage({viewport:{width:1600,height:1000}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file:///home/claude/najd/demo/index.html?v271=0'); await p.waitForTimeout(1500);
 for(const H of [72,100,1000,10000]){
  const r=await p.evaluate(async(H)=>{ const s=R.C.subathon; s.status="paused"; s.remainingMs=H*3600000; s.endsAt=null; s.maxMs=0;
   const host=document.createElement('div'); host.style.cssText='position:fixed;left:0;top:0;width:520px;height:220px;z-index:99'; document.body.appendChild(host); const bad=[], txtBad=[];
   for(const d of ST_DESIGNS){ const w=newWidget('subathon',{design:d.id,x:0,y:0,w:1,h:1}); const v=new View(w,{w:520,h:220},{data:SRC}); host.appendChild(v.el); v.refresh(SRC(),true); await new Promise(r=>setTimeout(r,350));
    const box=v.el.getBoundingClientRect(); const txt=v.el.textContent.replace(/\s/g,''); if(!txt.includes(String(H))) txtBad.push(d.id);
    const nums=[...v.el.querySelectorAll('.st-num,.st-t,.tt-num,.tt-t')].filter(e=>e.textContent.trim()); for(const e of nums){ const q=e.getBoundingClientRect(); if(q.width&&(q.left<box.left-2||q.right>box.right+2||e.scrollWidth>e.clientWidth+4&&getComputedStyle(e).overflow==="hidden")) { bad.push(d.id); break } }
    v.el.remove() } host.remove(); return {n:ST_DESIGNS.length,bad,txtBad} },H);
  ok(!r.txtBad.length,`${H}:00:00 shown in full in all ${r.n} designs ${r.txtBad.slice(0,8).join(',')}`);
  ok(!r.bad.length,`${H}:00:00 fits inside the widget in all ${r.n} designs ${r.bad.slice(0,10).join(',')}`);
 }
 // لقطة لعدة تصاميم عند 10000 ساعة
 await p.evaluate(()=>{ const s=R.C.subathon; s.remainingMs=10000*3600000+12*60000+34000; const g=document.createElement('div'); g.id='gg'; g.style.cssText='position:fixed;inset:0;z-index:999;background:#111;display:grid;grid-template-columns:repeat(4,380px);gap:10px;padding:10px'; document.body.appendChild(g);
  for(const d of ST_DESIGNS.filter((x,i)=>i%5===0).slice(0,16)){ const w=newWidget('subathon',{design:d.id,x:0,y:0,w:1,h:1}); const v=new View(w,{w:380,h:170},{data:SRC}); const c=document.createElement('div'); c.style.cssText='position:relative;width:380px;height:170px'; c.appendChild(v.el); g.appendChild(c); v.refresh(SRC(),true) } });
 await p.waitForTimeout(1200); await p.screenshot({path:'/tmp/unl/01_designs_10000h.png'});
 ok(!errs.length,'no page errors '+errs.slice(0,2).join(' | ')); await b.close(); console.log(okN+' passed, '+badN+' failed'); process.exit(badN?1:0) })();
