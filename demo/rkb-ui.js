/* ====== V17 — Advanced Custom Ranking Studio (صناعة القوائم الخاصة) ======
   السبب البرمجي للمشكلة السابقة: معاينة المعالج القديم كانت ترسم «تصميم V5 الافتراضي» (3 دوائر أفقية) لأن القيم لا تحمل rkLegacy،
   وحفظ التصميم يحتفظ فقط بمفاتيح RK_DEFAULT (عدد المراكز يُقص لـ 10 والشكل لا يُحفظ عند إعادة الاختيار).
   الآن: الشكل منفصل عن العدد، والمعاينة والتراكب يستخدمان نفس محرك V5 (rank60) بنفس القيم تماماً، وكل القيم تُحفظ. */
const RKB_STEPS=["اسم التصميم","عدد المراكز","شكل وترتيب القائمة","الصور والإطارات","التيجان والزخارف","الاسم والعداد والألوان","التحريك والمؤثرات","المقاسات والمسافات","المعاينة النهائية والحفظ"];
const RKB_DEF={rkD:"r6_sGlass",rkLay:"vlist",rkN:10,rkDir:"rtl",rkLegacy:0,afShape:"circle",rkAvS:1,rkFrS:1,rkAvPos:"auto",rkCrownOn:true,rkCrownS:"gold",rkCrownN:1,rkCrPos:"top",rkValPos:"auto",rkNmPos:"auto",rkRkPos:"auto",rkNameS:1,rkValS:1,rkHide:[],afSpeed:1,afGlow:1,afStill:false,afReact:true,rkWd:1,rkRowH:1,rkGap:1,rkF1:1,rkF23:1,rkAlign:"center",rkBgA:1,rkEmpty:"hide",rkEmptyKeep:true,rkScale:1};
const RKB_LAY_ICON={vlist:"▤",hlist:"▥",hcirc:"●●●",vcirc:"⋮",podium:"🏆",zig:"⟆",pyramid:"△",grid2:"▦",grid3:"▩",circle:"◎",semi:"◠",free:"✥"};
function rkbOpen(src,edit){ document.querySelector(".rk-m")&&document.querySelector(".rk-m").remove(); const w=rkW(src);
 const base=w.rkLay?Object.fromEntries(Object.keys(RKB_DEF).map(k=>[k,w[k]??RKB_DEF[k]])):{...RKB_DEF,rkD:R6_BY_ID[w.rkD]?w.rkD:RKB_DEF.rkD};
 S.rkb={src,step:0,name:"",vals:{...base,afR:{...(w.afR||{})},...(w.ck?{ck:JSON.parse(JSON.stringify(w.ck))}:{}),...(w.rkFree?{rkFree:JSON.parse(JSON.stringify(w.rkFree))}:{})},pv:{zoom:1,orient:"v",bg:"cam"},sel:null,mode:"rank",scope:"all"};
 const m=modal(`<div class="rkb" data-rkb><div class="row" style="justify-content:space-between;align-items:center"><div><h3 style="margin:0" data-rkbt>🛠️ استوديو صناعة القوائم</h3><span class="mut small">${esc(RK_SOURCES[src].label)} — نفس محرك العرض في المعاينة وOBS والرابط الموحد</span></div><button class="btn sm" data-close>✕</button></div>
  <div class="rkb-steps" data-rkbsteps></div><div class="rkb-b"><div class="rkb-p" data-rkbp></div><div class="rkb-pvw"><div class="rkb-tools" data-rkbtools></div><div class="rkb-pvo"><div class="rkb-pv" data-rkbpv></div></div><div class="rkb-free" data-rkbfree></div></div></div>
  <div class="row" style="justify-content:space-between;margin-top:10px"><button class="btn" data-rkbn="back">→ السابق</button><button class="btn pri" data-rkbn="next">التالي ←</button></div></div>`);
 m.classList.add("rk-m","rkb-m"); rkbRender() }
function rkbW(){ const Z=S.rkb; return {type:"rank",id:"rkb_pv",...RK_DEFAULT,...Z.vals,rkSrc:Z.src,rkLegacy:0,rkDesign:""} }
function rkbRender(){ const Z=S.rkb; if(!Z) return; const p=document.querySelector("[data-rkbp]"); if(!p) return; const V=Z.vals, st=Z.step;
 document.querySelector("[data-rkbsteps]").innerHTML=RKB_STEPS.map((t,i)=>`<button class="rk-st ${i===st?"on":""} ${i<st?"done":""}" data-rkbgo="${i}" ${i>0&&!Z.name?"disabled":""}><b>${i+1}</b>${t}</button>`).join("");
 const seg=(k,opts)=>`<div class="seg">${opts.map(([v,t])=>`<button class="btn xs ${String(V[k])===String(v)?"on":""}" data-rkbs="${k}" data-v="${esc(String(v))}">${t}</button>`).join("")}</div>`;
 const rng=(k,l,min,max,step,fmt)=>`<label class="cku-sl">${l} <input type="range" min="${min}" max="${max}" step="${step}" value="${V[k]??1}" data-rkbr="${k}"><span>${fmt?fmt(V[k]??1):(+(V[k]??1)).toFixed(2)}</span></label>`;
 const hid=k=>(V.rkHide||[]).includes(k);
 let h="";
 if(st===0) h=`<label class="mut small">اسم التصميم</label><input class="inp" data-rkbname maxlength="40" value="${esc(Z.name)}" placeholder="مثلاً: توب 10 الذهبي"><p class="mut small">يظهر في «تصاميمي» ويمكنك تعديله لاحقاً.</p>`;
 if(st===1) h=`<h4>عدد المراكز</h4><div class="rkb-cnt">${R6_COUNTS.map(n=>`<button class="rkb-c ${+V.rkN===n?"on":""}" data-rkbs="rkN" data-v="${n}"><b>توب ${n}</b></button>`).join("")}</div><label class="cku-sl">عدد مخصص <input type="number" class="inp" min="1" max="20" value="${V.rkN}" data-rkbnum style="width:80px"></label><p class="mut small">العدد مستقل عن الشكل: توب 10 دوائر أو توب 5 قائمة… أي تركيبة.</p>`;
 if(st===2) h=`<h4>شكل ترتيب المراكز</h4><div class="rkb-lays">${Object.entries(R6_LAYS).map(([k,L])=>`<button class="rkb-l ${V.rkLay===k?"on":""}" data-rkbs="rkLay" data-v="${k}"><i>${RKB_LAY_ICON[k]}</i><span>${esc(L.n)}</span></button>`).join("")}</div>
  <h4>مظهر الصفوف (الخامة والتصميم)</h4><select class="inp" data-rkbd>${Object.entries(R6_GROUPS).map(([g,gn])=>`<optgroup label="${esc(gn)}">${R6_DESIGNS.filter(d=>d.grp===g).map(d=>`<option value="${d.id}" ${V.rkD===d.id?"selected":""}>${d.n}. ${esc(d.name)}</option>`).join("")}</optgroup>`).join("")}</select>
  ${V.rkLay==="free"?`<p class="note small">✥ التصميم الحر: اسحب أي مركز داخل المعاينة لمكانه — أو بدّل إلى «العناصر» لتحريك الصورة والاسم والعداد والتاج ورقم المركز.</p>`:""}`;
 if(st===3) h=`<h4>شكل الصورة</h4>${seg("afShape",[["circle","دائري"],["square","مربع"],["round","مربع بحواف ناعمة"],["hex","سداسي"]])}<h4>موقع الصورة</h4>${seg("rkAvPos",[["auto","حسب التصميم"],["start","يمين"],["end","يسار"],["top","أعلى"]])}
  ${rng("rkAvS","حجم الصورة",.5,1.8,.05)}${rng("rkFrS","حجم الإطار",.6,1.6,.05)}
  <h4>إطار كل مركز</h4>${[1,2,3].map(i=>`<label class="cku-sl">المركز ${i} <select class="inp" data-rkbfr="${i}"><option value="">حسب التصميم</option><option value="none" ${V.afR&&V.afR[i]==="none"?"selected":""}>بدون إطار</option>${AF_FRAMES.map(f=>`<option value="${f.id}" ${V.afR&&V.afR[i]===f.id?"selected":""}>${esc(f.name)}</option>`).join("")}</select></label>`).join("")}
  <label class="row small" style="gap:6px"><input type="checkbox" data-rkbhide="fr" ${hid("fr")?"checked":""}> إخفاء الإطارات</label><label class="row small" style="gap:6px"><input type="checkbox" data-rkbhide="av" ${hid("av")?"checked":""}> إخفاء الصور</label>`;
 if(st===4) h=`<h4>التاج</h4><label class="row small" style="gap:6px"><input type="checkbox" data-rkbck="rkCrownOn" ${V.rkCrownOn?"checked":""}> إظهار التاج</label>${seg("rkCrownS",R6_CROWN_IDS)}<h4>عدد المراكز المتوّجة</h4>${seg("rkCrownN",[[1,"الأول"],[2,"الأول والثاني"],[3,"الثلاثة الأوائل"]])}<h4>موقع التاج</h4>${seg("rkCrPos",[["top","أعلى"],["start","يمين مائل"],["end","يسار مائل"]])}
  <p class="mut small">ألوان التاج والزخارف من «🎨 تخصيص الألوان» في الخطوة التالية — مع المحافظة على لمعان الخامة.</p>`;
 if(st===5) h=`<h4>موقع الاسم والعداد</h4>${seg("rkValPos",[["auto","حسب التصميم"],["end","العداد في الطرف"],["under","العداد تحت الاسم"],["inline","بجانب الاسم"]])}<h4>ترتيب الاسم</h4>${seg("rkNmPos",[["auto","الاسم أولاً"],["after","العداد أولاً"]])}<h4>رقم المركز</h4>${seg("rkRkPos",[["auto","حسب التصميم"],["end","في الطرف الآخر"],["over","على زاوية الصورة"]])}
  ${rng("rkNameS","حجم الاسم",.6,1.8,.05)}${rng("rkValS","حجم العداد",.6,1.8,.05)}
  <h4>إظهار وإخفاء</h4><div class="row" style="gap:10px;flex-wrap:wrap">${[["nm","الاسم"],["v","العداد"],["rk","رقم المركز"],["ic","الأيقونة"]].map(([k,n])=>`<label class="row small" style="gap:4px"><input type="checkbox" data-rkbshow="${k}" ${hid(k)?"":"checked"}> ${n}</label>`).join("")}</div>
  <button class="btn sm pri" data-rkbcolor style="margin-top:10px">🎨 تخصيص الألوان والخامات (كل مركز مستقل)</button>${V.ck?`<span class="tag">✓ ألوان مخصصة</span>`:""}`;
 if(st===6) h=`${rng("afSpeed","سرعة الحركة",.4,2.5,.1)}${rng("afGlow","قوة التوهج",.3,2,.1)}<label class="row small" style="gap:6px"><input type="checkbox" data-rkbck="afStill" ${V.afStill?"checked":""}> إيقاف حركة الإطارات</label><label class="row small" style="gap:6px"><input type="checkbox" data-rkbck="afReact" ${V.afReact!==false?"checked":""}> تفاعل الإطارات مع الدعم والتكبيس</label>
  <p class="mut small">حركة تغيّر المراكز ومؤثر التتويج من مظهر الصفوف المختار — جرّبها بأزرار التجربة فوق المعاينة.</p>`;
 if(st===7) h=`${rng("rkWd","عرض القائمة",.6,1.8,.05)}${rng("rkRowH","ارتفاع كل صف / حجم المراكز",.5,1.8,.05)}${rng("rkGap","المسافة بين المراكز",0,3,.1)}${rng("rkF1","حجم المركز الأول",.6,1.8,.05)}${rng("rkF23","حجم المركزين الثاني والثالث",.6,1.6,.05)}
  <button class="btn xs" data-rkbsame>⚖️ كل المراكز بنفس الحجم</button>
  <h4>الاتجاه والمحاذاة</h4>${seg("rkDir",[["rtl","يمين لليسار"],["ltr","يسار لليمين"]])}${seg("rkAlign",[["start","يمين"],["center","وسط"],["end","يسار"]])}
  ${rng("rkBgA","شفافية الخلفية",0,1,.05,v=>Math.round(v*100)+"%")}
  <h4>المراكز الفارغة في البث</h4>${seg("rkEmpty",[["hide","إخفاء"],["show","إظهار فارغة"],["wait","«بانتظار المنافس»"]])}${seg("rkEmptyKeep",[[true,"المحافظة على المواقع"],[false,"توسيط الموجود"]])}<p class="mut small">داخل المحرر تظهر كل المراكز بأسماء تجريبية دائماً.</p>`;
 if(st===8) h=`<h4>جاهز للحفظ</h4><ul class="small rkb-sum"><li>العدد: توب ${V.rkN}</li><li>الشكل: ${esc(R6_LAYS[V.rkLay].n)}</li><li>المظهر: ${esc((R6_BY_ID[V.rkD]||{}).name||"")}</li><li>الألوان: ${V.ck?"مخصصة":"ألوان التصميم"}</li><li>التاج: ${V.rkCrownOn?"ظاهر":"مخفي"}</li></ul><p class="mut small">يُحفظ كل شيء (العدد، الشكل، الاتجاه، المواقع، المقاسات، الألوان، التيجان، الإطارات، المؤثرات، الخطوط، الشفافية) ويظهر بنفس الشكل في OBS وTikTok LIVE Studio والرابط الموحد.</p>`;
 p.innerHTML=h; document.querySelector('[data-rkbn="next"]').textContent=st===8?"💾 حفظ وتطبيق":"التالي ←"; document.querySelector('[data-rkbn="back"]').style.visibility=st?"":"hidden"; if(Z.name) document.querySelector("[data-rkbt]").textContent="🛠️ "+Z.name;
 rkbTools(); rkbPv() }
function rkbTools(){ const Z=S.rkb, t=document.querySelector("[data-rkbtools]"); if(!t) return; const P=Z.pv;
 t.innerHTML=`<div class="row" style="gap:4px;flex-wrap:wrap"><button class="btn xs" data-rkbpvz="-">−</button><span class="tag">${Math.round(P.zoom*100)}%</span><button class="btn xs" data-rkbpvz="+">+</button>
  ${[["v","↕ بالطول"],["h","↔ بالعرض"]].map(([k,n])=>`<button class="btn xs ${P.orient===k?"on":""}" data-rkbpvo="${k}">${n}</button>`).join("")}
  ${[["cam","🎥 كاميرا"],["game","🎮 لعبة"],["chk","▦ شفافية"]].map(([k,n])=>`<button class="btn xs ${P.bg===k?"on":""}" data-rkbpvb="${k}">${n}</button>`).join("")}</div>
  <div class="row" style="gap:4px;flex-wrap:wrap;margin-top:4px"><button class="btn xs" data-rkbt2="likes">❤️ وصول تكبيس</button><button class="btn xs" data-rkbt2="gift">🎁 وصول دعم</button><button class="btn xs" data-rkbt2="shuffle">🔀 تغيّر المراكز</button><button class="btn xs" data-rkbt2="crown">👑 التتويج</button></div>` }
function rkbPv(){ const Z=S.rkb, h=document.querySelector("[data-rkbpv]"); if(!Z||!h) return; const P=Z.pv, vert=P.orient==="v", W=vert?540:960, H=vert?960:540;
 if(h.__v) liveViews.delete(h.__v); const o=h.parentElement; o.className="rkb-pvo rkb-bg-"+P.bg; o.style.setProperty("--z",String(P.zoom)); o.style.aspectRatio=W+"/"+H;
 if(P.bg!=="chk") o.style.backgroundImage=`url("${s14Uri(P.bg==="game"?S14_IMG_GAME:S14_IMG_CAM)}")`; else o.style.backgroundImage="";
 const v=rkStage(h,rkbW(),W,H,{rkDemo:true}); Z.v=v; rkbFreeHint() }
function rkbFreeHint(){ const Z=S.rkb, f=document.querySelector("[data-rkbfree]"); if(!f) return; const on=Z.vals.rkLay==="free"||Z.step===2||Z.step===5||Z.step===7;
 f.innerHTML=on?`<div class="row" style="gap:4px;flex-wrap:wrap;align-items:center"><b class="small">✥ التحريك بالماوس:</b>${[["rank","المراكز"],["el","العناصر"]].map(([k,n])=>`<button class="btn xs ${Z.mode===k?"on":""}" data-rkbmode="${k}">${n}</button>`).join("")}${Z.mode==="el"?[["all","كل المراكز"],["one","هذا المركز فقط"]].map(([k,n])=>`<button class="btn xs ${Z.scope===k?"on":""}" data-rkbscope="${k}">${n}</button>`).join(""):""}
  ${Z.sel?`<span class="tag">${esc(Z.sel.label)}</span><label class="cku-sl" style="min-width:180px">الحجم <input type="range" min=".4" max="2.5" step=".05" value="${Z.sel.s||1}" data-rkbsc></label>`:""}<button class="btn xs" data-rkbcopy>📋 نسخ إعدادات المركز ${Z.sel&&Z.sel.n||1} للبقية</button><button class="btn xs" data-rkbfreex>↺ إعادة المواقع</button></div><p class="mut small" style="margin:4px 0 0">${Z.vals.rkLay==="free"?"اسحب المراكز لأي مكان (التقاط تلقائي على شبكة 2.5٪ والمنتصف).":"تحريك العناصر يعمل مع كل الأشكال — اختر «التصميم الحر» لتحريك المراكز نفسها."}</p>`:"" }
/** السحب داخل المعاينة: مركز كامل (التصميم الحر) أو عنصر (صورة/اسم/عداد/رقم/تاج) */
function rkbDown(e){ const Z=S.rkb; if(!Z||!Z.v) return; const it=e.target.closest(".r6-it"); if(!it) return; const n=+it.dataset.r, V=Z.vals; e.preventDefault();
 const list=Z.v.el.querySelector(".r6-list"), lr=list.getBoundingClientRect(), sx=e.clientX, sy=e.clientY;
 if(Z.mode==="rank"){ if(V.rkLay!=="free") return toast("اختر «تصميم حر» في الخطوة 3 لتحريك المراكز نفسها — أو حرّك العناصر");
  const F=V.rkFree=V.rkFree||{}; F.pos=F.pos||{}; const p0=F.pos[n]||r6Pos("free",n-1,+V.rkN,null); Z.sel={n,label:"المركز "+n}; rkbFreeHint();
  const mv=ev=>{ let x=p0[0]+(ev.clientX-sx)/lr.width*100, y=p0[1]+(ev.clientY-sy)/lr.height*100; const sn=v=>Math.abs(v-50)<2?50:Math.round(v/2.5)*2.5; x=Math.max(0,Math.min(100,sn(x))); y=Math.max(0,Math.min(100,sn(y))); F.pos[n]=[x,y]; it.style.left=x+"%"; it.style.top=y+"%" };
  const up=()=>{ removeEventListener("pointermove",mv); removeEventListener("pointerup",up); rkbPv() }; addEventListener("pointermove",mv); addEventListener("pointerup",up); return }
 const part=[["av",".af","الصورة"],["nm",".r6-nm","الاسم"],["v",".r6-v","العداد"],["rk",".r6-rk","رقم المركز"],["cr",".r6-crown","التاج"]].find(([k,s])=>e.target.closest(s)); if(!part) return;
 const [k,sel,lab]=part, x=it.querySelector(sel), fs=parseFloat(getComputedStyle(x).fontSize)||16, F=V.rkFree=V.rkFree||{}; F.el=F.el||{}; const bucket=Z.scope==="one"?((F.el.r=F.el.r||{})[n]=F.el.r[n]||{}):(F.el.all=F.el.all||{}); const t0=bucket[k]||[0,0,1];
 Z.sel={n,k,label:lab+(Z.scope==="one"?" — المركز "+n:" — كل المراكز"),s:t0[2]}; rkbFreeHint(); const sc=Z.v.el.getBoundingClientRect().width/(Z.v.el.offsetWidth||1)||1;
 const mv=ev=>{ const dx=(ev.clientX-sx)/sc/fs, dy=(ev.clientY-sy)/sc/fs; bucket[k]=[Math.round((t0[0]+dx)*20)/20,Math.round((t0[1]+dy)*20)/20,t0[2]]; Z.v.el.querySelectorAll(".r6-it").forEach(el=>{ if(Z.scope==="one"&&+el.dataset.r!==n) return; const y=el.querySelector(sel); if(y) y.style.transform=`translate(${bucket[k][0]}em,${bucket[k][1]}em) scale(${bucket[k][2]})` }) };
 const up=()=>{ removeEventListener("pointermove",mv); removeEventListener("pointerup",up); rkbPv() }; addEventListener("pointermove",mv); addEventListener("pointerup",up) }
document.addEventListener("pointerdown",e=>{ if(S.rkb&&e.target.closest&&e.target.closest("[data-rkbpv]")) rkbDown(e) },true);
function rkbSet(k,v){ const V=S.rkb.vals; V[k]=v; if(k==="rkLay"&&v==="free"&&!(V.rkFree&&V.rkFree.pos)){ const F=V.rkFree=V.rkFree||{}; F.pos={}; for(let i=0;i<+V.rkN;i++) F.pos[i+1]=r6Pos("vlist",i,+V.rkN,null) } rkbRender() }
function rkbSave(){ const Z=S.rkb, st=rkStore(true); if(!st) return; const V=JSON.parse(JSON.stringify(Z.vals)); const id="my_"+uid(), des={id,name:Z.name,v17:1,...V,rkLegacy:0};
 st.rkDesigns=Array.isArray(st.rkDesigns)?st.rkDesigns:[]; st.rkDesigns.unshift(des); if(st.rkDesigns.length>40) st.rkDesigns.length=40;
 const w=rkW(Z.src); for(const k of ["ck","rkFree","afR"]) delete w[k]; Object.assign(w,V,{rkDesign:id,rkSrc:Z.src,rkLegacy:0}); if(!kitReal(w)) return; rkUrlRefresh(Z.src); document.querySelector(".rkb-m")&&document.querySelector(".rkb-m").remove(); S.rkb=null; rkRemount(Z.src); toast("✓ حُفظ التصميم «"+des.name+"» وطُبّق — يظهر بنفس الشكل في OBS والرابط") }
document.addEventListener("click",e=>{ const Z=S.rkb; if(!Z) return; const b=e.target.closest&&e.target.closest("[data-rkbgo],[data-rkbn],[data-rkbs],[data-rkbcolor],[data-rkbsame],[data-rkbpvz],[data-rkbpvo],[data-rkbpvb],[data-rkbt2],[data-rkbmode],[data-rkbscope],[data-rkbcopy],[data-rkbfreex]"); if(!b) return; const d=b.dataset;
 const nm=document.querySelector("[data-rkbname]"); if(nm) Z.name=nm.value.trim().slice(0,40);
 if(d.rkbgo!==undefined){ if(!Z.name&&+d.rkbgo>0) return toast("اكتب اسم التصميم أولاً"); Z.step=+d.rkbgo; return rkbRender() }
 if(d.rkbn==="back"){ Z.step=Math.max(0,Z.step-1); return rkbRender() }
 if(d.rkbn==="next"){ if(!Z.name) return toast("اكتب اسم التصميم أولاً"); if(Z.step<8){ Z.step++; return rkbRender() } return rkbSave() }
 if(d.rkbs!==undefined){ const k=d.rkbs; let v=d.v; if(k==="rkN"||k==="rkCrownN") v=+v; if(k==="rkEmptyKeep") v=v==="true"; return rkbSet(k,v) }
 if(b.hasAttribute("data-rkbcolor")){ const draft=rkbW(); draft.ck=Z.vals.ck; return ckOpen(draft,{label:Z.name,mine:false,save:ck=>{ if(ck) Z.vals.ck=JSON.parse(JSON.stringify(ck)); else delete Z.vals.ck; const m=document.querySelector(".cku-m"); if(m) m.remove(); rkbRender() }}) }
 if(b.hasAttribute("data-rkbsame")){ Object.assign(Z.vals,{rkF1:1,rkF23:1}); return rkbRender() }
 if(d.rkbpvz){ Z.pv.zoom=Math.max(.5,Math.min(2,Z.pv.zoom*(d.rkbpvz==="+"?1.2:1/1.2))); rkbTools(); return rkbPv() }
 if(d.rkbpvo){ Z.pv.orient=d.rkbpvo; rkbTools(); return rkbPv() }
 if(d.rkbpvb){ Z.pv.bg=d.rkbpvb; rkbTools(); return rkbPv() }
 if(d.rkbt2){ const v=Z.v; if(!v) return; if(d.rkbt2==="shuffle") return v.r6TestShuffle(); if(d.rkbt2==="crown"){ v.r6TestShuffle(); return setTimeout(()=>{ const R=v.r6; if(R&&R.top) v.r6Lead(R.els.get(R.top)) },700) } const keep=v.w.rkSrc; v.w.rkSrc=d.rkbt2==="likes"?"likes":"gifts"; v.r6TestSupport(); v.w.rkSrc=keep; return }
 if(d.rkbmode){ Z.mode=d.rkbmode; Z.sel=null; return rkbFreeHint() }
 if(d.rkbscope){ Z.scope=d.rkbscope; return rkbFreeHint() }
 if(b.hasAttribute("data-rkbcopy")){ const F=Z.vals.rkFree||{}, n=(Z.sel&&Z.sel.n)||1, src=F.el&&F.el.r&&F.el.r[n]; if(!src) return toast("لا توجد إعدادات خاصة للمركز "+n+" — حرّك عنصراً في «هذا المركز فقط» أولاً"); F.el.all={...(F.el.all||{}),...JSON.parse(JSON.stringify(src))}; F.el.r={}; toast("📋 نُسخت إعدادات المركز "+n+" لكل المراكز"); return rkbPv() }
 if(b.hasAttribute("data-rkbfreex")){ delete Z.vals.rkFree; if(Z.vals.rkLay==="free") rkbSet("rkLay","free"); else rkbPv(); return toast("↺ رجعت المواقع الافتراضية") } });
document.addEventListener("input",e=>{ const Z=S.rkb, t=e.target; if(!Z||!t.dataset) return; const d=t.dataset;
 if(d.rkbr){ Z.vals[d.rkbr]=+t.value; t.nextElementSibling.textContent=d.rkbr==="rkBgA"?Math.round(t.value*100)+"%":(+t.value).toFixed(2); clearTimeout(Z.t); Z.t=setTimeout(rkbPv,120); return }
 if(d.rkbname!==undefined){ Z.name=t.value.trim().slice(0,40); document.querySelectorAll("[data-rkbgo]").forEach((x,i)=>{ if(i>0) x.disabled=!Z.name }); return }
 if(d.rkbsc!==undefined&&Z.sel&&Z.sel.k){ const F=Z.vals.rkFree, b=Z.scope==="one"?F.el.r[Z.sel.n]:F.el.all; b[Z.sel.k][2]=+t.value; Z.sel.s=+t.value; clearTimeout(Z.t); Z.t=setTimeout(rkbPv,80) } });
document.addEventListener("change",e=>{ const Z=S.rkb, t=e.target; if(!Z||!t.dataset) return; const d=t.dataset;
 if(d.rkbnum!==undefined){ const n=Math.max(1,Math.min(20,Math.round(+t.value||1))); return rkbSet("rkN",n) }
 if(d.rkbd!==undefined) return rkbSet("rkD",t.value);
 if(d.rkbfr){ Z.vals.afR=Z.vals.afR||{}; if(t.value) Z.vals.afR[d.rkbfr]=t.value; else delete Z.vals.afR[d.rkbfr]; return rkbPv() }
 if(d.rkbhide){ const H=new Set(Z.vals.rkHide||[]); if(t.checked) H.add(d.rkbhide); else H.delete(d.rkbhide); Z.vals.rkHide=[...H]; return rkbPv() }
 if(d.rkbshow){ const H=new Set(Z.vals.rkHide||[]); if(t.checked) H.delete(d.rkbshow); else H.add(d.rkbshow); Z.vals.rkHide=[...H]; return rkbPv() }
 if(d.rkbck){ Z.vals[d.rkbck]=t.checked; return rkbRender() } });
