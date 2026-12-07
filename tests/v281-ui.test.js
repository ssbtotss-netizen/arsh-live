const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{ let okN=0,badN=0; const ok=(c,m)=>{ c?okN++:badN++; console.log((c?'PASS ':'FAIL ')+m) };
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage({viewport:{width:1440,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
 await p.goto('file:///home/claude/najd/demo/index.html'); await p.waitForTimeout(1500);
 await p.evaluate(()=>go("donations")); await p.waitForTimeout(800);
 ok(!!(await p.$('#tv2')),'«القراءة الصوتية لرسائل الدعم» inside the donations page (no new sidebar section)');
 ok(!(await p.evaluate(()=>[...document.querySelectorAll('#nav *')].some(e=>/صوت بطوط|القراءة الصوتية/.test(e.textContent)))),'sidebar unchanged');
 await p.click('#tv2 .tv2-main'); await p.waitForTimeout(400); ok(await p.evaluate(()=>S.bots.tts&&S.bots.tts.on===true),'turn on — saved in the account settings');
 ok(/غير مفعّلة|المنصة المنشورة/.test(await p.innerText('#tv2')),'honest status when the voice service is not active');
 await p.click('#tv2 [data-tv2tpl][value="hype"]'); await p.waitForTimeout(300); ok(await p.evaluate(()=>S.bots.tts.tpl==='hype'),'template: hype');
 await p.click('#tv2 [data-tv2b="tierOn"]'); await p.waitForTimeout(300); ok(await p.evaluate(()=>S.bots.tts.tierOn&&S.bots.tts.tiers.length===8),'voice per amount tier (8 example tiers)');
 await p.fill('#tv2 [data-tv2tt="message"]','يا كلب'); await p.click('#tv2 [data-tv2test]'); await p.waitForTimeout(300); ok(/ما انقرأت الرسالة/.test(await p.innerText('#tv2 .tv2-pvr')),'test: abusive message not read');
 await p.fill('#tv2 [data-tv2tt="message"]','استمر يا أسطورة'); await p.click('#tv2 [data-tv2test]'); await p.waitForTimeout(300); ok(/يا عيال رحبوا بالأسطورة محمد/.test(await p.innerText('#tv2 .tv2-pvr')),'test editor builds the sentence');
 // قائمة الانتظار من الخادم
 await p.evaluate(()=>receive({t:"ttsq",T:{q:[{id:"a",kind:"donation",name:"محمد",amount:"50 USD",msg:"استمر",text:"…",voice:"sa_f",st:"playing"},{id:"b",kind:"donation",name:"سارة",amount:"5 USD",msg:"",text:"…",voice:"sa_m",st:"wait",reason:""},{id:"c",kind:"donation",name:"x",amount:"2 USD",msg:"",voice:"sa_f",st:"done",reason:"حُجبت الرسالة: كلمات مسيئة"}],paused:false,muted:false,player:false}}));
 await p.waitForTimeout(300); ok(await p.$$eval('#tv2 .tv2-qr',e=>e.length)===3,'voice queue: name, amount, message, voice, status');
 ok(!!(await p.$('#tv2 [data-tv2qi="approve"]'))&&/ما فيه رابط بث يشغّل/.test(await p.innerText('#tv2')),'approve button + warning when no stream link plays the audio');
 await p.screenshot({path:'/tmp/v281/01_settings.png',fullPage:true});
 // مشغّل رابط البث (نفس المحرك)
 const R=await p.evaluate(async()=>{ const sent=[], vols=[]; View.ttsSend=m=>{ sent.push(m); if(m.st==='playing'){ const mu=document.getElementById('mu1'); if(mu) vols.push(mu.volume) } }; const host=document.createElement('div'); document.body.appendChild(host);
  const w={...newWidget("abox"),id:"ab1",x:0,y:0,w:1,h:1,visible:true}; const v=new View(w,{w:800,h:450},{data:SRC}); host.appendChild(v.el); await new Promise(r=>setTimeout(r,500));
  const TTP=View.ttsState; const sr=8000,n=1600,buf=new Uint8Array(44+n); const dv=new DataView(buf.buffer); const wr=(o,s)=>{ for(let i=0;i<s.length;i++) buf[o+i]=s.charCodeAt(i) }; wr(0,"RIFF"); dv.setUint32(4,36+n,true); wr(8,"WAVEfmt "); dv.setUint32(16,16,true); dv.setUint16(20,1,true); dv.setUint16(22,1,true); dv.setUint32(24,sr,true); dv.setUint32(28,sr,true); dv.setUint16(32,1,true); dv.setUint16(34,8,true); wr(36,"data"); dv.setUint32(40,n,true); for(let i=0;i<n;i++) buf[44+i]=128+Math.round(20*Math.sin(i/5));
  const url=URL.createObjectURL(new Blob([buf],{type:"audio/wav"}));
  const res={cap:TTP.cap,claim:sent.some(m=>m.op==="claim")};
  View.ttsMsg({t:"tts",pid:"someoneElse",it:{id:"x0",url,timing:"now"}}); await new Promise(r=>setTimeout(r,300)); res.notLeader=!sent.some(m=>m.id==="x0");
  const music=document.createElement('audio'); music.id='mu1'; music.volume=1; document.body.appendChild(music);
  View.ttsMsg({t:"tts",pid:TTP.pid,it:{id:"x1",url,timing:"after",alertId:"al1",duck:{on:true,pct:70}}}); await new Promise(r=>setTimeout(r,600)); res.waitAlert=!sent.some(m=>m.id==="x1"&&m.st==="playing");
  View.abHook("start",{id:"al1"}); await new Promise(r=>setTimeout(r,500)); res.notDuring=!sent.some(m=>m.id==="x1"&&m.st==="playing");
  View.abHook("end",{id:"al1"}); await new Promise(r=>setTimeout(r,700)); res.afterEnd=sent.some(m=>m.id==="x1"&&m.st==="playing"); res.ducked=vols.length>0&&vols[0]<0.5;
  await new Promise(r=>setTimeout(r,800)); res.done=sent.some(m=>m.id==="x1"&&m.st==="done"); res.restored=music.volume===1;
  View.ttsMsg({t:"tts",pid:TTP.pid,it:{id:"x1",url,timing:"now"}}); await new Promise(r=>setTimeout(r,300)); res.noDup=sent.filter(m=>m.id==="x1"&&m.st==="playing").length===1;
  // قائمة: عدة رسائل لا تتداخل + الدعم الكبير أولاً
  View.ttsMsg({t:"ttsctl",op:"pause"}); for(const [id,prio] of [["q1",0],["q2",0],["q3",1]]) View.ttsMsg({t:"tts",pid:TTP.pid,it:{id,url,timing:"now",prio}}); View.ttsMsg({t:"ttsctl",op:"resume"});
  await new Promise(r=>setTimeout(r,2600)); const order=sent.filter(m=>m.st==="playing"&&/^q/.test(m.id)).map(m=>m.id); res.order=order.join(",");
  let maxConc=0,cur=0; for(const m of sent){ if(m.st==="playing") cur++; if(["done","skipped","error"].includes(m.st)) cur--; maxConc=Math.max(maxConc,cur) } res.noOverlap=maxConc<=1;
  View.ttsMsg({t:"tts",pid:TTP.pid,it:{id:"s1",url,timing:"now"}}); await new Promise(r=>setTimeout(r,150)); View.ttsMsg({t:"ttsctl",op:"stop"}); await new Promise(r=>setTimeout(r,200)); res.stop=sent.some(m=>m.id==="s1"&&m.st==="skipped");
  return res });
 ok(R.cap&&R.claim,'stream link with an alert box claims the voice player'); ok(R.notLeader,'non-leader link stays silent (no double audio)');
 ok(R.waitAlert&&R.notDuring&&R.afterEnd,'default timing: read after the alert clip ends'); ok(R.ducked&&R.restored,'smart ducking lowers other platform audio, then restores it');
 ok(R.done&&R.noDup,'played once — repeated message ignored'); ok(R.order.startsWith('q3')&&R.order.split(',').length===3,'big donation first, others not dropped: '+R.order); ok(R.noOverlap,'no overlapping voices'); ok(R.stop,'stop current reading');
 // الاختصارات
 await p.evaluate(()=>{ document.querySelectorAll('.modal').forEach(m=>m.remove()); }); await p.evaluate(()=>hk2Open()); await p.waitForTimeout(300); await p.click('[data-hk2a="add"]'); await p.keyboard.press('F8'); await p.waitForTimeout(200); await p.selectOption('[data-hk2f="act"]','tts_stop'); await p.waitForTimeout(200); await p.click('[data-hk2save]'); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>hk2Set().keys.some(k=>k.combo==='F8'&&k.act==='tts_stop')),'F8 = stop the current reading (hotkeys)');
 ok(errs.length===0,'no page errors '+errs.slice(0,3).join(' | ')); console.log(okN+' passed, '+badN+' failed'); await b.close() })();
