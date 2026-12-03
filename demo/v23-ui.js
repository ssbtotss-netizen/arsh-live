/* ====== V23 — واجهة القوانين المتبدلة تلقائياً: الإعدادات داخل لوحة القوانين + مكتبة «قوانين السابثون المتبدلة» + الربط أسفل المؤقت ====== */
const RR_FONTS=[["","خط التصميم"],["Readex Pro","Readex Pro"],["Alexandria","Alexandria"],["Changa","Changa"],["Cairo","Cairo"],["Tajawal","Tajawal"],["Amiri","Amiri — عربي فاخر"],["IBM Plex Sans Arabic","IBM Plex Arabic"]];
function rrRulesAll(w){ try{ return rbItems({...w,maxRules:0,hideKinds:[]},R.C.subathon) }catch(e){ return [] } }
function rrPropsHTML(w){ const id=w.id, all=rrRulesAll(w), ids=Array.isArray(w.rrIds)&&w.rrIds.length?w.rrIds:all.map(x=>x.id), on=new Set(ids), D=w.rrDurs||{}, base=+w.rrDur||5;
 const ordered=[...ids.map(i=>all.find(x=>x.id===i)).filter(Boolean),...all.filter(x=>!on.has(x.id))];
 const sel=(f,l,L,v)=>`<div class="fld" style="margin:0"><label>${l}</label><select class="inp" data-rrf="${f}" data-wid="${id}">${L.map(([k,t])=>`<option value="${esc(k)}" ${String(v??"")===String(k)?"selected":""}>${esc(t)}</option>`).join("")}</select></div>`;
 const col=(f,l)=>`<div class="fld" style="margin:0"><label>${l}</label><div class="row" style="gap:4px"><input type="color" data-rrf="${f}" data-wid="${id}" value="${/^#[0-9a-f]{6}$/i.test(w[f]||"")?w[f]:"#ffffff"}">${w[f]?`<button class="btn xs" data-rrclr="${f}" data-wid="${id}" title="لون التصميم">↺</button>`:`<span class="mut small">تصميم</span>`}</div></div>`;
 const rs=(f,l,a,b,st,v,fm)=>`<div class="fld" style="margin:0"><label>${l} <b class="mut">${fm(v)}</b></label><input type="range" min="${a}" max="${b}" step="${st}" value="${v}" data-rrf="${f}" data-wid="${id}"></div>`;
 const ck=(f,l,v)=>`<label class="row small" style="gap:6px"><input type="checkbox" data-rrf="${f}" data-wid="${id}" ${v?"checked":""}> ${l}</label>`;
 return `<div class="rrp"><div class="rrp-h"><b>🔁 القوانين المتبدلة تلقائياً</b><span class="mut small">القوانين والقيم من إعدادات السابثون الفعلية — التبديل متزامن في كل نسخ البث</span></div>
 <div class="grid g2" style="gap:8px">${sel("rrDesign","التصميم",RR_DESIGNS.map(d=>[d.id,d.n+". "+d.name]),w.rrDesign||RR_DESIGNS[0].id)}<div class="fld" style="margin:0;align-self:end"><button class="btn sm" data-rrlib="${id}">🎨 مكتبة القوانين المتبدلة (${RR_DESIGNS.length})</button></div>
 ${sel("rrCount","طريقة العرض",RR_COUNTS,w.rrCount||1)}${sel("rrOrder","التبديل",[["seq","بالترتيب"],["random","عشوائي"]],w.rrOrder||"seq")}</div>
 <p class="mut small" style="margin:4px 0">لعرض جميع القوانين بالطريقة التقليدية اختر وضع «الكل» من القائمة أعلاه.</p>
 <div class="fld"><label>مدة ظهور كل قانون</label><div class="row" style="gap:4px;flex-wrap:wrap">${RR_DURS.map(s=>`<button class="btn xs ${base===s?"on":""}" data-rrdur="${s}" data-wid="${id}">${s} ث</button>`).join("")}<input class="inp" type="number" min="1" max="600" step="1" style="width:80px" data-rrf="rrDur" data-wid="${id}" value="${base}" title="مدة مخصصة بالثواني"></div></div>
 <div class="grid g2" style="gap:8px">${sel("rrTr","حركة الانتقال",[["","حركة التصميم"],...RR_TRANS],w.rrTr||"")}${rs("rrSpeed","سرعة حركة الانتقال",.3,3,.1,+w.rrSpeed||1,v=>"×"+v)}</div>
 <div class="fld"><label>القوانين الظاهرة وترتيبها — اسحب ⠿ لتغيير الترتيب، ومدة خاصة لكل قانون (اختياري)</label><div class="rrp-list" data-rrlist="${id}">${ordered.length?ordered.map(it=>`<div class="rrp-it ${on.has(it.id)?"":"off"}" draggable="true" data-rrit="${esc(it.id)}"><span class="rrp-drag">⠿</span><input type="checkbox" data-rron="${esc(it.id)}" data-wid="${id}" ${on.has(it.id)?"checked":""}><span>${esc(it.icon||"")} ${esc(it.what)}</span><b class="mut small">${esc(rrTime(it.ms))}</b><select class="inp" data-rrd1="${esc(it.id)}" data-wid="${id}" style="width:auto;margin-inline-start:auto"><option value="">المدة العامة</option>${RR_DURS.map(s=>`<option value="${s}" ${+D[it.id]===s?"selected":""}>${s} ث</option>`).join("")}</select></div>`).join(""):`<div class="mut small">لا توجد قوانين مفعّلة في السابثون بعد.</div>`}</div></div>
 <div class="row" style="gap:12px;flex-wrap:wrap">${ck("rrHit","⚡ إظهار القانون فور وصول الدعم مع الوقت المضاف فعلياً",w.rrHit!==false)}${w.rrHit!==false?sel("rrHitSec","مدة إظهاره",[[3,"3 ث"],[4,"4 ث"],[5,"5 ث"],[8,"8 ث"]],w.rrHitSec||4):""}</div>
 <h4>التخصيص</h4><div class="grid g3" style="gap:8px">${col("nameColor","لون اسم القانون")}${col("timeColor","لون مدة الزيادة/النقصان")}${col("rrBg","لون الخلفية")}${col("rrFrame","لون الإطار")}${sel("rrFont","نوع الخط",RR_FONTS,w.rrFont||"")}
 ${rs("fontScale","حجم الخط",.5,2,.05,+w.fontScale||1,v=>"×"+v)}${rs("iconScale","حجم صورة الهدية",.5,2.5,.05,+w.iconScale||1,v=>"×"+v)}${sel("rrIconSide","موقع الأيقونة",[["r","يمين"],["l","يسار"]],w.rrIconSide||"r")}${rs("rrOp","الشفافية",.1,1,.05,w.rrOp!=null&&w.rrOp!==""?+w.rrOp:1,v=>Math.round(v*100)+"%")}</div>
 <div class="row" style="gap:12px;flex-wrap:wrap;margin-top:6px">${ck("rrShowIc","إظهار الأيقونة",w.showImg!==false)}${ck("rrTextOnly","كتابة فقط بخلفية شفافة 100%",!!w.rrTextOnly)}${ck("rrDeco","الخطوط والزخارف",w.rrDeco!==false)}</div>
 <p class="mut small">عرض الشريط وارتفاعه: اسحب أطراف العنصر في الاستوديو.</p>
 <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm" data-rrck="${id}">🎨 تناسق الألوان</button><button class="btn sm" data-rrsnap="${id}">⏳ ربط أسفل مؤقت السابثون</button><button class="btn sm" data-rrtest="${id}">🎁 تجربة إظهار قانون عند الدعم</button></div></div>` }
function rrSave(w){ save(); pushLayout(); try{ refreshView(w) }catch(e){} renderPage(true) }
function rrIdsOf(w){ return Array.isArray(w.rrIds)&&w.rrIds.length?[...w.rrIds]:rrRulesAll(w).map(x=>x.id) }
/** ربط أسفل المؤقت: نفس العرض ومحاذاة تحته مباشرة، وتصميم بنفس الخامة */
const RR_MATCH={g0:"rr_goldBar",g1:"rr_glassBar",g2:"rr_velvet",g3:"rr_twinLines",g4:"rr_capsule",g5:"rr_cinema"};
function rrSnap(w){ const l=L(), t=l.widgets.find(x=>x.type==="subathon"&&x.id===S.saW)||l.widgets.find(x=>x.type==="subathon"); if(!t){ toast("أضف مؤقت سابثون أولاً"); return false }
 w.x=t.x; w.w=t.w; w.h=Math.max(.05,Math.min(.14,t.h*.42)); w.y=Math.min(1-w.h,t.y+t.h+.004); w.pos="custom"; w.rrAttach=t.id; const sd=(typeof ST_BY_ID!=="undefined"&&ST_BY_ID[t.design])||null; if(sd&&RR_MATCH[sd.grp]&&!w.rrPicked) w.rrDesign=RR_MATCH[sd.grp]; return true }
function rrNewWidget(extra){ const w=addWidget("srules",{mode:"rrot",rrDesign:RR_DESIGNS[0].id,rrCount:1,rrDur:5,title:"",showTitle:false,w:.5,h:.08,...(extra||{})}); return w }
document.addEventListener("change",e=>{ const t=e.target, d=t.dataset||{}; if(!d.wid||!(d.rrf||d.rron||d.rrd1)) return; const w=findW(d.wid); if(!w) return;
 if(d.rrf){ const f=d.rrf; let v=t.type==="checkbox"?t.checked:t.value; if(f==="rrShowIc"){ w.showImg=!!v; w.noImg=!v } else if(["rrCount","rrDur","rrSpeed","fontScale","iconScale","rrOp","rrHitSec"].includes(f)) w[f]=+v; else if(f==="rrDesign"){ w.rrDesign=v; w.rrPicked=true } else w[f]=v; return rrSave(w) }
 if(d.rron){ const all=rrRulesAll(w).map(x=>x.id); let ids=rrIdsOf(w); if(t.checked){ if(!ids.includes(d.rron)) ids.push(d.rron) } else ids=ids.filter(x=>x!==d.rron); w.rrIds=ids.length===all.length&&ids.every((x,i)=>x===all[i])?[]:ids; if(!ids.length) w.rrIds=["__none__"]; return rrSave(w) }
 if(d.rrd1){ const D={...(w.rrDurs||{})}; if(t.value) D[d.rrd1]=+t.value; else delete D[d.rrd1]; w.rrDurs=D; return rrSave(w) } },true);
document.addEventListener("input",e=>{ const t=e.target, d=t.dataset||{}; if(!d.rrf||t.type!=="range"&&t.type!=="color") return; const w=findW(d.wid); if(!w) return; w[d.rrf]=t.type==="range"?+t.value:t.value; save(); try{ refreshView(w) }catch(_){} const b=t.closest(".fld")&&t.closest(".fld").querySelector("label b"); if(b&&t.type==="range") b.textContent=d.rrf==="rrOp"?Math.round(t.value*100)+"%":"×"+t.value },true);
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-rrdur],[data-rrclr],[data-rrlib],[data-rrck],[data-rrsnap],[data-rrtest],[data-rruse],[data-rrfav],[data-rrlink],[data-rradd],[data-rrcus],[data-rrattach]"); if(!b) return; const d=b.dataset; e.stopImmediatePropagation();
 if(d.rrdur){ const w=findW(d.wid); if(w){ w.rrDur=+d.rrdur; rrSave(w) } return } if(d.rrclr){ const w=findW(d.wid); if(w){ delete w[d.rrclr]; rrSave(w) } return }
 if(d.rrlib){ S.rrTarget=d.rrlib; S.libTab="rrot"; return go("library") }
 if(d.rrck){ return typeof ckOpenStudio==="function"?ckOpenStudio(d.rrck):toast("غير متاح") }
 if(d.rrsnap){ const w=findW(d.rrsnap); if(w&&rrSnap(w)){ rrSave(w); toast("⏳ القوانين أسفل مؤقت السابثون مباشرة — بنفس العرض والخامة") } return }
 if(d.rrtest){ const w=findW(d.rrtest), v=[...liveViews].find(x=>x.w&&x.w.id===d.rrtest); const it=(v&&v.rrItems||[])[0]; if(!v||!it) return toast("لا توجد قوانين للتجربة"); v.ruleHit({ruleId:it.rid||it.id,kind:it.kind||"gift",deltaMs:it.ms}); return toast("🎁 تجربة عرض فقط — لا يُضاف وقت للسابثون") }
 const des=d.rruse||d.rrfav||d.rrlink||d.rradd||d.rrcus||d.rrattach; if(!des) return; const D=RR_BY_ID[des]; if(!D) return;
 if(d.rrfav){ const f=new Set(S.settings.rrFav||[]); f.has(des)?f.delete(des):f.add(des); S.settings.rrFav=[...f]; save(); return renderPage(true) }
 let w=d.rradd?null:(findW(S.rrTarget)||L().widgets.find(x=>x.type==="srules"&&x.mode==="rrot"));
 if(!w){ w=rrNewWidget({rrDesign:des,rrPicked:true}); if(d.rrattach) rrSnap(w) } else { w.mode="rrot"; w.rrDesign=des; w.rrPicked=true; if(d.rrattach) rrSnap(w) }
 S.rrTarget=w.id; save(); pushLayout(); try{ refreshView(w) }catch(_){}
 if(d.rrlink){ copy(overlayURL(L(),w.id)); return toast("🔗 نُسخ الرابط — شفاف ويعمل في OBS وTikTok LIVE Studio") }
 if(d.rrcus){ S.sel=w.id; return go("studio") }
 toast(d.rradd?"➕ أُضيفت القوانين المتبدلة للمشهد — تظهر في الرابط الموحد":d.rrattach?"⏳ رُبطت أسفل مؤقت السابثون":`✅ طُبّق «${D.name}»`); renderPage(true) },true);
/* السحب والإفلات لترتيب القوانين */
let rrDragId=null;
document.addEventListener("dragstart",e=>{ const it=e.target.closest&&e.target.closest("[data-rrit]"); if(!it) return; rrDragId=it.dataset.rrit; e.dataTransfer.effectAllowed="move"; it.classList.add("drag") });
document.addEventListener("dragover",e=>{ const it=e.target.closest&&e.target.closest("[data-rrit]"); if(!it||!rrDragId) return; e.preventDefault() });
document.addEventListener("drop",e=>{ const it=e.target.closest&&e.target.closest("[data-rrit]"), list=it&&it.closest("[data-rrlist]"); if(!it||!list||!rrDragId) return; e.preventDefault(); const w=findW(list.dataset.rrlist); if(!w) return;
 const order=[...list.querySelectorAll("[data-rrit]")].map(x=>x.dataset.rrit), from=order.indexOf(rrDragId), to=order.indexOf(it.dataset.rrit); if(from<0||to<0||from===to) return; order.splice(to,0,order.splice(from,1)[0]);
 const on=new Set(rrIdsOf(w)); w.rrIds=order.filter(x=>on.has(x)); rrDragId=null; rrSave(w) });
document.addEventListener("dragend",()=>{ rrDragId=null });
/* مكتبة «قوانين السابثون المتبدلة» */
function rrLibHTML(){ const favs=new Set(S.settings.rrFav||[]), t=findW(S.rrTarget)||L().widgets.find(x=>x.type==="srules"&&x.mode==="rrot"), only=S.rrFavOnly, list=RR_DESIGNS.filter(d=>!only||favs.has(d.id));
 return head("🔁 قوانين السابثون المتبدلة","قانون واحد في كل مرة ثم التالي — بقيمك الفعلية من إعدادات السابثون. المعاينة بقوانين توضيحية إذا لم تضف قوانين بعد",layoutPicker())+libTabsRow("rrot")+
 `<div class="card" style="margin-bottom:12px"><div class="row" style="gap:6px;flex-wrap:wrap"><span class="mut">تطبيق على:</span>${t?`<b>${esc(t.name)}</b>`:`<span class="mut small">لا توجد لوحة قوانين متبدلة — «استخدام» تضيفها</span>`}<button class="btn sm ${only?"on":""}" data-rrfavonly>★ المفضلة (${favs.size})</button><button class="btn sm" data-go="subathon" style="margin-inline-start:auto">⏳ قسم السابثون</button></div></div>
 <div class="udr-grid">${list.map(d=>`<div class="card udr-c ${t&&t.rrDesign===d.id?"on":""}"><div class="udr-pv rr-pvh" data-rrpv="${d.id}"></div><div class="row" style="justify-content:space-between"><b class="small">${d.n}. ${esc(d.name)}</b><span class="tag">${esc((RR_TRANS.find(x=>x[0]===d.tr)||[])[1]||"")}</span></div><div class="mut small">${esc(d.desc)}</div>
  <div class="row udr-acts"><button class="btn xs pri" data-rruse="${d.id}">${t&&t.rrDesign===d.id?"✓ مستخدم":"استخدام"}</button><button class="btn xs" data-rrcus="${d.id}">🎛️ تخصيص</button><button class="btn xs ${favs.has(d.id)?"on":""}" data-rrfav="${d.id}">${favs.has(d.id)?"★":"☆"}</button><button class="btn xs" data-rrlink="${d.id}">🔗 نسخ الرابط</button><button class="btn xs" data-rradd="${d.id}">➕ للرابط الموحد</button><button class="btn xs" data-rrattach="${d.id}">⏳ أسفل المؤقت</button></div></div>`).join("")}</div>` }
function rrLibMount(){ dpvObserve("rrlib","[data-rrpv]",b=>{ const cv={w:640,h:120}, stg=document.createElement("div"); stg.className="stage"; stg.style.cssText=`background:none;width:${cv.w}px;height:${cv.h}px;position:absolute;left:0;top:0;transform-origin:0 0`; b.innerHTML=""; b.appendChild(stg); dpvFit(b,stg,cv.w,cv.h);
  const t=findW(S.rrTarget), w=newWidget("srules",{...(t?{rrIds:t.rrIds,rrDurs:{},nameColor:t.nameColor,timeColor:t.timeColor,rrFont:t.rrFont}:{}),id:"pv_rr_"+b.dataset.rrpv,mode:"rrot",rrDesign:b.dataset.rrpv,rrCount:1,rrDur:2,x:.02,y:.05,w:.96,h:.9,locked:true,visible:true,showTitle:false});
  const v=new View(w,cv,{data:SRC,globalFx:S.settings.fx,mute:true,rrSample:true}); stg.appendChild(v.el); b.__v=v; liveViews.add(v); try{ v.refresh(SRC(),true) }catch(_){} },b=>{ const v=b.__v; if(v){ liveViews.delete(v); v.el.remove() } b.__v=null; b.innerHTML="" },{hover:false}) }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-rrfavonly]"); if(!b) return; S.rrFavOnly=!S.rrFavOnly; renderPage(true) });
/* قسم السابثون: بطاقة القوانين المتبدلة */
function rrSaCard(){ const ws=L().widgets.filter(w=>w.type==="srules"&&w.mode==="rrot");
 return `<div class="card" style="margin-top:14px"><h3>🔁 القوانين المتبدلة تلقائياً <span class="tag">${RR_DESIGNS.length} تصميم</span></h3><p class="mut small">قانون واحد في كل مرة ثم التالي بلا توقف — بقيم قوانينك الفعلية، ويظهر القانون فوراً عند وصول الدعم مع الوقت المضاف فعلياً.</p>
 <div class="row" style="gap:6px;flex-wrap:wrap">${ws.length?ws.map(w=>`<button class="btn sm" data-edit="${w.id}">🎛️ ${esc(w.name)} — ${esc(rrDesignOf(w.rrDesign).name)}</button>`).join(""):""}<button class="btn sm pri" data-rrattach="${RR_DESIGNS[0].id}">⏳ إضافة أسفل المؤقت</button><button class="btn sm" data-rradd="${RR_DESIGNS[0].id}">➕ إضافة مستقلة</button><button class="btn sm" data-rrlib="">🎨 مكتبة التصاميم (${RR_DESIGNS.length})</button></div></div>` }
(function(){ const st=document.createElement("style"); st.textContent=`.rrp{border:1px solid var(--line,#2a2f45);border-radius:12px;padding:10px;margin:8px 0;display:flex;flex-direction:column;gap:8px}.rrp-h{display:flex;flex-direction:column;gap:2px}
.rrp-list{display:flex;flex-direction:column;gap:4px;max-height:280px;overflow:auto}.rrp-it{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;background:var(--card2,#151a2a);cursor:grab}.rrp-it.off{opacity:.5}.rrp-it.drag{outline:1px dashed #7c5cff}.rrp-drag{opacity:.6;font-size:16px}
.rr-pvh{height:110px}`; document.head.appendChild(st) })();
/* ====== العملة الرسمية: الدولار — ترحيل لمرة واحدة لكل حساب (SAR → USD) ======
   يغيّر وحدة العملة المحفوظة فقط (الأرقام كما هي)، ويترك علامة usdV حتى لا يتكرر. اختيار أي عملة أخرى بعده يبقى كما يختاره المستخدم. */
function usdMigrate(){ try{ if(!S.settings||S.settings.usdV) return false; let n=0; const fx=o=>{ if(o&&o.currency==="SAR"){ o.currency="USD"; n++ } };
 const DC=S.donCfg; if(DC){ fx(DC); (DC.goals||[]).forEach(fx) }
 for(const l of S.layouts||[]) for(const w of l.widgets||[]) fx(w);
 const lib=S.bots&&S.bots.alerts&&S.bots.alerts.lib; if(lib&&lib.don){ fx(lib.don); (lib.don.levels||[]).forEach(L=>{ if(L.cur==="SAR"){ L.cur="USD"; n++ } }); (lib.trig||[]).forEach(fx) }
 try{ const list=R.C.subathon.rules.list||[]; if(list.some(r=>r.kind==="donation"&&r.currency==="SAR")){ const nl=list.map(r=>r.kind==="donation"&&r.currency==="SAR"?(n++,{...r,currency:"USD"}):r); saConfig({rules:{list:cleanRuleList(nl)}}) } }catch(e){}
 S.settings.usdV=1; save(); if(n) console.info("[usd] migrated",n); return true }catch(e){ console.warn("[usd]",e); return false } }
(function usdBoot(){ let tries=0; const t=setInterval(()=>{ tries++; const ready=S&&S.settings&&S.layouts&&R&&R.C&&R.C.subathon&&(!CFG||typeof wsReady==="undefined"||wsReady); if(ready||tries>40){ clearInterval(t); if(ready) usdMigrate() } },1500) })();
/* مفتاح «🔔 صوت عند إضافة الوقت» = مفتاح عام: الإيقاف يطفي رنّة كل مؤقتات السابثون في كل المشاهد + صوت القوانين + أصوات مكتبة الأصوات للسابثون */
document.addEventListener("change",e=>{ const t=e.target; if(!t.dataset||!t.dataset.samute) return; e.stopImmediatePropagation(); const on=t.checked;
 for(const l of S.layouts||[]) for(const w of l.widgets||[]) if(w.type==="subathon"&&(!on||w.id===t.dataset.samute)) w.sound=on;
 saConfig({soundsOff:!on}); save(); pushLayout(); toast(on?"🔔 رجعت أصوات إضافة الوقت":"🔇 أُطفئت كل أصوات إضافة الوقت — في كل المشاهد وروابط OBS"); setTimeout(()=>renderPage(true),300) },true);
