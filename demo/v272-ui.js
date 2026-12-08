/* ====== V27.2 — Smart Control & Subathon Shield (واجهة لوحة التحكم)
   • ثلاثة أزرار في صفحة السابثون: إعدادات المؤقت · حماية الوقت · اختصارات الكيبورد (+ سجل التحكم)
   • نافذة الحماية: المدة، خيارات الإنقاص، شارة داخل البث، صوت، شكل القوانين
   • B6O6 Smart Hotkeys: لوحة كيبورد ملونة، محرر بثلاث خطوات، مجموعات، تصدير/استيراد، تعطيل مؤقت
   • التنفيذ على الخادم (رسالة hk) — المتصفح عند التركيز فقط، وتطبيق ويندوز يسجّلها كاختصارات عامة ====== */

/* ---------- الإعدادات ---------- */
const hk2Cfg=()=>hkCfg(S.bots&&S.bots.hotkeys);
const hk2Set=()=>hkActive(hk2Cfg());
function hk2Save(c,msg){ S.bots.hotkeys=hkCfg(c); save(); try{ pushLayout() }catch(e){} try{ syncBots() }catch(e){} hk2Desktop(); if(msg) toast(msg) }
const hk2Names=()=>{ const n={}; for(const l of S.layouts||[]) for(const w of l.widgets||[]) n[w.id]=w.name||(TYPES[w.type]||{}).label||w.type; for(const t of (typeof v21Lib==="function"?v21Lib().trig:[])) n[t.id]=t.label||(typeof alTrigText==="function"?alTrigText(t):t.id); try{ for(const x of (SNDX&&SNDX.items)||[]) n[x.src]=x.name }catch(e){} try{ for(const u of SC().user) n["up:"+u.id]=u.name }catch(e){} return n };
const hk2Desk=()=>typeof window!=="undefined"&&window.b6o6Desktop&&typeof window.b6o6Desktop.setHotkeys==="function"?window.b6o6Desktop:null;
/** تطبيق ويندوز: تسجيل الاختصارات العامة (الماوس غير مدعوم هناك) */
function hk2Desktop(){ const D=hk2Desk(); if(!D) return; const c=hk2Cfg(); const list=c.enabled?hk2Set().keys.filter(b=>b.on).map(b=>({combo:b.combo,accel:hkToAccel(b.combo),repeat:b.repeat})).filter(x=>x.accel):[];
 D.setHotkeys(list).then(r=>{ S.hkFailed=(r&&r.failed)||[]; if(S.hkFailed.length&&document.querySelector(".hk2")) hk2Render() }).catch(()=>{}) }

/* ---------- الإرسال للخادم ---------- */
function hk2Fire(combo,rep,src){ const c=hk2Cfg(); if(!c.enabled) return false; const b=hkFind(c,combo); if(!b) return false;
 if(CFG&&!wsReady){ toast("⚠️ غير متصل بالخادم — لم يُنفَّذ "+hkLabel(combo)); return true } // لا نخزّن أوامر لتنفيذها لاحقاً بعد عودة الاتصال
 if(!CFG) try{ syncBots() }catch(e){}
 send({t:"hk",combo:b.combo,pid:"p"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),at:Date.now()+(typeof skew==="number"?skew:0),rep:!!rep,src:src||"web"}); return true }
const hk2Typing=()=>{ const a=document.activeElement; return !!a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable) };
document.addEventListener("keydown",e=>{ if(S.hkCapture||hk2Typing()) return; const c=hkFromEvent(e); if(!c||!hkFind(hk2Cfg(),c)) return; if(!hk2Cfg().enabled) return; e.preventDefault(); e.stopPropagation(); hk2Fire(c,e.repeat,"web") },true);
document.addEventListener("mousedown",e=>{ if(S.hkCapture||(e.button!==3&&e.button!==4)) return; const c=hkFromEvent(e); if(c&&hkFind(hk2Cfg(),c)){ e.preventDefault(); hk2Fire(c,false,"mouse") } },true);
/* اختصارات تطبيق ويندوز (عامة — تعمل والمنصة في الخلفية) */
(function hk2DeskBoot(){ let n=0; const t=setInterval(()=>{ n++; const D=hk2Desk(); if(D&&S.bots){ clearInterval(t); D.onHotkey(h=>{ if(h&&h.combo) hk2Fire(h.combo,!!h.rep,"desktop") }); hk2Desktop() } if(n>60) clearInterval(t) },500) })();

/* ---------- النتائج: إشعار صغير لصانع المحتوى فقط + صوت تأكيد اختياري ---------- */
let hk2Ac=null;
function hk2Beep(ok){ try{ hk2Ac=hk2Ac||new (window.AudioContext||window.webkitAudioContext)(); const o=hk2Ac.createOscillator(), g=hk2Ac.createGain(); o.frequency.value=ok?880:330; g.gain.value=.04; o.connect(g); g.connect(hk2Ac.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001,hk2Ac.currentTime+.12); o.stop(hk2Ac.currentTime+.13) }catch(e){} }
function hk2Toast(m){ const c=hk2Cfg(); if(c.toast){ let box=document.getElementById("hk2-toasts"); if(!box){ box=document.createElement("div"); box.id="hk2-toasts"; document.body.appendChild(box) }
  const el=document.createElement("div"); el.className="hk2-t "+(m.ok?"ok":"no"); el.innerHTML=`<kbd>${esc(hkLabel(m.combo))}</kbd><span>${esc(m.msg||"")}</span>`; box.appendChild(el); setTimeout(()=>el.classList.add("out"),2600); setTimeout(()=>el.remove(),3100) }
 if(c.sound) hk2Beep(m.ok) }
/* إظهار/إخفاء العناصر: التخطيط ملك لوحة التحكم — تنفذه وتحفظه وتدفعه لروابط البث */
function hk2Ui(m){ const ws=[]; for(const l of S.layouts||[]) for(const w of l.widgets||[]) ws.push(w); const by=id=>ws.find(w=>w.id===id); let ch=false;
 if(m.act==="w_cycle"){ const ids=(m.val||[]).filter(by); if(!ids.length) return; const cur=ids.findIndex(id=>by(id).visible!==false); const nx=ids[(cur+1)%ids.length]; for(const id of ids){ const v=id===nx; if(by(id).visible!==v){ by(id).visible=v; ch=true } } }
 else { const w=by(m.val); if(!w) return; const v=m.act==="w_show"?true:m.act==="w_hide"?false:w.visible===false; if(w.visible!==v){ w.visible=v; ch=true } }
 if(ch){ save(); pushLayout(); if(S.page==="studio"||S.page==="layers") renderPage(true) } }
if(typeof receive==="function"){ const _recv272=receive; receive=function(m,applied){ if(m&&m.t==="hkres"){ hk2Toast(m); return } if(m&&m.t==="hkui"){ if(S.hkUiSeen!==m.pid){ S.hkUiSeen=m.pid; hk2Ui(m) } return } return _recv272(m,applied) } }

/* ---------- صفحة السابثون: ثلاثة أزرار فقط + سجل التحكم ---------- */
function sh2State(){ const s=R.C.subathon, c=shieldCfg(s); return {s,c,act:shieldActive(s,Date.now()+(typeof skew==="number"?skew:0))} }
function sa2BarHTML(){ const {s,c,act}=sh2State(), n=hk2Set().keys.filter(b=>b.on).length, st=shieldStats(s);
 return `<div class="sa2-bar">${(()=>{ const L=saCapLost(s,R.logs); return L.ms>0&&s.status!=="ended"?`<div class="sa2-cap"><div><b>زيادات لم تُحتسب بسبب حد الـ72 ساعة القديم</b><small>وجدنا في سجل هذا السابثون ${L.n} زيادة مجموعها ${fmtDur(L.ms)} توقفت عند الحد. الحد انشال الحين — تقدر تضيفها للمؤقت مرة وحدة (ما تنحسب مرتين).</small></div><button class="btn sm pri" data-sa2cap>استعادة ${fmtDur(L.ms)}</button></div>`:"" })()}<button class="sa2-b" data-sa2="timer"><i>⏱</i><span><b>إعدادات المؤقت</b><small>المدة، القوانين، الحدود</small></span></button>
 <button class="sa2-b ${c.on?"gold":""}" data-sa2="shield"><i>🛡️</i><span><b>حماية الدقائق الأخيرة</b><small>${c.on?(act?"فعّالة الآن — ممنوع الإنقاص":`مفعّلة · آخر ${fmtDur(c.ms)}`):"متوقفة — اضغط للتشغيل"}</small></span></button>
 <button class="sa2-b" data-sa2="keys"><i>⌨️</i><span><b>اختصارات الكيبورد</b><small>${n?`${n} اختصار${hk2Cfg().enabled?"":" (معطّلة)"}`:"غير مضافة"}</small></span></button>
 <div class="sh2-card ${c.on?"on":""} ${act?"act":""}"><div class="sh2-cst"><label class="m71-sw" title="تشغيل/إيقاف الحماية"><input type="checkbox" data-sh2on ${c.on?"checked":""}><i></i></label><div><b>🛡️ حماية الدقائق الأخيرة</b><small>${c.on?"مفعّلة":"متوقفة"}</small></div></div>
  <div class="sh2-kv"><span>المدة</span><b>آخر ${fmtDur(c.ms)}</b></div>
  <div class="sh2-kv"><span>حالة المؤقت</span><b class="${act?"g":""}">${act?"محمي الآن":"غير محمي"}</b></div>
  <div class="sh2-kv"><span>محاولات إنقاص ممنوعة</span><b>${st.blocked.toLocaleString("en-US")}</b></div>
  <div class="sh2-kv"><span>وقت تمت حمايته</span><b>${st.savedMs?fmtDur(st.savedMs):"—"}</b></div>
  <div class="sh2-ca"><button class="btn sm" data-sa2="shield">تخصيص</button>${st.blocked?`<button class="btn sm" data-sh2blk>المحاولات الممنوعة</button>`:""}</div></div></div>
 <details class="card sa2-log"><summary><b>سجل عمليات التحكم</b> <small class="mut">الاختصارات، الحماية، التعديلات اليدوية</small></summary><div data-sa2log>${sa2LogHTML()}</div></details>` }
function sa2LogHTML(){ const s=R.C.subathon; const L=(R.logs||[]).filter(l=>l.subathonId===s.id&&(S.sa2Blk?l.shielded:(l.key||l.shielded||/^shield|^undo/.test(l.sa||"")||l.source==="manual"||l.source==="hotkey"||l.source==="undo"))).slice(0,40);
 if(S.sa2Blk&&!L.length) return `<p class="mut small">ما فيه محاولات ممنوعة في السجل الحالي. <button class="btn xs" data-sh2all>عرض كل العمليات</button></p>`;
 if(!L.length) return `<p class="mut small">ما فيه عمليات بعد.</p>`;
 const src=l=>l.source==="hotkey"?"اختصار":l.source==="manual"?"يدوي":l.source==="undo"?"تراجع":l.source==="system"?"النظام":l.source==="rule"?"تفاعل":l.source||"";
 return `<table class="sa2-t"><tr><th>الوقت</th><th>العملية</th><th>المصدر</th><th>قبل</th><th>بعد</th></tr>${L.map(l=>`<tr class="${l.shielded?"sh":""}"><td>${new Date(l.at).toLocaleTimeString("ar-SA-u-nu-latn",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}</td><td>${l.key?`<kbd>${esc(l.key)}</kbd> `:""}${esc(l.reason||"")}${l.deltaMs?` <b class="${l.deltaMs>0?"p":"n"}">${fmtDelta(l.deltaMs)}</b>`:""}</td><td>${src(l)}</td><td>${l.prevMs!=null?fmtClock(l.prevMs):"—"}</td><td>${l.remainingMs!=null?fmtClock(l.remainingMs):"—"}</td></tr>`).join("")}</table>` }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-sa2]"); if(!b) return; e.stopImmediatePropagation(); const k=b.dataset.sa2;
 if(k==="timer"){ const pg=document.getElementById("pg"); const el=[...pg.querySelectorAll("h3,summary,h2")].find(x=>/إعدادات|الإعداد|المدة/.test(x.textContent||"")&&!x.closest(".sa2-bar,.sa2-log")); if(el){ const d=el.closest("details"); if(d) d.open=true; el.scrollIntoView({behavior:"smooth",block:"start"}) } return }
 if(k==="shield") return sh2Open(); if(k==="keys") return hk2Open() },true);
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-sa2cap]"); if(!b) return; e.stopImmediatePropagation(); clockOp("subathon","restorecap",{source:"manual"}); toast("✅ تمت استعادة الزيادات اللي ما انحسبت") },true);
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-sh2blk],[data-sh2all]"); if(!b) return; e.stopImmediatePropagation(); S.sa2Blk=b.hasAttribute("data-sh2blk"); const pg=document.getElementById("pg"), d=pg&&pg.querySelector(".sa2-log"); if(d){ d.open=true; const x=d.querySelector("[data-sa2log]"); x.innerHTML=sa2LogHTML(); if(S.sa2Blk) d.querySelector("summary b").textContent="المحاولات الممنوعة بسبب الحماية"; else d.querySelector("summary b").textContent="سجل عمليات التحكم"; d.scrollIntoView({behavior:"smooth",block:"start"}) } },true);

/* ---------- نافذة حماية الوقت ---------- */
const SH2_PRESETS=[[30000,"آخر 30 ثانية"],[60000,"آخر دقيقة"],[120000,"آخر دقيقتين"],[180000,"آخر 3 دقائق"],[300000,"آخر 5 دقائق"],[600000,"آخر 10 دقائق"],[900000,"آخر 15 دقيقة"],[1800000,"آخر 30 دقيقة"]];
function sh2Put(patch){ clockOp("subathon","config",{config:{shield:patch}}) }
function sh2HTML(){ const {s,c,act}=sh2State(), o=c.ov, v=c.voice||{}, custom=!SH2_PRESETS.some(p=>p[0]===c.ms), st=shieldStats(s);
 const chk=(k,t,d,inv)=>`<label class="sh2-ck"><input type="checkbox" data-sh2c="${k}" ${c[k]?"checked":""}><span><b>${t}</b>${d?`<small>${d}</small>`:""}</span></label>`;
 const snd=[...new Set([c.sound,...(()=>{ try{ return [...SC().fav,...SC().user.map(u=>"up:"+u.id),...((SNDX&&SNDX.items)||[]).slice(0,150).map(x=>x.src)] }catch(e){ return [] } })()].filter(Boolean))];
 const aud=c.gifts&&c.donations&&c.comments&&c.other;
 return `<div class="sh2"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">🛡️ حماية الدقائق الأخيرة</h3><button class="btn sm" data-close>✕</button></div>
 <p class="mut small">لما يوصل المؤقت للمدة اللي تحددها أو أقل، ما يقدر الجمهور ينقص الوقت بالهدايا أو الدونيشن أو أوامر الشات. الزيادة تبقى طبيعية، والعد التنازلي ما يتوقف، والهدايا تنحسب عادي — بس ما تنقص الوقت. وإذا انزاد الوقت فوق المدة تتوقف الحماية، وترجع تلقائياً إذا نزل.</p>
 <div class="sh2-main ${c.on?"on":""}"><label class="m71-sw"><input type="checkbox" data-sh2on ${c.on?"checked":""}><i></i></label><div><b>${c.on?"الحماية مفعّلة":"الحماية متوقفة"}</b><small class="mut">${c.on?(act?"المؤقت داخل مدة الحماية الآن":`تتفعل تلقائياً عند ${fmtClock(c.ms)}`):"شغّلها عشان تحمي آخر دقائق البث"}</small></div>${c.on?`<button class="btn sm" data-sh2stop style="margin-inline-start:auto">إيقاف الحماية فوراً</button>`:""}</div>
 <h4>مدة الحماية</h4><div class="sh2-chips">${SH2_PRESETS.map(([ms,t])=>`<button class="${c.ms===ms?"on":""}" data-sh2ms="${ms}">${t}</button>`).join("")}<button class="${custom?"on":""}" data-sh2custom>مدة مخصصة</button></div>
 <div class="sh2-cus ${custom?"":"hid"}"><input class="inp" type="number" min="1" step="1" value="${custom?Math.round(c.ms/(c.ms%60000?1000:60000)):10}" data-sh2n><select class="inp" data-sh2u><option value="1000" ${custom&&c.ms%60000?"selected":""}>ثانية</option><option value="60000" ${custom&&!(c.ms%60000)?"selected":""}>دقيقة</option><option value="3600000">ساعة</option></select><button class="btn sm pri" data-sh2set>تطبيق</button></div>
 <h4>مؤشر الحماية داخل البث</h4>
 <label class="sh2-ck"><input type="checkbox" data-sh2ov="show" ${o.show?"checked":""}><span><b>إظهار حالة الحماية بجانب مؤقت السابثون</b><small>يظهر وقت ما تكون الحماية فعّالة فقط. إذا أخفيته تبقى الحماية شغالة.</small></span></label>
 <div class="sh2-styles">${Object.entries(SH_STYLES).map(([k,n])=>`<button class="${o.style===k?"on":""}" data-sh2st="${k}"><div class="sh2-pv"><div class="shb on" data-st="${k}" data-anim="${esc(o.anim)}" style="position:${k==="line"?"absolute":"static"};translate:none;--shc:${esc(o.style===k?o.color:SH_STYLE_COLOR[k])}">${shieldBadgeHTML({...o,style:k})}</div></div><small>${n}</small></button>`).join("")}</div>
 <details class="sh2-adv"><summary>تخصيص متقدم</summary>
  <h5>الصلاحيات</h5>
  <label class="sh2-ck"><input type="checkbox" data-sh2aud ${aud?"checked":""}><span><b>منع الجمهور من إنقاص الوقت</b><small>الهدايا والكوينز، الدونيشن عبر Streamlabs، أوامر الشات، وبقية التفاعلات</small></span></label>
  <div class="sh2-sub">${chk("gifts","الهدايا والكوينز")}${chk("donations","الدونيشن")}${chk("comments","أوامر الشات")}${chk("other","بقية التفاعلات","التكبيس، المتابعة، المشاركة، الإجراءات التلقائية")}</div>
  ${chk("allowCreator","السماح لصاحب البث بالإنقاص اليدوي","أزرار الخصم في لوحة التحكم تشتغل حتى داخل الحماية")}${chk("allowMods","السماح للمشرفين المصرّح لهم بالإنقاص","أوامر الشات من مشرفي البث")}${chk("allowHotkeys","السماح بالإنقاص عن طريق اختصارات الكيبورد","يشمل برنامج بطوط ستريم للويندوز")}${chk("allowOverride","السماح بتجاوز الحماية يدوياً","اختصار إنقاص مفعّل عليه «تجاوز الحماية» يتجاوزها")}
  <p class="mut small">تقدر تشغّل وتوقف الحماية باختصار من <a href="#" data-sa2="keys">اختصارات الكيبورد</a> (تشغيل / إيقاف / تبديل حماية الوقت).</p>
  <h5>شكل المؤشر</h5>
  <div class="sh2-grid"><label>الكتابة<input class="inp" data-sh2ovt="text" value="${esc(o.text)}" maxlength="40"></label><label>اللون<input type="color" data-sh2ovt="color" value="${esc(o.color)}"></label>
  <label>الموقع<select class="inp" data-sh2ovt="pos">${[["right","زاوية يمين أعلى"],["left","زاوية يسار أعلى"],["top","أعلى المنتصف"],["bottom","أسفل المنتصف"]].map(([k,n])=>`<option value="${k}" ${o.pos===k?"selected":""}>${n}</option>`).join("")}</select></label>
  <label>الحركة<select class="inp" data-sh2ovt="anim">${[["gold","لمعة ذهبية"],["silver","لمعة فضية"],["none","بدون حركة"]].map(([k,n])=>`<option value="${k}" ${o.anim===k?"selected":""}>${n}</option>`).join("")}</select></label>
  <label>الحجم<input type="range" min=".6" max="2" step=".1" value="${o.size}" data-sh2ovt="size"></label></div>
  <h5>قوانين السابثون المعروضة أثناء الحماية</h5>
  <select class="inp" data-sh2rules>${[["hide","إخفاء قوانين الإنقاص مؤقتاً"],["lock","علامة قفل بجانب قوانين الإنقاص"],["paused","كتابة «الإنقاص متوقف مؤقتاً»"],["rule","عرض «حماية الدقائق الأخيرة مفعلة»"]].map(([k,n])=>`<option value="${k}" ${c.rules===k?"selected":""}>${n}</option>`).join("")}</select>
  <p class="mut small">تشمل كل تصاميم القوانين والقوانين المتبدلة، وترجع لوضعها الطبيعي تلقائياً لما تنتهي الحماية.</p>
  <h5>صوت التفعيل</h5>
  <div class="sh2-grid"><label>صوت من المكتبة<span class="row" style="gap:6px"><select class="inp" data-sh2snd><option value="">بدون صوت</option>${snd.map(x=>`<option value="${esc(x)}" ${c.sound===x?"selected":""}>${esc((typeof sndInfo==="function"&&(sndInfo(x)||{}).name)||x)}</option>`).join("")}</select>${c.sound?`<button class="btn sm" data-sh2pv>▶</button>`:""}</span></label>
  <label>مستوى الصوت<input type="range" min="0" max="1" step=".05" value="${c.soundVol==null?1:c.soundVol}" data-sh2sv></label></div>
  <label class="sh2-ck"><input type="checkbox" data-sh2v="on" ${v.on?"checked":""}><span><b>المساعد الصوتي يعلن التفعيل</b><small>يحتاج تفعيل خدمة الصوت في المنصة وفتح رابط البث اللي فيه الأليرتات</small></span></label>
  <div class="sh2-grid"><label style="grid-column:1/-1">العبارة<input class="inp" data-sh2vt value="${esc(v.text||"")}" maxlength="160"></label>
  <label>الصوت<select class="inp" data-sh2vg><option value="m" ${v.g!=="f"?"selected":""}>صوت رجل</option><option value="f" ${v.g==="f"?"selected":""}>صوت امرأة</option></select></label>
  <label>مستوى الصوت<input type="range" min="0" max="1" step=".05" value="${v.vol==null?.9:v.vol}" data-sh2vv></label></div>
  <p class="mut small">الصوت والإعلان يشتغلون مرة وحدة عند دخول المؤقت مدة الحماية، ما يتكررون كل ثانية.</p>
 </details>
 <p class="mut small" style="margin-top:10px">${st.blocked?`منعت الحماية ${st.blocked} محاولة إنقاص في هذا السابثون (${fmtDur(st.savedMs)}).`:"ما انمنعت أي محاولة إنقاص في هذا السابثون بعد."}</p></div>` }
function sh2Open(){ try{ sndLoadIndex&&sndLoadIndex() }catch(e){} const m=modal(sh2HTML()); m.classList.add("sh2-modal"); S.sh2m=m }
function sh2Render(){ const m=S.sh2m; if(m&&m.isConnected){ const box=m.querySelector(".mbox"); const op=m.querySelector(".sh2-adv")&&m.querySelector(".sh2-adv").open; box.innerHTML=sh2HTML(); if(op) box.querySelector(".sh2-adv").open=true } }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-sh2ms],[data-sh2custom],[data-sh2set],[data-sh2st],[data-sh2pv],[data-sh2stop]"); if(!b) return; e.stopImmediatePropagation(); const d=b.dataset;
 if(d.hasOwnProperty("sh2stop")) clockOp("subathon","shield",{on:false,source:"manual"});
 else if(d.sh2ms) sh2Put({ms:+d.sh2ms});
 else if(d.hasOwnProperty("sh2custom")){ b.closest(".sh2").querySelector(".sh2-cus").classList.remove("hid"); return }
 else if(d.hasOwnProperty("sh2set")){ const box=b.closest(".sh2-cus"), n=+box.querySelector("[data-sh2n]").value, u=+box.querySelector("[data-sh2u]").value; if(!(n>0)||!isFinite(n)) return toast("أدخل مدة صحيحة"); const ms=Math.round(n*u); if(R.C.subathon.maxMs>0&&ms>R.C.subathon.maxMs) return toast("المدة أكبر من الحد الأقصى للمؤقت"); sh2Put({ms}) }
 else if(d.sh2st) sh2Put({ov:{style:d.sh2st,color:SH_STYLE_COLOR[d.sh2st]||shieldCfg(R.C.subathon).ov.color}});
 else if(d.hasOwnProperty("sh2pv")){ try{ sndPreview(shieldCfg(R.C.subathon).sound) }catch(_){} return }
 setTimeout(sh2Render,60) },true);
document.addEventListener("change",e=>{ const t=e.target, d=t.dataset||{}; let hit=true;
 if(d.hasOwnProperty("sh2on")) clockOp("subathon","shield",{on:t.checked,source:"manual"});
 else if(d.hasOwnProperty("sh2aud")) sh2Put({gifts:t.checked,donations:t.checked,comments:t.checked,other:t.checked});
 else if(d.sh2v) sh2Put({voice:{[d.sh2v]:t.checked}}); else if(d.hasOwnProperty("sh2vt")) sh2Put({voice:{text:t.value}}); else if(d.hasOwnProperty("sh2vg")) sh2Put({voice:{g:t.value}}); else if(d.hasOwnProperty("sh2vv")) sh2Put({voice:{vol:+t.value}}); else if(d.hasOwnProperty("sh2sv")) sh2Put({soundVol:+t.value});
 else if(d.sh2c) sh2Put({[d.sh2c]:t.checked}); else if(d.sh2ov) sh2Put({ov:{[d.sh2ov]:t.checked}});
 else if(d.sh2ovt) sh2Put({ov:{[d.sh2ovt]:t.type==="range"?+t.value:t.value}}); else if(d.hasOwnProperty("sh2rules")) sh2Put({rules:t.value}); else if(d.hasOwnProperty("sh2snd")) sh2Put({sound:t.value}); else hit=false;
 if(hit) setTimeout(sh2Render,60) },true);

/* ---------- B6O6 Smart Hotkeys ---------- */
const HK2_ROWS=[["Escape","F1","F2","F3","F4","F5","F6","F7","F8","F9","F10","F11","F12"],["Backquote","1","2","3","4","5","6","7","8","9","0","Minus","Equal"],["Q","W","E","R","T","Y","U","I","O","P"],["A","S","D","F","G","H","J","K","L"],["Z","X","C","V","B","N","M"]];
const HK2_NUM=[["Num7","Num8","Num9","NumAdd"],["Num4","Num5","Num6","NumSub"],["Num1","Num2","Num3","NumMul"],["Num0","NumDec","NumDiv","NumEnter"]];
const hk2Short=k=>({Escape:"Esc",Backquote:"`",Minus:"-",Equal:"=",NumAdd:"+",NumSub:"−",NumMul:"×",NumDiv:"÷",NumDec:".",NumEnter:"⏎"})[k]||k.replace(/^Num/,"");
function hk2KeyHTML(k){ const set=hk2Set(), bs=set.keys.filter(b=>b.on&&b.combo.split("+").pop()===k), plain=bs.find(b=>b.combo===k), mod=bs.filter(b=>b.combo!==k), A=plain&&HK_ACT[plain.act];
 return `<button class="hk2-k ${plain?"set":""}" data-hk2k="${k}" style="${A?`--kc:${HK_CATS[A.cat].color}`:""}" title="${esc(plain?hkDesc(plain,hk2Names()):"زر فارغ — اضغط للتخصيص")}"><b>${esc(hk2Short(k))}</b>${plain?`<small>${esc(hk2Mini(plain))}</small>`:""}${mod.length?`<em>${mod.length}</em>`:""}</button>` }
function hk2Mini(b){ const A=HK_ACT[b.act]; if(A.val==="dur") return (b.act==="sa_add"?"+":"−")+b.n+({s:"ث",m:"د",h:"س",d:"ي"})[b.unit]; return ({sa_pause:"⏸",sa_resume:"▶",sa_toggle:"⏯",sa_undo:"↩",sh_on:"🛡 ON",sh_off:"🛡 OFF",sh_toggle:"🛡",al_fire:"أليرت",al_skip:"تخطي",al_stop:"إيقاف",al_mute:"كتم",al_unmute:"صوت",al_replay:"إعادة",snd_play:"🔊",snd_stop:"🔇",w_show:"إظهار",w_hide:"إخفاء",w_toggle:"👁",w_cycle:"⇄",mu_toggle:"🎵⏯",mu_next:"🎵⏭",mu_up:"🎵+",mu_down:"🎵−",mu_mute:"🎵🔇"})[b.act]||"" }
function hk2HTML(){ const c=hk2Cfg(), set=hk2Set(), conf=hkConflicts(set), D=hk2Desk(), names=hk2Names(), fail=new Map((S.hkFailed||[]).map(f=>[f.combo,f.why]));
 return `<div class="hk2"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">⌨️ B6O6 Smart Hotkeys — اختصارات البث</h3><button class="btn sm" data-close>✕</button></div>
 <div class="hk2-top"><label class="sh2-ck"><input type="checkbox" data-hk2opt="enabled" ${c.enabled?"checked":""}><span><b>الاختصارات ${c.enabled?"مفعّلة":"معطّلة مؤقتاً"}</b></span></label>
  <label class="sh2-ck"><input type="checkbox" data-hk2opt="toast" ${c.toast?"checked":""}><span>إشعار صغير لي</span></label><label class="sh2-ck"><input type="checkbox" data-hk2opt="sound" ${c.sound?"checked":""}><span>صوت تأكيد خفيف</span></label>
  <span class="hk2-sets"><select class="inp" data-hk2set>${c.sets.map(s=>`<option value="${esc(s.id)}" ${s.id===c.active?"selected":""}>${esc(s.name)}</option>`).join("")}</select><button class="btn sm" data-hk2a="newset">+ مجموعة</button><button class="btn sm" data-hk2a="rename">إعادة تسمية</button>${c.sets.length>1?`<button class="btn sm" data-hk2a="delset">حذف المجموعة</button>`:""}<button class="btn sm" data-hk2a="export">تصدير</button><button class="btn sm" data-hk2a="import">استيراد</button></span></div>
 <div class="hk2-desk ${D?"on":""}">${D?`✅ تطبيق ويندوز متصل — الاختصارات تعمل أثناء اللعب وOBS وTikTok LIVE Studio حتى لو المنصة بالخلفية.${(S.hkFailed||[]).length?` <b>${S.hkFailed.length} اختصار ما تسجّل</b> (مستخدم من ويندوز أو برنامج ثاني).`:""} <label class="sh2-ck" style="display:inline-flex"><input type="checkbox" data-hk2auto ${D.state&&D.state.hk&&D.state.hk.autostart?"checked":""}><span>التشغيل مع ويندوز</span></label>`
  :`ℹ️ في المتصفح تعمل الاختصارات لما تكون نافذة المنصة نشطة فقط (قيود المتصفحات). عشان تشتغل أثناء اللعب، استخدم تطبيق بطوط ستريم لويندوز (B6O6 Hotkey Companion) — يظهر بجانب ساعة ويندوز ويسجّل الاختصارات كاختصارات عامة بدون أي حقن في الألعاب. <a href="https://github.com/ssbtotss-netizen/arsh-live/releases/latest" target="_blank" rel="noopener">تحميل التطبيق</a>`}</div>
 <div class="hk2-board"><div class="hk2-main">${HK2_ROWS.map(r=>`<div class="hk2-row">${r.map(hk2KeyHTML).join("")}</div>`).join("")}</div><div class="hk2-num"><small class="mut">Numpad</small>${HK2_NUM.map(r=>`<div class="hk2-row">${r.map(hk2KeyHTML).join("")}</div>`).join("")}</div></div>
 <div class="hk2-legend">${Object.values(HK_CATS).map(x=>`<span><i style="background:${x.color}"></i>${x.label}</span>`).join("")}</div>
 <div class="row" style="justify-content:space-between;align-items:center;margin-top:14px"><b>اختصاراتي (${set.keys.length})</b><button class="btn pri" data-hk2a="add">+ إضافة اختصار</button></div>
 <div class="hk2-list">${set.keys.length?set.keys.map(b=>{ const A=HK_ACT[b.act], w=hkWarn(b.combo); return `<div class="hk2-r ${b.on?"":"off"} ${conf.has(b.id)?"conf":""}" style="--kc:${HK_CATS[A.cat].color}"><kbd>${esc(hkLabel(b.combo))}</kbd><span class="hk2-d"><b>${esc(hkDesc(b,names))}</b>${conf.has(b.id)?`<small class="bad">⚠️ نفس الزر مستخدم لوظيفة ثانية</small>`:fail.has(b.combo)?`<small class="bad">⚠️ ${esc(fail.get(b.combo))}</small>`:w?`<small class="${w.level}">${esc(w.text)}</small>`:""}${b.repeat?`<small>يتكرر مع استمرار الضغط</small>`:""}</span>
  <label class="m71-sw"><input type="checkbox" data-hk2on="${b.id}" ${b.on?"checked":""}><i></i></label><button class="btn sm" data-hk2try="${b.id}">تجربة</button><button class="btn sm" data-hk2ed="${b.id}">تعديل</button><button class="btn sm dng" data-hk2del="${b.id}">حذف</button></div>` }).join(""):`<p class="mut small">ما أضفت اختصارات. اضغط «إضافة اختصار» أو أي زر في اللوحة فوق.</p>`}</div>
 <details class="sh2-adv"><summary>اقتراح جاهز (F1–F10)</summary><p class="mut small">يضيف الأمثلة: F1 +5 دقائق، F2 +40 دقيقة، F3 −5 دقائق، F4 +ساعة، F5 −دقيقة، F6 إيقاف، F7 استكمال، F8 تشغيل الحماية، F9 إيقاف الحماية، F10 تراجع. الأزرار المستخدمة عندك ما تتغير.</p><button class="btn sm" data-hk2a="preset">إضافة الاقتراح</button></details></div>` }
function hk2Open(){ try{ sndLoadIndex&&sndLoadIndex() }catch(e){} const m=modal(hk2HTML()); m.classList.add("hk2-modal"); S.hk2m=m }
function hk2Render(){ const m=S.hk2m; if(m&&m.isConnected) m.querySelector(".mbox").innerHTML=hk2HTML() }
function hk2Mut(fn,msg){ const c=hk2Cfg(); const s=c.sets.find(x=>x.id===c.active); fn(c,s); hk2Save(c,msg); hk2Render(); if(S.page==="subathon") renderPage(true) }
/* محرر الاختصار: 1) اضغط الزر 2) الوظيفة 3) القيمة */
function hk2Edit(id,combo){ const cur=id?hk2Set().keys.find(b=>b.id===id):null; const E=S.hk2e={id:id||"",b:hkBinding(cur||{combo:combo||"",act:"sa_add",n:5,unit:"m"})}; if(!cur&&!combo) E.b.combo="";
 const m=modal(`<div class="hk2e"></div>`); m.classList.add("hk2e-modal"); S.hk2em=m; hk2EditRender(); if(!E.b.combo) hk2Capture() }
function hk2EditHTML(){ const E=S.hk2e, b=E.b, A=HK_ACT[b.act], w=b.combo&&hkWarn(b.combo), dup=b.combo&&hk2Set().keys.find(x=>x.combo===b.combo&&x.id!==E.id&&x.on), names=hk2Names();
 const lay=[]; for(const l of S.layouts||[]) for(const x of l.widgets||[]) lay.push([x.id,(x.name||(TYPES[x.type]||{}).label||x.type)+(S.layouts.length>1?` — ${l.name||""}`:"")]);
 const trig=(typeof v21Lib==="function"?v21Lib().trig:[]).filter(t=>t.alertId);
 const snd=[...new Set([b.act==="snd_play"?b.val:"",...(()=>{ try{ return [...SC().fav,...SC().user.map(u=>"up:"+u.id),...((SNDX&&SNDX.items)||[]).slice(0,200).map(x=>x.src)] }catch(e){ return [] } })()].filter(Boolean))];
 let val="";
 if(A.val==="dur") val=`<div class="row" style="gap:8px"><input class="inp" type="number" min="0.001" step="any" value="${b.n}" data-hk2f="n" style="max-width:120px"><select class="inp" data-hk2f="unit" style="max-width:140px">${Object.entries(HK_UNITS).map(([k,[,n]])=>`<option value="${k}" ${b.unit===k?"selected":""}>${n}</option>`).join("")}</select></div>${b.act==="sa_sub"?`<label class="sh2-ck"><input type="checkbox" data-hk2f="override" ${b.override?"checked":""}><span><b>تجاوز حماية الوقت</b><small>يشتغل فقط إذا سمحت بالتجاوز في إعدادات الحماية</small></span></label>`:""}`;
 else if(A.val==="alert") val=trig.length?`<select class="inp" data-hk2f="val"><option value="">اختر الأليرت</option>${trig.map(t=>`<option value="${t.id}" ${b.val===t.id?"selected":""}>${esc(names[t.id]||t.id)}</option>`).join("")}</select><small class="mut">يشتغل كتجربة — ما يُحتسب دعماً ولا يزيد الوقت.</small>`:`<p class="mut small">ما عندك أليرتات مفعّلة.</p>`;
 else if(A.val==="sound") val=`<select class="inp" data-hk2f="val"><option value="">اختر الصوت</option>${snd.map(x=>`<option value="${esc(x)}" ${b.val===x?"selected":""}>${esc((typeof sndInfo==="function"&&(sndInfo(x)||{}).name)||x)}</option>`).join("")}</select>`;
 else if(A.val==="widget") val=`<select class="inp" data-hk2f="val"><option value="">اختر العنصر</option>${lay.map(([i,n])=>`<option value="${esc(i)}" ${b.val===i?"selected":""}>${esc(n)}</option>`).join("")}</select>`;
 else if(A.val==="widgets") val=`<div class="hk2-ws">${lay.map(([i,n])=>`<label class="sh2-ck"><input type="checkbox" data-hk2w="${esc(i)}" ${(b.val||[]).includes(i)?"checked":""}><span>${esc(n)}</span></label>`).join("")}</div><small class="mut">كل ضغطة تُظهر العنصر التالي وتخفي البقية.</small>`;
 return `<div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${E.id?"تعديل اختصار":"إضافة اختصار"}</h3><button class="btn sm" data-hk2x>✕</button></div>
 <div class="hk2e-step"><span>1</span><div><b>اضغط الزر اللي تبي تخصصه</b><button class="hk2e-cap ${S.hkCapture?"rec":""}" data-hk2cap>${S.hkCapture?"اضغط الآن… (Esc للإلغاء)":b.combo?`<kbd>${esc(hkLabel(b.combo))}</kbd> <small>تغيير</small>`:"اضغط هنا ثم الزر"}</button>
  ${dup?`<small class="bad">⚠️ الزر مستخدم لـ «${esc(hkDesc(dup,names))}» — الحفظ يوقف القديم</small>`:w?`<small class="${w.level}">${esc(w.text)}</small>`:""}<small class="mut">يدعم F1–F24، الأرقام، Numpad، الحروف، Ctrl / Alt / Shift ومجموعاتها، وأزرار الماوس الجانبية.</small></div></div>
 <div class="hk2e-step"><span>2</span><div><b>اختر الوظيفة</b><select class="inp" data-hk2f="act">${Object.entries(HK_CATS).map(([k,cat])=>`<optgroup label="${cat.label}">${HK_ACTS.filter(a=>a[2]===k).map(a=>`<option value="${a[0]}" ${b.act===a[0]?"selected":""}>${a[1]}</option>`).join("")}</optgroup>`).join("")}</select></div></div>
 ${A.val!=="none"?`<div class="hk2e-step"><span>3</span><div><b>${A.val==="dur"?"حدد المدة":"حدد القيمة"}</b>${val}</div></div>`:""}
 <label class="sh2-ck"><input type="checkbox" data-hk2f="repeat" ${b.repeat?"checked":""}><span><b>تكرار الأمر مع استمرار الضغط</b><small>بدونها: الضغطة الطويلة = أمر واحد</small></span></label>
 <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px"><button class="btn" data-hk2x>إلغاء</button><button class="btn pri" data-hk2save>حفظ</button></div>` }
function hk2EditRender(){ const m=S.hk2em; if(m&&m.isConnected) m.querySelector(".hk2e").innerHTML=hk2EditHTML() }
function hk2Capture(){ S.hkCapture=true; hk2EditRender();
 const done=()=>{ S.hkCapture=false; document.removeEventListener("keydown",kd,true); document.removeEventListener("mousedown",md,true); hk2EditRender() };
 const kd=e=>{ e.preventDefault(); e.stopImmediatePropagation(); if(e.key==="Escape"&&!e.ctrlKey&&!e.altKey&&!e.shiftKey) return done(); if(["Control","Alt","Shift","Meta"].includes(e.key)) return; const c=hkFromEvent(e); if(!c) return toast("هذا الزر غير مدعوم"); S.hk2e.b.combo=c; done() };
 const md=e=>{ if(e.button!==3&&e.button!==4) return; e.preventDefault(); e.stopImmediatePropagation(); const c=hkFromEvent(e); if(c){ S.hk2e.b.combo=c; done() } };
 document.addEventListener("keydown",kd,true); document.addEventListener("mousedown",md,true) }
function hk2EditSave(){ const E=S.hk2e, b=hkBinding(E.b), A=HK_ACT[b.act];
 if(!b.combo) return toast("اضغط الزر أولاً"); const w=hkWarn(b.combo); if(w&&w.level==="bad") return toast(w.text);
 if(A.val==="dur"&&!(hkMs(b)>0)) return toast("أدخل مدة صحيحة أكبر من صفر"); if(A.val==="dur"&&R.C.subathon.maxMs>0&&hkMs(b)>R.C.subathon.maxMs) return toast("المدة أكبر من الحد الأقصى للمؤقت ("+fmtDur(R.C.subathon.maxMs)+")");
 if(["alert","sound","widget"].includes(A.val)&&!b.val) return toast("حدد القيمة"); if(A.val==="widgets"&&(b.val||[]).length<2) return toast("اختر عنصرين أو أكثر للتبديل");
 hk2Mut((c,s)=>{ for(const x of s.keys) if(x.combo===b.combo&&x.id!==E.id) x.on=false; const i=s.keys.findIndex(x=>x.id===E.id); if(i>=0) s.keys[i]={...b,id:E.id}; else s.keys.push(b) },"تم حفظ الاختصار "+hkLabel(b.combo)); S.hk2em&&S.hk2em.remove() }
const HK2_PRESET=[["F1","sa_add",5,"m"],["F2","sa_add",40,"m"],["F3","sa_sub",5,"m"],["F4","sa_add",1,"h"],["F5","sa_sub",1,"m"],["F6","sa_pause"],["F7","sa_resume"],["F8","sh_on"],["F9","sh_off"],["F10","sa_undo"]];
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-hk2k],[data-hk2a],[data-hk2ed],[data-hk2del],[data-hk2try],[data-hk2cap],[data-hk2save],[data-hk2x]"); if(!b) return; e.stopImmediatePropagation(); const d=b.dataset;
 if(d.hk2k){ const bs=hk2Set().keys.filter(x=>x.combo===d.hk2k); return hk2Edit(bs[0]&&bs[0].id,d.hk2k) }
 if(d.hk2ed) return hk2Edit(d.hk2ed); if(d.hk2del) return hk2Mut((c,s)=>{ s.keys=s.keys.filter(x=>x.id!==d.hk2del) },"تم حذف الاختصار");
 if(d.hk2try){ const x=hk2Set().keys.find(k=>k.id===d.hk2try); if(x){ if(!hk2Cfg().enabled) return toast("الاختصارات معطّلة"); hk2Fire(x.combo,false,"test") } return }
 if(d.hasOwnProperty("hk2cap")) return hk2Capture(); if(d.hasOwnProperty("hk2save")) return hk2EditSave(); if(d.hasOwnProperty("hk2x")){ S.hkCapture=false; return S.hk2em&&S.hk2em.remove() }
 const a=d.hk2a;
 if(a==="add") return hk2Edit();
 if(a==="newset"){ const n=prompt("اسم المجموعة الجديدة","مجموعة اللعب"); if(!n) return; return hk2Mut(c=>{ const id="set"+Date.now().toString(36); c.sets.push({id,name:n.slice(0,30),keys:[]}); c.active=id },"تم إنشاء المجموعة") }
 if(a==="rename"){ const n=prompt("اسم المجموعة",hk2Set().name); if(n) hk2Mut((c,s)=>{ s.name=n.slice(0,30) }); return }
 if(a==="delset"){ if(!confirm("حذف المجموعة «"+hk2Set().name+"» واختصاراتها؟")) return; return hk2Mut(c=>{ c.sets=c.sets.filter(s=>s.id!==c.active); c.active=c.sets[0].id },"تم حذف المجموعة") }
 if(a==="export"){ const t=hkExport(hk2Set()); try{ navigator.clipboard.writeText(t); toast("تم نسخ المجموعة — الصقها عند الاستيراد") }catch(_){ prompt("انسخ النص",t) } return }
 if(a==="import"){ const t=prompt("الصق نص مجموعة الاختصارات"); if(!t) return; const s=hkImport(t); if(!s) return toast("النص غير صالح"); return hk2Mut(c=>{ c.sets.push(s); c.active=s.id },"تم استيراد «"+s.name+"» ("+s.keys.length+")") }
 if(a==="preset") return hk2Mut((c,s)=>{ const used=new Set(s.keys.map(x=>x.combo)); for(const [k,act,n,unit] of HK2_PRESET) if(!used.has(k)) s.keys.push(hkBinding({combo:k,act,n,unit})) },"تمت إضافة الاقتراح") },true);
document.addEventListener("change",e=>{ const t=e.target, d=t.dataset||{};
 if(d.hk2opt) return hk2Mut(c=>{ c[d.hk2opt]=t.checked }); if(d.hasOwnProperty("hk2set")) return hk2Mut(c=>{ c.active=t.value },"المجموعة النشطة: "+t.selectedOptions[0].textContent);
 if(d.hk2on) return hk2Mut((c,s)=>{ const x=s.keys.find(k=>k.id===d.hk2on); if(x) x.on=t.checked });
 if(d.hasOwnProperty("hk2auto")){ const D=hk2Desk(); if(D&&D.autostart) D.autostart(t.checked); return }
 if(d.hk2f&&S.hk2e){ const b=S.hk2e.b; if(t.type==="checkbox") b[d.hk2f]=t.checked; else if(d.hk2f==="n") b.n=+t.value; else b[d.hk2f]=t.value; if(d.hk2f==="act"){ const A=HK_ACT[b.act]; b.val=A.val==="widgets"?[]:""; if(A.val==="dur"&&!(b.n>0)){ b.n=5; b.unit="m" } } return hk2EditRender() }
 if(d.hk2w&&S.hk2e){ const v=new Set(S.hk2e.b.val||[]); t.checked?v.add(d.hk2w):v.delete(d.hk2w); S.hk2e.b.val=[...v] } },true);

/* ---------- التركيب: صفحة السابثون + زر في الإعدادات والاستوديو ---------- */
const _renderPage272=renderPage; renderPage=function(soft){ _renderPage272(soft); const pg=document.getElementById("pg"); if(!pg) return;
 if(S.page==="subathon"&&!pg.querySelector(".sa2-bar")){ const h=pg.querySelector(".t71-row")||pg.querySelector(".top"); const html=sa2BarHTML(); h?h.insertAdjacentHTML("afterend",html):pg.insertAdjacentHTML("afterbegin",html) }
 if((S.page==="settings"||S.page==="studio")&&!pg.querySelector("[data-sa2='keys']")){ const h=pg.querySelector(".t71-row")||pg.querySelector(".top"); const html=`<div class="sa2-mini"><button class="btn sm" data-sa2="keys">⌨️ الاختصارات</button>${S.page==="studio"?`<button class="btn sm" data-sa2="shield">🛡️ حماية الدقائق الأخيرة</button>`:""}</div>`; h?h.insertAdjacentHTML("afterend",html):pg.insertAdjacentHTML("afterbegin",html) } };
setInterval(()=>{ if(S.page!=="subathon") return; const pg=document.getElementById("pg"); const bar=pg&&pg.querySelector(".sa2-bar"); if(!bar) return; const n=document.createElement("div"); n.innerHTML=sa2BarHTML(); const nb=n.querySelector(".sa2-bar"); if(nb&&nb.innerHTML!==bar.innerHTML) bar.innerHTML=nb.innerHTML; const lg=pg.querySelector("[data-sa2log]"); if(lg){ const h=sa2LogHTML(); if(lg.innerHTML!==h) lg.innerHTML=h } },1500);
(function(){ const st=document.createElement("style"); st.id="v272-css"; st.textContent=(typeof SHIELD_CSS==="string"?SHIELD_CSS:"")+`
.sa2-bar{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 14px}@media(max-width:760px){.sa2-bar{grid-template-columns:1fr}}
.sa2-b{display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:14px;border:1px solid var(--line,#ffffff1a);background:var(--card,#0b111e);color:inherit;cursor:pointer;text-align:start}.sa2-b:hover{border-color:#3d7bff77}
.sa2-b i{font-style:normal;font-size:22px;width:42px;height:42px;display:grid;place-items:center;border-radius:12px;background:#ffffff0d}.sa2-b span{display:flex;flex-direction:column;gap:2px}.sa2-b small{color:var(--mut,#8c97b2);font-size:12.5px}
.sa2-b.gold{border-color:#e9b94977;background:linear-gradient(135deg,#2a210a,#0b111e)}.sa2-b.gold small{color:#f5d98b}
.sh2-card{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:10px 22px;padding:12px 16px;border-radius:14px;border:1px solid var(--line,#ffffff1a);background:var(--card,#0b111e)}.sh2-card.on{border-color:#e9b94955}.sh2-card.act{background:linear-gradient(135deg,#2a210a,#0b111e);border-color:#e9b949aa}
.sh2-cst{display:flex;align-items:center;gap:10px;min-width:210px}.sh2-cst div{display:flex;flex-direction:column}.sh2-cst small{color:var(--mut,#8c97b2);font-size:12px}
.sh2-kv{display:flex;flex-direction:column;gap:2px;font-size:13px}.sh2-kv span{color:var(--mut,#8c97b2);font-size:12px}.sh2-kv b.g{color:#f5d98b}.sh2-ca{margin-inline-start:auto;display:flex;gap:6px}
.sh2-sub{padding-inline-start:26px;opacity:.9}.sh2 h5{margin:14px 0 6px;font-size:13.5px;color:#f5d98b}
.sh2-pv{position:relative}
.sa2-cap{grid-column:1/-1;display:flex;align-items:center;gap:14px;justify-content:space-between;padding:12px 16px;border-radius:14px;border:1px solid #e9b94966;background:linear-gradient(135deg,#2a210a,#0b111e);margin:0 0 12px}.sa2-cap div{display:flex;flex-direction:column;gap:3px}.sa2-cap small{color:var(--mut,#8c97b2)}
.sa2-log{margin-bottom:14px}.sa2-log summary{cursor:pointer;padding:4px 0}.sa2-t{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}.sa2-t th,.sa2-t td{padding:6px 8px;border-bottom:1px solid #ffffff10;text-align:start}.sa2-t th{color:var(--mut,#8c97b2);font-weight:500}.sa2-t tr.sh td{color:#f5d98b}.sa2-t b.p{color:#4ade80}.sa2-t b.n{color:#f87171}
kbd{font:600 12px/1 ui-monospace,monospace;padding:3px 7px;border-radius:6px;background:#ffffff14;border:1px solid #ffffff26;direction:ltr;display:inline-block}
.sa2-mini{display:flex;gap:8px;margin:0 0 12px}
.sh2-modal .mbox,.hk2-modal .mbox{max-width:860px;width:94vw;max-height:90vh;overflow:auto}.hk2e-modal .mbox{max-width:560px;width:94vw}
.sh2,.hk2,.hk2e{display:flex;flex-direction:column;gap:12px}.sh2 h4{margin:8px 0 0;font-size:15px}
.sh2-main{display:flex;align-items:center;gap:14px;padding:14px;border-radius:14px;border:1px solid #ffffff1a;background:#ffffff06}.sh2-main.on{border-color:#e9b94988;background:linear-gradient(135deg,#2a210a,#0b111e)}.sh2-main div{display:flex;flex-direction:column}
.sh2-chips{display:flex;gap:6px;flex-wrap:wrap}.sh2-chips button,.sh2-styles>button{padding:8px 13px;border-radius:999px;border:1px solid #ffffff22;background:#ffffff08;color:inherit;cursor:pointer;font-size:13.5px}.sh2-chips button.on{background:#e9b949;color:#1a1405;border-color:#e9b949;font-weight:700}
.sh2-cus{display:flex;gap:8px}.sh2-cus.hid{display:none}.sh2-cus .inp{max-width:140px}
.sh2-ck{display:flex;gap:10px;align-items:flex-start;padding:6px 0;cursor:pointer}.sh2-ck span{display:flex;flex-direction:column;gap:2px}.sh2-ck small{color:var(--mut,#8c97b2);font-size:12.5px}
.sh2-adv{border:1px solid #ffffff14;border-radius:12px;padding:8px 12px}.sh2-adv summary{cursor:pointer;color:#a9c3ff}
.sh2-styles{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}@media(max-width:700px){.sh2-styles{grid-template-columns:repeat(2,1fr)}}.sh2-styles>button{border-radius:12px;display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 6px}.sh2-styles>button.on{border-color:#e9b949;background:#e9b94914}
.sh2-pv{height:44px;display:grid;place-items:center;font-size:13px}.sh2-pv .shb{font-size:13px}
.sh2-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px 16px}.sh2-grid label{display:flex;flex-direction:column;gap:5px;font-size:13px;color:var(--mut,#8c97b2)}@media(max-width:700px){.sh2-grid{grid-template-columns:1fr}}
.hk2-top{display:flex;gap:14px;flex-wrap:wrap;align-items:center}.hk2-sets{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-inline-start:auto}.hk2-sets .inp{width:auto}
.hk2-desk{padding:10px 14px;border-radius:12px;background:#3d7bff12;border:1px solid #3d7bff44;font-size:13.5px;line-height:1.7}.hk2-desk.on{background:#22c55e12;border-color:#22c55e55}.hk2-desk a{color:#9bb8ff}
.hk2-board{display:flex;gap:16px;direction:ltr;overflow:auto;padding:12px;border-radius:14px;background:#05070d;border:1px solid #ffffff14}.hk2-main,.hk2-num{display:flex;flex-direction:column;gap:5px}.hk2-num{padding-left:14px;border-left:1px solid #ffffff14}
.hk2-row{display:flex;gap:5px}.hk2-row:nth-child(3){padding-left:18px}.hk2-row:nth-child(4){padding-left:28px}.hk2-row:nth-child(5){padding-left:44px}.hk2-num .hk2-row{padding-left:0!important}
.hk2-k{position:relative;width:46px;height:46px;border-radius:8px;border:1px solid #ffffff1f;background:linear-gradient(180deg,#151c2c,#0c111d);color:#c9d2e6;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;box-shadow:0 2px 0 #00000080;padding:2px}
.hk2-k b{font-size:12.5px}.hk2-k small{font-size:9.5px;line-height:1.1;max-width:100%;overflow:hidden;white-space:nowrap;direction:ltr;unicode-bidi:isolate}.hk2-k:hover{border-color:#ffffff55}
.hk2-k.set{border-color:var(--kc);background:linear-gradient(180deg,color-mix(in srgb,var(--kc) 38%,#0c111d),#0c111d);color:#fff;box-shadow:0 0 12px -4px var(--kc),0 2px 0 #00000080}
.hk2-k em{position:absolute;top:2px;right:3px;font-style:normal;font-size:9px;background:#a855f7;color:#fff;border-radius:6px;padding:0 4px}
.hk2-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;color:var(--mut,#8c97b2)}.hk2-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline-end:5px;vertical-align:-1px}
.hk2-list{display:flex;flex-direction:column;gap:6px}.hk2-r{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;background:#ffffff06;border:1px solid #ffffff12;border-inline-start:3px solid var(--kc)}.hk2-r.off{opacity:.5}.hk2-r.conf{border-color:#ef4444}
.hk2-r kbd{min-width:70px;text-align:center}.hk2-d{flex:1;display:flex;flex-direction:column;gap:2px}.hk2-d small{font-size:12px;color:var(--mut,#8c97b2)}small.bad{color:#f87171!important}small.warn{color:#fbbf24!important}small.info{color:#93c5fd!important}
.hk2e-step{display:flex;gap:12px;align-items:flex-start}.hk2e-step>span{flex:none;width:28px;height:28px;border-radius:50%;background:#3d7bff;color:#fff;display:grid;place-items:center;font-weight:700}.hk2e-step>div{flex:1;display:flex;flex-direction:column;gap:6px}
.hk2e-cap{padding:14px;border-radius:12px;border:2px dashed #ffffff33;background:#ffffff06;color:inherit;cursor:pointer;font-size:14px}.hk2e-cap.rec{border-color:#ef4444;color:#fca5a5;animation:hk2rec 1s infinite}@keyframes hk2rec{50%{border-color:#ef444455}}.hk2e-cap kbd{font-size:16px;padding:6px 12px}
.hk2-ws{display:grid;grid-template-columns:1fr 1fr;gap:0 10px;max-height:200px;overflow:auto}
#hk2-toasts{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none}
.hk2-t{display:flex;align-items:center;gap:10px;padding:9px 14px;border-radius:12px;background:#0b111ef2;border:1px solid #22c55e88;color:#fff;font-size:14px;box-shadow:0 10px 30px #000a;transition:opacity .4s,transform .4s}.hk2-t.no{border-color:#e9b949aa}.hk2-t.out{opacity:0;transform:translateY(-8px)}
`; document.head.appendChild(st) })();
