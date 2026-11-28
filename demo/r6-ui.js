/* ====== V5: معرض تصاميم قوائم الترتيب (60) + معرض الإطارات المتحركة (50) + إعدادات حركة الصور ====== */
const R6_TAG_ORDER=["alpha","royal","gaming","cinema","crown","soft","3d","anim","simple","custom"];
function r6Favs(){ return S.settings.r6Fav||(S.settings.r6Fav=[]) }
function afFavs(){ return S.settings.afFav||(S.settings.afFav=[]) }
/** نافذة «تصاميم» الجديدة: معاينات كبيرة متحركة + بحث وتصفية + أزرار مباشرة */
function r6GalleryOpen(src,full){ const w=rkW(src); S.r6G={src,tag:S.r6G&&S.r6G.tag||"",q:"",full:!!full};
 const m=modal(`<div class="r6g ${full?"full":""}" data-r6g><div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">🎨 تصاميم ${esc(RK_SOURCES[src].label)} <span class="tag">${R6_DESIGNS.length}</span></h3>
  <div class="row" style="gap:6px"><input class="inp" placeholder="🔍 ابحث" data-r6q style="max-width:200px"><button class="btn sm" data-r6x="full">${full?"🗗 تصغير":"⛶ معرض التصاميم"}</button><button class="btn sm" data-close>✕</button></div></div>
  <div class="row" style="gap:4px;flex-wrap:wrap;margin:8px 0" data-r6tags></div>
  <p class="mut small" style="margin:0 0 8px">مرّر الماوس (أو المس على الجوال) لتشغيل الحركة. «تغيّر الترتيب» و«وصول دعم» يجرّبون الحركة على أسماء وهمية — ما يتغير شي في بثك.</p>
  <div class="r6g-grid" data-r6grid></div></div>`); m.classList.add("r6g-m"); if(full) m.classList.add("r6g-full"); r6GalleryDraw() }
function r6GalleryDraw(){ const G=S.r6G, box=document.querySelector("[data-r6grid]"); if(!G||!box) return; const w=rkW(G.src), fav=r6Favs(), mine=rksDesigns();
 document.querySelector("[data-r6tags]").innerHTML=[["","الكل"],["fav","⭐ المفضلة"],...R6_TAG_ORDER.map(k=>[k,R6_TAGS[k]])].map(([k,n])=>`<button class="btn xs ${G.tag===k?"pri":""}" data-r6tag="${k}">${n}</button>`).join("");
 const q=(G.q||"").trim(); let list=R6_DESIGNS.filter(d=>(!G.tag||(G.tag==="fav"?fav.includes(d.id):d.tags.includes(G.tag)))&&(!q||(d.n+" "+d.name+" "+R6_GROUPS[d.grp]).includes(q)));
 const cards=list.map(d=>`<div class="r6g-c ${rkV5Of(w)===d.id?"on":""}" data-r6card="${d.id}"><div class="r6g-pv r6-paused" data-r6pv="${d.id}"></div>
  <div class="r6g-meta"><b>${d.n}. ${esc(d.name)}</b><span class="tag">${esc(R6_GROUPS[d.grp])}</span><span class="mut small">حركة: ${esc(R6_MOTIONS[d.motion]||d.motion)}</span></div>
  <div class="r6g-acts"><button class="btn xs" data-r6x="shuffle" data-id="${d.id}">🔀 تغيّر الترتيب</button><button class="btn xs" data-r6x="support" data-id="${d.id}">🎁 وصول دعم</button><button class="btn xs" data-r6x="fav" data-id="${d.id}">${fav.includes(d.id)?"★":"☆"}</button><button class="btn xs pri" data-r6x="use" data-id="${d.id}">استخدام</button><button class="btn xs" data-r6x="custom" data-id="${d.id}">🎛️ تخصيص</button><button class="btn xs" data-r6x="link" data-id="${d.id}">🔗 نسخ الرابط</button></div></div>`).join("");
 const custom=(!G.tag||G.tag==="custom")&&mine.length?mine.map(d=>`<div class="r6g-c" data-r6card="${esc(d.id)}"><div class="r6g-pv" data-r6pvold="${esc(d.id)}"></div><div class="r6g-meta"><b>${esc(d.name)}</b><span class="tag">مخصص</span></div><div class="r6g-acts"><button class="btn xs pri" data-r6x="useold" data-id="${esc(d.id)}">استخدام</button></div></div>`).join(""):"";
 box.innerHTML=cards+custom||`<div class="empty">لا توجد تصاميم مطابقة</div>`; r6GalleryMount() }
let r6IO=null;
function r6GalleryMount(){ if(r6IO) r6IO.disconnect(); const G=S.r6G; r6IO=new IntersectionObserver(es=>es.forEach(e=>{ const h=e.target; if(e.isIntersecting){ if(!h.__v){ const id=h.dataset.r6pv; if(id) rkStage(h,{type:"rank",id:"r6pv_"+id,rkSrc:G.src,rkD:id,rkN:5,rkQ:"premium"},960,540,{rkDemo:true}); else { const d=rksDesigns().find(x=>x.id===h.dataset.r6pvold); if(d) rkStage(h,{type:"rank",id:"r6po_"+d.id,...d,rkSrc:G.src,rkLegacy:1},960,540,{rkDemo:true}) } } } else kitUnmountPv(h) }),{rootMargin:"200px"}); document.querySelectorAll("[data-r6pv],[data-r6pvold]").forEach(h=>r6IO.observe(h)) }
function r6PvOf(id){ const h=document.querySelector(`[data-r6pv="${id}"]`); return h&&h.__v }
/* ---------- إعدادات «حركة الصور والإطارات» لكل قائمة ---------- */
function afSettingsOpen(src){ const w=rkW(src), R=w.afR||{}, d=R6_BY_ID[rkV5Of(w)]; S.afD={src,o:JSON.parse(JSON.stringify({afR:R,afEvo:!!w.afEvo,afEvoT:w.afEvoT||null,afShape:w.afShape||"circle",afSpeed:+w.afSpeed||1,afGlow:+w.afGlow||1,afDist:w.afDist??14,afOp:w.afOp??1,afStill:!!w.afStill,afReact:!!w.afReact,rkQ:w.rkQ||"premium",rkDir:w.rkDir||"rtl",rkN:+w.rkN||5,rkColor:w.rkColor||"",rkScale:+w.rkScale||1})),slot:1};
 const m=modal(`<div class="afs" data-afs><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">🎞️ حركة الصور والإطارات · ${esc(RK_SOURCES[src].label)}</h3><button class="btn sm" data-close>✕</button></div><div class="afs-b"><div data-afsp></div><div><div class="afs-pv" data-afspv></div><div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn xs" data-afx="shuffle">🔀 الانتقال للمركز الأول</button><button class="btn xs" data-afx="support">🎁 وصول دعم</button><button class="btn xs" data-afx="taps">👆 زيادة التكبيس</button></div><p class="mut small">التصميم: ${esc(d?d.name:"")}</p></div></div><div class="row" style="gap:8px;margin-top:10px"><button class="btn pri" data-afx="save">💾 حفظ</button><button class="btn" data-close>إلغاء</button></div></div>`); m.classList.add("afs-m"); afSettingsDraw() }
function afSettingsDraw(){ const D=S.afD, p=document.querySelector("[data-afsp]"); if(!D||!p) return; const o=D.o, w=rkW(D.src), d=R6_BY_ID[rkV5Of(w)], slot=D.slot, cur=o.afR[slot]||(d?d.frames[Math.min(slot-1,2)]:"lightArc"), fav=afFavs();
 const seg=(k,opts)=>`<div class="seg">${opts.map(([v,t])=>`<button class="btn xs ${String(o[k])===String(v)?"on":""}" data-afset="${k}" data-v="${v}">${t}</button>`).join("")}</div>`;
 const rng=(k,l,mn,mx,st,f)=>`<div class="kit-f"><label>${l}</label><input type="range" min="${mn}" max="${mx}" step="${st}" value="${o[k]}" data-afrng="${k}"><b>${f?f(o[k]):o[k]}</b></div>`;
 p.innerHTML=`<h4>إطار كل مركز</h4><div class="row" style="gap:4px;flex-wrap:wrap">${[1,2,3,4,5].map(i=>`<button class="btn xs ${slot===i?"pri":""}" data-afslot="${i}">المركز ${i}</button>`).join("")}</div>
  <div class="row" style="gap:4px;flex-wrap:wrap;margin:6px 0">${[["","الكل"],["fav","⭐"],...Object.entries(AF_GROUPS)].map(([k,n])=>`<button class="btn xs ${(D.g||"")===k?"on":""}" data-afgrp="${k}">${n}</button>`).join("")}</div>
  <div class="afs-frames">${AF_FRAMES.filter(f=>!D.g||(D.g==="fav"?fav.includes(f.id):f.grp===D.g)).map(f=>`<button class="afs-fr ${cur===f.id?"on":""}" data-afpick="${f.id}" title="${esc(f.name)}"><span class="afs-mini">${afHTML(f.id,avatar("ب"),{})}</span><span>${esc(f.name)}</span><i data-afstar="${f.id}">${fav.includes(f.id)?"★":"☆"}</i></button>`).join("")}</div>
  <h4>تطور الإطار (Avatar Evolution)</h4>${seg("afEvo",[["false","متوقف"],["true","مفعّل"]])}<p class="mut small">${AF_EVO.map(([n])=>n).join(" ← ")} — كل مرحلة إطار مختلف. الحدود حسب ${D.src==="likes"?"التكبيس":"الكوينز"}:</p>
  <input class="inp" data-afevot value="${esc((o.afEvoT||(D.src==="likes"?[0,1e3,5e3,1e4,5e4,1e5,5e5,1e6,5e6]:[0,100,500,1e3,5e3,1e4,5e4,1e5,5e5])).join(", "))}">
  <h4>الشكل والحركة</h4><div class="kit-cfg2"><div class="kit-f"><label>شكل الصورة</label>${seg("afShape",[["circle","دائرة"],["square","مربع"],["hex","سداسي"]])}</div><div class="kit-f"><label>الاتجاه</label>${seg("rkDir",[["rtl","يمين"],["ltr","يسار"]])}</div>
  ${rng("afSpeed","سرعة الحركة",.3,2.5,.05,v=>"×"+(+v).toFixed(2))}${rng("afGlow","قوة التوهج",.3,2.5,.05,v=>Math.round(v*100)+"%")}${rng("afDist","المسافة بين الصورة والمؤثر",0,40,1,v=>v+"%")}${rng("afOp","شفافية المؤثر",.2,1,.05,v=>Math.round(v*100)+"%")}${rng("rkScale","حجم القائمة",.5,1.6,.05,v=>Math.round(v*100)+"%")}${rng("rkN","عدد المراكز",1,d?d.maxN:10,1)}</div>
  <div class="kit-cfg2"><div class="kit-f"><label>الحركة المستمرة</label>${seg("afStill",[["false","تشتغل"],["true","موقوفة"]])}</div><div class="kit-f"><label>الحركة عند التفاعل فقط</label>${seg("afReact",[["false","لا"],["true","نعم"]])}</div><div class="kit-f"><label>جودة العرض</label>${seg("rkQ",[["basic","Basic"],["premium","Premium"],["cinematic","Cinematic"]])}</div></div>`;
 afSettingsPv() }
function afSettingsPv(){ const D=S.afD, h=document.querySelector("[data-afspv]"); if(!D||!h) return; if(h.__v) liveViews.delete(h.__v); const w=rkW(D.src); D.v=rkStage(h,{type:"rank",id:"afs_pv",rkSrc:D.src,rkD:rkV5Of(w),...D.o},960,620,{rkDemo:true}) }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-r6x],[data-r6tag],[data-afx],[data-afslot],[data-afgrp],[data-afpick],[data-afset],[data-afstar]"); if(!b) return; const d=b.dataset;
 if(d.r6tag!==undefined){ S.r6G.tag=d.r6tag; return r6GalleryDraw() }
 if(d.afstar){ e.stopPropagation(); const F=afFavs(), i=F.indexOf(d.afstar); if(i<0) F.push(d.afstar); else F.splice(i,1); save(); return afSettingsDraw() }
 if(d.afslot){ S.afD.slot=+d.afslot; return afSettingsDraw() }
 if(d.afgrp!==undefined){ S.afD.g=d.afgrp; return afSettingsDraw() }
 if(d.afpick){ S.afD.o.afR={...S.afD.o.afR,[S.afD.slot]:d.afpick}; S.afD.o.afEvo=false; return afSettingsDraw() }
 if(d.afset){ const v=d.v==="true"?true:d.v==="false"?false:d.v; S.afD.o[d.afset]=v; return afSettingsDraw() }
 if(d.afx){ const D=S.afD; if(!D) return; const v=D.v;
  if(d.afx==="shuffle"&&v) return v.r6TestShuffle(); if(d.afx==="support"&&v) return v.r6TestSupport();
  if(d.afx==="taps"&&v){ const el=[...v.r6.els.values()][1]; if(el){ const av=el.querySelector(".af"); let n=0; const t=setInterval(()=>{ afHot(av,Math.min(3,1+(n>>1))); if(++n>6) clearInterval(t) },350) } return }
  if(d.afx==="save"){ const inp=document.querySelector("[data-afevot]"); if(inp){ const T=inp.value.split(/[,،\s]+/).map(Number).filter(x=>x>=0); if(T.length===9&&T.every((x,i)=>!i||x>T[i-1])) D.o.afEvoT=T; else if(D.o.afEvo) return toast("حدود التطور: 9 أرقام تصاعدية") }
   const w=rkW(D.src); Object.assign(w,D.o,{rkSrc:D.src}); if(!kitReal(w)) return; rkUrlRefresh(D.src); document.querySelector(".afs-m")&&document.querySelector(".afs-m").remove(); rkRemount(D.src); return toast("✓ حُفظت حركة الصور والإطارات") } }
 if(d.r6x){ const G=S.r6G; if(!G) return; const id=d.id, a=d.r6x;
  if(a==="full"){ document.querySelector(".r6g-m")&&document.querySelector(".r6g-m").remove(); return r6GalleryOpen(G.src,!G.full) }
  if(a==="shuffle"){ const v=r6PvOf(id); if(v) v.r6TestShuffle(); return }
  if(a==="support"){ const v=r6PvOf(id); if(v) v.r6TestSupport(); return }
  if(a==="fav"){ const F=r6Favs(), i=F.indexOf(id); if(i<0) F.push(id); else F.splice(i,1); save(); b.textContent=F.includes(id)?"★":"☆"; return }
  if(a==="use"||a==="link"||a==="custom"){ const w=rkW(G.src); Object.assign(w,{rkD:id,rkLegacy:0,rkSrc:G.src}); if(R6_BY_ID[id]) w.rkN=Math.min(+w.rkN||5,R6_BY_ID[id].maxN); if(!kitReal(w)) return; rkUrlRefresh(G.src); rkRemount(G.src);
   if(a==="link"){ copy(overlayURL(kitLay(),w.id)); return }
   document.querySelectorAll("[data-r6card]").forEach(c=>c.classList.toggle("on",c.dataset.r6card===id)); toast("✓ طُبّق «"+R6_BY_ID[id].name+"» — الرابط نفسه ما تغيّر");
   if(a==="custom"){ document.querySelector(".r6g-m")&&document.querySelector(".r6g-m").remove(); afSettingsOpen(G.src) } return }
  if(a==="useold"){ const des=rksDesigns().find(x=>x.id===id), w=rkW(G.src); if(!des) return; Object.assign(w,rkPresetVals(des),{rkDesign:id,rkD:"",rkLegacy:1,rkSrc:G.src}); if(!kitReal(w)) return; rkRemount(G.src); return toast("✓ طُبّق تصميمك المخصص") } } });
document.addEventListener("input",e=>{ const t=e.target; if(t.matches&&t.matches("[data-r6q]")){ S.r6G.q=t.value; return r6GalleryDraw() } if(t.dataset&&t.dataset.afrng){ S.afD.o[t.dataset.afrng]=+t.value; const b=t.nextElementSibling; if(b) b.textContent=t.value; clearTimeout(S.afT); S.afT=setTimeout(afSettingsPv,180) } });
/* تشغيل المعاينة عند التمرير أو اللمس */
document.addEventListener("mouseover",e=>{ const c=e.target.closest&&e.target.closest("[data-r6card]"); if(!c) return; const pv=c.querySelector(".r6g-pv"); if(pv) pv.classList.remove("r6-paused") });
document.addEventListener("mouseout",e=>{ const c=e.target.closest&&e.target.closest("[data-r6card]"); if(c&&!c.contains(e.relatedTarget)){ const pv=c.querySelector(".r6g-pv"); if(pv&&!pv.__touch) pv.classList.add("r6-paused") } });
document.addEventListener("touchstart",e=>{ const pv=e.target.closest&&e.target.closest(".r6g-pv"); if(!pv) return; pv.__touch=!pv.__touch; pv.classList.toggle("r6-paused",!pv.__touch) },{passive:true});
