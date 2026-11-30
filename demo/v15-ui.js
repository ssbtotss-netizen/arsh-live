/* ====== V15 — Smart Connection & Reset System ======
   أزرار الاتصال: 🟢 اتصال · 🔴 فصل الاتصال · 🔄 تجديد العدادات · ⚙️ إعدادات الاتصال.
   كل التجديد يتم على الخادم (roomCounterReset) — الواجهة ترسل الاختيار فقط، والأرقام الجديدة تصل للوحة ولكل الروابط من الخادم. */
const V15_WHY={manual:"زر تجديد العدادات",reconnect:"إعادة اتصال يدوي مع التجديد",reconnect_keep:"إعادة اتصال مع الاستكمال",new_stream:"بدء بث جديد",new:"جلسة جديدة",first:"أول جلسة",auto:"تلقائي"};
const V15_OK="تم تجديد العدادات بنجاح، ويمكنك متابعة البث دون انقطاع";
const v15N=n=>Math.round(+n||0).toLocaleString("en-US");
function v15L(){ return (R.C&&R.C.live)||{} }
function v15Policy(){ return v15L().policy||"ask" }
function v15HasData(){ const D=R.D||{}, t=D.tot||{}; return (t.likes||0)+(t.gifts||0)+(t.giftCount||0)+(t.follows||0)+(t.comments||0)>0||Object.keys(D.likes||{}).length>0||Object.keys(D.gifts||{}).length>0 }
const v15Name=k=>(RESET15_KEYS.find(x=>x[0]===k)||[k,k])[1];
const v15T=t=>t?new Date(t).toLocaleString("ar-SA",{hour:"2-digit",minute:"2-digit",day:"numeric",month:"short"}):"—";
function v15Checks(sel,cls){ const S2=new Set(sel); return `<div class="v15-ks ${cls||""}">${RESET15_KEYS.map(([k,n])=>`<label class="v15-k"><input type="checkbox" value="${k}" ${S2.has(k)?"checked":""}><span>${esc(n)}</span></label>`).join("")}</div>` }
const v15Picked=m=>[...m.querySelectorAll(".v15-ks input:checked")].map(i=>i.value);
const V15_SAFE=`<div class="v15-safe">🛡️ لا يتأثر أبداً: مؤقت السابثون، مدة البث، الدونيشن المالي وسجله، الاشتراكات، التصاميم، قوانين السابثون، ملفات التنبيهات والأصوات، روابط التراكبات، والإحصائيات التاريخية. ولا تُحتسب الهدايا السابقة مرة ثانية.</div>`;

/** «كيف تريد بدء الاتصال؟» — يرجع النية {mode,keys} أو null (اتصال عادي) أو false (إلغاء) */
function v15AskConnect(){ return new Promise(res=>{ const L=v15L(), t=(R.D&&R.D.tot)||{};
 const m=modal(`<div class="v15-m"><h3>كيف تريد بدء الاتصال؟</h3><p class="mut small">عندك عدادات من الاتصال السابق: ❤️ ${v15N(t.likes||0)} تكبيسة · 🎁 ${v15N(t.giftCount||0)} هدية · ➕ ${v15N(t.follows||0)} متابع</p>
  <div class="v15-opts"><button class="v15-o" data-v15o="new"><b>🔄 اتصال جديد وتجديد العدادات</b><span>يبدأ التكبيس والقوائم من الصفر، حتى لو كنت مستمراً في نفس البث.</span></button>
  <button class="v15-o" data-v15o="keep"><b>➡️ اتصال واستكمال العدادات</b><span>يحافظ على التكبيس والعدادات والترتيب السابق بدون فقدان أي بيانات.</span></button>
  <button class="v15-o" data-v15o="custom"><b>🎛️ اتصال بتجديد مخصص</b><span>اختر العدادات اللي تتجدد واللي تبقى.</span></button></div>
  <div class="v15-cust" hidden>${v15Checks(L.ckeys||RESET15_PRESETS.likes)}<button class="btn sm pri" data-v15go>اتصال بالتجديد المختار</button></div>
  <label class="row small" style="gap:6px;margin-top:10px"><input type="checkbox" data-v15rem> تذكر اختياري مستقبلاً</label>${V15_SAFE}
  <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn sm" data-v15x>إلغاء</button></div></div>`);
 m.classList.add("v15-modal"); let done=false; const fin=v=>{ if(done) return; done=true; m.remove(); res(v) };
 const remember=(mode,keys)=>{ if(!m.querySelector("[data-v15rem]").checked) return; send({t:"session-op",op:"config",config:mode==="keep"?{policy:"new_stream"}:{policy:"reconnect",rkeys:mode==="custom"?keys:[]}}) };
 m.addEventListener("click",e=>{ const o=e.target.closest("[data-v15o]"); if(o){ const k=o.dataset.v15o; if(k==="custom"){ m.querySelector(".v15-cust").hidden=false; m.querySelectorAll(".v15-o").forEach(x=>x.classList.toggle("on",x===o)); return } remember(k); return fin({mode:k}) }
  if(e.target.closest("[data-v15go]")){ const keys=v15Picked(m); if(!keys.length) return toast("اختر عداداً واحداً على الأقل"); remember("custom",keys); return fin({mode:"custom",keys}) }
  if(e.target.closest("[data-v15x]")||e.target===m) fin(false) }) }) }
function v15Intent(){ const p=v15Policy(), L=v15L();
 if(p==="reconnect") return Promise.resolve(Array.isArray(L.rkeys)&&L.rkeys.length?{mode:"custom",keys:L.rkeys}:{mode:"new"});
 if(p==="ask"&&v15HasData()) return v15AskConnect();
 return Promise.resolve(null) } // new_stream/keep/manual: الخادم يطبق سياسة البث الجديد، وإعادة الاتصال تستكمل

/** 🔄 تجديد العدادات أثناء البث — بدون فصل */
function v15ResetModal(){ const L=v15L();
 const m=modal(`<div class="v15-m"><h3>🔄 تجديد العدادات</h3><p class="mut small">يتجدد على الخادم مباشرة ويظهر في كل الروابط (OBS وTikTok LIVE Studio والرابط الموحد) بدون فصل الاتصال ولا إيقاف البث.</p>
  <div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0"><button class="btn sm" data-v15p="likes">❤️ تجديد التكبيس فقط</button><button class="btn sm" data-v15p="full">♻️ تجديد عدادات الجلسة بالكامل</button><button class="btn sm on" data-v15p="custom">🎛️ تجديد مخصص</button></div>
  ${v15Checks(L.ckeys&&L.ckeys.length?L.ckeys:RESET15_PRESETS.likes)}${V15_SAFE}
  <div class="row" style="justify-content:flex-end;gap:6px;margin-top:10px"><button class="btn sm" data-close>إلغاء</button><button class="btn sm pri" data-v15do>🔄 تجديد الآن</button></div></div>`);
 m.classList.add("v15-modal");
 m.addEventListener("click",e=>{ const p=e.target.closest("[data-v15p]"); if(p){ m.querySelectorAll("[data-v15p]").forEach(x=>x.classList.toggle("on",x===p)); if(p.dataset.v15p!=="custom"){ const set=new Set(RESET15_PRESETS[p.dataset.v15p]); m.querySelectorAll(".v15-ks input").forEach(i=>i.checked=set.has(i.value)) } return }
  if(e.target.closest("[data-v15do]")){ const keys=v15Picked(m); if(!keys.length) return toast("اختر عداداً واحداً على الأقل"); V15.wait=Date.now(); send({t:"session-op",op:"reset",keys,why:"manual"}); m.remove() } }) }

/** ⚙️ إعدادات الاتصال + سجل عمليات التجديد */
function v15CfgHTML(){ const L=v15L(), pol=v15Policy(), last=(L.resets||[])[0], tk=TK&&TK.state;
 return `<div class="v15-m v15-cfg"><div class="row" style="justify-content:space-between"><h3 style="margin:0">⚙️ إعدادات الاتصال</h3><button class="btn sm" data-close>✕</button></div>
 <h4>متى تريد تجديد العدادات؟</h4><div class="v15-pol">${RESET15_POLICIES.map(([k,n])=>`<label class="v15-k"><input type="radio" name="v15pol" value="${k}" ${pol===k?"checked":""}><span>${esc(n)}${k==="ask"?' <span class="tag">الافتراضي</span>':""}</span></label>`).join("")}</div>
 <p class="mut small">انقطاع الإنترنت أو إعادة الاتصال التلقائية بسبب مشكلة تقنية لا تصفّر العدادات أبداً.</p>
 <h4>العدادات في «التجديد المخصص» عند إعادة الاتصال</h4>${v15Checks(L.ckeys&&L.ckeys.length?L.ckeys:RESET15_PRESETS.likes,"v15-def")}
 <button class="btn sm pri" data-v15save>💾 حفظ الإعدادات</button>
 <h4 style="margin-top:14px">📋 سجل عمليات التجديد</h4>
 <div class="v15-stat"><div><span>حالة الاتصال</span><b>${!wsReady?"وضع التجربة":tk==="connected"?"🟢 متصل":tk==="connecting"?"جاري الاتصال…":tk==="waiting"?"بانتظار إعادة المحاولة":"🔴 غير متصل"}</b></div><div><span>بداية البث</span><b>${v15T(L.streamStart||L.startedAt)}</b></div><div><span>بداية دورة العدادات الحالية</span><b>${v15T(L.cycle?L.cycle.at:(L.startedAt||null))}</b></div><div><span>آخر تجديد</span><b>${last&&last.keys.length?v15T(last.at):"—"}</b></div>${L.tkLikes?`<div><span>إجمالي تيك توك للبث</span><b>${v15N(L.tkLikes)}</b></div><div><span>بداية الدورة (مرجع تيك توك)</span><b>${v15N(L.tkBase||0)}</b></div>`:""}</div>
 ${(L.resets||[]).length?`<table class="v15-log"><tr><th>الوقت</th><th>النوع</th><th>السبب</th><th>العدادات</th><th>قبل التجديد</th></tr>${L.resets.slice(0,15).map(r=>`<tr><td>${v15T(r.at)}</td><td>${r.mode==="auto"?"تلقائي":"يدوي"}</td><td>${esc(V15_WHY[r.why]||r.why)}</td><td>${r.keys.length?r.keys.map(v15Name).map(esc).join("، "):"استكمال بدون تجديد"}</td><td>${r.prev?`❤️ ${v15N(r.prev.likes||0)} · 🎁 ${v15N(r.prev.giftCount||0)} · ➕ ${v15N(r.prev.follows||0)}`:"—"}</td></tr>`).join("")}</table>`:`<p class="mut small">لا توجد عمليات تجديد بعد.</p>`}
 <p class="mut small">بيانات كل دورة سابقة محفوظة في هذا السجل وفي «سجل الجلسات» — لا تُحذف.</p></div>` }
function v15CfgModal(){ const m=modal(v15CfgHTML()); m.classList.add("v15-modal"); V15.cfg=m;
 m.addEventListener("click",e=>{ if(!e.target.closest("[data-v15save]")) return; const pol=(m.querySelector('input[name="v15pol"]:checked')||{}).value||"ask", keys=[...m.querySelectorAll(".v15-def input:checked")].map(i=>i.value);
  send({t:"session-op",op:"config",config:{policy:pol,ckeys:keys,...(pol!==v15Policy()?{rkeys:[]}:{})}}); toast("✓ حُفظت إعدادات الاتصال") }) }
const V15={wait:0,cfg:null};
/** رسالة الخادم بعد التجديد */
function v15OnSession(m){ if(m.reset15&&m.reset15.keys&&m.reset15.keys.length){ toast("✅ "+V15_OK); V15.wait=0 }
 if(V15.cfg&&V15.cfg.isConnected){ const sc=V15.cfg.querySelector(".mbox"); const y=sc.scrollTop; sc.innerHTML=v15CfgHTML(); sc.scrollTop=y } }
document.addEventListener("click",e=>{ const t=e.target.closest&&e.target.closest("[data-v15reset],[data-v15cfg]"); if(!t) return; if(t.hasAttribute("data-v15reset")) return v15ResetModal(); v15CfgModal() });
