/* ====== صفحة «الأهداف»: المتابعة · أحبني · الهدايا · الإعجابات — شكل جاهز أو «صمّم بنفسك» من صورة ====== */
const GOAL_ORDER=["follow","love","gifts","likes"];
function goalW(src){ const l=kitLay(); let w=l.widgets.find(x=>x.type==="kit"&&x.kind==="goal"&&x.gSrc===src); S.goalV=S.goalV||{};
 if(!w) w=S.goalV[src]||(S.goalV[src]=Object.assign(newWidget("kit",{kind:"goal",...kitDefaults("goal"),gSrc:src,gTarget:src==="likes"?10000:src==="gifts"?1000:src==="love"?50:100,gStep:src==="likes"?10000:src==="gifts"?1000:src==="love"?50:100,color:{follow:"#22c55e",love:"#ff3d71",gifts:"#f6c94a",likes:"#4d8dff"}[src],x:0,y:0,w:1,h:1,name:GOAL_SRC[src].label}),{visible:true})); return w }
function goalsHTML(){ return head("🎯 الأهداف","أهداف حيّة للمتابعة و«أحبني» والهدايا والإعجابات — اختر الشكل أو «صمّم بنفسك» من صورة ترفعها، والهدف يتعبى من بيانات البث الحقيقية.")+
 `<div class="kit-grid">${GOAL_ORDER.map(src=>{ const w=goalW(src); return `<div class="kit-card" data-goalcard="${src}"><div class="kit-hd"><span class="kit-ic">${GOAL_SRC[src].icon}</span><b>${esc(GOAL_SRC[src].label)}</b></div>
  <div class="kit-pv" data-goalpv="${src}"></div>
  <div class="kit-ft"><button class="btn sm" data-gx="cfg" data-s="${src}">⚙️</button><button class="btn sm pri" data-gx="save" data-s="${src}">💾 حفظ</button>
   <select class="inp kit-sel" data-gshape="${src}" title="اختر شكل">${GOAL_SHAPES.map(([v,n])=>`<option value="${v}" ${(w.gShape||"bar")===v?"selected":""}>${esc(n)}</option>`).join("")}</select>
   <label class="btn sm" title="ارفع صورة PNG شفافة — تتعبى من تحت لفوق">🖌️ صمّم بنفسك<input type="file" accept="image/png,image/webp,image/gif,image/jpeg" data-gupload="${src}" hidden></label>
   <button class="btn sm" data-gx="demo" data-s="${src}" title="تجربة 12 ثانية">▶</button>
   <input class="inp kit-url" readonly value="${esc(kitURL(w))}" placeholder="اضغط «حفظ» أو «نسخ» لإنشاء الرابط" data-gurl="${src}"><button class="btn sm" data-gx="copy" data-s="${src}">نسخ</button></div></div>` }).join("")}</div>
 <p class="mut small" style="margin-top:10px">ℹ️ «أحبني» يحسب هدية Heart Me فقط. «ابدأ من الصفر» في الإعدادات يخلي الهدف يبدأ من الحين بدون ما يمسح أي بيانات.</p>` }
let gIO=null;
function goalsMount(){ if(gIO) gIO.disconnect(); gIO=new IntersectionObserver(es=>es.forEach(e=>{ const h=e.target; if(e.isIntersecting) goalMountPv(h); else kitUnmountPv(h) }),{rootMargin:"100px"}); document.querySelectorAll("[data-goalpv]").forEach(h=>gIO.observe(h)) }
function goalMountPv(h){ if(h.__v) return h.__v; return rkStage(h,goalW(h.dataset.goalpv),960,420) }
function goalRemount(src){ const h=document.querySelector(`[data-goalpv="${src}"]`); if(h){ kitUnmountPv(h); goalMountPv(h) } const u=document.querySelector(`[data-gurl="${src}"]`); if(u) u.value=kitURL(goalW(src)) }
function goalCfgOpen(src){ const w=goalW(src), raw=goalRaw(src,R.D), now=Math.max(0,raw-(+w.gBase||0));
 const m=modal(`<div class="kit-modal" data-goalmodal="${src}"><div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">⚙️ ${esc(GOAL_SRC[src].label)}</h3><button class="btn sm" data-close>✕</button></div>
  <div class="kit-cfg2"><div class="kit-f"><label>العنوان</label><input class="inp" data-gf="gTitle" maxlength="40" value="${esc(w.gTitle||"")}" placeholder="${esc(GOAL_SRC[src].title)}"></div>
  <div class="kit-f"><label>الهدف</label><input class="inp" type="number" min="1" max="100000000" data-gf="gTarget" value="${+w.gTarget||100}" style="width:110px"></div>
  <div class="kit-f"><label>اللون</label><input type="color" data-gf="color" value="${esc(w.color||"#22c55e")}"></div>
  <div class="kit-f"><label>الاتجاه</label><select class="inp" data-gf="dir"><option value="rtl" ${w.dir!=="ltr"?"selected":""}>يمين</option><option value="ltr" ${w.dir==="ltr"?"selected":""}>يسار</option></select></div>
  <div class="kit-f"><label>عند الوصول</label><select class="inp" data-gf="gAuto"><option value="1" ${w.gAuto!==false?"selected":""}>يرتفع الهدف تلقائياً</option><option value="0" ${w.gAuto===false?"selected":""}>يبقى مكتمل ✓</option></select></div>
  <div class="kit-f"><label>مقدار الزيادة</label><input class="inp" type="number" min="1" max="100000000" data-gf="gStep" value="${+w.gStep||+w.gTarget||100}" style="width:110px"></div>
  <div class="kit-f"><label>نوع الخط</label><select class="inp" data-gf="font">${KIT_FONTS.map(([v,t])=>`<option value="${esc(v)}" ${(w.font||"")===v?"selected":""}>${esc(t)}</option>`).join("")}</select></div>
  <div class="kit-f"><label>إظهار الوحدة</label><select class="inp" data-gf="gShowNum"><option value="1" ${w.gShowNum!==false?"selected":""}>نعم</option><option value="0" ${w.gShowNum===false?"selected":""}>لا</option></select></div></div>
  <div class="row" style="gap:8px;align-items:center"><span class="mut small">الحالي: <b>${now.toLocaleString("en-US")}</b> (من بيانات البث)</span><button class="btn sm" data-gx="zero" data-s="${src}">↺ ابدأ من الصفر</button>${w.gImg?`<button class="btn sm" data-gx="noimg" data-s="${src}">🗑️ احذف صورتي</button>`:""}</div>
  <div class="row" style="gap:8px;margin-top:12px"><button class="btn pri" data-gx="cfgsave" data-s="${src}">💾 حفظ</button><button class="btn" data-close>إغلاق</button></div></div>`); m.classList.add("goal-m") }
function goalCommit(src,patch,msg){ const w=goalW(src); Object.assign(w,patch); if(!kitReal(w)) return false; kitPush(); goalRemount(src); if(msg) toast(msg); return true }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-gx]"); if(!b) return; const src=b.dataset.s, a=b.dataset.gx, w=goalW(src);
 if(a==="cfg") return goalCfgOpen(src);
 if(a==="save") return goalCommit(src,{},"✓ حُفظ — "+GOAL_SRC[src].label);
 if(a==="copy"){ if(!kitIsReal(w)&&!kitReal(w)) return; goalRemount(src); return copy(overlayURL(kitLay(),w.id)) }
 if(a==="demo"){ send({t:"kitdemo",wid:w.id,ev:{type:"goaldemo",user:{name:"demo"}}}); return toast("▶ تجربة 12 ثانية — الهدف يتعبى بأرقام وهمية لا تُحفظ") }
 if(a==="zero"){ const raw=goalRaw(src,R.D); document.querySelector(".goal-m")&&document.querySelector(".goal-m").remove(); return goalCommit(src,{gBase:raw},"↺ الهدف يبدأ من الصفر الحين (البيانات ما انمسحت)") }
 if(a==="noimg"){ document.querySelector(".goal-m")&&document.querySelector(".goal-m").remove(); return goalCommit(src,{gImg:"",gShape:"bar"},"🗑️ حُذفت الصورة") }
 if(a==="cfgsave"){ const box=b.closest("[data-goalmodal]"), p={}; box.querySelectorAll("[data-gf]").forEach(i=>{ const f=i.dataset.gf; let v=i.value; if(f==="gTarget"||f==="gStep") v=Math.max(1,Math.min(1e8,Math.round(+v||1))); if(f==="gAuto"||f==="gShowNum") v=v==="1"; if(f==="gTitle") v=v.trim().slice(0,40); p[f]=v }); box.closest(".modal").remove(); return goalCommit(src,p,"✓ حُفظ — "+GOAL_SRC[src].label) } });
document.addEventListener("change",e=>{ const t=e.target; if(!t.dataset) return;
 if(t.dataset.gshape){ const src=t.dataset.gshape, w=goalW(src); if(t.value==="image"&&!w.gImg){ toast("ارفع صورتك من «🖌️ صمّم بنفسك»"); t.value=w.gShape||"bar"; return } return goalCommit(src,{gShape:t.value},"✓ تغيّر الشكل") }
 if(t.dataset.gupload){ const src=t.dataset.gupload, f=t.files&&t.files[0]; if(!f) return; if(!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) return toast("الصيغ المسموحة: PNG / JPG / WEBP / GIF"); if(f.size>300*1024) return toast("الصورة أكبر من 300KB — صغّرها شوي");
  const r=new FileReader(); r.onload=()=>{ goalCommit(src,{gImg:String(r.result),gShape:"image"},"🖌️ صارت صورتك شكل الهدف — تتعبى من تحت لفوق"); const sel=document.querySelector(`[data-gshape="${src}"]`); if(sel) sel.value="image" }; r.readAsDataURL(f) } });
