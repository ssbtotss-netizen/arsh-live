/* ====== V7/V8: التصاميم الحصرية المعتمدة داخل معرض القوائم + إعدادات التخصيص الكاملة ====== */
const L7_MODES={pure:["Pure","أسماء وأرقام فقط"],transparent:["Transparent","شفاف بتفاصيل خفيفة"],luxury:["Luxury","فاخر بخامات متناسقة"],cinematic:["Cinematic","مؤثرات سينمائية"],custom:["Custom","تخصيص كامل"]};
function l7ModeVals(m){ if(m==="pure") return {l7Hide:{rib:1,orn:1,fx:1,crown:1,ul:1},l7Spd:1,l7FxOp:1};
 if(m==="transparent") return {l7Hide:{rib:1},l7Spd:1,l7FxOp:.8};
 if(m==="luxury") return {l7Hide:{},l7Spd:1,l7FxOp:1,l7Lite:false};
 if(m==="cinematic") return {l7Hide:{},l7Spd:1.25,l7FxOp:1,l7Lite:false,l7Still:false};
 return {} }
function l7Cards(G,w,fav){ const q=(G.q||"").trim();
 const list=L7_DESIGNS.filter(d=>(G.tag!=="ghost"||d.transparent)&&(G.tag!=="fav"||fav.includes(d.id))&&(!q||(d.name+" "+d.note+" "+(L7_COLLECTIONS[d.col]||"")).includes(q)));
 return list.map(d=>`<div class="r6g-c l7g-c ${w.rkD===d.id?"on":""}" data-r6card="${d.id}"><div class="r6g-pv r6-paused" data-r6pv="${d.id}"></div>
  <div class="r6g-meta"><b>${esc(d.name)}</b><span class="tag">${d.v===8?"V8 حصري":d.v===12?"V12 نموذج للمراجعة":"V7 معتمد"}</span>${d.col?`<span class="tag">${esc(L7_COLLECTIONS[d.col]||"")}</span>`:""}${d.transparent?'<span class="tag">شفاف</span>':""}<span class="mut small">${esc(d.note)}</span></div>
  <div class="r6g-acts"><button class="btn xs" data-r6x="shuffle" data-id="${d.id}">🔀 تغيّر الترتيب</button><button class="btn xs" data-r6x="support" data-id="${d.id}">🎁 وصول دعم</button><button class="btn xs" data-r6x="zoom" data-id="${d.id}" title="تكبير المعاينة">🔍</button><button class="btn xs" data-r6x="fav" data-id="${d.id}">${fav.includes(d.id)?"★":"☆"}</button><button class="btn xs pri" data-r6x="use" data-id="${d.id}">استخدام</button><button class="btn xs" data-r6x="custom" data-id="${d.id}">🎛️ تخصيص</button><button class="btn xs" data-r6x="link" data-id="${d.id}">🔗 نسخ الرابط</button></div></div>`).join("") }

/* ---------- إعدادات تصاميم V7/V8 ---------- */
const L7_KEYS=["l7Crown","l7Crown2","l7Crown3","rkN","l7Mir","l7Fx","l7Frame","l7Hide","rkNameC","rkValC","l7Font","l7Stk","l7FxOp","l7RibOp","l7Gap","rkNameS","l7RkS","l7Spd","l7Lite","l7Still","rkScale","l7Plus","l7Mode"];
function l7SettingsOpen(src){ const w=rkW(src), o={}; for(const k of L7_KEYS) if(w[k]!==undefined) o[k]=JSON.parse(JSON.stringify(w[k]));
 o.rkN=[3,5,10].includes(+w.rkN)?+w.rkN:5; o.l7Hide=o.l7Hide||{}; S.l7D={src,o,d:w.rkD};
 const m=modal(`<div class="afs l7s" data-l7s><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">🎛️ تخصيص «${esc((L7_BY_ID[w.rkD]||{}).name||"")}» · ${esc(RK_SOURCES[src].label)}</h3><button class="btn sm pri" data-ckrank="${src}">🎨 تخصيص الألوان</button><button class="btn sm" data-close>✕</button></div>
  <div class="afs-b"><div data-l7sp></div><div><div class="afs-pv l7s-pv" data-l7spv></div><div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn xs" data-l7x="shuffle">🔀 الصعود للمركز الأول</button><button class="btn xs" data-l7x="support">🎁 وصول دعم</button><button class="btn xs" data-l7x="bg">🖼️ خلفية المعاينة</button></div>
  <p class="mut small">المعاينة بأسماء تجريبية — ما يتغير شي في بثك. التغييرات تُطبق على رابطك الحالي بعد الحفظ.</p><button class="btn pri" data-l7x="save" style="width:100%">💾 حفظ وتطبيق</button></div></div></div>`); m.classList.add("afs-m"); l7SettingsDraw() }
function l7SettingsDraw(){ const D=S.l7D, p=document.querySelector("[data-l7sp]"); if(!D||!p) return; const o=D.o, d=L7_BY_ID[D.d]||L7_DESIGNS[0], H=o.l7Hide||{};
 const seg=(k,opts)=>`<div class="seg">${opts.map(([v,t])=>`<button class="btn xs ${String(o[k]??"")===String(v)?"on":""}" data-l7set="${k}" data-v="${v}">${t}</button>`).join("")}</div>`;
 const rng=(k,l,mn,mx,st,def,f)=>{ const v=o[k]??def; return `<div class="kit-f"><label>${l}</label><input type="range" min="${mn}" max="${mx}" step="${st}" value="${v}" data-l7rng="${k}"><b>${f?f(v):v}</b></div>` };
 const tg=(k,l)=>`<button class="btn xs ${H[k]?"":"on"}" data-l7hide="${k}">${H[k]?"🚫":"✓"} ${l}</button>`;
 const fxCur=o.l7Fx||d.fx, frCur=o.l7Frame||d.frame;
 p.innerHTML=`<h4>الوضع الجاهز</h4><div class="row" style="gap:4px;flex-wrap:wrap">${Object.entries(L7_MODES).map(([k,[n,t]])=>`<button class="btn xs ${o.l7Mode===k?"pri":""}" data-l7mode="${k}" title="${t}">${n}</button>`).join("")}</div>
  <h4>مؤثر الصورة (اضغط للمعاينة)</h4><div class="l7s-grid" data-l7fxg>${Object.entries(L7_FX).map(([k,f])=>`<button class="l7s-opt ${fxCur===k?"on":""}" data-l7fx="${k}"><span class="l7s-mini" data-l7mini="fx:${k}"></span><span>${esc(f.name)}</span></button>`).join("")}</div>
  <h4>👑 التيجان (لكل مركز)</h4>${[1,2,3].map(r=>{ const k=r===1?"l7Crown":"l7Crown"+r, cur=o[k]||(r===1?"":"none"); return `<div class="small" style="margin:4px 0">المركز ${r}</div><div class="l7s-grid l7s-crowns">${[["",r===1?"تاج التصميم":"بدون"],["none","بدون تاج"],...Object.entries(L12_CROWNS).map(([id,c])=>[id,c.name])].filter((x,i,a)=>r===1||x[0]!=="").map(([id,n])=>`<button class="l7s-opt ${String(cur)===id||(!o[k]&&id==="")?"on":""}" data-l7crown="${k}" data-v="${id}"><span class="l7s-cr">${id&&id!=="none"?L12_CROWNS[id].svg("cr"+r+id+"_"):"—"}</span><span>${esc(n)}</span></button>`).join("")}</div>` }).join("")}
  <h4>إطار الصورة</h4><div class="l7s-grid">${Object.keys(L7_FRAMES).map(k=>`<button class="l7s-opt ${frCur===k?"on":""}" data-l7fr="${k}"><span class="l7s-mini" data-l7mini="fr:${k}"></span><span>${esc(L7_FRAME_NAMES[k]||k)}</span></button>`).join("")}</div>
  <h4>إظهار وإخفاء</h4><div class="row" style="gap:4px;flex-wrap:wrap">${tg("rib","الشريط والخلفية")}${tg("orn","الزخرفة")}${tg("crown","التاج")}${tg("ul","الخط السفلي")}${tg("fx","المؤثر")}${tg("rk","رقم المركز")}${tg("cnt","العداد")}</div>
  <h4>القائمة</h4><div class="kit-cfg2"><div class="kit-f"><label>عدد المراكز</label>${seg("rkN",[[3,"3"],[5,"5"],[10,"10"]])}</div><div class="kit-f"><label>مكان الصورة</label>${seg("l7Mir",[["","يمين"],["1","يسار"]])}</div>
   ${rng("rkScale","حجم القائمة",.5,1.6,.05,1,v=>Math.round(v*100)+"%")}${rng("l7Gap","المسافة بين الصفوف",0,30,1,6,v=>v+"px")}${rng("rkNameS","حجم الاسم",.7,1.5,.05,1,v=>Math.round(v*100)+"%")}${rng("l7RkS","حجم رقم المركز",.7,1.6,.05,1,v=>Math.round(v*100)+"%")}</div>
  <h4>الألوان والخط</h4><div class="kit-cfg2"><div class="kit-f"><label>لون الاسم</label><input type="color" value="${esc(o.rkNameC||d.nm||"#ffffff")}" data-l7col="rkNameC"></div><div class="kit-f"><label>لون العداد</label><input type="color" value="${esc(o.rkValC||d.cnt||"#ffffff")}" data-l7col="rkValC"></div>
   <div class="kit-f"><label>الخط</label><select class="inp" data-l7font>${KIT_FONTS.map(([v,t])=>`<option value="${esc(v)}" ${String(o.l7Font||"")===v?"selected":""}>${esc(t)}</option>`).join("")}</select></div>${rng("l7Stk","سماكة حدود الكتابة",0,5,.2,d.transparent?2.6:0,v=>(+v).toFixed(1))}</div>
  <h4>الحركة والأداء</h4><div class="kit-cfg2">${rng("l7Spd","سرعة المؤثرات",.4,2,.05,1,v=>"×"+(+v).toFixed(2))}${rng("l7FxOp","شفافية المؤثرات",0,1,.05,1,v=>Math.round(v*100)+"%")}${rng("l7RibOp","شفافية الشريط",0,1,.05,1,v=>Math.round(v*100)+"%")}
   <div class="kit-f"><label>إيقاف جميع الحركات</label>${seg("l7Still",[["","لا"],["1","نعم"]])}</div><div class="kit-f"><label>وضع الأداء الخفيف</label>${seg("l7Lite",[["","لا"],["1","نعم"]])}</div><div class="kit-f"><label>إظهار مقدار الدعم</label>${seg("l7Plus",[["","نعم"],["false","لا"]])}</div></div>`;
 l7MiniMount(); l7SettingsPv() }
const L7_FRAME_NAMES={crystal:"كريستالي",royal:"ملكي ذهبي",facet:"ألماسي",pearl:"لؤلؤ",obsidian:"أوبسيديان",outline:"إطار رفيع",glass:"زجاجي",goldThin:"ذهبي رفيع",prism:"منشوري",bezelDia:"مرصّع بالألماس",moon:"أطوار القمر",roseRing:"ورد",bezel:"ساعة فاخرة",frost:"صقيع",hud:"HUD",dualRing:"حلقتان"};
function l7Norm(o){ const x={...o}; x.l7Mir=!!o.l7Mir&&o.l7Mir!=="false"; x.l7Still=!!o.l7Still&&o.l7Still!=="false"; x.l7Lite=!!o.l7Lite&&o.l7Lite!=="false"; x.l7Plus=o.l7Plus==="false"||o.l7Plus===false?false:undefined; x.rkN=+o.rkN||5; return x }
function l7SettingsPv(){ const D=S.l7D, h=document.querySelector("[data-l7spv]"); if(!D||!h) return; if(h.__v) kitUnmountPv(h); D.v=rkStage(h,{type:"rank",id:"l7s_pv",rkSrc:D.src,rkD:D.d,...l7Norm(D.o)},960,620,{rkDemo:true}) }
function l7MiniMount(){ const D=S.l7D; document.querySelectorAll("[data-l7mini]").forEach(h=>{ const [t,k]=h.dataset.l7mini.split(":"); const c=document.createElement("div"); h.innerHTML=""; h.appendChild(c);
 const m=l7Mount(c,{design:D.d,n:1,scale:.42,fx:t==="fx"?k:(D.o.l7Fx||undefined),frame:t==="fr"?k:(D.o.l7Frame||undefined),hide:{cnt:1,orn:1}}); m.update([{id:"m",name:"",avatar:avatar("ب"),value:1}]) }) }
document.addEventListener("click",e=>{ const c=e.target.closest&&e.target.closest("[data-l7crown]"); if(c&&S.l7D){ const k=c.dataset.l7crown, v=c.dataset.v; if(v) S.l7D.o[k]=v; else delete S.l7D.o[k]; S.l7D.o.l7Mode="custom"; return l7SettingsDraw() } });
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-l7set],[data-l7hide],[data-l7fx],[data-l7fr],[data-l7mode],[data-l7x]"); if(!b||!S.l7D) return; const D=S.l7D, o=D.o, d=b.dataset;
 if(d.l7set){ o[d.l7set]=d.v; o.l7Mode="custom"; return l7SettingsDraw() }
 if(d.l7hide){ o.l7Hide={...(o.l7Hide||{})}; if(o.l7Hide[d.l7hide]) delete o.l7Hide[d.l7hide]; else o.l7Hide[d.l7hide]=1; o.l7Mode="custom"; return l7SettingsDraw() }
 if(d.l7fx){ o.l7Fx=d.l7fx; return l7SettingsDraw() }
 if(d.l7fr){ o.l7Frame=d.l7fr; return l7SettingsDraw() }
 if(d.l7mode){ Object.assign(o,l7ModeVals(d.l7mode),{l7Mode:d.l7mode}); return l7SettingsDraw() }
 if(d.l7x==="shuffle"&&D.v) return D.v.l7TestShuffle(); if(d.l7x==="support"&&D.v) return D.v.l7TestSupport();
 if(d.l7x==="bg"){ const pv=document.querySelector("[data-l7spv]"); if(pv){ const k=["checker","game","cam"], i=(k.indexOf(pv.dataset.bg||"checker")+1)%3; pv.dataset.bg=k[i] } return }
 if(d.l7x==="save"){ const w=rkW(D.src), x=l7Norm(o); for(const k of L7_KEYS) if(x[k]!==undefined) w[k]=x[k]; else delete w[k]; w.rkD=D.d; w.rkSrc=D.src; if(!kitReal(w)) return; rkUrlRefresh(D.src); document.querySelector(".afs-m")&&document.querySelector(".afs-m").remove(); rkRemount(D.src); return toast("✓ حُفظ التخصيص — الرابط نفسه ما تغيّر") } });
document.addEventListener("input",e=>{ const t=e.target; if(!S.l7D||!t.dataset) return; const o=S.l7D.o;
 if(t.dataset.l7rng){ o[t.dataset.l7rng]=+t.value; o.l7Mode="custom"; const b=t.nextElementSibling; if(b) b.textContent=t.value; clearTimeout(S.l7T); S.l7T=setTimeout(l7SettingsPv,180) }
 if(t.dataset.l7col){ o[t.dataset.l7col]=t.value; clearTimeout(S.l7T); S.l7T=setTimeout(l7SettingsPv,180) } });
document.addEventListener("change",e=>{ const t=e.target; if(S.l7D&&t.matches&&t.matches("[data-l7font]")){ S.l7D.o.l7Font=t.value; l7SettingsPv() } });
