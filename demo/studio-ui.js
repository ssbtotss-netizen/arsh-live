/* ====== تطوير الاستوديو: شريط اتصال TikTok العلوي + صفحة «التراكبات» ====== */
/* كل تراكب = عنصر kit في مشهد مستقل «التراكبات» برابط OBS خاص به. التجربة (12 ثانية) بيانات وهمية للعرض فقط — لا تُحفظ في القوائم */
const KIT_FONTS=[["","الافتراضي"],["Alexandria","Alexandria"],["Changa","Changa"],["Readex Pro","Readex Pro"],["IBM Plex Sans Arabic","IBM Plex"],["Amiri","Amiri (أميري)"]];
const KIT_ORDER=["wow","follow","like","join","share","gift","sub","jar","fcount","ticker","hearts","fireworks","brb","neon"];
const KIT_DEMO_USERS=[["نورة",0],["فهد",1],["سارة",2],["عبدالله",3],["ريم",4],["خالد",5]];
function kitDemoUser(i){ const [n]=KIT_DEMO_USERS[i%KIT_DEMO_USERS.length]; return {id:"demo_"+i,name:n,avatar:avatar(n)} }

/* ---------- شريط الاتصال العلوي ---------- */
function ttBar(){ const st=TK?TK.state:"stopped", busy=tkBusy(), on=st==="connected";
 return `<div class="ttbar"><span class="tt-dot tt-${st}"></span><b class="tt-st">${!wsReady?"وضع التجربة":st==="connected"?"متصل":st==="connecting"?"جاري الاتصال…":st==="waiting"?"بانتظار إعادة المحاولة":st==="failed"?"تعذر الاتصال":"غير متصل"}</b>
 <span class="tt-at">@</span><input class="inp tt-in" data-set="tiktok" value="${esc(S.settings.tiktok||"")}" placeholder="اسم الحساب في TikTok" ${busy?"disabled":""}>
 ${on||busy?`<button class="btn sm v15-stop" data-tiktok-stop>${on?"🔴 فصل الاتصال":"إلغاء"}</button>`:`<button class="btn sm pri v15-go" data-tiktok>🟢 اتصال</button>`}<button class="btn sm" data-v15reset title="تجديد العدادات بدون فصل الاتصال">🔄<span class="v15-lbl"> تجديد العدادات</span></button><button class="btn sm" data-v15cfg title="إعدادات الاتصال وسجل التجديد">⚙️<span class="v15-lbl"> إعدادات الاتصال</span></button></div>` }
function ttMount(){ const pg=document.getElementById("pg"); if(!pg) return; let b=pg.querySelector(":scope > [data-ttbar]"); if(!b){ b=document.createElement("div"); b.setAttribute("data-ttbar",""); pg.prepend(b) } b.innerHTML=ttBar() }
function ttRefresh(){ const b=document.querySelector("[data-ttbar]"); if(b&&!b.contains(document.activeElement)) b.innerHTML=ttBar() }

/* ---------- مشهد التراكبات ---------- */
/* المشهد والعناصر تُنشأ فعلياً (وتُحفظ) فقط عند أول «حفظ/نسخ/تعديل» — المعاينة تستخدم نسخة مؤقتة لا تُحفظ */
function kitFull(){ const sub=typeof CFG!=="undefined"&&CFG&&CFG.profile&&CFG.profile.sub; return !sub||sub.full!==false }
function kitLayReal(){ return S.layouts.find(x=>x.kit||x.id===S.settings.kitLay) }
function kitLay(){ const r=kitLayReal(); if(r){ r.kit=true; if(S.settings.kitLay!==r.id){ S.settings.kitLay=r.id; save() } return r } return S.kitVL||(S.kitVL={id:"l_"+uid(),name:"🎛️ التراكبات (روابط منفصلة)",canvas:(L()&&L().canvas)||"1080p",widgets:[],kit:true,virtual:true}) }
/** تحويل العنصر المؤقت إلى عنصر محفوظ برابط فعلي */
function kitReal(w){ let l=kitLayReal(); if(!l){ if(!kitFull()){ toast("التراكبات المنفصلة تحتاج اشتراكاً فعّالاً أو فترة التجربة"); return false } l=kitLay(); delete l.virtual; S.layouts.push(l); S.settings.kitLay=l.id; S.kitVL=null } if(!l.widgets.includes(w)){ if(!kitFull()&&l.widgets.length>=12){ toast("وصلت حد العناصر في باقتك"); return false } l.widgets.push(w) } save(); kitPush(l); return true }
function kitW(kind){ const l=kitLay(); let w=l.widgets.find(x=>kind==="fcount"?x.type==="fcount":x.type==="kit"&&x.kind===kind); S.kitV=S.kitV||{};
 if(!w) w=S.kitV[kind]||(S.kitV[kind]=Object.assign(kind==="fcount"?newWidget("fcount",{x:.3,y:.4,w:.4,h:.2,name:"إجمالي المتابعين"}):newWidget("kit",{kind,...kitDefaults(kind),x:0,y:0,w:1,h:1,name:KIT_KINDS[kind].label}),{visible:true})); return w }
function kitIsReal(w){ const l=kitLayReal(); return !!l&&l.widgets.includes(w) }
function kitURL(w){ return kitIsReal(w)?overlayURL(kitLay(),w.id):"" }
function kitPush(l){ l=l||kitLayReal(); if(!l) return; const m={...l,socials:S.socials,donCfg:S.donCfg,bots:S.bots}; if(bus) bus.postMessage({t:"layout",layout:m}); if(wsReady) ws.send(JSON.stringify({t:"layout",room:S.settings.room,layout:m})) }
function kitLabel(k){ return k==="fcount"?"إجمالي المتابعين":KIT_KINDS[k].label }
function kitIcon(k){ return k==="fcount"?"👥":KIT_KINDS[k].icon }
function kitShapes(k,w){ if(k==="fcount") return FC_DESIGNS.slice(0,60).map(d=>[d.id,d.n+". "+d.name]); if(KIT_KINDS[k].alert) return KIT_ALERT_SHAPES; if(k==="jar") return KIT_JARS; if(k==="hearts") return [["right","يمين الشاشة"],["left","يسار الشاشة"],["center","الوسط"]]; return null }
function kitShapeKey(k){ return k==="fcount"?"design":KIT_KINDS[k].alert?"shape":k==="jar"?"jar":k==="hearts"?"hSide":"" }

function kitHTML(){ const l=kitLay();
 return head("🎛️ التراكبات","تحكم كامل بتنبيهات اللايك والمتابعة والهدايا وآخر دخول والشريط الإخباري وشاشة الانتظار. اختر الشكل واللون، جرّبهم بـ ▶، واضغط «حفظ» عشان يتغيّرون في البث. كل تراكب له رابط مستقل لـ OBS / TikTok LIVE Studio.")+
 `<div class="kit-grid">${KIT_ORDER.map(k=>{ const w=kitW(k), sh=kitShapes(k,w), sk=kitShapeKey(k); return `<div class="kit-card ${k==="jar"?"wide":""}" data-kitcard="${k}">
  <div class="kit-hd"><span class="kit-ic">${kitIcon(k)}</span><b>${esc(kitLabel(k))}</b>${["jar","ticker","hearts","fireworks","brb","neon","sub"].includes(k)?'<span class="tag" style="background:#15803d">جديد</span>':""}</div>
  <div class="kit-pv" data-kitpv="${k}"></div>
  <div class="kit-ft">
   <button class="btn sm" data-kitx="cfg" data-k="${k}" title="الإعدادات">⚙️</button>
   <button class="btn sm pri" data-kitx="save" data-k="${k}">💾 حفظ</button>
   ${sh?`<select class="inp kit-sel" data-kitshape="${k}" title="اختر شكل">${sh.map(([v,n])=>`<option value="${v}" ${String(w[sk]||(KIT_DEFAULTS[k]||{})[sk]||"")===v?"selected":""}>${esc(n)}</option>`).join("")}</select>`:""}
   <button class="btn sm" data-kitx="demo" data-k="${k}" title="تجربة 12 ثانية ببيانات وهمية">▶</button>
   <input class="inp kit-url" readonly value="${esc(kitURL(w))}" placeholder="اضغط «حفظ» أو «نسخ» لإنشاء الرابط" data-kiturl="${k}">
   <button class="btn sm" data-kitx="copy" data-k="${k}">نسخ</button>
   ${k==="jar"?`<button class="btn sm danger" data-kitx="reset" data-k="${k}">↺ تصفير</button>`:""}
  </div></div>` }).join("")}</div>
  <p class="mut small" style="margin-top:10px">ℹ️ التجربة ▶ تعرض بيانات وهمية لمدة 12 ثانية في المعاينة وفي رابط OBS نفسه، ولا تُضاف لأي قائمة ترتيب أو إحصائية أو للجرة. التنبيهات الحقيقية تشتغل تلقائياً بعد «اتصال» بالأعلى.</p>` }

/* ====== Automatic Design Preview Generator (V10): نظام مركزي لكل مكتبات التصاميم ======
   • كل بطاقة تُرسم بمحرك التصميم نفسه وبيانات تجريبية (لا صور ثابتة مشتركة).
   • تحميل كسول قبل الظهور، وتبقى المعاينة مرسومة (متوقفة) بعد الخروج من الشاشة بدل أن تصير فارغة.
   • تتحرك عند تمرير الماوس/اللمس فقط في المكتبات، وتتوقف خارج الشاشة. حد أقصى للمعاينات المحمّلة (LRU).
   • ملاءمة الحجم تلقائياً مع ResizeObserver (سبب البطاقات الفارغة: تركيب المعاينة والبطاقة بعرض 0).
   • تحقق من الرسم، وحالة خطأ واضحة مع زر إعادة المحاولة بدلاً من بطاقة فارغة. */
const DPV={max:96,seq:0,io:new Map()};
function dpvFit(host,stg,W,H){ const fit=()=>{ const cw=host.clientWidth, ch=host.clientHeight||H*(cw/W); if(!cw) return false; const s=Math.min(cw/W,ch/H); stg.style.transform=`scale(${s})`; stg.style.left=Math.max(0,(cw-W*s)/2)+"px"; stg.style.top=Math.max(0,(ch-H*s)/2)+"px"; return true };
 fit(); if(typeof ResizeObserver!=="undefined"){ if(host.__ro) host.__ro.disconnect(); host.__ro=new ResizeObserver(()=>fit()); host.__ro.observe(host) } return fit }
function dpvHasContent(h){ const v=h.__v; if(!v||!v.el||!v.el.isConnected) return false; if(v.el.style.display==="none") return true; const r=v.el.getBoundingClientRect(); return r.width>0&&r.height>0 }
function dpvSkeleton(h,txt){ if(h.querySelector(":scope>.dpv-sk")) return; h.insertAdjacentHTML("beforeend",`<i class="dpv-sk"><b></b><span>${txt||"جارٍ تجهيز المعاينة…"}</span></i>`) }
function dpvError(h,key){ h.classList.add("dpv-err"); h.innerHTML=`<div class="dpv-e">⚠️ تعذّر عرض المعاينة<button class="btn xs" data-dpvretry="${key}">↻ إعادة المحاولة</button></div>` }
/** يراقب مجموعة بطاقات: sel = محدِّد البطاقات، mount(h) يرسم، unmount(h) يزيل. hover=true: الحركة عند التمرير فقط */
function dpvObserve(key,sel,mount,unmount,opt){ opt=opt||{}; const old=DPV.io.get(key); if(old) old.io.disconnect();
 const E={key,sel,mount,unmount,hover:!!opt.hover,lru:[]}; DPV.io.set(key,E);
 E.show=h=>{ h.__dpvSeen=++DPV.seq; if(!h.__v){ h.classList.remove("dpv-err"); try{ mount(h) }catch(err){ console.warn("[preview]",key,err); return dpvError(h,key) }
   if(!h.__v) return dpvError(h,key); E.lru.push(h); h.__dpvBorn=Date.now(); if(E.hover){ h.classList.remove("dpv-still"); setTimeout(()=>{ if(!h.__dpvHot) h.classList.add("dpv-still") },1400) } setTimeout(()=>{ if(h.__v&&!dpvHasContent(h)){ try{ unmount(h) }catch(_){} dpvError(h,key) } },1500);
   // حد أقصى للمعاينات المحمّلة: نزيل الأقدم غير الظاهر ونترك مكانه هيكلاً يُرسم عند العودة
   while(E.lru.length>DPV.max){ const o=E.lru.find(x=>!x.__dpvIn); if(!o) break; E.lru.splice(E.lru.indexOf(o),1); try{ unmount(o) }catch(_){} dpvSkeleton(o) } }
  if(Date.now()-(h.__dpvBorn||0)>1400) h.classList.toggle("dpv-still",E.hover&&!h.__dpvHot) };
 E.io=new IntersectionObserver(es=>es.forEach(e=>{ const h=e.target; h.__dpvIn=e.isIntersecting; if(e.isIntersecting) E.show(h); else h.classList.add("dpv-still") }),{rootMargin:"500px 0px"});
 document.querySelectorAll(sel).forEach(h=>{ h.classList.add("dpv"); if(E.hover) h.classList.add("dpv-still"); if(!h.__v) dpvSkeleton(h); E.io.observe(h) });
 // احتياط: لو ما اشتغل المراقب (نافذة مخفية/متصفح قديم) نرسم أول البطاقات مباشرة
 setTimeout(()=>{ [...document.querySelectorAll(sel)].filter(h=>!h.__v&&!h.classList.contains("dpv-err")).slice(0,8).forEach(h=>{ const r=h.getBoundingClientRect(); if(r.width&&r.top<innerHeight+500) E.show(h) }) },900);
 return E }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-dpvretry]"); if(!b) return; e.stopPropagation(); const E=DPV.io.get(b.dataset.dpvretry), h=b.closest(".dpv"); if(!E||!h) return; h.innerHTML=""; h.__v=null; dpvSkeleton(h); E.show(h) },true);
document.addEventListener("mouseover",e=>{ const h=e.target.closest&&e.target.closest(".dpv"); if(h&&!h.__dpvHot){ h.__dpvHot=1; h.classList.remove("dpv-still","r6-paused") } });
document.addEventListener("mouseout",e=>{ const h=e.target.closest&&e.target.closest(".dpv"); if(!h||h.contains(e.relatedTarget)) return; h.__dpvHot=0; const E=[...DPV.io.values()].find(x=>h.matches(x.sel)); if(E&&E.hover&&!h.__dpvTouch) h.classList.add("dpv-still") });
document.addEventListener("touchstart",e=>{ const h=e.target.closest&&e.target.closest(".dpv"); if(!h) return; h.__dpvTouch=!h.__dpvTouch; h.__dpvHot=h.__dpvTouch?1:0; h.classList.toggle("dpv-still",!h.__dpvTouch) },{passive:true});

let kitIO=null;
function kitMount(){ dpvObserve("kit","[data-kitpv]",kitMountPv,kitUnmountPv) }
function kitMountPv(host){ if(host.__v) return host.__v; const k=host.dataset.kitpv, w=kitW(k), W=k==="jar"?640:960, H=k==="jar"?480:k==="brb"?540:420;
 const stg=document.createElement("div"); stg.className="stage"; stg.style.cssText=`background:none;width:${W}px;height:${H}px;transform-origin:0 0;position:absolute;left:0;top:0`; host.innerHTML=""; host.appendChild(stg);
 dpvFit(host,stg,W,H);
 const pw=k==="fcount"?{...w,x:.15,y:.3,w:.7,h:.4}:{...w,x:0,y:0,w:1,h:1};
 const v=new View(pw,{w:W,h:H},{data:SRC,mute:true,kitPreview:true}); stg.appendChild(v.el); v.refresh(SRC(),true); host.__v=v; liveViews.add(v);
 // التنبيهات والمؤثرات اللحظية تبقى فارغة بين الأحداث — نكرر عرضها التجريبي ما دامت البطاقة ظاهرة حتى لا تبدو البطاقة فارغة
 const evk=(KIT_KINDS[k]&&KIT_KINDS[k].alert)||k==="fireworks"||k==="hearts"; if(evk){ let n=0; setTimeout(()=>kitDemoOne(v,k,n++),300); v.__dpvLoop=setInterval(()=>{ if(!host.isConnected){ clearInterval(v.__dpvLoop); return } if(host.__dpvIn!==false&&(v.el.innerHTML.length<80||!host.classList.contains("dpv-still"))&&v.el.innerHTML.length<80) kitDemoOne(v,k,n++) },600) } return v }
function kitUnmountPv(host){ if(host.__ro){ host.__ro.disconnect(); host.__ro=null } const v=host.__v; if(!v) return; clearInterval(v.__dpvLoop); liveViews.delete(v); if(v.l7c){ try{ v.l7c.destroy() }catch(_){} } v.el.remove(); host.__v=null; host.innerHTML="" }
function kitRemount(k){ const h=document.querySelector(`[data-kitpv="${k}"]`); if(!h) return; kitUnmountPv(h); kitMountPv(h) }
/** حدث تجربة: نوعه حسب التراكب */
function kitDemoEv(k,i){ if(k==="wow") return {type:"wowdemo",kind:["top","gift","don","likes","dong"][i%5],name:kitDemoUser(i).name,avatar:kitDemoUser(i).avatar,test:true}; const u=kitDemoUser(i), G=[["Rose",1,5655],["Galaxy",1000,0],["Heart Me",1,0],["Finger Heart",5,0],["Lion",29999,0]][i%5];
 const t=k==="like"||k==="hearts"?"like":k==="join"?"join":k==="share"?"share":k==="sub"?"subscribe":k==="follow"||k==="fcount"?"follow":"gift";
 return {type:t,user:u,count:t==="like"?[15,40,120,300][i%4]:t==="gift"?[1,5,10,3][i%4]:1,value:t==="gift"?G[1]*([1,5,10,3][i%4]):0,gift:t==="gift"?G[0]:"",test:true} }
function kitDemoOne(v,k,i){ if(!v||!v.kit) return; const ev=kitDemoEv(k,i); if(k==="fireworks"){ ev.value=99999 } v.kitPush(ev,true) }
function kitDemo(k){ const w=kitW(k), h=document.querySelector(`[data-kitpv="${k}"]`), v=h&&(h.__v||kitMountPv(h)); const n=k==="hearts"?24:k==="jar"?8:KIT_KINDS[k]&&KIT_KINDS[k].alert?3:k==="fireworks"?4:2, gap=Math.floor(12000/n);
 for(let i=0;i<n;i++) setTimeout(()=>{ const ev=kitDemoEv(k,i); if(k==="fireworks") ev.value=99999; if(k==="fcount"){ if(v&&v.faPush) return; return } if(k!=="brb"&&k!=="neon") send({t:"kitdemo",wid:w.id,ev}) /* يصل للمعاينة ولرابط OBS معاً */ },i*gap);
 if(k==="brb"||k==="neon") toast("هذا التراكب ثابت — المعاينة تعرضه كما يظهر في البث"); else toast("▶ تجربة 12 ثانية — بيانات وهمية لا تُحفظ") }

/* ---------- الإعدادات ---------- */
function kitCfgHTML(k,w){ const o={...(KIT_DEFAULTS[k]||{}),...w}, f=(n,lbl,inp)=>`<div class="kit-f"><label>${lbl}</label>${inp}</div>`;
 const col=(n,lbl,def)=>f(n,lbl,`<div class="row" style="gap:6px;flex-wrap:nowrap"><input type="color" data-kf="${n}" value="${esc(o[n]||def)}">${n==="nameColor"||n==="rope"?`<button class="btn xs" data-kitreset="${n}">↺ ${n==="rope"?"الأصلي":"تلقائي"}</button>`:""}</div>`);
 const num=(n,lbl,min,max,step,hint)=>f(n,lbl,`<div class="row" style="gap:6px;flex-wrap:nowrap"><input class="inp" type="number" min="${min}" max="${max}" step="${step||1}" data-kf="${n}" value="${esc(o[n]??"")}" style="width:90px">${hint?`<span class="mut small">${hint}</span>`:""}</div>`);
 const rng=(n,lbl,min,max,step,fm)=>f(n,lbl,`<div class="row" style="gap:8px;flex-wrap:nowrap"><input type="range" min="${min}" max="${max}" step="${step}" data-kf="${n}" value="${esc(o[n]??min)}"><b data-kfv="${n}">${fm?fm(o[n]??min):o[n]}</b></div>`);
 const tog=(n,lbl,def=true)=>`<label class="kit-ck"><input type="checkbox" data-kf="${n}" ${(o[n]??def)!==false?"checked":""}> ${lbl}</label>`;
 const seg=(n,lbl,opts)=>f(n,lbl,`<div class="seg">${opts.map(([v,t])=>`<button class="btn xs ${String(o[n]??opts[0][0])===v?"on":""}" data-kseg="${n}" data-v="${v}">${t}</button>`).join("")}</div>`);
 const sel=(n,lbl,opts)=>f(n,lbl,`<select class="inp" data-kf="${n}">${opts.map(([v,t])=>`<option value="${esc(v)}" ${String(o[n]??"")===v?"selected":""}>${esc(t)}</option>`).join("")}</select>`);
 const txt=(n,lbl,ph)=>f(n,lbl,`<input class="inp" data-kf="${n}" value="${esc(o[n]??"")}" placeholder="${esc(ph||"")}" maxlength="200">`);
 if(KIT_KINDS[k]&&KIT_KINDS[k].alert) return `<div class="kit-cfg2">${col("color","اللون","#f6b000")}${seg("dir","الاتجاه",[["rtl","يمين"],["ltr","يسار"]])}${sel("font","نوع الخط",KIT_FONTS)}${col("nameColor","لون الخط","#ffffff")}${rng("nameScale","حجم اسم المستخدم",.4,1.4,.05,v=>Math.round(v*100)+"%")}${rng("dur","مدة الظهور",1.5,15,.5,v=>v+" ث")}${sel("frame","إطار الصورة المتحرك",KIT_FRAMES)}${sel("enter","حركة الدخول",KIT_ENTER)}${txt("badge","نص الشارة",KIT_KINDS[k].badge)}${k==="like"?num("likeMin","أقل عدد إعجابات للتنبيه",1,100000,1,"لكل مشاهد — مرة كل 15 ث"):""}${k==="gift"?num("giftMin","أقل قيمة (كوينز)",0,1000000,1):""}</div>`;
 if(k==="jar") return `<div class="kit-jarcfg"><div><h4>شكل الجرة</h4><div class="kit-opts">${KIT_JARS.map(([v,t])=>`<button class="kit-opt ${(o.jar||"heart")===v?"on":""}" data-kseg="jar" data-v="${v}"><span class="kit-jmini kt-jm-${v}"></span>${t}</button>`).join("")}</div>
   <h4>شكل البطاقة</h4><div class="kit-opts">${KIT_TAGS.map(([v,t])=>`<button class="kit-opt ${(o.tag||"kraft")===v?"on":""}" data-kseg="tag" data-v="${v}"><span class="kit-tmini kt-tag kt-tg-${v}"></span>${t}</button>`).join("")}</div>
   <div class="kit-cfg2">${col("rope","لون الحبل","#c69a5d")}${num("jarSize","حجم الجرة",40,140,5,"٪ (40 إلى 140)")}${num("giftSize","حجم الهدايا",50,200,5,"٪ (50 إلى 200)")}${num("sway","تمايل البطاقة",0,200,5,"٪ (0 = بدون)")}</div>
   <div class="row" style="gap:14px;margin-top:8px">${tog("bubbles","فقاعات الهدايا")}${tog("top","أكبر داعم")}${tog("total","المجموع")}</div></div>
   <div class="kit-tagpv"><div class="kt-tag kt-tg-${o.tag||"kraft"}" style="position:relative;width:150px;animation:none"><i class="kt-hole"></i><img class="kt-tav" src="${avatar("أكبر داعم")}" alt=""><b class="kt-tnm" style="font-size:14px">اسم المستخدم</b><span class="kt-tv" style="font-size:12px">🪙 500</span></div><span class="mut small">معاينة البطاقة</span></div></div>`;
 if(k==="ticker") return `<div class="kit-cfg2">${f("nwText","الرسائل (افصل بينها بـ |)",`<textarea class="inp" rows="3" data-kf="nwText" maxlength="600">${esc(o.nwText||"")}</textarea>`)}${txt("nwLabel","العنوان الجانبي","عاجل")}${col("color","اللون","#4d8dff")}${rng("nwSpeed","السرعة",20,160,5,v=>v+" px/ث")}</div>${tog("nwLive","إضافة آخر داعم وآخر متابع تلقائياً")}`;
 if(k==="hearts") return `<div class="kit-cfg2">${col("color","لون القلوب","#ff3d71")}${seg("hSide","المكان",[["right","يمين"],["center","وسط"],["left","يسار"]])}${num("hMax","أقصى عدد قلوب في نفس الوقت",5,80,1)}</div>`;
 if(k==="fireworks") return `<div class="kit-cfg2">${num("fwMin","تنطلق عند هدية قيمتها ≥",1,1000000,1,"كوينز")}${col("color","لون ثابت (اختياري)","#ffd166")}</div><div class="row" style="gap:14px">${tog("fwFollow","مع كل متابعة",false)}${tog("fwSub","مع كل اشتراك")}</div><button class="btn xs" data-kitreset="color" style="margin-top:6px">↺ ألوان عشوائية</button>`;
 if(k==="brb") return `<div class="kit-cfg2">${txt("brbText","العنوان","سأعود قريبًا")}${txt("brbSub","النص الفرعي","")}${col("color","اللون","#4d8dff")}${num("brbMin","عدّاد تنازلي (دقائق، 0 = بدون)",0,240,1)}</div><button class="btn sm" data-kitbrb="start">⏱️ ابدأ العدّاد الآن</button>`;
 if(k==="wow"){ const fxs=Object.entries(WOW_FX); const row=(key,ev,extra)=>`<div class="wow-row">${tog("wow"+key,WOW_EVENTS[ev].icon+" "+WOW_EVENTS[ev].label,WOW_DEFAULTS["wow"+key])}${extra||""}${sel("wow"+key+"Fx","المؤثر",fxs)}<button class="btn xs" data-kitwow="${ev}">▶ جرّب</button></div>`;
  return `<p class="mut small" style="margin:0 0 8px">مؤثر سينمائي قصير عند الأحداث المميزة فقط، ثم يرجع البث لوضعه. ما يغيّر أي بيانات.</p>
   ${row("Top","top")}${row("Gift","gift",num("wowGiftMin","أقل قيمة (كوينز)",1,10000000,1))}${row("Don","don",num("wowDonMin","أقل مبلغ",1,1000000,1))}${row("Likes","likes",num("wowLikesStep","كل كم تكبيس",100,100000000,100))}${row("Dong","dong",num("wowDongTarget","هدف مجموع الجلسة",1,10000000,1))}
   <div class="kit-cfg2">${col("color","لون المؤثر","#f2c443")}${rng("wowDur","مدة المؤثر",2,12,.5,v=>v+" ث")}${sel("wowSnd","الصوت",Object.entries(WOW_SOUNDS))}${rng("wowVol","مستوى الصوت",0,1,.05,v=>Math.round(v*100)+"%")}</div>
   <div class="row" style="gap:14px">${tog("wowFull","يغطي الشاشة كاملة (معتّم خفيف)",false)}</div><p class="mut small">بدون «يغطي الشاشة» يظهر المؤثر داخل مكان العنصر فقط ولا يحجب اللعبة أو وجهك.</p>` }
 if(k==="neon") return `<div class="kit-cfg2">${txt("neonText","النص","رابط الدعم في البايو")}${col("color","لون النيون (يشمل الأبيض)","#ffffff")}${rng("scale","الحجم",.4,2,.05,v=>Math.round(v*100)+"%")}</div><div class="row" style="gap:14px">${tog("neonHand","أيقونة الإصبع")}${tog("neonFlicker","وميض نيون خفيف")}</div><div class="row" style="gap:6px;margin-top:6px">${["#ffffff","#ff2d95","#22e1ff","#a855f7","#22c55e","#f6c94a","#ef4444"].map(c=>`<button class="kit-sw" data-kswatch="${c}" style="background:${c}"></button>`).join("")}</div>`;
 return "" }
function kitCfgOpen(k){ if(k==="fcount"){ const w=kitW(k); if(!kitReal(w)) return; S.sel=w.id; return go("followers") }
 const w=kitW(k); S.kitDraft={k,o:JSON.parse(JSON.stringify(w))};
 const m=modal(`<div class="kit-modal" data-kitmodal="${k}"><div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">⚙️ الإعدادات · ${esc(kitLabel(k))}</h3><button class="btn sm" data-close>✕</button></div><div data-kitcfg>${kitCfgHTML(k,S.kitDraft.o)}</div><div class="kit-mpv" data-kitmpv></div><div class="row" style="gap:8px;margin-top:12px"><button class="btn pri" data-kitx="cfgsave" data-k="${k}">💾 حفظ</button><button class="btn" data-close>إغلاق</button></div></div>`); m.classList.add("kit-m"); kitDraftPv() }
function kitDraftPv(){ const D=S.kitDraft, h=document.querySelector("[data-kitmpv]"); if(!D||!h) return; if(h.__v){ h.__v.el.remove(); liveViews.delete(h.__v) } const k=D.k; if(k==="jar") return h.style.display="none";
 const W=960,H=k==="ticker"?300:k==="brb"?540:360, stg=document.createElement("div"); stg.style.cssText=`position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0`; h.style.position="relative"; h.innerHTML=""; h.appendChild(stg); const s=Math.min(1,h.clientWidth/W); stg.style.transform=`scale(${s})`; h.style.height=H*s+"px";
 const v=new View({...D.o,x:0,y:0,w:1,h:1,visible:true},{w:W,h:H},{data:SRC,mute:true}); stg.appendChild(v.el); v.refresh(SRC(),true); h.__v=v; liveViews.add(v); if(KIT_KINDS[k].alert||k==="hearts") kitDemoOne(v,k,1) }
function kitDraftSet(n,v){ const D=S.kitDraft; if(!D) return; if(v===undefined) delete D.o[n]; else D.o[n]=v; const box=document.querySelector("[data-kitcfg]"); if(box&&["jar","tag","dir","hSide"].includes(n)){ box.innerHTML=kitCfgHTML(D.k,D.o) } const b=document.querySelector(`[data-kfv="${n}"]`); if(b) b.textContent=n==="nameScale"||n==="scale"?Math.round(v*100)+"%":n==="dur"?v+" ث":n==="nwSpeed"?v+" px/ث":v; clearTimeout(S.kitPvT); S.kitPvT=setTimeout(kitDraftPv,250) }
function kitUrlRefresh(k){ const i=document.querySelector(`[data-kiturl="${k}"]`); if(i) i.value=kitURL(kitW(k)) }
function kitApply(k,o){ const l=kitLay(), w=kitW(k), keep={id:w.id,type:w.type,kind:w.kind,x:w.x,y:w.y,w:w.w,h:w.h,z:w.z,visible:true}; for(const key of Object.keys(w)) delete w[key]; Object.assign(w,o,keep); save(); kitPush(l); kitRemount(k) }

document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-kitx],[data-kseg],[data-kitreset],[data-kswatch],[data-kitbrb]"); if(!b) return; const d=b.dataset;
 if(d.kseg){ const v=d.v; kitDraftSet(d.kseg,v); b.parentElement.querySelectorAll("[data-kseg]").forEach(x=>x.classList.toggle("on",x===b)); if(d.kseg==="tag"){ const p=document.querySelector(".kit-tagpv .kt-tag"); if(p) p.className=`kt-tag kt-tg-${v}` } return }
 if(d.kitreset){ kitDraftSet(d.kitreset,undefined); const box=document.querySelector("[data-kitcfg]"); if(box) box.innerHTML=kitCfgHTML(S.kitDraft.k,S.kitDraft.o); return }
 if(d.kswatch){ kitDraftSet("color",d.kswatch); const c=document.querySelector('[data-kitcfg] input[data-kf="color"]'); if(c) c.value=d.kswatch; return }
 if(d.kitbrb){ kitDraftSet("brbAt",Date.now()+skew); return toast("⏱️ بدأ العدّاد — اضغط «حفظ» ليظهر في البث") }
 const k=d.k, a=d.kitx;
 if(a==="cfg") return kitCfgOpen(k);
 if(a==="cfgsave"){ if(!kitReal(kitW(k))) return; kitApply(k,S.kitDraft.o); document.querySelector(".kit-m")&&document.querySelector(".kit-m").remove(); return toast("✓ حُفظ «"+kitLabel(k)+"» — تحدّث في البث") }
 if(a==="save"){ if(!kitReal(kitW(k))) return; kitUrlRefresh(k); return toast("✓ حُفظ — "+kitLabel(k)) }
 if(a==="demo") return kitDemo(k);
 if(a==="copy"){ const w=kitW(k); if(!kitIsReal(w)&&!kitReal(w)) return; kitUrlRefresh(k); return copy(overlayURL(kitLay(),w.id)) }
 if(a==="reset"){ if(!kitIsReal(kitW(k))) return toast("الجرة فاضية — ما فيه شي يتصفّر"); if(!confirm("تصفير الجرة؟ تبدأ فاضية من الحين (سجل الهدايا وقوائم الترتيب ما تتأثر).")) return; const w=kitW(k); w.jarAt=Date.now()+skew; save(); kitPush(); kitRemount(k); return toast("↺ صُفّرت الجرة") }
});
document.addEventListener("change",e=>{ const t=e.target;
 if(t.dataset&&t.dataset.kitshape){ const k=t.dataset.kitshape, w=kitW(k); w[kitShapeKey(k)]=t.value; if(!kitReal(w)) return; kitUrlRefresh(k); kitRemount(k); return toast("✓ تغيّر الشكل — "+kitLabel(k)) }
 if(t.dataset&&t.dataset.kf&&t.closest("[data-kitmodal]")){ const n=t.dataset.kf; let v=t.type==="checkbox"?t.checked:t.type==="number"||t.type==="range"?+t.value:t.value; if(t.type==="number"){ const mn=+t.min, mx=+t.max; if(!isNaN(mn)&&v<mn) v=mn; if(!isNaN(mx)&&v>mx) v=mx; t.value=v } kitDraftSet(n,v) } });
document.addEventListener("input",e=>{ const t=e.target; if(t.dataset&&t.dataset.kf&&t.type==="range"&&t.closest("[data-kitmodal]")) kitDraftSet(t.dataset.kf,+t.value) });

/* زر «جرّب» لكل حدث في إعدادات WOW */
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-kitwow]"); if(!b) return; const D=S.kitDraft; const pv=document.querySelector('[data-kitpv="wow"]'); const v=pv&&pv.__v; const ev={type:"wowdemo",kind:b.dataset.kitwow,name:"نورة",test:true};
 if(v&&v.kit){ if(D) Object.assign(v.kit.o,D.o); v.kitPush(ev,true) } try{ send({t:"kitdemo",wid:kitW("wow").id,ev}) }catch(_){} });
