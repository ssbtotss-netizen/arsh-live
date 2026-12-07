/* ====== V28 — THE DESKTOP ERA (لوحة التحكم)
   • نظام الإصدارات: كشف النسخة القديمة المفتوحة وتحديثها تلقائياً (بدون مسح بيانات المتصفح)
   • نافذة «تحميل بطوط ستريم للويندوز» ببيانات آخر إصدار حقيقي (الإصدار، الحجم، التاريخ)
   • نافذة الترحيب بالإصدار: مرة واحدة لكل إعلان
   • تطبيق ويندوز: إبلاغ رقم الإصدار + حالة البث (حتى لا يعيد التشغيل للتحديث أثناء بث بدون موافقة) ====== */
const V28_WIN='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M3 5.1 10.4 4v7.2H3zm8.3-1.2L21 2.5v8.7h-9.7zM3 12.2h7.4v7.2L3 18.3zm8.3 0H21v8.8l-9.7-1.4z"/></svg>';
const V28_DL='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>';
/* رقم بناء هذه النسخة: من رابط الحزمة نفسها (?v=<commit>) */
const V28_BUILD=(()=>{ try{ const s=document.currentScript&&document.currentScript.src; return s?new URL(s).searchParams.get("v")||"":"" }catch(e){ return "" } })();
let V28_REL=null, V28_RELAT=0;
async function v28Rel(force){ if(!CFG) return null; if(!force&&V28_REL&&Date.now()-V28_RELAT<300000) return V28_REL; try{ const r=await fetch("/api/release",{cache:"no-store"}); if(r.ok){ V28_REL=await r.json(); V28_RELAT=Date.now() } }catch(e){} return V28_REL }

/* ---------- كشف الإصدار القديم ---------- */
let v28Stale=false;
async function v28Check(){ const R0=await v28Rel(true); if(!R0||!R0.platform||!V28_BUILD||!R0.platform.build||R0.platform.build==="dev") return; if(R0.platform.build===V28_BUILD) return;
 v28Stale=true; if(document.hidden) return v28Reload(); // التبويب بالخلفية: تحديث صامت
 if(!document.getElementById("v28-upd")){ const b=document.createElement("div"); b.id="v28-upd"; b.innerHTML=`<span>✨ نزل تحديث جديد للمنصة (${esc(R0.platform.version)})</span><button class="btn sm pri" data-v28reload>تحديث الآن</button><small>يتحدث تلقائياً لما تنتقل لتبويب ثاني</small>`; document.body.appendChild(b) } }
function v28Reload(){ try{ save&&save() }catch(e){} try{ saveRoomNow&&saveRoomNow() }catch(e){} setTimeout(()=>location.reload(),400) }
document.addEventListener("visibilitychange",()=>{ if(document.hidden&&v28Stale) v28Reload(); else if(!document.hidden) v28Check() });
setInterval(v28Check,5*60000);

/* ---------- نافذة التحميل ---------- */
const V28_FEATS=[["⌨️","اختصارات البث أثناء اللعب","للسابثون والحماية والأليرتات والأصوات والطبقات والأغاني"],["💬","الشات الموحد فوق الألعاب","نافذة شفافة مع وضع اللعب"],["🔐","نفس حسابك ونفس إعداداتك","تسجيل دخول ومزامنة كاملة"],["🕐","بجانب ساعة ويندوز","يصغر وتبقى الاختصارات شغالة، وتشغيل تلقائي اختياري"],["🔄","تحديث تلقائي آمن","تحقق SHA-512، وما يعيد التشغيل أثناء البث إلا بموافقتك"],["🔗","روابط OBS وTikTok LIVE Studio","نفس الروابط — تنسخها بضغطة"]];
async function v28WinOpen(){ const m=modal(`<div class="v28w"><div class="mut small" style="padding:30px;text-align:center">جاري جلب آخر إصدار…</div></div>`); m.classList.add("v28w-modal"); const R0=await v28Rel(); const D=R0&&R0.desktop;
 const box=m.querySelector(".v28w"); if(!box) return; const ok=D&&D.ok;
 box.innerHTML=`<div class="row" style="justify-content:space-between;align-items:center"><div class="row" style="gap:10px;align-items:center"><img src="/logo-160.png" alt="" width="40" height="40" onerror="this.remove()"><div><h3 style="margin:0">B6O6 Streaming Desktop</h3><small class="mut">بطوط ستريم لويندوز 10 / 11 — 64 بت</small></div></div><button class="btn sm" data-close>✕</button></div>
 <p class="v28w-q">«كل أدوات بثك في برنامج واحد، تحكم ببثك وأنت تلعب بدون ما تطلع من اللعبة.»</p>
 <div class="v28w-g"><figure><div class="v28w-win"><div><span>بطوط ستريم — B6O6 Streaming</span><span>— ▢ ✕</span></div><img src="/desktop/preview.png" alt="واجهة البرنامج" onerror="this.parentElement.parentElement.style.display='none'"></div><figcaption class="mut small">البرنامج يفتح نفس لوحة تحكمك في نافذة مستقلة.</figcaption></figure>
 <div>${ok?`<div class="v28w-meta"><span>الإصدار<b dir="ltr">${esc(D.version)}</b></span><span>الحجم<b dir="ltr">${(D.size/1048576).toFixed(1)} MB</b></span><span>آخر تحديث<b>${new Date(D.date).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn",{dateStyle:"medium"})}</b></span></div>
  <a class="v28w-dl" href="${esc(D.url)}">${V28_WIN} تحميل بطوط ستريم للويندوز ${V28_DL}</a>`:`<div class="q71-warn">${CFG?"تعذر جلب آخر إصدار الآن — جرّب بعد قليل.":"معلومات الإصدار تظهر داخل المنصة."} <a class="btn sm" href="/download" target="_blank" rel="noopener">صفحة التحميل</a></div>`}
  <div class="v28w-f">${V28_FEATS.map(([i,t,d])=>`<div><i>${i}</i><span><b>${t}</b><small>${d}</small></span></div>`).join("")}</div></div></div>
 <div class="v28w-g2"><div><b>متطلبات التشغيل</b><ul><li>Windows 10 أو 11 — 64 بت</li><li>اتصال بالإنترنت وحساب بطوط ستريم</li><li>الشات فوق اللعبة: وضع النافذة أو ملء الشاشة بدون حواف</li></ul></div>
 <div><b>طريقة التثبيت</b><ol><li>افتح الملف بعد التحميل.</li><li>لو ظهر «Windows protected your PC» اضغط More info ← Run anyway (البرنامج غير موقّع رقمياً بعد).</li><li>ثبّت وسجّل دخولك — كل إعداداتك موجودة.</li></ol></div></div>` }

/* ---------- نافذة الترحيب بالإصدار (مرة واحدة لكل إعلان) ---------- */
async function v28Welcome(){ if(!CFG||location.hash==="#float") return; const R0=await v28Rel(); const A=R0&&R0.ann; if(!A||!A.active||!A.id) return; S.relAnn=A; if(S.settings.seenRel===A.id) return;
 S.settings.seenRel=A.id; save(); // يُسجّل فور الظهور: لا يتكرر مع كل تسجيل دخول أو تحديث
 const m=modal(`<div class="v28h"><div class="v28h-top"><img src="/logo-160.png" alt="" width="64" height="64" onerror="this.remove()"><h2>${esc(A.title)}</h2>${String(A.text||"").split("\n").filter(Boolean).map(p=>`<p>${esc(p)}</p>`).join("")}</div>
  <ul class="v28h-n" hidden>${(A.notes||[]).map(n=>`<li>${esc(n)}</li>`).join("")}</ul>
  <div class="v28h-b"><button class="btn pri lg" data-v28h="explore">استكشف التحديث</button><button class="btn lg" data-v28h="new">وش الجديد؟</button>${window.b6o6Desktop?"":`<button class="btn win28 lg" data-v28h="win">${V28_WIN} تحميل نسخة Windows</button>`}<button class="btn lg" data-v28h="later">لاحقاً</button></div></div>`); m.classList.add("v28h-modal") }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-v28win],[data-v28h],[data-v28reload]"); if(!b) return; e.stopImmediatePropagation(); e.preventDefault(); const d=b.dataset;
 if(d.hasOwnProperty("v28reload")) return v28Reload();
 if(d.hasOwnProperty("v28win")) return v28WinOpen();
 if(d.v28h==="new"){ const u=b.closest(".v28h").querySelector(".v28h-n"); u.hidden=!u.hidden; b.textContent=u.hidden?"وش الجديد؟":"إخفاء الجديد"; return }
 const m=b.closest(".modal"); if(m) m.remove();
 if(d.v28h==="win") return v28WinOpen(); if(d.v28h==="explore"){ const pg=(S.relAnn&&S.relAnn.page)||"home"; go(pg); setTimeout(()=>{ const n=document.querySelector("#nav"); n&&n.classList.add("v28-glow"); setTimeout(()=>n&&n.classList.remove("v28-glow"),2600) },300) } },true);

/* ---------- زر التحميل في إعدادات الحساب ---------- */
const _renderPage28=renderPage; renderPage=function(soft){ _renderPage28(soft); const pg=document.getElementById("pg"); if(!pg) return;
 if((S.page==="account"||S.page==="settings")&&!pg.querySelector(".v28-acc")&&!window.b6o6Desktop){ const h=pg.querySelector(".t71-row")||pg.querySelector(".top"); const html=`<div class="card v28-acc"><div>${V28_WIN}<span><b>بطوط ستريم للويندوز</b><small class="mut">اختصارات أثناء اللعب، الشات فوق الألعاب، وتحديث تلقائي — بنفس حسابك.</small></span></div><button class="btn win28" data-v28win>${V28_WIN} تحميل بطوط ستريم للويندوز</button></div>`; h?h.insertAdjacentHTML("afterend",html):pg.insertAdjacentHTML("afterbegin",html) } };

/* ---------- تطبيق ويندوز: رقم الإصدار + حالة البث ---------- */
(function v28Desk(){ let n=0; const t=setInterval(()=>{ n++; const D=window.b6o6Desktop; if(!D){ if(n>20) clearInterval(t); return } clearInterval(t);
 const v=D.state&&D.state.version; if(CFG&&v) fetch("/api/release",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({desktop:String(v)})}).catch(()=>{});
 if(typeof D.setLive==="function") setInterval(()=>{ try{ D.setLive(!!(typeof TK!=="undefined"&&TK&&TK.state==="connected")||(R.C&&R.C.subathon&&R.C.subathon.status==="running")) }catch(e){} },10000) },500) })();

(function v28Boot(){ let n=0; const t=setInterval(()=>{ n++; if(S&&S.settings&&document.getElementById("pg")){ clearInterval(t); setTimeout(v28Welcome,1500); setTimeout(v28Check,20000) } if(n>60) clearInterval(t) },250) })();
(function(){ const st=document.createElement("style"); st.id="v28-css"; st.textContent=`
.btn.win28{display:inline-flex;align-items:center;gap:9px;background:linear-gradient(180deg,#1f6feb,#1556c4)!important;border-color:#4c8dff!important;color:#fff!important}
#v28-upd{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:9998;display:flex;align-items:center;gap:12px;padding:10px 16px;border-radius:14px;background:#0b111ef5;border:1px solid #3d7bff88;color:#fff;box-shadow:0 16px 40px #000b;font-size:14px}#v28-upd small{color:#8c97b2}
.v28w-modal .mbox{max-width:980px;width:95vw;max-height:92vh;overflow:auto}.v28w{display:flex;flex-direction:column;gap:14px}
.v28w-q{font-size:17px;line-height:1.8;margin:0;color:#dbe4f8}
.v28w-g{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:18px;align-items:start}@media(max-width:820px){.v28w-g,.v28w-g2{grid-template-columns:1fr!important}}
.v28w-g figure{margin:0}.v28w-win{border-radius:12px;overflow:hidden;border:1px solid #ffffff26;box-shadow:0 20px 50px -16px #000}.v28w-win>div{display:flex;justify-content:space-between;padding:6px 10px;background:#0d1322;font-size:11.5px;color:#8c97b2}.v28w-win img{display:block;width:100%}
.v28w-meta{display:flex;gap:16px;flex-wrap:wrap;margin-bottom:12px}.v28w-meta span{display:flex;flex-direction:column;font-size:12.5px;color:#8c97b2}.v28w-meta b{font-size:16px;color:#fff}
.v28w-dl{display:flex;align-items:center;justify-content:center;gap:12px;padding:15px 20px;border-radius:14px;background:linear-gradient(180deg,#2b7cff,#1556c4);border:1px solid #5b98ff;color:#fff!important;font-weight:800;font-size:17px;text-decoration:none;box-shadow:0 14px 30px -12px #1f6febcc}
.v28w-f{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}.v28w-f>div{display:flex;gap:9px;padding:10px;border-radius:12px;background:#ffffff06;border:1px solid #ffffff10}.v28w-f i{font-style:normal;font-size:18px}.v28w-f span{display:flex;flex-direction:column;gap:2px}.v28w-f b{font-size:13.5px}.v28w-f small{font-size:12px;color:#8c97b2}
.v28w-g2{display:grid;grid-template-columns:1fr 1fr;gap:14px}.v28w-g2>div{padding:14px;border-radius:12px;background:#ffffff06;border:1px solid #ffffff10;font-size:13.5px;line-height:1.9}.v28w-g2 ul,.v28w-g2 ol{margin:6px 0 0;padding-inline-start:20px}
.v28h-modal .mbox{max-width:620px;width:94vw}.v28h{display:flex;flex-direction:column;gap:14px}.v28h-top{text-align:center}.v28h-top h2{margin:8px 0;font-size:26px}.v28h-top p{margin:0 0 4px;line-height:1.9;color:#dbe4f8;font-size:15.5px}
.v28h-n{margin:0;padding-inline-start:22px;line-height:2;color:#c9d2e6;font-size:14px}.v28h-b{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.v28-acc{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:14px;flex-wrap:wrap}.v28-acc>div{display:flex;gap:12px;align-items:center}.v28-acc>div>svg{width:30px;height:30px;color:#4c8dff}.v28-acc span{display:flex;flex-direction:column}
#nav.v28-glow{box-shadow:inset 0 0 0 2px #3d7bff88;transition:box-shadow .4s}
`; document.head.appendChild(st) })();
