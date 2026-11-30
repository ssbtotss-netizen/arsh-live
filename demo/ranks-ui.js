/* ====== صفحة «التصنيفات» + «تصاميم» + معالج «اصنع الشكل بنفسك» ====== */
const RK_ORDER=["likes","gifts","combo","shares","don","lastgift","weekgift"];
const RK_SCOPE_LBL={likes:"الإعجابات",gifts:"الهدايا",shares:"المشاركات",all:"كل البيانات"};
function rkW(src){ const l=kitLay(); let w=l.widgets.find(x=>x.type==="rank"&&x.rkSrc===src); S.rkV=S.rkV||{};
 if(!w) w=S.rkV[src]||(S.rkV[src]=Object.assign(newWidget("rank",{...RK_DEFAULT,...rkPresetVals(RK_PRESETS[src==="likes"||src==="combo"?1:src==="gifts"?2:src==="shares"?1:0]),rkSrc:src,rkD:{likes:"l7_crystalEye",gifts:"l7_royalGold",combo:"l8_ghostGlass",shares:"l8_gaming",don:"l8_black",lastgift:"l8_goldSignature",weekgift:"l7_diamond"}[src]||"",rkN:5,x:0,y:0,w:1,h:1,name:RK_SOURCES[src].label}),{visible:true})); return w }
/** التصاميم المحفوظة: عنصر مخفي داخل مشهد التراكبات (الإعدادات العامة صغيرة الحجم) */
function rkStore(create){ const l=kitLayReal(); let w=l&&l.widgets.find(x=>x.type==="kit"&&x.kind==="store"); if(!w&&create){ w=newWidget("kit",{kind:"store",x:0,y:0,w:.01,h:.01,name:"تصاميم التصنيفات المحفوظة",rkDesigns:[]}); w.visible=false; if(!kitReal(w)) return null } return w }
function rkUrlRefresh(src){ const i=document.querySelector(`[data-rkurl="${src}"]`); if(i) i.value=kitURL(rkW(src)) }
function rkVals(w){ const o={}; for(const k of Object.keys(RK_DEFAULT)) if(k!=="rkSrc") o[k]=w[k]??RK_DEFAULT[k]; return o }
function rksDesigns(){ const w=rkStore(false); return w&&Array.isArray(w.rkDesigns)?w.rkDesigns:[] }

function ranksHTML(){ const l=kitLay();
 return head("🏆 التصنيفات","قوائم ترتيب حيّة لأعلى الإعجابات والداعمين والمشاركات وآخر هدية وأعلى هدية في الأسبوع — اختر من «تصاميم» أو «اصنع الشكل بنفسك»، وكل قائمة لها رابط مستقل.")+
 `<div class="kit-grid">${RK_ORDER.map(src=>{ const w=rkW(src); return `<div class="kit-card" data-rkcard="${src}">
  <div class="kit-hd"><b>${esc(RK_SOURCES[src].label)}</b>${["shares","weekgift","combo","don"].includes(src)?'<span class="tag" style="background:#15803d">جديد</span>':""}</div>
  <div class="kit-pv" data-rkpv="${src}"></div>
  <div class="kit-ft">
   <button class="btn sm" data-rkx="designs" data-s="${src}">🎨 تصاميم</button>
   <button class="btn sm pri" data-rkx="save" data-s="${src}">💾 حفظ</button>
   <button class="btn sm" data-rkx="demo" data-s="${src}" title="تجربة 12 ثانية">▶</button>
   <button class="btn sm" data-rkx="motion" data-s="${src}">🎞️ الحركة والإطارات</button>
   <button class="btn sm" data-rkx="wizard" data-s="${src}">✏️ اصنع الشكل بنفسك</button>
   <input class="inp kit-url" readonly value="${esc(kitURL(w))}" placeholder="اضغط «حفظ» أو «نسخ» لإنشاء الرابط" data-rkurl="${src}">
   <button class="btn sm" data-rkx="copy" data-s="${src}">نسخ</button>
   ${RK_SOURCES[src].scope?`<button class="btn sm danger" data-rkx="reset" data-s="${src}">↺ تصفير البيانات</button>`:""}
  </div></div>` }).join("")}</div>
  <p class="mut small" style="margin-top:10px">ℹ️ «تصفير البيانات» يمسح نقاط هذه القائمة فقط بعد التأكيد. التجربة ▶ تعرض أسماء وصور وهمية 12 ثانية ولا تُحفظ.</p>` }
let rkIO=null;
function ranksMount(){ dpvObserve("ranks","[data-rkpv]",rkMountPv,kitUnmountPv) }
function rkStage(host,w,W,H,opts){ const stg=document.createElement("div"); stg.style.cssText=`position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0`; host.style.position=host.style.position||"relative"; host.innerHTML=""; host.appendChild(stg);
 dpvFit(host,stg,W,H);
 const v=new View({...w,x:0,y:0,w:1,h:1,visible:true},{w:W,h:H},{data:SRC,mute:true,...(opts||{})}); stg.appendChild(v.el); v.refresh(SRC(),true); host.__v=v; liveViews.add(v); return v }
function rkMountPv(host){ if(host.__v) return host.__v; const src=host.dataset.rkpv, w=rkW(src); const v=rkStage(host,w,960,420); if(!rkRows(w,SRC()).length) v.rkDemo(4000); return v }
function rkRemount(src){ const h=document.querySelector(`[data-rkpv="${src}"]`); if(!h) return; kitUnmountPv(h); rkMountPv(h) }

/* ---------- نافذة «تصاميم» ---------- */
function rkDesignsOpen(src){ const w=rkW(src); S.rkPick={src,vals:rkVals(w),sel:w.rkDesign||""};
 const list=[...rksDesigns().map(d=>({...d,mine:true})),...RK_PRESETS];
 const m=modal(`<div class="rk-dm"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">تصاميم ${esc(RK_SOURCES[src].label)}</h3><button class="btn sm" data-close>✕</button></div><b class="rk-sub">اختر التصميم</b>
  <div class="rk-dgrid"><button class="rk-dc rk-new" data-rkx="wizard" data-s="${src}"><span>＋</span><b>إنشاء تصميم</b></button>${list.map(d=>`<button class="rk-dc ${S.rkPick.sel===d.id?"on":""}" data-rkpick="${esc(d.id)}">${d.mine?'<i class="rk-mine">تصميمي</i>':""}<span class="rk-dpv" data-rkdpv="${esc(d.id)}"></span><b>${esc(d.name)}</b></button>`).join("")}</div>
  <b class="rk-sub">عدد المراكز المعروضة</b><div class="row" style="gap:8px;align-items:center"><button class="btn sm" data-rkn="-1">−</button><b data-rknv style="min-width:28px;text-align:center">${S.rkPick.vals.rkN}</b><button class="btn sm" data-rkn="1">＋</button><span class="mut small" data-rknmax>الحد الأقصى لهالتصميم: ${S.rkPick.vals.rkShape==="podium"?5:10}</span></div>
  <b class="rk-sub">الاتجاه</b><div class="seg">${[["rtl","يمين"],["ltr","يسار"]].map(([v,t])=>`<button class="btn xs ${S.rkPick.vals.rkDir===v?"on":""}" data-rkpv2="rkDir" data-v="${v}">${t}</button>`).join("")}</div>
  <b class="rk-sub">اتجاه القائمة</b><div class="seg">${[["v","عمودي"],["h","أفقي"]].map(([v,t])=>`<button class="btn xs ${S.rkPick.vals.rkOrient===v?"on":""}" data-rkpv2="rkOrient" data-v="${v}">${t}</button>`).join("")}</div>
  <div class="row" style="gap:8px;margin-top:14px"><button class="btn pri" data-rkx="pickSave" data-s="${src}">💾 حفظ</button><button class="btn" data-close>إلغاء</button></div></div>`);
 m.classList.add("rk-m"); requestAnimationFrame(()=>dpvObserve("rkold","[data-rkdpv]",h=>{ const d=list.find(x=>x.id===h.dataset.rkdpv); if(!d) throw new Error("design id"); rkStage(h,d.v17?{type:"rank",id:"rkpv_"+d.id,...RK_DEFAULT,...rkPresetVals(d),rkDesign:d.id,rkLegacy:0,rkSrc:src}:{type:"rank",id:"rkpv_"+d.id,...RK_DEFAULT,...rkPresetVals(d),rkDesign:d.id,rkD:"",rkLegacy:1,rkSrc:src},960,420,{rkDemo:true}) },kitUnmountPv,{hover:true})) }
/* ---------- معالج «اصنع الشكل بنفسك» ---------- */
const RKW_STEPS=["الاسم","الشكل","الإطار","البنر","الاسم والعداد","المعاينة النهائية"];
function rkWizOpen(src){ document.querySelector(".rk-m")&&document.querySelector(".rk-m").remove(); const w=rkW(src); S.rkWiz={src,step:0,name:"",vals:rkVals(w)};
 const m=modal(`<div class="rk-wiz" data-rkwiz><div class="rk-wh"><div><h3 style="margin:0" data-rkwt>اصنع الشكل بنفسك</h3><span class="mut small">${esc(RK_SOURCES[src].label)}</span></div><button class="btn sm" data-close>✕</button></div><div class="rk-steps" data-rksteps></div><div class="rk-wb"><div class="rk-wpanel" data-rkwp></div><div><div class="rk-wpv" data-rkwpv></div><p class="mut small" style="margin:6px 0 0">المعاينة حيّة: تشوف الحركة والإضاءة مثل البث بالضبط، بأسماء وصور وهمية.</p></div></div><div class="rk-wf"><button class="btn pri" data-rkwz="next">التالي ←</button><button class="btn" data-rkwz="back">→ رجوع</button><button class="btn" data-close>إلغاء</button></div></div>`);
 m.classList.add("rk-m","rk-wm"); rkWizRender() }
function rkWizRender(){ const Z=S.rkWiz; if(!Z) return; const p=document.querySelector("[data-rkwp]"); if(!p) return; const V=Z.vals, step=Z.step;
 document.querySelector("[data-rksteps]").innerHTML=RKW_STEPS.map((t,i)=>`<button class="rk-st ${i===step?"on":""} ${i<step?"done":""}" data-rkwz="go" data-i="${i}" ${i>0&&!Z.name?"disabled":""}><b>${i+1}</b>${t}</button>`).join("");
 if(Z.name) document.querySelector("[data-rkwt]").textContent=Z.name;
 const opt=(k,v,lbl,inner)=>`<button class="rk-op ${String(V[k])===String(v)?"on":""}" data-rkset="${k}" data-v="${esc(v)}">${inner||""}<span>${esc(lbl)}</span></button>`;
 const col=(k,lbl)=>`<div class="kit-f"><label>${lbl}</label><div class="row" style="gap:6px;flex-wrap:nowrap"><input type="color" data-rkcol="${k}" value="${esc(V[k]||RK_DEFAULT[k]||"#ffffff")}">${["rkCrownC","rkEdgeC"].includes(k)?`<button class="btn xs ${!V[k]?"on":""}" data-rkset="${k}" data-v="">الأصلي</button>`:""}</div></div>`;
 const rng=(k,lbl,min,max,st)=>`<div class="kit-f"><label>${lbl}</label><input type="range" min="${min}" max="${max}" step="${st}" value="${V[k]||1}" data-rkrng="${k}"></div>`;
 let h="";
 if(step===0) h=`<div class="kit-f" style="flex-direction:column;align-items:stretch"><label>اسم الويدج</label><input class="inp" data-rkname maxlength="40" value="${esc(Z.name)}" placeholder="مثلاً: توب الداعمين الذهبي"></div><p class="mut small">الاسم يطلع لك في قائمة التصاميم عشان تعرفه.</p>`;
 if(step===1) h=`<h4>الشكل</h4><div class="rk-ops big">${opt("rkShape","podium","دائري — توب 5",'<i class="rk-ic-pod"><b></b><b></b><b></b><b></b><b></b></i>')}${opt("rkShape","list","قائمة — توب 10",'<i class="rk-ic-list"><b></b><b></b><b></b><b></b><b></b></i>')}</div><p class="mut small">بالعرض (منصة) أو بالطول. المعاينة تعرض كل المراكز اللي تختارها في «المعاينة النهائية».</p><div class="kit-f"><label>اسم الويدج</label><input class="inp" data-rkname maxlength="40" value="${esc(Z.name)}"></div>`;
 if(step===2) h=`<h4>الإطار المتحرك</h4><p class="mut small">نفس الإطار على كل المراكز، والفرق بس في الحجم.</p><div class="rk-ops">${RK_FRAMES.map(([v,t])=>opt("rkFrame",v,t,`<i class="rk-fmini" data-rkfm="${v}"></i>`)).join("")}</div>
  <h4>تاج المركز الأول</h4><p class="mut small">يطلع فوق صورة التوب ون بس. «بدون تاج» يخفيه.</p><div class="rk-ops">${RK_CROWNS.map(c=>opt("rkCrown",c[0],c[1],c[0]==="none"?"<i class='rk-cmini'>⊘</i>":`<i class="rk-cmini" data-rkcm="${c[0]}"></i>`)).join("")}<label class="rk-op rk-up"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-rkupload hidden><i class="rk-cmini">⬆</i><span>${V.rkCrownImg?"✓ صورتك":"ارفع من جهازك"}</span></label></div>${col("rkCrownC","لون التاج")}
  <h4>إضاءة الحواف</h4><div class="rk-ops">${RK_EDGES.map(([v,t])=>opt("rkEdge",v,t)).join("")}</div>${col("rkEdgeC","لون الإضاءة")}<h4>الألوان</h4>${col("rkColor","اللون الأساسي")}`;
 if(step===3) h=`<h4>شكل البنر</h4><div class="rk-ops">${RK_PLATES.map(([v,t])=>opt("rkPlate",v,t,`<i class="rk-pmini rk-pm-${v}"></i>`)).join("")}</div><div class="kit-cfg2">${col("rkPlateC","لون البنر 1")}${col("rkPlateC2","لون البنر 2")}</div>`;
 if(step===4) h=`<h4>الاسم والعداد</h4><div class="kit-cfg2">${col("rkNameC","لون الاسم")}${col("rkValC","لون العداد")}${rng("rkNameS","حجم الاسم",.6,1.6,.05)}${rng("rkValS","حجم العداد",.6,1.6,.05)}</div><div class="kit-f"><label>نوع الخط</label><select class="inp" data-rkfont>${KIT_FONTS.map(([v,t])=>`<option value="${esc(v)}" ${V.rkFont===v?"selected":""}>${esc(t)}</option>`).join("")}</select></div>`;
 if(step===5) h=`<h4>المعاينة النهائية</h4><div class="kit-f"><label>عدد المراكز</label><div class="row" style="gap:8px;align-items:center"><button class="btn sm" data-rkwn="-1">−</button><b>${V.rkN}</b><button class="btn sm" data-rkwn="1">＋</button><span class="mut small">الحد الأقصى: ${V.rkShape==="podium"?5:10}</span></div></div><div class="kit-f"><label>الاتجاه</label><div class="seg">${opt("rkDir","rtl","يمين")}${opt("rkDir","ltr","يسار")}</div></div>${V.rkShape==="list"?`<div class="kit-f"><label>اتجاه القائمة</label><div class="seg">${opt("rkOrient","v","عمودي")}${opt("rkOrient","h","أفقي")}</div></div>`:""}${rng("rkScale","الحجم",.5,1.5,.05)}<p class="mut small">«حفظ وتطبيق» يحفظ التصميم في «تصاميم» ويطبّقه على هالقائمة.</p>`;
 p.innerHTML=h; const nb=document.querySelector('[data-rkwz="next"]'); nb.textContent=step===5?"💾 حفظ وتطبيق":"التالي ←"; document.querySelector('[data-rkwz="back"]').style.visibility=step?"":"hidden";
 p.querySelectorAll("[data-rkfm]").forEach(i=>{ const id=i.dataset.rkfm; i.innerHTML=`<span class="rk rk-mini"><span class="rk-av rk-f-${id} rk-r-${(FR_PUB[id]||{}).ring||"none"}" style="--ru:44px;width:44px;${(FR_PUB[id]||{}).c?`--f1:${FR_PUB[id].c[0]};--f2:${FR_PUB[id].c[1]||FR_PUB[id].c[0]};--f3:${FR_PUB[id].c[2]||FR_PUB[id].c[0]}`:""}"><i class="rk-ring"></i>${rkFrameSVG(id)}<img src="${avatar("ب")}" alt=""></span></span>` });
 p.querySelectorAll("[data-rkcm]").forEach(i=>{ i.innerHTML=rkCrownSVG(i.dataset.rkcm,V.rkCrownC).replace('class="rk-crown"','class="rk-crown-mini"') });
 rkWizPv() }
function rkWizPv(){ const Z=S.rkWiz, h=document.querySelector("[data-rkwpv]"); if(!Z||!h) return; if(h.__v){ liveViews.delete(h.__v) } rkStage(h,{type:"rank",id:"rkwz",...Z.vals,rkSrc:Z.src},Z.step<5?640:960,Z.step<5?(Z.vals.rkShape==="podium"?520:640):560,{rkDemo:true}) }
function rkWizSet(k,v){ const Z=S.rkWiz; if(!Z) return; Z.vals[k]=v; if(k==="rkCrown") Z.vals.rkCrownImg=""; if(k==="rkShape"){ Z.vals.rkN=v==="podium"?Math.min(Z.vals.rkN,5):Math.max(Z.vals.rkN,3) } rkWizRender() }

document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-rkx],[data-rkpick],[data-rkn],[data-rkpv2],[data-rkwz],[data-rkset],[data-rkwn]"); if(!b) return; const d=b.dataset;
 if(d.rkpick){ const P=S.rkPick; if(!P) return; const des=[...rksDesigns(),...RK_PRESETS].find(x=>x.id===d.rkpick); if(!des) return; const keep={rkN:P.vals.rkN,rkDir:P.vals.rkDir,rkOrient:P.vals.rkOrient}; P.vals=des.v17?{...RK_DEFAULT,...rkPresetVals(des)}:{...RK_DEFAULT,...rkPresetVals(des),...keep}; if(!des.v17) P.vals.rkN=Math.min(P.vals.rkN,P.vals.rkShape==="podium"?5:10); P.v17=!!des.v17; P.sel=des.id; document.querySelectorAll("[data-rkpick]").forEach(x=>x.classList.toggle("on",x===b)); const nv=document.querySelector("[data-rknv]"); if(nv) nv.textContent=P.vals.rkN; const mx=document.querySelector("[data-rknmax]"); if(mx) mx.textContent="الحد الأقصى لهالتصميم: "+(P.vals.rkShape==="podium"?5:10); return }
 if(d.rkn){ const P=S.rkPick; P.vals.rkN=Math.max(1,Math.min(P.vals.rkShape==="podium"?5:10,(+P.vals.rkN||3)+(+d.rkn))); document.querySelector("[data-rknv]").textContent=P.vals.rkN; return }
 if(d.rkpv2){ S.rkPick.vals[d.rkpv2]=d.v; b.parentElement.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b)); return }
 if(d.rkset!==undefined&&S.rkWiz) return rkWizSet(d.rkset,d.v);
 if(d.rkwn){ const V=S.rkWiz.vals; V.rkN=Math.max(1,Math.min(V.rkShape==="podium"?5:10,(+V.rkN||3)+(+d.rkwn))); return rkWizRender() }
 if(d.rkwz){ const Z=S.rkWiz; if(!Z) return; const nm=document.querySelector("[data-rkname]"); if(nm) Z.name=nm.value.trim().slice(0,40);
  if(d.rkwz==="go"){ if(!Z.name&&+d.i>0) return toast("اكتب اسم الويدج أولاً"); Z.step=+d.i; return rkWizRender() }
  if(d.rkwz==="back"){ Z.step=Math.max(0,Z.step-1); return rkWizRender() }
  if(!Z.name) return toast("اكتب اسم الويدج أولاً");
  if(Z.step<5){ Z.step++; return rkWizRender() }
  const st=rkStore(true); if(!st) return; const id="my_"+uid(), des={id,name:Z.name,...Z.vals}; delete des.rkSrc; st.rkDesigns=Array.isArray(st.rkDesigns)?st.rkDesigns:[]; st.rkDesigns.unshift(des); if(st.rkDesigns.length>40) st.rkDesigns.length=40;
  const w=rkW(Z.src); Object.assign(w,Z.vals,{rkDesign:id,rkSrc:Z.src,rkD:"",rkLegacy:1}); if(!kitReal(w)) return; rkUrlRefresh(Z.src); document.querySelector(".rk-wm")&&document.querySelector(".rk-wm").remove(); S.rkWiz=null; rkRemount(Z.src); return toast("✓ حُفظ التصميم «"+des.name+"» وطُبّق") }
 const src=d.s, a=d.rkx;
 if(a==="designs") return r6GalleryOpen(src);
 if(a==="motion") return L7_BY_ID[rkW(src).rkD]?l7SettingsOpen(src):afSettingsOpen(src);
 if(a==="wizard") return rkbOpen(src);
 if(a==="pickSave"){ const P=S.rkPick, w=rkW(src); if(P.v17){ for(const k of ["ck","rkFree","afR"]) delete w[k]; Object.assign(w,JSON.parse(JSON.stringify(P.vals)),{rkDesign:P.sel,rkSrc:src,rkLegacy:0}) } else { delete w.rkLay; Object.assign(w,P.vals,{rkDesign:P.sel,rkSrc:src,rkD:"",rkLegacy:1}) } if(!kitReal(w)) return; rkUrlRefresh(src); document.querySelector(".rk-m")&&document.querySelector(".rk-m").remove(); rkRemount(src); return toast("✓ طُبّق التصميم — "+RK_SOURCES[src].label) }
 if(a==="save"){ if(!kitReal(rkW(src))) return; rkUrlRefresh(src); return toast("✓ حُفظ — "+RK_SOURCES[src].label) }
 if(a==="demo"){ const w=rkW(src); send({t:"kitdemo",wid:w.id,ev:{type:"rankdemo",user:{name:"demo"}}}); return toast("▶ تجربة 12 ثانية — بيانات وهمية لا تُحفظ") }
 if(a==="copy"){ const w=rkW(src); if(!kitIsReal(w)&&!kitReal(w)) return; rkUrlRefresh(src); return copy(overlayURL(kitLay(),w.id)) }
 if(a==="reset"){ const sc=RK_SOURCES[src].scope; if(!confirm(`تصفير بيانات «${RK_SCOPE_LBL[sc]||sc}»؟ ما يمكن التراجع عنه.`)) return; if(sc==="all"){ sim({type:"reset",scope:"likes"}); sim({type:"reset",scope:"gifts"}) } else sim({type:"reset",scope:sc}); setTimeout(()=>rkRemount(src),300); return toast("↺ صُفّرت البيانات") }
});
document.addEventListener("input",e=>{ const t=e.target; if(!S.rkWiz||!t.dataset) return; if(t.dataset.rkcol){ S.rkWiz.vals[t.dataset.rkcol]=t.value; clearTimeout(S.rkT); S.rkT=setTimeout(rkWizPv,150) } if(t.dataset.rkrng){ S.rkWiz.vals[t.dataset.rkrng]=+t.value; clearTimeout(S.rkT); S.rkT=setTimeout(rkWizPv,150) } if(t.dataset.rkname!==undefined){ S.rkWiz.name=t.value.trim().slice(0,40); document.querySelectorAll('[data-rkwz="go"]').forEach((x,i)=>{ if(i>0) x.disabled=!S.rkWiz.name }) } });
document.addEventListener("change",e=>{ const t=e.target; if(!S.rkWiz||!t.dataset) return; if(t.dataset.rkfont!==undefined) return rkWizSet("rkFont",t.value);
 if(t.dataset.rkupload!==undefined){ const f=t.files&&t.files[0]; if(!f) return; if(!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) return toast("الصيغ المسموحة: PNG / JPG / WEBP / GIF"); if(f.size>150*1024) return toast("الصورة أكبر من 150KB — صغّرها شوي"); const r=new FileReader(); r.onload=()=>{ S.rkWiz.vals.rkCrownImg=String(r.result); S.rkWiz.vals.rkCrown="gold"; rkWizRender() }; r.readAsDataURL(f) } });
