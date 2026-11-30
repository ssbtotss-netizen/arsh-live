/* ====== V16 — نافذة تخصيص الألوان الموحدة (لكل التصاميم المتوافقة) ====== */
const CKU={st:null};
function ckFavs(){ return Array.isArray(S.settings.ckFav)?S.settings.ckFav:[] }
/** فتح النافذة: w = العنصر الحقيقي، opt={save(ck), link(), use(), label} */
function ckOpen(w,opt){ opt=opt||{}; const draft=JSON.parse(JSON.stringify(w.ck||{all:{},r:{}})); draft.all=draft.all||{}; draft.r=draft.r||{};
 CKU.st={w,opt,ck:draft,orig:JSON.stringify(w.ck||null),hist:[],tab:"all",open:{name:1,glass:1}};
 const m=modal(`<div class="cku"><div class="row" style="justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:0">🎨 تخصيص الألوان${opt.label?" · "+esc(opt.label):""}</h3><button class="btn sm" data-close>✕</button></div>
  <div class="cku-b"><div class="cku-ctl" data-ckctl></div><div class="cku-pvw"><div class="cku-pv" data-ckpv></div><p class="mut small">المعاينة تتحدث فوراً — والتعديل يصل لـ OBS وTikTok LIVE Studio والرابط الموحد بعد «حفظ التخصيص» بدون تغيير الرابط.</p>
  <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm pri" data-cka="save">💾 حفظ التخصيص</button>${opt.use?`<button class="btn sm" data-cka="use">✅ استخدام التصميم</button>`:""}<button class="btn sm" data-cka="mine">⭐ حفظ كتصميم خاص</button>${opt.link?`<button class="btn sm" data-cka="link">🔗 نسخ الرابط</button>`:""}<button class="btn sm" data-cka="undo">↩ تراجع</button><button class="btn sm dng" data-cka="reset">↺ استعادة التصميم الأصلي</button></div></div></div></div>`);
 m.classList.add("cku-m"); CKU.m=m; ckDraw(); ckPv() }
function ckCur(){ const S0=CKU.st; return S0.tab==="all"?S0.ck.all:(S0.ck.r[S0.tab]||(S0.ck.r[S0.tab]={})) }
function ckPush(){ const S0=CKU.st; S0.hist.push(JSON.stringify(S0.ck)); if(S0.hist.length>60) S0.hist.shift() }
function ckRoleHTML([k,n]){ const v=ckCur()[k]||{}, c=ckStops(v), mode=c.length, a=v.a==null?1:+v.a, open=CKU.st.open[k];
 const pick=(i,def)=>`<span class="cku-c"><input type="color" data-ckc="${k}" data-i="${i}" value="${c[i]||def}"><input class="inp" data-ckh="${k}" data-i="${i}" value="${c[i]||""}" placeholder="#RRGGBB" maxlength="7"></span>`;
 return `<div class="cku-r ${mode?"on":""}"><button class="cku-rh" data-ckopen="${k}"><span class="cku-sw" style="background:${mode?ckCSS(v):"repeating-conic-gradient(#2a3142 0 25%,#1b2030 0 50%) 0 0/10px 10px"}"></span><b>${esc(n)}</b><span class="mut small">${mode===0?"الأصلي":mode===1?"لون واحد":"تدرج "+mode}</span></button>
  ${open?`<div class="cku-rb"><div class="seg">${[[0,"الأصلي"],[1,"لون"],[2,"تدرج لونين"],[3,"تدرج 3"]].map(([x,t])=>`<button class="btn xs ${mode===x?"on":""}" data-ckm="${k}" data-n="${x}">${t}</button>`).join("")}</div>
   ${mode?`<div class="row" style="gap:6px;flex-wrap:wrap;margin:6px 0">${[0,1,2].slice(0,mode).map(i=>pick(i,["#e8b53c","#fff1b8","#ffffff"][i])).join("")}</div>
   <label class="cku-sl">الشفافية <input type="range" min="0.1" max="1" step="0.05" value="${a}" data-cka2="${k}" data-f="a"><span>${Math.round(a*100)}%</span></label>${mode>1?`<label class="cku-sl">اتجاه التدرج <input type="range" min="0" max="360" step="5" value="${+v.d||135}" data-cka2="${k}" data-f="d"><span>${+v.d||135}°</span></label>`:""}`:""}</div>`:""}</div>` }
function ckDraw(){ const S0=CKU.st, p=CKU.m&&CKU.m.querySelector("[data-ckctl]"); if(!p) return; const ck=S0.ck, fav=ckFavs();
 p.innerHTML=`<div class="cku-tabs">${[["all","كل المراكز"],[1,"المركز 1"],[2,"المركز 2"],[3,"المركز 3"],[4,"المركز 4"],[5,"المركز 5"]].map(([t,n])=>`<button class="btn xs ${String(S0.tab)===String(t)?"pri":""}" data-cktab="${t}">${n}${t!=="all"&&ck.r[t]&&Object.keys(ck.r[t]).some(k=>ckStops(ck.r[t][k]).length)?" •":""}</button>`).join("")}</div>
 <div class="row" style="gap:4px;flex-wrap:wrap;margin:6px 0"><button class="btn xs" data-ckq="ranks">🥇🥈🥉 ذهبي/فضي/برونزي/أزرق/بنفسجي</button><button class="btn xs" data-ckq="unify">🔗 لون موحد لكل المراكز</button></div>
 <h4>مجموعات جاهزة</h4><div class="cku-pre">${Object.entries(CK_PRESETS).map(([k,[n,a,b]])=>`<button class="cku-p" data-ckp="${k}" title="${esc(n)}"><i style="background:linear-gradient(135deg,${a},${b})"></i><span>${esc(n)}</span></button>`).join("")}</div>
 ${fav.length?`<h4>ألواني المفضلة</h4><div class="cku-pre">${fav.map((f,i)=>`<button class="cku-p" data-ckfav="${i}"><i style="background:linear-gradient(135deg,${f.c.join(",")})"></i><span>${esc(f.n||"مفضل "+(i+1))}</span></button>`).join("")}</div>`:""}
 <h4>العناصر ${S0.tab==="all"?"(كل المراكز)":"(المركز "+S0.tab+" فقط)"}</h4>${CK_ROLES.map(ckRoleHTML).join("")}
 <h4>الخامة والتوهج</h4><label class="cku-sl">قوة التوهج <input type="range" min="0" max="3" step="0.1" value="${ck.glowK==null?1:ck.glowK}" data-ckg="glowK"><span>${(ck.glowK==null?1:+ck.glowK).toFixed(1)}</span></label>
 <label class="cku-sl">لمعان الخامة <input type="range" min="0" max="1" step="0.05" value="${ck.hi==null?.5:ck.hi}" data-ckg="hi"><span>${Math.round((ck.hi==null?.5:+ck.hi)*100)}%</span></label>
 <label class="cku-sl">سماكة الحدود <input type="range" min="1" max="6" step="0.5" value="${ck.edgeW||2}" data-ckg="edgeW"><span>${ck.edgeW||2}px</span></label>
 <button class="btn xs" data-ckfavadd>⭐ حفظ اللون الحالي في المفضلة</button>` }
/** الخامة تقرأ «لمعان الخامة» من كل دور مادي */
function ckNorm(ck){ const hi=ck.hi; const fix=o=>{ if(!o) return; for(const k of ["glass","bg","avBorder","ring","crown","deco","line","fx"]) if(o[k]&&hi!=null) o[k].hi=+hi }; fix(ck.all); for(const r of Object.values(ck.r||{})) fix(r); return ck }
function ckPv(){ const S0=CKU.st, h=CKU.m&&CKU.m.querySelector("[data-ckpv]"); if(!h) return; const w=JSON.parse(JSON.stringify(S0.w)); w.ck=ckNorm(JSON.parse(JSON.stringify(S0.ck))); w.id="ckpv_"+(S0.w.id||"x");
 if(h.__v){ h.__v.apply(w); h.__v.refresh&&h.__v.refresh(SRC(),true); return }
 const cv={w:520,h:520}; const stg=document.createElement("div"); stg.className="stage"; stg.style.cssText=`background:none;width:${cv.w}px;height:${cv.h}px;position:absolute;left:0;top:0;transform-origin:0 0`; h.innerHTML=""; h.appendChild(stg); dpvFit(h,stg,cv.w,cv.h);
 Object.assign(w,{x:.03,y:.03,w:.94,h:.94,visible:true,locked:true}); const v=new View(w,cv,{data:SRC,mute:true,rkDemo:true}); stg.appendChild(v.el); v.refresh&&v.refresh(SRC(),true); h.__v=v; liveViews.add(v) }
function ckSet(fn){ ckPush(); fn(CKU.st.ck); ckDraw(); ckPv() }
document.addEventListener("click",e=>{ if(!CKU.st||!CKU.m||!CKU.m.isConnected) return; const t=e.target.closest&&e.target.closest("[data-cktab],[data-ckopen],[data-ckm],[data-ckp],[data-ckq],[data-cka],[data-ckfav],[data-ckfavadd]"); if(!t||!CKU.m.contains(t)) return; const d=t.dataset, S0=CKU.st;
 if(d.cktab){ S0.tab=d.cktab==="all"?"all":+d.cktab; return ckDraw() }
 if(d.ckopen){ S0.open[d.ckopen]=!S0.open[d.ckopen]; return ckDraw() }
 if(d.ckm) return ckSet(()=>{ const cur=ckCur(), v=cur[d.ckm]||{}, n=+d.n, c=ckStops(v); if(!n){ delete cur[d.ckm]; return } const def=["#e8b53c","#fff1b8","#ffffff"]; cur[d.ckm]={...v,c:Array.from({length:n},(_,i)=>c[i]||def[i])}; S0.open[d.ckm]=1 });
 if(d.ckp) return ckSet(()=>{ const [n,a,b,g]=CK_PRESETS[d.ckp], cur=ckCur(); Object.assign(cur,{glass:{c:[a]},avBorder:{c:[a]},ring:{c:[b]},crown:{c:[a]},deco:{c:[a]},line:{c:[a,b]},rank:{c:[a]},name:{c:[b]},likeV:{c:[g]},giftV:{c:[g]},icon:{c:[a]},fx:{c:[g]},glow:{c:[g],a:.8},edge:{c:[a],a:.85}}) });
 if(d.ckfav!==undefined) return ckSet(()=>{ const f=ckFavs()[+d.ckfav]; if(!f) return; const cur=ckCur(); cur.glass={c:[f.c[0]]}; cur.name={c:[f.c[1]||f.c[0]]}; cur.rank={c:[f.c[0]]}; cur.line={c:f.c.slice(0,2)}; cur.avBorder={c:[f.c[0]]} });
 if(d.ckq==="ranks") return ckSet(ck=>{ CK_RANK_DEF.forEach((c,i)=>{ ck.r[i+1]={...(ck.r[i+1]||{}),glass:{c:[c]},avBorder:{c:[c]},rank:{c:[c]}} }) });
 if(d.ckq==="unify") return ckSet(ck=>{ const src=S0.tab==="all"?ck.all:ck.r[S0.tab]||{}; ck.all={...ck.all,...src}; ck.r={}; S0.tab="all"; toast("🔗 طُبّق لون موحد على كل المراكز") });
 if(t.hasAttribute("data-ckfavadd")){ const cur=ckCur(), cs=[...ckStops(cur.glass||cur.bg||{}),...ckStops(cur.name||{})].slice(0,3); if(!cs.length) return toast("اختر لوناً أولاً"); const f=ckFavs().slice(0,7); f.unshift({c:cs,n:"مفضل "+(f.length+1)}); S.settings.ckFav=f; save(); toast("⭐ حُفظ في المفضلة"); return ckDraw() }
 if(d.cka==="undo"){ if(!S0.hist.length) return toast("لا يوجد تعديل للتراجع"); S0.ck=JSON.parse(S0.hist.pop()); ckDraw(); return ckPv() }
 if(d.cka==="reset"){ ckPush(); S0.ck={all:{},r:{}}; ckDraw(); ckPv(); return toast("↺ رجعت ألوان التصميم الأصلية — اضغط «حفظ التخصيص» لتطبيقها على البث") }
 if(d.cka==="save"||d.cka==="use"||d.cka==="mine"){ const ck=ckNorm(JSON.parse(JSON.stringify(S0.ck))); const has=ckActive(ck); if(has) S0.w.ck=ck; else delete S0.w.ck; if(S0.opt.save) S0.opt.save(S0.w.ck); S0.orig=JSON.stringify(S0.w.ck||null);
  if(d.cka==="use"&&S0.opt.use) S0.opt.use(); if(d.cka==="mine"){ if(typeof lyElement==="function"&&S0.opt.mine!==false) lyElement("save",S0.w); else toast("✓ حُفظ") } else toast("✅ حُفظ التخصيص — يتحدث في OBS والرابط تلقائياً"); return }
 if(d.cka==="link"&&S0.opt.link) return copy(S0.opt.link()) });
document.addEventListener("input",e=>{ if(!CKU.st||!CKU.m||!CKU.m.contains(e.target)) return; const t=e.target, d=t.dataset;
 if(d.ckc){ const cur=ckCur(), v=cur[d.ckc]; if(!v) return; if(!CKU.st.__typing){ ckPush(); CKU.st.__typing=1; setTimeout(()=>CKU.st&&(CKU.st.__typing=0),600) } v.c[+d.i]=t.value; const h=t.parentElement.querySelector("[data-ckh]"); if(h) h.value=t.value; const sw=t.closest(".cku-r").querySelector(".cku-sw"); if(sw) sw.style.background=ckCSS(v); return ckPv() }
 if(d.ckh){ if(!/^#[0-9a-f]{6}$/i.test(t.value)) return; const cur=ckCur(), v=cur[d.ckh]; if(!v) return; ckPush(); v.c[+d.i]=t.value.toLowerCase(); const c=t.parentElement.querySelector("[data-ckc]"); if(c) c.value=t.value; return ckPv() }
 if(d.cka2){ const cur=ckCur(), v=cur[d.cka2]; if(!v) return; v[d.f]=+t.value; t.nextElementSibling.textContent=d.f==="a"?Math.round(t.value*100)+"%":t.value+"°"; return ckPv() }
 if(d.ckg){ CKU.st.ck[d.ckg]=+t.value; t.nextElementSibling.textContent=d.ckg==="hi"?Math.round(t.value*100)+"%":d.ckg==="edgeW"?t.value+"px":(+t.value).toFixed(1); return ckPv() } });
/* أزرار الفتح من كل مكان: إعدادات التصنيفات، إعدادات V7/V8، لوحة الخصائص في الاستوديو */
function ckOpenRank(src){ const w=rkW(src); ckOpen(w,{label:RK_SOURCES[src].label,save:()=>{ if(!kitReal(w)) return; rkUrlRefresh(src); rkRemount(src) },link:()=>kitURL(w)}) }
function ckOpenStudio(id){ const w=findW(id); if(!w) return; ckOpen(w,{label:w.name,save:()=>{ save(); pushLayout(); refreshView(w) },link:()=>overlayURL(L(),w.id)}) }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-ckrank],[data-ckstudio]"); if(!b) return; if(b.dataset.ckrank){ document.querySelectorAll(".afs-m").forEach(x=>x.remove()); const l7m=document.querySelector("[data-l7s]"); if(l7m&&l7m.closest(".modal")) l7m.closest(".modal").remove(); return ckOpenRank(b.dataset.ckrank) } ckOpenStudio(b.dataset.ckstudio) });
