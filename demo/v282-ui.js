/* ====== V28.2 — FULL DESIGN FREEDOM (لوحة التحكم)
   • بطاقة «عناصر التصميم» أعلى خصائص أي عنصر: الأساسيات أولاً + «تخصيص متقدم»
   • المحرر المرئي: اضغط أي جزء في المعاينة ← حرّكه/كبّره/دوّره/لوّنه/أخفه/اقفله/قدّمه وأخّره/استعده
   • الأوضاع الجاهزة للمؤقت بمعاينات حقيقية، تراجع/إعادة، استعادة الأصل، حفظ وتطبيق، حفظ كتصميم خاص، نسخ الرابط
   • يُحفظ في w.parts داخل التخطيط ⇒ نفس الرابط، ويُطبّق في OBS وTikTok LIVE Studio والرابط الموحد ====== */
const p2Clone=o=>JSON.parse(JSON.stringify(o||{}));
/** الأجزاء الموجودة فعلاً في هذا التصميم (من الرسم الحقيقي) — لا أزرار لعناصر غير موجودة */
function p2Present(w,el){ if(!el) return partDefs(w).filter(d=>d.t==="fx"); const out=[];
 for(const d of partDefs(w)){ if(d.t==="fx"){ if(d.k==="fx"&&!p2HasAnim(el)) continue; if(d.k==="glow"&&!p2HasGlow(el)) continue; if(d.k==="shadow"&&!p2HasShadow(el)) continue; out.push(d); continue }
  let m=[]; try{ m=[...el.querySelectorAll(d.sel)].filter(x=>x!==el&&!x.closest(".rh,.lockb")) }catch(e){}
  if(!m.length) continue; if(m.some(x=>x.contains(el.querySelector(".st-num,.tt-num")))&&d.k!=="num") continue; // لا نعرض جزءاً يخفي الأرقام نفسها
  out.push(d) } return out }
function p2Walk(el,f){ let n=0; for(const x of [el,...el.querySelectorAll("*")]){ if(++n>400) break; try{ if(f(getComputedStyle(x))) return true }catch(e){} } return false }
const p2HasAnim=el=>p2Walk(el,c=>c.animationName&&c.animationName!=="none");
const p2HasGlow=el=>p2Walk(el,c=>(c.textShadow&&c.textShadow!=="none")||(c.filter&&/drop-shadow|blur|brightness/.test(c.filter)));
const p2HasShadow=el=>p2Walk(el,c=>c.boxShadow&&c.boxShadow!=="none");
const p2View=w=>{ try{ const v=views.get(w.id); return v&&v.el }catch(e){ return null } };

/* ---------- البطاقة في خصائص العنصر ---------- */
function p2CardHTML(w){ const P=w.parts||{}, el=p2View(w), pres=p2Present(w,el), has=k=>pres.some(d=>d.k===k), isT=PART_TIMER_TYPES.has(w.type), colK=isT?"num":"value";
 const tg=(k,l)=>has(k)?`<label class="p2-tg"><input type="checkbox" data-p2q="${k}" data-wid="${esc(w.id)}" ${P[k]&&P[k].hide?"":"checked"}><span>${l}</span></label>`:"";
 const n=Object.keys(P).length;
 return `<div class="card p2-card"><div class="row" style="justify-content:space-between;align-items:center"><b>🧩 عناصر التصميم</b>${n?`<small class="mut">${n} تعديل</small>`:""}</div>
 ${pres.some(d=>d.t!=="fx")?"":`<p class="mut small">أجزاء هذا العنصر (الأسماء، الصور، الأرقام…) تظهر هنا لما يكون فيه بيانات من بثك.</p>`}<div class="p2-tgs">${tg("title","إظهار العنوان")}${tg("bg","إظهار الخلفية")}${tg("frame","إظهار الإطار")}${tg("fx","إظهار المؤثرات")}</div>
 <div class="grid g2" style="gap:6px">${has(colK)?`<div class="fld"><label>${isT?"لون الأرقام":"لون الأرقام والمبالغ"}</label><input type="color" data-p2c="${colK}" data-wid="${esc(w.id)}" value="${esc((P[colK]&&P[colK].color)||"#ffffff")}"></div>`:""}<div class="fld"><label>الحجم</label><input type="range" min=".5" max="2.5" step=".05" value="${w.fontScale||1}" data-wf="fontScale" data-wid="${esc(w.id)}"></div></div>
 <div class="row" style="gap:6px;margin-top:6px"><button class="btn sm pri" data-p2open="${esc(w.id)}">✏️ تخصيص متقدم</button>${n?`<button class="btn sm" data-p2reset="${esc(w.id)}">↺ التصميم الأصلي</button>`:""}</div></div>` }
if(typeof renderProps==="function"){ const _rp282=renderProps; renderProps=function(){ _rp282(); try{ const el=document.getElementById("props"), w=L().widgets.find(x=>x.id===S.sel); if(!el||!w||el.querySelector(".p2-card")) return; const h=el.querySelector("h3"); const html=p2CardHTML(w); h?h.insertAdjacentHTML("afterend",html):el.insertAdjacentHTML("afterbegin",html); if(!el.dataset.p2r){ el.dataset.p2r=1 } setTimeout(()=>{ const c=el.querySelector(".p2-card"); if(c&&w.id===S.sel){ const n=document.createElement("div"); n.innerHTML=p2CardHTML(w); c.replaceWith(n.firstElementChild) } },400) }catch(e){} } }
function p2Commit(w,parts,msg){ w.parts=partsNorm(parts); if(!Object.keys(w.parts).length) delete w.parts; save(); pushLayout(); try{ refreshView(w) }catch(e){} try{ renderProps() }catch(e){} if(msg) toast(msg) }
document.addEventListener("change",e=>{ const t=e.target, d=t.dataset||{}; if(!d.p2q&&!d.p2c) return; const w=findW(d.wid); if(!w) return; const P=p2Clone(w.parts);
 if(d.p2q){ P[d.p2q]=P[d.p2q]||{}; if(t.checked) delete P[d.p2q].hide; else P[d.p2q].hide=1 } else { P[d.p2c]=P[d.p2c]||{}; P[d.p2c].color=t.value }
 p2Commit(w,P) },true);
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-p2open],[data-p2reset],[data-p2sa]"); if(!b) return; e.stopImmediatePropagation(); const d=b.dataset;
 if(d.p2open) return p2Open(d.p2open); if(d.p2reset){ const w=findW(d.p2reset); if(w&&confirm("استعادة التصميم الأصلي لهذا العنصر؟")) p2Commit(w,{},"تمت استعادة التصميم الأصلي"); return }
 if(d.hasOwnProperty("p2sa")){ const w=L().widgets.find(x=>x.type==="subathon"); if(!w) return toast("أضف مؤقت السابثون لمشهدك أولاً"); return p2Open(w.id) } },true);

/* ---------- المحرر المرئي ---------- */
let P2=null;
function p2Open(id){ const w=findW(id); if(!w) return; P2={id,draft:p2Clone(w.parts),title:w.title||"",undo:[],redo:[],sel:"",pv:null}; const m=modal(`<div class="p2e"></div>`); m.classList.add("p2-modal"); P2.m=m; p2Render() }
function p2W(){ const w=findW(P2.id); return {...w,id:"pe_"+w.id,title:P2.title,parts:P2.draft} }
function p2Push(){ P2.undo.push(JSON.stringify({d:P2.draft,t:P2.title})); if(P2.undo.length>60) P2.undo.shift(); P2.redo=[] }
function p2Set(k,f,v,noRender){ p2Push(); const o=P2.draft[k]=P2.draft[k]||{}; if(v===""||v==null||v===false) delete o[f]; else o[f]=v; if(!Object.keys(o).length) delete P2.draft[k]; P2.draft=partsNorm(P2.draft); p2Apply(); if(!noRender) p2Panel() }
function p2Apply(){ if(P2&&P2.pv){ try{ P2.pv.apply(p2W()); P2.pv.refresh(SRC(),true) }catch(e){} } }
function p2Render(){ const w=findW(P2.id), isT=PART_TIMER_TYPES.has(w.type);
 P2.m.querySelector(".p2e").innerHTML=`<div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">🧩 عناصر التصميم — ${esc(w.name||(TYPES[w.type]||{}).label||"")}</h3>
  <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm" data-p2x="undo" title="تراجع">↶ تراجع</button><button class="btn sm" data-p2x="redo" title="إعادة">↷ إعادة</button><button class="btn sm" data-p2x="orig">↺ التصميم الأصلي</button><button class="btn sm" data-lecopy="${esc(w.id)}">🔗 نسخ الرابط</button><button class="btn sm" data-p2x="savemine">💾 حفظ كتصميم خاص</button><button class="btn sm pri" data-p2x="apply">✓ حفظ وتطبيق</button><button class="btn sm" data-p2x="close">✕</button></div></div>
 ${isT?`<div class="p2-pres">${PART_PRESETS.map(([k,n])=>`<button data-p2pre="${k}"><div class="p2-ppv" data-p2ppv="${k}"></div><small>${n}</small></button>`).join("")}<button data-p2pre="custom" class="cur"><div class="p2-ppv p2-cust">✏️</div><small>تصميم مخصص</small></button></div>`:""}
 <div class="p2-body"><div class="p2-stage-w"><div class="p2-stage" data-p2stage></div><p class="mut small">اضغط أي جزء في المعاينة لتعديله مباشرة، واسحبه لتحريكه. التعديلات تظهر فوراً، وتنطبق على رابط البث الحالي بعد «حفظ وتطبيق».</p>${(p2Mine().length)?`<div class="p2-mine"><b class="small">تصاميمي الخاصة</b>${p2Mine().map((x,i)=>`<button class="btn xs" data-p2mine="${i}">${esc(x.name)}</button>`).join("")}</div>`:""}</div><div class="p2-panel" data-p2panel></div></div>`;
 const host=P2.m.querySelector("[data-p2stage]"), W=w.w*CV().w, H=w.h*CV().h, sc=Math.min(1,560/W,320/H), pw=Math.max(200,Math.round(W*sc)), ph=Math.max(90,Math.round(H*sc));
 host.style.cssText=`width:${pw}px;height:${ph}px`; P2.pv=rkStage(host,p2W(),Math.round(W),Math.round(H)); P2.W=W; P2.H=H; P2.sc=pw/W;
 if(isT) PART_PRESETS.forEach(([k,,v])=>{ const h=P2.m.querySelector(`[data-p2ppv="${k}"]`); if(!h) return; h.style.cssText="width:150px;height:64px"; rkStage(h,{...w,id:"pp_"+k+"_"+w.id,title:P2.title,parts:p2PreParts(k,v)},Math.round(W),Math.round(H)) });
 p2Wire(host); p2Panel() }
function p2PreParts(k,v){ const o=p2Clone(v); delete o._flame; return o }
function p2Panel(){ const w=findW(P2.id), el=P2.pv&&P2.pv.el, pres=p2Present(w,el), P=P2.draft, sel=P2.sel&&pres.find(d=>d.k===P2.sel);
 const isT=PART_TIMER_TYPES.has(w.type), basic=pres.filter(d=>PART_BASIC.includes(d.k)), rest=pres.filter(d=>!PART_BASIC.includes(d.k));
 const tgl=d=>`<label class="p2-tg ${P2.sel===d.k?"on":""}"><input type="checkbox" data-p2h="${d.k}" ${P[d.k]&&P[d.k].hide?"":"checked"}><span data-p2s="${d.k}">${d.l}</span>${d.t!=="fx"?`<em data-p2s="${d.k}">✏️</em>`:""}</label>`;
 const o=sel?(P[sel.k]||{}):{}, txt=sel&&sel.t!=="el";
 const rg=(f,l,a,b,s,v,u)=>`<div class="fld"><label><span>${l}</span><span>${v===""||v==null?"افتراضي":u?u(v):v}</span></label><input type="range" min="${a}" max="${b}" step="${s}" value="${v===""||v==null?(f==="size"?1:f==="op"?1:0):v}" data-p2f="${f}"></div>`;
 P2.m.querySelector("[data-p2panel]").innerHTML=(pres.some(d=>d.t!=="fx")?"":`<p class="mut small p2-empty">أجزاء هذا العنصر تظهر لما يكون فيه بيانات من بثك (أسماء، صور، أرقام). المعاينة تستخدم بياناتك الحقيقية.</p>`)+`<div class="p2-sec"><b>الأساسيات</b><div class="p2-tgs">${basic.map(tgl).join("")||'<span class="mut small">لا توجد عناصر أساسية في هذا التصميم</span>'}</div></div>
 ${isT?`<div class="p2-sec"><b>عنوان السابثون</b><div class="fld"><label>الكلمة (فاضية = اسم السابثون)</label><input class="inp" data-p2title value="${esc(P2.title)}" maxlength="40" placeholder="السابثون"></div>
  <div class="grid g2" style="gap:6px"><div class="fld"><label>الموقع</label><select class="inp" data-p2tf="pos">${PART_TITLE_POS.map(([k,n])=>`<option value="${k}" ${(P.title&&P.title.pos||"")===k?"selected":""}>${n}</option>`).join("")}</select></div><div class="fld"><label>الخط</label><select class="inp" data-p2tf="font">${PART_FONTS.map(([k,n])=>`<option value="${k}" ${(P.title&&P.title.font||"")===k?"selected":""}>${n}</option>`).join("")}</select></div></div>
  <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn xs" data-p2sel="title">✏️ تعديل العنوان (لون، حجم، ميلان، حدود، ظل)</button><label class="p2-tg"><input type="checkbox" data-p2tstill ${P.title&&P.title.still?"":"checked"}><span>حركة العنوان</span></label></div></div>`:""}
 <details class="p2-sec" ${P2.adv?"open":""} data-p2adv><summary><b>تخصيص متقدم — كل العناصر (${rest.length})</b></summary><div class="p2-tgs">${rest.map(tgl).join("")}</div>
  ${isT?`<div class="p2-units"><b class="small">الأرقام بشكل مستقل</b><div class="row" style="gap:4px;flex-wrap:wrap">${["d","h","m","s","num","sep","labels"].filter(k=>pres.some(d=>d.k===k)).map(k=>`<button class="btn xs ${P2.sel===k?"on":""}" data-p2sel="${k}">${pres.find(d=>d.k===k).l}</button>`).join("")}</div></div>`:""}</details>
 ${sel?`<div class="p2-sec p2-tool"><div class="row" style="justify-content:space-between;align-items:center"><b>✏️ ${sel.l}</b><button class="btn xs" data-p2x="unsel">إغلاق</button></div>
  ${sel.t==="fx"?"":`<div class="grid g2" style="gap:6px"><div class="fld"><label>اللون</label><input type="color" data-p2f="color" value="${esc(o.color||"#ffffff")}"></div>${txt?`<div class="fld"><label>الخط</label><select class="inp" data-p2f="font">${PART_FONTS.map(([k,n])=>`<option value="${k}" ${(o.font||"")===k?"selected":""}>${n}</option>`).join("")}</select></div>`:""}</div>
  ${rg("size","الحجم",.3,3,.05,o.size,v=>Math.round(v*100)+"%")}${rg("op","الشفافية",0,1,.05,o.op,v=>Math.round(v*100)+"%")}${rg("rot","التدوير",-180,180,1,o.rot,v=>v+"°")}${txt?rg("skew","الميلان",-30,30,1,o.skew,v=>v+"°")+rg("sp","المسافات",-.2,1,.02,o.sp,v=>(+v).toFixed(2)):""}
  ${txt?`<div class="grid g2" style="gap:6px"><div class="fld"><label>لون الحدود</label><input type="color" data-p2f="stroke" value="${esc(o.stroke||"#000000")}"></div>${rg("sw","سماكة الحدود",0,8,.5,o.sw,v=>v)}</div>${rg("sh","الظل",0,30,1,o.sh,v=>v)}`:""}
  <div class="row p2-acts" style="gap:4px;flex-wrap:wrap"><button class="btn xs" data-p2x="hide">${o.hide?"👁 إظهار":"🙈 إخفاء"}</button><button class="btn xs ${o.lock?"on":""}" data-p2x="lock">${o.lock?"🔒 مقفل":"🔓 قفل الموقع"}</button><button class="btn xs" data-p2x="front">⬆ تقديم</button><button class="btn xs" data-p2x="back">⬇ تأخير</button><button class="btn xs" data-p2x="partreset">↺ استعادة إعداداته</button>${sel.k==="title"||sel.k!=="num"?`<span class="mut small">اسحب العنصر في المعاينة لتحريكه</span>`:""}</div>`}</div>`:`<p class="mut small">اختر عنصراً بالضغط عليه في المعاينة أو على ✏️ بجانب اسمه.</p>`}` }
/* الضغط والسحب داخل المعاينة */
function p2Wire(host){ host.addEventListener("pointerdown",e=>{ const w=findW(P2.id), el=P2.pv.el, pres=p2Present(w,el).filter(d=>d.t!=="fx");
  let hit=null; for(let x=e.target;x&&x!==el.parentElement;x=x.parentElement){ hit=pres.find(d=>{ try{ return x.matches(d.sel) }catch(_){ return false } }); if(hit) break }
  if(!hit){ P2.sel=""; return p2Panel() } e.preventDefault(); P2.sel=hit.k; p2Panel(); const o=P2.draft[hit.k]||{}; if(o.lock) return toast("العنصر مقفل — افتح القفل لتحريكه");
  const sx=e.clientX, sy=e.clientY, x0=o.x||0, y0=o.y||0, sc=P2.sc; let moved=false; const tgt=e.target; host.setPointerCapture(e.pointerId);
  if(hit.k==="title"&&!(o.pos)){ /* السحب يحول العنوان لموقع مخصص */ }
  const mv=ev=>{ const dx=(ev.clientX-sx)/sc/P2.W, dy=(ev.clientY-sy)/sc/P2.H; if(Math.abs(ev.clientX-sx)+Math.abs(ev.clientY-sy)<3) return; if(!moved){ p2Push(); moved=true }
   const k=hit.k, d=P2.draft[k]=P2.draft[k]||{}; d.x=Math.max(-1,Math.min(1,Math.round((x0+dx)*1000)/1000)); d.y=Math.max(-1,Math.min(1,Math.round((y0+dy)*1000)/1000)); if(k==="title"&&(!d.pos||d.pos==="top"||d.pos==="tilt")) d.pos="custom"; p2Apply() };
  const up=()=>{ host.removeEventListener("pointermove",mv); host.removeEventListener("pointerup",up); if(moved){ P2.draft=partsNorm(P2.draft); p2Panel() } };
  host.addEventListener("pointermove",mv); host.addEventListener("pointerup",up) }) }
/* تصاميمي الخاصة: إعدادات العناصر محفوظة مع حسابك (داخل التخطيط) */
function p2Mine(){ const l=L(); return Array.isArray(l.partPresets)?l.partPresets:[] }
document.addEventListener("click",e=>{ if(!P2||!P2.m||!P2.m.isConnected) return; const b=e.target.closest&&e.target.closest("[data-p2x],[data-p2pre],[data-p2sel],[data-p2s],[data-p2mine]"); if(!b||!P2.m.contains(b)) return; e.stopImmediatePropagation(); e.preventDefault(); const d=b.dataset, w=findW(P2.id);
 if(d.p2sel||d.p2s){ P2.sel=d.p2sel||d.p2s; if(d.p2s) P2.adv=!!(P2.m.querySelector("[data-p2adv]")||{}).open; return p2Panel() }
 if(d.p2mine){ const x=p2Mine()[+d.p2mine]; if(x){ p2Push(); P2.draft=partsNorm(p2Clone(x.parts)); p2Apply(); p2Panel() } return }
 if(d.p2pre){ if(d.p2pre==="custom"){ P2.adv=true; return p2Panel() } const pr=PART_PRESETS.find(x=>x[0]===d.p2pre); if(pr){ p2Push(); P2.draft=partsNorm(p2PreParts(pr[0],pr[2])); p2Apply(); p2Panel(); P2.m.querySelectorAll("[data-p2pre]").forEach(x=>x.classList.toggle("cur",x===b)) } return }
 const a=d.p2x, k=P2.sel;
 if(a==="undo"||a==="redo"){ const from=a==="undo"?P2.undo:P2.redo, to=a==="undo"?P2.redo:P2.undo; if(!from.length) return; to.push(JSON.stringify({d:P2.draft,t:P2.title})); const s=JSON.parse(from.pop()); P2.draft=s.d; P2.title=s.t; p2Apply(); return p2Panel() }
 if(a==="orig"){ p2Push(); P2.draft={}; P2.title=w.title||""; p2Apply(); return p2Panel() }
 if(a==="apply"){ w.title=P2.title; p2Commit(w,P2.draft,"✓ تم الحفظ والتطبيق — نفس رابط البث"); return }
 if(a==="close"){ P2.m.remove(); P2=null; return }
 if(a==="savemine"){ const n=prompt("اسم التصميم الخاص",(w.name||"تصميمي")+" — مخصص"); if(!n) return; const l=L(); l.partPresets=[...p2Mine().filter(x=>x.name!==n),{name:n.slice(0,40),type:w.type,parts:partsNorm(P2.draft)}].slice(-20); save(); pushLayout(); toast("تم حفظ «"+n+"» في تصاميمك الخاصة"); return p2Render() }
 if(a==="unsel"){ P2.sel=""; return p2Panel() }
 if(!k) return; const o=P2.draft[k]||{};
 if(a==="hide") return p2Set(k,"hide",o.hide?"":1); if(a==="lock") return p2Set(k,"lock",o.lock?"":1);
 if(a==="front") return p2Set(k,"z",(o.z||0)+1); if(a==="back") return p2Set(k,"z",(o.z||0)-1);
 if(a==="partreset"){ p2Push(); delete P2.draft[k]; p2Apply(); return p2Panel() } },true);
document.addEventListener("change",e=>{ if(!P2||!P2.m||!P2.m.contains(e.target)) return; const t=e.target, d=t.dataset||{};
 if(d.p2h){ return p2Set(d.p2h,"hide",t.checked?"":1) }
 if(d.p2tf) return p2Set("title",d.p2tf,t.value);
 if(d.hasOwnProperty("p2tstill")) return p2Set("title","still",t.checked?"":1);
 if(d.p2f&&P2.sel){ const v=t.type==="range"?+t.value:t.value; return p2Set(P2.sel,d.p2f,v) } },true);
document.addEventListener("input",e=>{ if(!P2||!P2.m||!P2.m.contains(e.target)) return; const t=e.target, d=t.dataset||{};
 if(d.hasOwnProperty("p2title")){ P2.title=t.value; p2Apply(); return }
 if(d.p2f&&P2.sel&&t.type==="range"){ const o=P2.draft[P2.sel]=P2.draft[P2.sel]||{}; o[d.p2f]=+t.value; P2.draft=partsNorm(P2.draft); p2Apply(); const s=t.closest(".fld")&&t.closest(".fld").querySelector("label span:last-child"); if(s) s.textContent=t.value } },true);
document.addEventListener("pointerdown",e=>{ const t=e.target; if(P2&&P2.m&&P2.m.contains(t)&&t.dataset&&t.dataset.p2f&&t.type==="range") p2Push() },true);
/* زر في صفحة السابثون */
const _renderPage282=renderPage; renderPage=function(soft){ _renderPage282(soft); const pg=document.getElementById("pg"); if(pg&&S.page==="subathon"&&!pg.querySelector("[data-p2sa]")){ const bar=pg.querySelector(".sa2-bar"); if(bar) bar.insertAdjacentHTML("afterend",`<div class="p2-sabar"><button class="btn sm" data-p2sa>🧩 عناصر تصميم المؤقت</button><small class="mut">إخفاء العنوان أو الخلفية أو التاج… وتلوين الساعات والدقائق والثواني كل وحدة لحالها</small></div>`) } };
(function(){ const st=document.createElement("style"); st.textContent=`
.p2-card{margin:8px 0;padding:10px;border-color:#3d7bff55!important}.p2-tgs{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.p2-tg{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:9px;background:#ffffff08;border:1px solid #ffffff18;cursor:pointer;font-size:13px}.p2-tg.on{border-color:#3d7bff}.p2-tg em{font-style:normal;opacity:.6;cursor:pointer}.p2-tg em:hover{opacity:1}
.p2-modal .mbox{max-width:1180px;width:96vw;max-height:94vh;overflow:auto}.p2e{display:flex;flex-direction:column;gap:12px}
.p2-pres{display:flex;gap:8px;overflow:auto;padding-bottom:4px}.p2-pres>button{flex:none;display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px;border-radius:12px;border:1px solid #ffffff1a;background:#05070d;color:inherit;cursor:pointer}.p2-pres>button.cur,.p2-pres>button:hover{border-color:#3d7bff}
.p2-ppv{position:relative;overflow:hidden;border-radius:8px;background:repeating-conic-gradient(#0d1322 0 25%,#0a0f1b 0 50%) 0 0/14px 14px;pointer-events:none}.p2-cust{width:150px;height:64px;display:grid;place-items:center;font-size:24px}
.p2-body{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(300px,1fr);gap:16px;align-items:start}@media(max-width:900px){.p2-body{grid-template-columns:1fr}}
.p2-stage{position:relative;margin:auto;border-radius:12px;overflow:hidden;background:repeating-conic-gradient(#0d1322 0 25%,#0a0f1b 0 50%) 0 0/18px 18px;outline:1px solid #ffffff1a;cursor:pointer;touch-action:none}
.p2-panel{display:flex;flex-direction:column;gap:10px}.p2-sec{padding:12px;border-radius:12px;background:#ffffff06;border:1px solid #ffffff12}.p2-sec summary{cursor:pointer}.p2-tool{border-color:#3d7bff88;background:#3d7bff0d}
.p2-units{margin-top:8px}.p2-mine{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px}.p2-sabar{display:flex;gap:10px;align-items:center;margin:-4px 0 14px;flex-wrap:wrap}
`; document.head.appendChild(st) })();
