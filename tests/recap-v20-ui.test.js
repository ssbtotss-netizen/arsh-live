const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url='file:///home/claude/najd/demo/index.html?v271=0';
(async()=>{
 const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1};
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 const p=await (await b.newContext({viewport:{width:1440,height:1000},acceptDownloads:true})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto(url); await p.evaluate(()=>localStorage.clear()); await p.goto(url);
 await p.click('.nav [data-go="poststats"]'); await p.waitForTimeout(300);
 ok(await p.locator('[data-rcbox] [data-pst^="rc_"]').count()===10,'10 luxury recap designs listed');
 const send=ev=>p.evaluate(ev=>window.__arsh.send({t:"sim",ev}),ev);
 for(let i=0;i<6;i++) await send({id:"g"+i,type:"gift",user:{id:"u"+i,name:"داعم "+i},gift:"وردة",giftId:1,count:1,value:(6-i)*100});
 await send({id:"lk",type:"like",user:{id:"u1",name:"سارة"},count:800}); await p.waitForTimeout(300);
 await p.click('[data-pstest]'); await p.waitForTimeout(400);
 const ids=await p.$$eval('[data-rcbox] [data-pst^="rc_"]',a=>a.map(x=>x.dataset.pst));
 for(const id of ids){ await p.click(`[data-pst="${id}"]`); await p.waitForTimeout(150);
  const r=await p.evaluate(()=>{ const cv=document.getElementById('ps-cv'), x=cv.getContext('2d'), d=x.getImageData(0,0,cv.width,cv.height).data; const s=new Set(); for(let i=0;i<d.length;i+=4000) s.add(d[i]+","+d[i+1]); return {w:cv.width,h:cv.height,n:s.size} });
  ok(r.w===1080&&r.h===1920&&r.n>30,`${id} draws ${r.w}×${r.h} (${r.n} tones)`) }
 ok(await p.locator('[data-ps="rcPhoto"]').count()===1&&await p.locator('[data-psphoto]').count()===1,'photo + shape controls shown for luxury designs');
 for(const [sz,W,H] of [["square",1080,1080],["wide",1920,1080]]){ await p.selectOption('[data-ps="size"]',sz); await p.waitForTimeout(200); const r=await p.evaluate(()=>{const c=document.getElementById('ps-cv');return [c.width,c.height]}); ok(r[0]===W&&r[1]===H,`luxury ${sz} ${r}`) }
 await p.selectOption('[data-ps="size"]','story');
 await p.setInputFiles('[data-psphoto]',{name:'me.png',mimeType:'image/png',buffer:require('fs').readFileSync('/home/claude/najd/don-overlay.png')}); await p.waitForTimeout(600);
 ok(await p.locator('[data-psphx]').count()===1,'photo loaded (local only)');
 const t=await p.evaluate(()=>window.__arsh.psBlob("png").then(b=>b.type+":"+b.size)); ok(t.startsWith("image/png")&&+t.split(":")[1]>100000,'export '+t);
 const dl=p.waitForEvent('download'); await p.click('[data-psdl="jpeg"]'); const d=await dl; ok(/\.jpg$/.test(d.suggestedFilename()),'download '+d.suggestedFilename());
 await p.click('[data-pst="b6o6-cards"]'); await p.waitForTimeout(150); ok(await p.locator('[data-psphoto]').count()===0,'classic templates unchanged');
 await p.click('[data-pst="rc_silkGold"]'); await p.waitForTimeout(1500);
 await p.locator('#ps-cv').screenshot({path:'/tmp/v20_recap.png'});
 ok(errs.length===0,'no page errors '+errs.join(' | '));
 await b.close();
})();
