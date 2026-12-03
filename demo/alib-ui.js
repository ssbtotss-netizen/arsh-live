/* ====== «مكتبة الأليرتات» + نموذج الإجراء المعبّأ تلقائياً + أدوات صفحة الإجراءات (بحث/فلترة/الشاشات) ====== */
const ALIB_SECS=[["all","الكل"],["official","آيرتات المنصة"],["community","المجتمع"],["mine","آيرتاتي"],["favs","المفضلة"]];
const ALIB_CATS=[["","الكل"],["money","💰 فلوس"],["diamond","💎 ألماس"],["fire","🔥 نار"],["royal","👑 ملكي"],["gaming","🎮 ألعاب"],["anime","🎭 أنمي"],["butterfly","🦋 فراشات"],["stars","✨ نجوم"],["funny","😂 كوميدي"],["saudi","🇸🇦 سعودي"],["cinematic","🎬 سينمائي"],["minimal","🫧 بسيط"]];
/** بدون قوالب الهوية القديمة (duck) في مكتبة الأليرتات */
const alibOfficial=()=>alOfficial().filter(a=>!/duck/i.test(a.id)&&!(a.tags||[]).includes("duck"));
function ALB(){ return S.alib||(S.alib={sec:CFG?"all":"official",cat:"",q:"",items:[],at:0,key:""}) }
function alibHTML(){ const A=ALB(); alibLoad();
 const L2=A.items.filter(a=>(!A.cat||a.category===A.cat)&&(!A.q||alSearch([a],A.q).length));
 return head("🎬 مكتبة الأليرتات","مرّر الماوس على أي آيرت عشان تشوفه، واضغط «استخدام» يفتح لك نموذج إجراء جاهز بالفيديو والاسم والمدة — تختار الحدث والشاشة وتحفظ.")+
 `<div class="card"><div class="row" style="gap:6px;flex-wrap:wrap">${ALIB_SECS.filter(([k])=>CFG||["official","mine","all"].includes(k)).map(([k,n])=>`<button class="btn sm ${A.sec===k?"pri":""}" data-alibsec="${k}">${n}</button>`).join("")}<input class="inp" style="max-width:240px;margin-inline-start:auto" placeholder="🔍 ابحث" value="${esc(A.q)}" data-alibq></div>
 <div class="al-chips" style="margin-top:8px">${ALIB_CATS.map(([k,n])=>`<button class="al-chip ${A.cat===k?"on":""}" data-alibcat="${k}">${n}</button>`).join("")}</div></div>
 <div class="al-grid alib-grid" data-alibgrid>${L2.length?L2.map(a=>{ const cov=a.coverUrl||a.coverData||((a.kind==="image"||a.kind==="gif")?(a.mediaUrl||a.mediaData):""); return `<div class="card al-card"><div class="al-th" data-alhv="${esc(a.id)}">${cov?`<img src="${esc(cov)}" alt="" loading="lazy">`:`<div class="al-acov"><span>${a.official?"✦":a.kind==="audio"?"🔊":"🎬"}</span><b>${esc(a.name||"")}</b></div>`}</div>
  <div class="row" style="justify-content:space-between;gap:6px;margin-top:6px"><b class="small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(a.name||"")}</b><span class="tag">${a.official?"✦ المنصة":a.mine?"آيرتي":"المجتمع"} · ${+a.durationSec||6}ث</span></div>
  <button class="btn sm pri" style="width:100%;margin-top:6px" data-alibuse="${esc(a.id)}">استخدام</button></div>` }).join(""):`<div class="empty">${A.loading?"جاري التحميل…":"لا توجد آيرتات هنا"}</div>`}</div>` }
async function alibLoad(force){ const A=ALB(), key=A.sec; if(!force&&A.key===key&&Date.now()-A.at<30000) return; A.key=key; A.at=Date.now(); A.loading=true;
 let items=[]; if(A.sec==="official") items=alibOfficial(); else if(!CFG) items=[...alLocal().map(a=>({...a,mine:true})),...(A.sec==="all"?alibOfficial():[])]; else { const j=await alApi("/api/alerts?section="+A.sec); items=(j.items||[]).concat(A.sec==="all"?alibOfficial():[]); for(const a of items) if(a.id&&!a.official) ALS().cache[a.id]=a }
 A.items=items; A.loading=false; alSyncDefs(); if(S.page==="alib"||S.page==="salerts") renderPage(true) }
function alibMount(){ const g=document.querySelector("[data-alibgrid]"); if(g) alHoverWireEl(g) }
/** كل «صناديق الآيرتات» (الشاشات) في كل المشاهد */
function actScreens(){ const out=[]; for(const l of S.layouts) for(const w of l.widgets) if(w.type==="abox") out.push({w,l}); return out }
function actGroups(){ return [...new Set(S.bots.actions.map(r=>r.group).filter(Boolean))] }
function alibForm(a,rule){ const scr=actScreens(), grp=actGroups(), r=rule||{}, t=(r.trigger||{type:"gift"}), A0=(r.actions||[]).find(x=>x.t==="alert")||{}, tts=(r.actions||[]).find(x=>x.t==="tts");
 const opt=(L,v)=>L.map(([k,n])=>`<option value="${esc(k)}" ${String(v)===String(k)?"selected":""}>${esc(n)}</option>`).join("");
 const m=modal(`<div class="kit-modal" data-alibform="${esc(a.id)}"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">⚡ إجراء جديد من «${esc(a.name||"")}»</h3><button class="btn sm" data-close>✕</button></div>
  <div class="alib-fw"><div class="al-th alib-pv" data-alhv="${esc(a.id)}"></div><div>
  <div class="kit-cfg2"><div class="kit-f" style="grid-column:1/-1"><label>اسم الإجراء</label><input class="inp" data-af2="name" maxlength="60" value="${esc(r.name||a.name||"")}"></div>
   <div class="kit-f"><label>نوع الحدث</label><select class="inp" data-af2="ttype">${opt(ACT_TRIGGERS.filter(([k])=>k!=="goal"),t.type||"gift")}</select></div>
   <div class="kit-f" data-afdet><label>تفاصيل</label><input class="inp" data-af2="tval" value="${esc(t.giftId||t.text||(t.type==="likes"?t.every:t.type==="giftValue"?t.minValue:t.type==="donation"?t.minAmount:"")||"")}" placeholder="اسم الهدية / الكلمة / العدد"></div>
   <div class="kit-f"><label>الشاشة</label><select class="inp" data-af2="screen">${scr.map(({w,l})=>`<option value="${w.id}" ${r.screen===w.id?"selected":""}>${esc(w.name||"صندوق الآيرتات")} — ${esc(l.name)}</option>`).join("")}<option value="__new" ${scr.length?"":"selected"}>＋ شاشة جديدة</option></select></div>
   <div class="kit-f"><label>المجموعة</label><input class="inp" data-af2="group" list="alib-groups" maxlength="30" value="${esc(r.group||"")}" placeholder="مثلاً: الهدايا الكبيرة"><datalist id="alib-groups">${grp.map(g=>`<option value="${esc(g)}">`).join("")}</datalist></div>
   <div class="kit-f"><label>المدة (ث)</label><input class="inp" type="number" min="1" max="600" data-af2="dur" value="${+A0.dur||+a.durationSec||6}" style="width:90px"></div>
   <div class="kit-f"><label>انتظار لكل مستخدم (ث)</label><input class="inp" type="number" min="0" max="86400" data-af2="ucd" value="${+r.userCooldownSec||0}" style="width:90px"></div>
   <div class="kit-f"><label>انتظار عام (ث)</label><input class="inp" type="number" min="0" max="86400" data-af2="cd" value="${+r.cooldownSec||0}" style="width:90px"></div>
   <div class="kit-f"><label>الصوت %</label><input class="inp" type="number" min="0" max="100" data-af2="vol" value="${A0.vol??80}" style="width:90px"></div>
   <div class="kit-f" style="grid-column:1/-1"><label>الرسالة على الآيرت</label><input class="inp" data-af2="msg" maxlength="120" value="${esc(A0.text??"شكراً {user} ❤️")}" placeholder="{user} {gift} {count} {value}"></div>
   <div class="kit-f" style="grid-column:1/-1"><label><input type="checkbox" data-af2="tts" ${tts?"checked":""}> قراءة صوتية TTS</label><input class="inp" data-af2="ttstext" maxlength="160" value="${esc(tts?tts.text:"شكراً {user}")}"></div></div>
  <div class="row" style="gap:8px;margin-top:10px"><button class="btn pri" data-alibsave="${esc(a.id)}">💾 حفظ الإجراء</button><button class="btn" data-alibtry="${esc(a.id)}">▶ تجربة على الشاشة</button><button class="btn" data-close>إلغاء</button></div>
  <p class="mut small">التجربة تعرض الآيرت على الشاشة المختارة باسم «تجربة» ولا تُحسب في أي إحصائية.</p></div></div></div>`);
 m.classList.add("alib-m"); alHoverWireEl(m); m.__rule=rule||null; return m }
function alibFormRead(m){ const v=k=>{ const i=m.querySelector(`[data-af2="${k}"]`); return i?(i.type==="checkbox"?i.checked:i.value):"" }; return {name:String(v("name")).trim().slice(0,60)||"إجراء",ttype:v("ttype"),tval:String(v("tval")).trim().slice(0,80),screen:v("screen"),group:String(v("group")).trim().slice(0,30),dur:Math.max(1,Math.min(600,+v("dur")||6)),ucd:Math.max(0,Math.min(86400,+v("ucd")||0)),cd:Math.max(0,Math.min(86400,+v("cd")||0)),vol:Math.max(0,Math.min(100,+v("vol")||0)),msg:String(v("msg")).slice(0,120),tts:!!v("tts"),ttstext:String(v("ttstext")).slice(0,160)} }
/** شاشة جديدة = «صندوق آيرتات» في مشهد التراكبات برابط مستقل */
function actNewScreen(){ const n=actScreens().length+1, w=newWidget("abox",{x:0,y:0,w:1,h:1,name:"شاشة الإجراءات "+n}); w.visible=true; if(!kitReal(w)) return null; return w }
function alibTrig(F){ const t={type:F.ttype}; if(F.ttype==="gift") t.giftId=F.tval; else if(F.ttype==="giftValue") t.minValue=Math.max(1,+F.tval||1); else if(F.ttype==="likes") t.every=Math.max(1,+F.tval||100); else if(F.ttype==="keyword"||F.ttype==="command") t.text=F.tval; else if(F.ttype==="donation") t.minAmount=Math.max(0,+F.tval||0); return t }
async function alibEnsureUse(a){ if(!CFG||!a||a.official||a.mine||a.using) return true; const j=await alApi("/api/alerts/"+a.id+"/act",{method:"POST",body:{act:"use"}}); if(j.error){ toast(j.error==="not_available"?"هذا الآيرت لم يعد متاحاً":"تعذر: "+j.error); return false } a.using=true; ALS().cache[a.id]=a; ALS().usableAt=0; return true }
document.addEventListener("click",async e=>{ const b=e.target.closest&&e.target.closest("[data-alibsec],[data-alibcat],[data-alibuse],[data-alibsave],[data-alibtry],[data-actfilter],[data-scrcopy],[data-scrnew],[data-scrtoggle]"); if(!b) return; const d=b.dataset, A=ALB();
 if(d.alibsec){ A.sec=d.alibsec; A.items=[]; alibLoad(true); return renderPage(true) }
 if(d.alibcat!==undefined){ A.cat=d.alibcat; return renderPage(true) }
 const find=id=>A.items.find(x=>x.id===id)||ALS().cache[id]||alOfficial().find(x=>x.id===id);
 if(d.alibuse){ const a=find(d.alibuse); if(!a) return; if(!(await alibEnsureUse(a))) return; alHoverStop(); return alibForm(a) }
 if(d.alibtry){ const m=b.closest(".alib-m"), F=alibFormRead(m); let scr=F.screen; if(scr==="__new"){ const w=actNewScreen(); if(!w) return; scr=w.id; const sel=m.querySelector('[data-af2="screen"]'); sel.insertAdjacentHTML("afterbegin",`<option value="${w.id}" selected>${esc(w.name)}</option>`) }
  send({t:"kitdemo",wid:"",ev:{type:"alertdemo",alertId:d.alibtry,screen:scr,text:F.msg,dur:F.dur,user:{name:"تجربة"}}}); return toast("▶ أُرسلت تجربة للشاشة — افتح رابطها في OBS لتشاهدها") }
 if(d.alibsave){ const m=b.closest(".alib-m"), F=alibFormRead(m); let scr=F.screen; if(scr==="__new"){ const w=actNewScreen(); if(!w) return; scr=w.id }
  const r=m.__rule||newActRule(); Object.assign(r,{name:F.name,group:F.group,screen:scr,cooldownSec:F.cd,userCooldownSec:F.ucd,trigger:{...(r.trigger||{}),...alibTrig(F)},actions:[{t:"alert",alertId:d.alibsave,dur:F.dur,text:F.msg,vol:F.vol},...(F.tts?[{t:"tts",text:F.ttstext}]:[])]});
  if(!m.__rule) S.bots.actions.push(r); alSyncDefs(); actSave(false); m.remove(); toast("✓ حُفظ الإجراء «"+r.name+"»"); return go("actions") }
 if(d.actfilter!==undefined){ S.actF=d.actfilter; return renderPage(true) }
 if(d.scrcopy){ const it=actScreens().find(x=>x.w.id===d.scrcopy); if(it) copy(overlayURL(it.l,it.w.id)); return }
 if(d.scrnew){ const w=actNewScreen(); if(w){ toast("＋ أُنشئت «"+w.name+"»"); renderPage(true) } return }
 if(d.scrtoggle){ const it=actScreens().find(x=>x.w.id===d.scrtoggle); if(!it) return; it.w.abPaused=!it.w.abPaused; save(); if(it.l.kit) kitPush(it.l); else pushLayout(); return renderPage(true) } });
document.addEventListener("input",e=>{ const t=e.target; if(t.matches&&t.matches("[data-alibq]")){ ALB().q=t.value; const pos=t.selectionStart; renderPage(true); const n=document.querySelector("[data-alibq]"); if(n){ n.focus(); n.setSelectionRange(pos,pos) } }
 if(t.matches&&t.matches("[data-actq]")){ S.actQ=t.value; const pos=t.selectionStart; renderPage(true); const n=document.querySelector("[data-actq]"); if(n){ n.focus(); n.setSelectionRange(pos,pos) } } });
/** أعلى صفحة الإجراءات: بحث وفلترة + الشاشات وروابطها */
function actToolsHTML(){ const R_=S.bots.actions, grp=actGroups(), f=S.actF||"", scr=actScreens();
 const cnt=id=>R_.filter(r=>r.screen===id).length;
 return `<div class="card act-tools"><div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><input class="inp" style="max-width:260px" placeholder="🔍 ابحث في الإجراءات" value="${esc(S.actQ||"")}" data-actq>
  <button class="btn sm ${!f?"pri":""}" data-actfilter="">الكل (${R_.length})</button><button class="btn sm ${f==="on"?"pri":""}" data-actfilter="on">المفعّلة</button><button class="btn sm ${f==="off"?"pri":""}" data-actfilter="off">الموقوفة</button>${grp.map(g=>`<button class="btn sm ${f==="g:"+g?"pri":""}" data-actfilter="g:${esc(g)}">📁 ${esc(g)}</button>`).join("")}<button class="btn sm" data-go="alib" style="margin-inline-start:auto">🎬 مكتبة الأليرتات</button></div></div>
 <div class="card"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">🖥️ الشاشات</h3><button class="btn sm" data-scrnew>＋ شاشة جديدة</button></div>
 ${scr.length?`<table class="tbl" style="margin-top:8px"><tr><th>الشاشة</th><th>المشهد</th><th>الحالة</th><th>الإجراءات المرتبطة</th><th></th></tr>${scr.map(({w,l})=>`<tr><td>${esc(w.name||"صندوق الآيرتات")}</td><td class="mut small">${esc(l.name)}</td><td>${w.abPaused?"⏸️ موقوفة":"▶️ تعمل"}</td><td>${cnt(w.id)}</td><td class="row" style="gap:4px"><button class="btn xs" data-scrcopy="${w.id}">🔗 نسخ الرابط</button><button class="btn xs" data-scrtoggle="${w.id}">${w.abPaused?"تشغيل":"إيقاف"}</button></td></tr>`).join("")}</table><p class="mut small">طابور كل شاشة يُدار داخل رابطها في OBS (تظهر الآيرتات بالترتيب وبالأولوية).</p>`:`<p class="mut small">ما فيه شاشات بعد — أنشئ شاشة وانسخ رابطها لـ OBS، أو اختر «شاشة جديدة» من نموذج الإجراء.</p>`}</div>` }
function actFilterRule(r){ const f=S.actF||"", q=(S.actQ||"").trim().toLowerCase(); if(f==="on"&&r.enabled===false) return false; if(f==="off"&&r.enabled!==false) return false; if(f.startsWith("g:")&&r.group!==f.slice(2)) return false;
 if(q&&!(String(r.name||"")+" "+(r.group||"")+" "+((r.trigger||{}).type||"")+" "+((r.trigger||{}).giftId||"")+" "+((r.trigger||{}).text||"")).toLowerCase().includes(q)) return false; return true }
