/* ====== V8 — Stream Collections: باقات تصاميم متكاملة ومتناسقة لكل البث ====== */
const COLS=[
 {id:"diamond",name:"Diamond Elite",ar:"نخبة الألماس",desc:"ألماس وكريستال فاخر",c:"#7fd3ff",likes:"l7_diamond",gifts:"l8_diamondElite",don:"l8_diamondElite",timer:"st_diamondOrbit",goal:"ring",alert:"card",fx:"diamonds"},
 {id:"royal",name:"Royal Gold",ar:"الذهب الملكي",desc:"ذهب ملكي وخامات معدنية",c:"#f2c443",likes:"l7_royalGold",gifts:"l7_royalGold",don:"l8_black",timer:"st_royalGold",goal:"pill",alert:"banner",fx:"crown"},
 {id:"ghost",name:"Ghost Collection",ar:"الشفافة بالكامل",desc:"شفافية حقيقية لا تحجب اللعبة ولا وجهك",c:"#ffffff",likes:"l8_ghostGlass",gifts:"l8_crystalWings",don:"l7_pureSilver",timer:"st_pureTime",goal:"bar",alert:"minimal",fx:"flare"},
 {id:"butterfly",name:"Butterfly Luxury",ar:"الفراشات الفاخرة",desc:"فراشات ناعمة ومتحركة",c:"#f5c6e4",likes:"l7_butterfly",gifts:"l7_butterfly",don:"l8_rose",timer:"st_butterflyElegance",goal:"heart",alert:"spot",fx:"wings"},
 {id:"midnight",name:"Midnight",ar:"منتصف الليل",desc:"أسود وكحلي وفضي",c:"#c9d0de",likes:"l7_crystalEye",gifts:"l8_midnight",don:"l8_midnight",timer:"st_midnightLuxury",goal:"ring",alert:"card",fx:"flare"},
 {id:"ice",name:"Ice Platinum",ar:"البلاتين الجليدي",desc:"كريستال جليدي وبلاتين",c:"#a9e3ff",likes:"l8_icePlatinum",gifts:"l8_icePlatinum",don:"l8_diamondElite",timer:"st_frozenTime",goal:"thermo",alert:"card",fx:"diamonds"},
 {id:"black",name:"Black Edition",ar:"الإصدار الأسود",desc:"طابع أسود فاخر بلمسة ذهب",c:"#f2c443",likes:"l8_black",gifts:"l7_blackViolet",don:"l8_black",timer:"st_blackDiamond",goal:"bar",alert:"card",fx:"crown"},
 {id:"rose",name:"Rose Luxury",ar:"الورد الفاخر",desc:"ورد وحرير وذهب وردي",c:"#f3a8a0",likes:"l8_rose",gifts:"l8_rose",don:"l7_butterfly",timer:"st_elegantTypography",goal:"heart",alert:"spot",fx:"wings"},
 {id:"gaming",name:"Gaming Elite",ar:"نخبة القيمنق",desc:"طابع قيمنق احترافي",c:"#00e5ff",likes:"l8_gaming",gifts:"l8_gaming",don:"l7_blackViolet",timer:"st_gamingHUD",goal:"battery",alert:"banner",fx:"shock"},
 {id:"white",name:"White Signature",ar:"التوقيع الأبيض",desc:"أبيض وفضي وتصاميم نظيفة",c:"#ffe08a",likes:"l8_goldSignature",gifts:"l7_pureSilver",don:"l8_goldSignature",timer:"st_goldenLine",goal:"bar",alert:"minimal",fx:"flare"},
 {id:"cinema",name:"Cinematic",ar:"السينمائي",desc:"إضاءة وانعكاسات سينمائية",c:"#9fd0ff",likes:"l7_crystalEye",gifts:"l7_diamond",don:"l8_b6o6",timer:"st_cinematicCountdown",goal:"ring",alert:"spot",fx:"flare"},
 {id:"b6o6",name:"B6O6 Exclusive",ar:"حصرية بطوط ستريم",desc:"تصاميم حصرية بهوية المنصة",c:"#4d8dff",likes:"l8_b6o6",gifts:"l8_b6o6",don:"l8_b6o6",timer:"st_b6o6Signature",goal:"ring",alert:"card",fx:"shock"},
];
const COL_ITEMS=[["likes","قائمة المكبسين"],["gifts","قائمة الداعمين (كوينز)"],["don","قائمة داعمي الدونيشن"],["timer","مؤقت السابثون"],["goalLikes","هدف التكبيس"],["goalGifts","هدف الدعم"],["alerts","تنبيهات المتابعة والهدايا والاشتراك"],["brb","شاشة سأعود قريباً"],["wow","مؤثرات WOW"]];
function colSel(id){ S.colSel=S.colSel||{}; return S.colSel[id]||(S.colSel[id]=Object.fromEntries(COL_ITEMS.map(([k])=>[k,true]))) }
function colHTML(){ return head("💎 باقات البث","اختر هوية كاملة متناسقة بضغطة: القوائم والمؤقت والأهداف والتنبيهات وشاشة الاستراحة ومؤثرات WOW بنفس الطابع. تقدر تختار عناصر محددة، وما يتغير شي في بثك قبل ما توافق على قائمة التغييرات.")+
 `<div class="col-grid">${COLS.map(c=>{ const sel=colSel(c.id); return `<div class="col-card" data-colcard="${c.id}" style="--cc:${c.c}">
  <div class="col-pv dpv" data-colpv="${c.id}"></div>
  <div class="col-meta"><b>${esc(c.name)}</b><span class="mut small">${esc(c.ar)} — ${esc(c.desc)}</span></div>
  <div class="col-items">${COL_ITEMS.map(([k,t])=>`<label class="kit-ck"><input type="checkbox" data-colitem="${c.id}:${k}" ${sel[k]?"checked":""}> ${t}</label>`).join("")}</div>
  <div class="row" style="gap:6px;padding:0 12px 12px;flex-wrap:wrap"><button class="btn pri sm" data-colapply="${c.id}" data-all="1">✨ تطبيق الباقة بالكامل</button><button class="btn sm" data-colapply="${c.id}">تطبيق المحدد فقط</button><button class="btn sm" data-colzoom="${c.id}">🔍 معاينة</button></div></div>` }).join("")}</div>
 ${S.colUndo?`<div class="card" style="margin-top:12px;display:flex;gap:10px;align-items:center;justify-content:space-between"><span>طبّقت باقة «${esc(S.colUndo.name)}». تبي ترجع لإعداداتك السابقة؟</span><button class="btn sm" data-colundo>↩ تراجع</button></div>`:""}` }
function colMount(){ dpvObserve("col","[data-colpv]",h=>{ const c=COLS.find(x=>x.id===h.dataset.colpv); if(!c) throw new Error("collection"); rkStage(h,{type:"rank",id:"colpv_"+c.id,rkSrc:"likes",rkD:c.likes,rkN:3},720,405,{rkDemo:true,pvCenter:true}) },kitUnmountPv,{hover:true}) }
/** ما الذي سيتغير لو طُبّقت الباقة (قبل الموافقة) */
function colPlan(c,items){ const P=[], ST=stLayW()[0];
 const rk=(src,id,lbl)=>{ const w=rkW(src); P.push({k:src,lbl,from:(L7_BY_ID[w.rkD]||R6_BY_ID[w.rkD]||{}).name||"التصميم الحالي",to:L7_BY_ID[id].name,apply:()=>{ w.rkD=id; w.rkLegacy=0; return kitReal(w) },snap:()=>{ const v={rkD:w.rkD,rkLegacy:w.rkLegacy}; return ()=>{ Object.assign(w,v); kitReal(w) } }}) };
 if(items.likes) rk("likes",c.likes,"قائمة المكبسين"); if(items.gifts) rk("gifts",c.gifts,"قائمة الداعمين"); if(items.don) rk("don",c.don,"داعمي الدونيشن");
 if(items.timer){ if(ST&&ST_BY_ID[c.timer]) P.push({k:"timer",lbl:"مؤقت السابثون",from:(ST_BY_ID[ST.design]||{}).name||"الحالي",to:ST_BY_ID[c.timer].name+" (الوقت ما يتغير)",apply:()=>{ stUse(c.timer,true); return true },snap:()=>{ const d=ST.design; return ()=>{ ST.design=d; save(); pushLayout(); refreshView(ST) } }}); else P.push({k:"timer",lbl:"مؤقت السابثون",skip:"ما عندك مؤقت سابثون في التخطيط الحالي — أضفه من «نظام السبثون» أولاً"}) }
 const kw=(w,lbl,vals)=>{ const keys=Object.keys(vals); P.push({k:lbl,lbl,from:"الإعدادات الحالية",to:Object.values(vals).filter(v=>typeof v==="string").join(" · "),apply:()=>{ Object.assign(w,vals); return kitReal(w) },snap:()=>{ const v=Object.fromEntries(keys.map(k=>[k,w[k]])); return ()=>{ Object.assign(w,v); kitReal(w) } }}) };
 if(items.goalLikes) kw(goalW("likes"),"هدف التكبيس",{gShape:c.goal,color:c.c});
 if(items.goalGifts) kw(goalW("gifts"),"هدف الدعم",{gShape:c.goal,color:c.c});
 if(items.alerts) for(const k of ["follow","gift","sub"]) kw(kitW(k),"تنبيه "+KIT_KINDS[k].label.replace("تنبيه ",""),{shape:c.alert,color:c.c});
 if(items.brb) kw(kitW("brb"),"شاشة سأعود قريباً",{color:c.c});
 if(items.wow) kw(kitW("wow"),"مؤثرات WOW",{color:c.c,wowTopFx:c.fx==="diamonds"?"crown":c.fx,wowGiftFx:c.fx,wowDonFx:"flare",wowLikesFx:"shock"});
 return P }
function colConfirm(id,all){ const c=COLS.find(x=>x.id===id); if(!c) return; const items=all?Object.fromEntries(COL_ITEMS.map(([k])=>[k,true])):colSel(id); const P=colPlan(c,items); S.colP={c,P};
 if(!P.length) return toast("اختر عنصراً واحداً على الأقل");
 modal(`<div style="width:min(620px,92vw)"><h3 style="margin-top:0">💎 تطبيق باقة «${esc(c.name)}»</h3><p class="mut small">هذي التغييرات اللي بتصير — ما يتغير شي قبل ما تضغط «موافق». بيانات البث والعدادات والوقت ما تنمس، والروابط نفسها.</p>
  <div class="col-plan">${P.map(p=>`<div class="col-pl ${p.skip?"skip":""}"><b>${esc(p.lbl)}</b><span>${p.skip?esc(p.skip):`${esc(p.from)} ← <em>${esc(p.to)}</em>`}</span></div>`).join("")}</div>
  <div class="row" style="gap:8px;margin-top:12px"><button class="btn pri" data-colok>✓ موافق، طبّق</button><button class="btn" data-close>إلغاء</button></div></div>`) }
function colApply(){ const X=S.colP; if(!X) return; const undo=[], fail=[]; for(const p of X.P){ if(p.skip) continue; const u=p.snap(); let ok=false; try{ ok=p.apply() }catch(e){ console.warn("[collections]",e) } if(ok) undo.push(u); else fail.push(p.lbl) }
 S.colUndo={name:X.c.name,fns:undo}; document.querySelectorAll(".modal").forEach(m=>m.remove()); renderPage(true);
 toast(fail.length?`✓ طُبّقت الباقة — ما قدرت أطبّق: ${fail.join("، ")}`:`✓ طُبّقت باقة «${X.c.name}» — الروابط نفسها ما تغيّرت`) }
function colZoom(id){ const c=COLS.find(x=>x.id===id); if(!c) return; const m=modal(`<div class="r6z"><div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">💎 ${esc(c.name)}</h3><button class="btn sm" data-close>✕</button></div>
  <div class="col-zg"><div class="r6z-pv l7s-pv" data-bg="game" data-colz="likes"></div><div class="r6z-pv l7s-pv" data-bg="cam" data-colz="gifts"></div><div class="r6z-pv l7s-pv" data-bg="checker" data-colz="wow"></div><div class="r6z-pv l7s-pv" data-bg="game" data-colz="goal"></div></div></div>`); m.classList.add("r6z-m");
 requestAnimationFrame(()=>{ const q=s=>m.querySelector(`[data-colz="${s}"]`); rkStage(q("likes"),{type:"rank",id:"cz1",rkSrc:"likes",rkD:c.likes,rkN:5},960,540,{rkDemo:true,pvCenter:true}); rkStage(q("gifts"),{type:"rank",id:"cz2",rkSrc:"gifts",rkD:c.gifts,rkN:5},960,540,{rkDemo:true,pvCenter:true});
  const wv=rkStage(q("wow"),{type:"kit",kind:"wow",id:"cz3",...KIT_DEFAULTS.wow,color:c.c,wowTopFx:c.fx==="diamonds"?"crown":c.fx,wowGiftFx:c.fx},960,540,{mute:true}); let n=0; const t=setInterval(()=>{ if(!wv.el.isConnected) return clearInterval(t); wv.kitPush({type:"wowdemo",kind:["top","gift","don","likes"][n++%4],name:"نورة",test:true},true) },5200); wv.kitPush({type:"wowdemo",kind:"top",name:"نورة",test:true},true);
  const gv=rkStage(q("goal"),{type:"kit",kind:"goal",id:"cz4",...KIT_DEFAULTS.goal,gSrc:"likes",gShape:c.goal,color:c.c,gTarget:10000},960,540,{}); try{ gv.goalDemo&&gv.goalDemo(60000) }catch(_){} }) }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-colapply],[data-colok],[data-colundo],[data-colzoom]"); if(!b) return;
 if(b.dataset.colapply) return colConfirm(b.dataset.colapply,!!b.dataset.all);
 if(b.dataset.colzoom!==undefined) return colZoom(b.dataset.colzoom);
 if(b.hasAttribute("data-colok")) return colApply();
 if(b.hasAttribute("data-colundo")){ const U=S.colUndo; if(!U) return; for(const f of U.fns) try{ f() }catch(_){} S.colUndo=null; save(); renderPage(true); return toast("↩ رجعت إعداداتك السابقة") } });
document.addEventListener("change",e=>{ const t=e.target; if(t.dataset&&t.dataset.colitem){ const [id,k]=t.dataset.colitem.split(":"); colSel(id)[k]=t.checked } });
