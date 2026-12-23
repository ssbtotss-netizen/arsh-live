/* ====== B6O6 SMART ATHKAR — صفحة «الأذكار الذكية» داخل «أدوات صانع المحتوى» ======
   - عنصر واحد من نوع athkar في التخطيط النشط: يظهر على رابط التخطيط الحالي في OBS تلقائياً، وله رابط مستقل ثابت.
   - كل تعديل يُحفظ في العنصر نفسه ويصل للرابط مباشرة (pushLayout) بدون تغيير الرابط. */
V71_SVG.moon='<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>';
if(!PAGES.some(p=>p[0]==="athkar")) PAGES.push(["athkar","الأذكار الذكية","📿"]);
(function(){ const g=(typeof V71_NAV!=="undefined")&&V71_NAV.find(x=>x[0]==="tools"); if(g&&!g[3].some(i=>i[0]==="athkar")) g[3].push(["athkar","الأذكار الذكية","moon",["athkar"]]) })();

const ATH_TABS=[["design","🎨 التصميم"],["list","📿 الأذكار"],["sched","⏱ الجدولة"],["city","📍 المدينة والتوقيت"],["fri","🕌 الجمعة ورمضان"],["prayer","🕋 مواقيت الصلاة"],["sound","🔊 الصوت"],["style","✏️ التخصيص"]];
const athW=()=>L().widgets.find(w=>w.type==="athkar");
const athV=(w,k)=>{ const v=w[k]; return v===undefined?ATH_DEFAULTS[k]:v };
function athEnsure(){ let w=athW(); if(w) return w; w=addWidget("athkar"); Object.assign(w,{x:.06,y:.74,w:.88,h:.12}); save(); pushLayout(); return w }
function athSet(k,v,re){ const w=athW(); if(!w) return; w[k]=v; save(); pushLayout(); athPvApply(); if(re) renderPage(true) }
function athFmtT(ms,tz){ if(!ms) return "—"; const a=athLocal(ms,tz); return String(a.h).padStart(2,"0")+":"+String(a.mi).padStart(2,"0") }
const ATH_CSSX=`
.ath-hd a.btn{text-decoration:none}.ath-hd{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px}.ath-hd .sp{flex:1}
.ath-sw{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:12px;background:#0f1628;border:1px solid var(--line);cursor:pointer;font-weight:700}.ath-sw i{width:34px;height:20px;border-radius:99px;background:#334155;position:relative;transition:.2s}.ath-sw i:after{content:"";position:absolute;top:3px;right:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:.2s}.ath-sw.on i{background:#22c55e}.ath-sw.on i:after{right:17px}
.ath-pre{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;margin-bottom:12px}.ath-pre button{flex:none;display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:12px;border:1px solid var(--line);background:#0b1120;color:var(--tx);cursor:pointer;font:inherit;font-size:13px}.ath-pre button:hover{border-color:#3d7bff}
.ath-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:14px;align-items:start}@media(max-width:1000px){.ath-grid{grid-template-columns:1fr}}
.ath-pvw{position:relative;aspect-ratio:16/6;border-radius:14px;overflow:hidden;background:#0d1320 repeating-conic-gradient(#141c2c 0 25%,#0d1320 0 50%) 0 0/22px 22px;border:1px solid var(--line)}
.ath-st0{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}.ath-st0 div{background:#0b1120;border:1px solid var(--line);border-radius:10px;padding:8px 10px}.ath-st0 small{display:block;color:var(--mut);font-size:11px}.ath-st0 b{font-size:14px}
.ath-tabs{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:10px}.ath-tabs button{padding:7px 10px;border-radius:10px;border:1px solid var(--line);background:#0b1120;color:var(--mut);cursor:pointer;font:inherit;font-size:13px}.ath-tabs button.on{background:#13203a;color:var(--tx);border-color:#3d7bff}
.ath-dg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-height:560px;overflow:auto;padding:2px}
.ath-dc{position:relative;border-radius:12px;border:1px solid var(--line);background:#0b1120;cursor:pointer;overflow:hidden}.ath-dc.on{border-color:#22c55e;box-shadow:0 0 0 1px #22c55e}
.ath-dc .pvb{position:relative;height:92px;background:#0d1320 repeating-conic-gradient(#121a29 0 25%,#0d1320 0 50%) 0 0/16px 16px}.ath-dc .nm{display:flex;justify-content:space-between;align-items:center;padding:6px 9px;font-size:12px}.ath-dc .nm span{color:var(--mut);font-size:11px}
.ath-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0}.ath-row label{min-width:120px;color:var(--mut);font-size:13px}.ath-row .inp{width:auto;min-width:120px}
.ath-cat{border:1px solid var(--line);border-radius:12px;margin-bottom:8px;overflow:hidden}.ath-cat>summary{cursor:pointer;padding:9px 12px;display:flex;align-items:center;gap:8px;background:#0b1120;list-style:none}.ath-cat>summary::-webkit-details-marker{display:none}.ath-cat>summary .sp{flex:1}
.ath-it{display:flex;gap:10px;padding:8px 12px;border-top:1px solid var(--line);align-items:flex-start}.ath-it p{margin:0;flex:1;font-family:'Amiri','IBM Plex Sans Arabic',serif;font-size:16px;line-height:1.7}.ath-it small{display:block;color:var(--mut);font-size:11px;font-family:inherit}
.ath-pt{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:10px 0}.ath-pt div{text-align:center;background:#0b1120;border:1px solid var(--line);border-radius:10px;padding:8px 4px}.ath-pt small{display:block;color:var(--mut);font-size:11px}.ath-pt b{font-size:15px}.ath-pt div.nx{border-color:#22c55e}
.ath-row input[type=color]{width:44px;height:32px;padding:2px;border-radius:8px;border:1px solid var(--line);background:#0b1120;flex:none}.ath-note{font-size:12px;color:var(--mut);line-height:1.8;margin:6px 0 0}
.ath-sum{margin:10px 0;padding:0 18px;line-height:2}`;

function athDesignCards(w){ const cur=athV(w,"athDesign"); return ATH_DESIGNS.map((d,i)=>`<div class="ath-dc${cur===d.id?" on":""}" data-athd="${d.id}"><div class="pvb" data-athdpv="${d.id}"></div><div class="nm"><b>${i+1}. ${esc(d.ar)}</b><span>${esc(d.tag)}</span></div></div>`).join("") }
function athTabHTML(w,tab){ const tz=(athLoc(w)||ATH_CITY.riyadh).tz, opt=(o,cur)=>o.map(([v,l])=>`<option value="${v}" ${String(cur)===String(v)?"selected":""}>${esc(l)}</option>`).join(""), chk=(k,l,sub)=>`<label class="ss-tg"><input type="checkbox" data-athk="${k}" ${athV(w,k)?"checked":""}><span><b>${l}</b>${sub?`<br><span class="mut small">${sub}</span>`:""}</span></label>`;
 const rng=(k,l,min,max,st,fmt)=>`<div class="ath-row"><label>${l}</label><input type="range" min="${min}" max="${max}" step="${st}" value="${athV(w,k)}" data-athr="${k}" style="flex:1"><b data-athrv="${k}" style="min-width:52px;text-align:center">${fmt?fmt(athV(w,k)):athV(w,k)}</b></div>`;
 if(tab==="design") return `<div class="ath-row"><label>التحريك</label><select class="inp" data-aths="athAnim">${opt(Object.entries(ATH_ANIMS),athV(w,"athAnim"))}</select></div><div class="ath-dg" id="ath-dg">${athDesignCards(w)}</div><p class="ath-note">مرّر الماوس على أي تصميم لتشوف تحريكه. الخلفية شفافة افتراضياً — التصاميم اللي فيها بطاقة تقدر تخليها شفافة من «التخصيص ← الخلفية».</p>`;
 if(tab==="list"){ const off=new Set(w.athOff||[]), cats=athV(w,"athCats")||{}, all=athAll(w);
  const groups=Object.keys(ATH_CATS).map(c=>{ const items=all.filter(x=>x.cat===c); if(!items.length&&c!=="custom") return "";
   return `<details class="ath-cat"${c==="custom"?" open":""}><summary><input type="checkbox" data-athcat="${c}" ${cats[c]!==false?"checked":""}> <b>${ATH_CATS[c].ic} ${ATH_CATS[c].ar}</b><span class="sp"></span><span class="mut small">${items.filter(x=>!off.has(x.id)).length}/${items.length}</span></summary>
    ${items.map(x=>`<div class="ath-it"><input type="checkbox" data-athoff="${esc(x.id)}" ${off.has(x.id)?"":"checked"}><p>${esc(x.t)}<small>${esc(x.src||"")}${x.note?" · "+esc(x.note):""}</small></p>${x.cat==="custom"?`<button class="btn xs dng" data-athdelc="${esc(x.id)}">حذف</button>`:""}</div>`).join("")}
    ${c==="custom"?`<div class="ath-it"><input class="inp" id="ath-newc" placeholder="اكتب ذكراً أو عبارة مخصصة…" maxlength="200" style="flex:1"><button class="btn sm pri" data-athaddc>إضافة</button></div>`:""}</details>` }).join("");
  const sets=w.athSets||[];
  return `<div class="ath-row"><label>طريقة العرض</label><select class="inp" data-aths="athOrder">${opt([["random","عشوائي"],["seq","بالترتيب"]],athV(w,"athOrder"))}</select>${chk("athNoRepeat","منع تكرار نفس الذكر مباشرة")}</div>
   ${groups}<p class="ath-note">كل ذكر معه مصدره للمراجعة. ألغِ اختيار أي ذكر ما تبيه يظهر، أو ألغِ القسم كامل من المربع بجانب اسمه. أذكار الصباح والمساء تتحدد من قسميهما.</p>
   <div class="card" style="margin-top:10px"><h3>💾 مجموعاتي</h3><div class="ath-row"><input class="inp" id="ath-setn" placeholder="اسم المجموعة (مثلاً: أذكار القيمنق)" maxlength="40" style="flex:1"><button class="btn sm" data-athsetsave>حفظ الاختيار الحالي</button></div>
   ${sets.map((s,i)=>`<div class="ath-row"><b style="flex:1">${esc(s.name)}</b><button class="btn xs pri" data-athsetload="${i}">تطبيق</button><button class="btn xs dng" data-athsetdel="${i}">حذف</button></div>`).join("")||'<p class="mut small">ما عندك مجموعات محفوظة.</p>'}</div>` }
 if(tab==="sched"){ const ev=+athV(w,"athEvery"), isStd=ATH_EVERY.some(x=>x[0]===ev);
  return `<div class="ath-row"><label>يظهر الذكر</label><select class="inp" data-athevery>${opt(ATH_EVERY.concat([["custom","مدة مخصصة"]]),isStd?ev:"custom")}</select>${isStd?"":`<input class="inp" type="number" min="10" max="86400" value="${ev}" data-athn="athEvery" style="width:110px"> <span class="mut small">ثانية</span>`}</div>
   ${rng("athHold","مدة بقاء الذكر",3,60,1,v=>v+" ث")}${rng("athFadeIn","مدة الظهور",.2,4,.1,v=>(+v).toFixed(1)+" ث")}${rng("athFadeOut","مدة الاختفاء",.2,4,.1,v=>(+v).toFixed(1)+" ث")}${rng("athSpeed","سرعة التحريك",.5,2,.1,v=>(+v).toFixed(1)+"×")}
   ${chk("athTimed","تغيير الأذكار حسب الوقت","أذكار الصباح من الفجر، وأذكار المساء من العصر — حسب مواقيت مدينتك")}
   <div class="ath-row"><label>بداية أذكار الصباح</label><select class="inp" data-aths="athMorningFrom">${opt([["fajr","من صلاة الفجر"],["sunrise","من الشروق"]],athV(w,"athMorningFrom"))}</select></div>
   <div class="ath-row"><label>بداية أذكار المساء</label><select class="inp" data-aths="athEveningFrom">${opt([["asr","من صلاة العصر"],["maghrib","من المغرب"]],athV(w,"athEveningFrom"))}</select></div>
   <p class="ath-note">مثال: «كل 5 دقائق لمدة 10 ثوانٍ» يعني يظهر الذكر 10 ثوانٍ ثم يختفي ويرجع ذكر جديد بعد 5 دقائق. الجدولة محسوبة من الساعة، فكل الروابط تعرض نفس الذكر بنفس اللحظة.</p>` }
 if(tab==="city"){ const countries=[...new Set(ATH_CITIES.map(c=>c[2]))], cur=ATH_CITY[w.athCity], cc=cur?cur.country:"custom";
  const loc=athLoc(w), t=athTodayTimes(Date.now(),w);
  return `<div class="ath-row"><label>الدولة</label><select class="inp" data-athcountry>${opt(countries.map(c=>[c,c]).concat([["custom","موقع مخصص"]]),cc)}</select></div>
   ${cc!=="custom"?`<div class="ath-row"><label>المدينة</label><select class="inp" data-athcity>${opt(ATH_CITIES.filter(c=>c[2]===cc).map(c=>[c[0],c[1]]),w.athCity)}</select></div>`
   :`<div class="ath-row"><label>اسم الموقع</label><input class="inp" data-athtxt="athCityName" value="${esc(w.athCityName||"")}" placeholder="مثلاً: بيتي"></div><div class="ath-row"><label>خط العرض / الطول</label><input class="inp" type="number" step="0.0001" data-athn="athLat" value="${athV(w,"athLat")}" style="width:120px"><input class="inp" type="number" step="0.0001" data-athn="athLng" value="${athV(w,"athLng")}" style="width:120px"></div>
     <div class="ath-row"><label>المنطقة الزمنية</label><input class="inp" dir="ltr" data-athtxt="athTz" value="${esc(athV(w,"athTz"))}" placeholder="Asia/Riyadh"></div>`}
   <div class="ath-row"><label>طريقة الحساب</label><select class="inp" data-aths="athMethod">${opt([["","تلقائي حسب الدولة"+(loc?" — "+(ATH_METHODS[loc.method]||{}).ar:"")]].concat(Object.entries(ATH_METHODS).map(([k,m])=>[k,m.ar])),athV(w,"athMethod"))}</select></div>
   <div class="ath-row"><label>حساب العصر</label><select class="inp" data-aths="athAsr">${opt([["std","الجمهور (شافعي، مالكي، حنبلي)"],["hanafi","الحنفي"]],athV(w,"athAsr"))}</select></div>
   ${loc&&t?`<p class="mut small" style="margin:8px 0 0">الوقت الآن في ${esc(loc.ar)}: <b data-athclock>${athFmtT(Date.now(),loc.tz)}</b> · مواقيت اليوم:</p><div class="ath-pt">${[["fajr","الفجر"],["sunrise","الشروق"],["dhuhr","الظهر"],["asr","العصر"],["maghrib","المغرب"],["isha","العشاء"]].map(([k,l])=>`<div><small>${l}</small><b>${athFmtT(t[k],loc.tz)}</b></div>`).join("")}</div>`:""}
   <p class="ath-note">تختار مدينتك مرة وحدة — والأذكار تتغير كل يوم حسب توقيتها (والتوقيت الصيفي محسوب تلقائياً).</p>` }
 if(tab==="fri"){ const loc=athLoc(w)||ATH_CITY.riyadh, h=athHijri(Date.now(),loc.tz), a=athLocal(Date.now(),loc.tz), DAYS=["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
  return `<p class="mut small">اليوم في ${esc(loc.ar)}: <b>${DAYS[a.wd]}</b> · ${h.d}/${h.m}/${h.y} هـ ${h.m===9?"— 🏮 رمضان":""}</p>
   ${chk("athFriday","تفعيل أذكار يوم الجمعة","الصلاة على النبي ﷺ، التذكير بسورة الكهف، ساعة الإجابة، الاستغفار — تتفعل تلقائياً يوم الجمعة")}
   ${chk("athFridayEve","تبدأ من مغرب الخميس","ليلة الجمعة تبدأ من غروب شمس الخميس")}
   ${chk("athRamadan","تذكيرات شهر رمضان تلقائياً","دعاء الإفطار وليلة القدر وتذكير بورد القرآن — تتفعل بدخول رمضان حسب تقويم أم القرى")}
   <div class="ath-row"><button class="btn sm" data-athpvctx="friday">👁 معاينة ذكر الجمعة</button><button class="btn sm" data-athpvctx="ramadan">👁 معاينة ذكر رمضاني</button></div>` }
 if(tab==="prayer"){ const loc=athLoc(w)||ATH_CITY.riyadh, t=athTodayTimes(Date.now(),w)||{}, list=athV(w,"athPrayerList")||{}, adj=w.athAdj||{}, now=Date.now(), nx=ATH_PRAYERS.map(p=>p[0]).find(k=>t[k]>now);
  return `${chk("athPrayer","التذكير بمواقيت الصلاة","يظهر داخل البث: «حان الآن وقت صلاة المغرب» — اختياري")}
   <div class="ath-pt" style="grid-template-columns:repeat(5,1fr)">${ATH_PRAYERS.map(([k,l])=>`<div class="${k===nx?"nx":""}"><small>${l}</small><b>${athFmtT(t[k],loc.tz)}</b><label class="small" style="display:block;margin-top:4px"><input type="checkbox" data-athpl="${k}" ${list[k]!==false?"checked":""}> تنبيه</label><div class="small mut" style="margin-top:4px">تصحيح <input class="inp" type="number" min="-30" max="30" value="${+adj[k]||0}" data-athadj="${k}" style="width:56px;padding:2px 4px"> د</div></div>`).join("")}</div>
   <div class="ath-row"><label>تذكير قبل الصلاة</label><select class="inp" data-athsn="athPrayerPre">${opt([[0,"بدون"],[5,"قبلها بـ 5 دقائق"],[10,"قبلها بـ 10 دقائق"]],athV(w,"athPrayerPre"))}</select></div>
   ${rng("athPrayerHold","مدة ظهور التنبيه",10,300,5,v=>v+" ث")}
   <div class="ath-row"><button class="btn sm" data-athpvprayer>👁 معاينة التنبيه</button></div>
   <p class="ath-note">المواقيت محسوبة لمدينة ${esc(loc.ar)} بطريقة «${esc((ATH_METHODS[athV(w,"athMethod")||loc.method]||ATH_METHODS.umm).ar)}». إذا اختلف وقت عن مسجدك بدقيقة أو دقيقتين، صحّحه من خانة «تصحيح».</p>` }
 if(tab==="sound"){ const ids=new Set(w.athSoundIds||[]), clips=w.athSoundClips||{};
  return `${chk("athSound","تشغيل صوت عند ظهور الذكر","مغلق افتراضياً حتى ما يتداخل مع صوت البث")}
   <div class="ath-row"><label>نوع الصوت</label><select class="inp" data-aths="athSoundKind">${opt([["chime","نغمة هادئة قصيرة"],["clip","تسجيلاتي الصوتية"]],athV(w,"athSoundKind"))}</select></div>
   ${rng("athSoundVol","مستوى الصوت",0,1,.05,v=>Math.round(v*100)+"%")}
   <div class="ath-row"><label>أوقات تشغيل الصوت</label>من <input class="inp" type="time" data-athtxt="athSoundFrom" value="${esc(athV(w,"athSoundFrom"))}"> إلى <input class="inp" type="time" data-athtxt="athSoundTo" value="${esc(athV(w,"athSoundTo"))}"></div>
   <details class="ath-cat"><summary><b>🎙 الأذكار اللي يشتغل معها الصوت</b><span class="sp"></span><span class="mut small">${ids.size?ids.size+" مختار":"الكل"}</span></summary>
   ${athAll(w).filter(x=>!["friday","ramadan"].includes(x.cat)||true).map(x=>`<div class="ath-it"><input type="checkbox" data-athsid="${esc(x.id)}" ${ids.has(x.id)?"checked":""}><p>${esc(x.t)}<small>${clips[x.id]?"🎙 عليه تسجيل":""}</small></p><label class="btn xs">🎙 رفع تسجيل<input type="file" accept="audio/*" data-athclip="${esc(x.id)}" hidden></label>${clips[x.id]?`<button class="btn xs dng" data-athclipdel="${esc(x.id)}">حذف</button>`:""}</div>`).join("")}</details>
   <p class="ath-note">بدون اختيار = الصوت مع كل الأذكار. المنصة ما تضيف تلاوات أو أصوات قراء غير مرخصة — تقدر ترفع تسجيلاتك الخاصة (حتى 300KB لكل تسجيل، وحتى 8 تسجيلات) أو تستخدم النغمة الهادئة. الصوت يشتغل من رابط البث فقط، ما يشتغل في المعاينة.</p>` }
 if(tab==="style"){ return `<div class="ath-row"><label>نوع الخط</label><select class="inp" data-aths="athFont">${opt([["","خط التصميم"]].concat(Object.entries(ATH_FONTS).map(([k,f])=>[k,f.ar])),athV(w,"athFont"))}</select></div>
   ${rng("athFs","حجم الخط",.4,2.5,.05,v=>Math.round(v*100)+"%")}
   <div class="ath-row"><label>لون الكتابة</label><input type="color" value="${esc(w.athColor||"#ffffff")}" data-athc="athColor"><button class="btn xs" data-athclr="athColor">لون التصميم</button></div>
   <div class="ath-row"><label>الحدود (Stroke)</label><input type="color" value="${esc(w.athStroke||"#000000")}" data-athc="athStroke"><input type="range" min="-1" max="8" step="1" value="${athV(w,"athStrokeW")}" data-athr="athStrokeW" style="flex:1"><b data-athrv="athStrokeW">${athV(w,"athStrokeW")<0?"تلقائي":athV(w,"athStrokeW")}</b></div>
   ${rng("athShadow","الظل",-1,6,1,v=>v<0?"تلقائي":v)}${rng("athGlow","الإضاءة",-1,6,1,v=>v<0?"تلقائي":v)}${rng("athOpacity","الشفافية",.1,1,.05,v=>Math.round(v*100)+"%")}
   ${rng("athWordGap","المسافة بين الكلمات",-2,10,1)}${rng("athLetterGap","المسافة بين الحروف",-2,10,1)}
   <div class="ath-row"><label>المحاذاة</label><select class="inp" data-aths="athAlign">${opt([["center","وسط"],["right","يمين"],["left","يسار"]],athV(w,"athAlign"))}</select></div>
   <div class="ath-row"><label>عدد الأسطر</label><select class="inp" data-aths="athLines">${opt([["multi","سطر أو أكثر حسب طول الذكر"],["one","سطر واحد (يصغر الخط تلقائياً)"]],athV(w,"athLines"))}</select></div>
   <div class="ath-row"><label>الخلفية</label><select class="inp" data-aths="athBg">${opt([["design","حسب التصميم"],["none","شفافة بالكامل"],["solid","لون ثابت"],["glass","زجاجية"]],athV(w,"athBg"))}</select><input type="color" value="${esc(athV(w,"athBgColor"))}" data-athc="athBgColor"></div>
   ${rng("athBgA","شفافية الخلفية",0,1,.05,v=>Math.round(v*100)+"%")}
   ${chk("athOrn","إظهار الزخارف")}${chk("athShowCat","إظهار نوع الذكر (أذكار الصباح، يوم الجمعة…)")}${chk("athShowSrc","إظهار مصدر الذكر تحت النص")}
   <p class="ath-note">مكان وحجم الذكر على الشاشة من زر «📐 المكان والحجم» (الاستوديو) — أو بالماوس داخل بطوط ستوديو.</p>` }
 return "" }

function athHTML(){ const w=athW(), tab=S.athTab||"design";
 if(!w) return head("📿 الأذكار الذكية","خلّ بثك عامر بذكر الله — أذكار تتغير تلقائياً حسب الوقت واليوم ومدينتك")+
  `<div class="card" style="text-align:center;padding:34px"><div style="font-size:46px">📿</div><h3 style="justify-content:center">ابدأ الأذكار الذكية</h3><p class="mut">تظهر الأذكار بهدوء داخل البث ثم تختفي، وتتغير تلقائياً: أذكار الصباح، أذكار المساء، يوم الجمعة، رمضان، ومواقيت الصلاة.</p><button class="btn pri" data-athstart>تشغيل الأذكار الذكية</button><p class="ath-note">تنضاف كطبقة شفافة أسفل تخطيطك الحالي «${esc(L().name)}» — تقدر تحركها وتغير حجمها.</p></div>`;
 const on=athV(w,"athOn")!==false, cv=CV();
 return head("📿 الأذكار الذكية","خلّ بثك عامر بذكر الله — رابط واحد يتغير تلقائياً حسب الوقت واليوم وإعداداتك")+
 `<div class="ath-hd"><span class="ath-sw${on?" on":""}" data-athtoggle><i></i>${on?"الأذكار شغّالة":"الأذكار متوقفة"}</span><span class="sp"></span>
  <button class="btn" data-athtest>▶ تجربة الذكر</button><button class="btn pri" data-copylink="${w.id}">🔗 نسخ رابط البث</button><a class="btn" href="b6o6studio://add?lid=${encodeURIComponent(L().id)}&wid=${encodeURIComponent(w.id)}" data-athstudio>🖥 إضافة إلى بطوط ستوديو</a><button class="btn" data-edit="${w.id}">📐 المكان والحجم</button></div>
 <div class="ath-pre">${ATH_PRESETS.map(p=>`<button data-athpreset="${p.id}">${p.ic} ${esc(p.ar)}</button>`).join("")}</div>
 <div class="ath-grid"><div><div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="mut small">معاينة مباشرة (الخلفية المربعة = شفاف في البث)</span><label class="small"><input type="checkbox" data-athpvhold ${S.athPvHold!==false?"checked":""}> عرض دائم في المعاينة</label></div>
  <div class="ath-pvw" id="ath-pv"></div><div class="ath-st0" id="ath-stat"></div>
  <p class="ath-note">🔗 <b>رابط واحد</b>: انسخه مرة وحدة وحطه في OBS أو Streamlabs أو TikTok LIVE Studio (مصدر متصفح) أو بطوط ستوديو — أي تعديل هنا يظهر فوراً بدون تغيير الرابط. والطبقة موجودة كمان داخل رابط تخطيطك «${esc(L().name)}» إذا كان مضاف عندك. المقاس: ${cv.w}×${cv.h}.</p></div></div>
 <div class="card"><div class="ath-tabs">${ATH_TABS.map(([k,l])=>`<button data-athtab="${k}" class="${tab===k?"on":""}">${l}</button>`).join("")}</div><div id="ath-tab">${athTabHTML(w,tab)}</div></div></div>` }

/* معاينة الصفحة: نسخة من العنصر نفسه + عرض دائم للذكر الحالي/القادم */
function athPvApply(){ const box=document.getElementById("ath-pv"), w=athW(); if(!box||!w) return; const cv={w:1000,h:Math.round(1000*box.clientHeight/Math.max(1,box.clientWidth))};
 let force=null; if(S.athPvForce&&Date.now()<S.athPvForce.until) force=S.athPvForce; else S.athPvForce=null;
 const st=athState(Date.now(),w); const hold=S.athPvHold!==false;
 const pw={...w,id:"pv_ath",x:.03,y:.08,w:.94,h:.84,locked:true,visible:true,athForce:force?force.t:(hold&&!st.show?(st.item||{}).t:undefined),athForceSrc:force?force.src:undefined,athForceCat:force?force.cat:undefined};
 if(force&&force.prayer){ pw.athForce=undefined; }
 if(S.athPvV&&S.athPvV.el.isConnected){ S.athPvV.apply(pw); return }
 box.innerHTML=""; const stg=document.createElement("div"); stg.className="stage"; stg.style.cssText=`background:none;width:${cv.w}px;height:${cv.h}px;position:absolute;left:0;top:0;transform-origin:0 0;transform:scale(${box.clientWidth/cv.w})`; box.appendChild(stg);
 const v=new View(pw,cv,{data:SRC,mute:true}); stg.appendChild(v.el); liveViews.add(v); S.athPvV=v }
function athStat(){ const el=document.getElementById("ath-stat"), w=athW(); if(!el||!w) return; const now=Date.now(), s=athState(now,w), ctx=s.ctx, loc=ctx.loc;
 const P={morning:"🌅 أذكار الصباح",evening:"🌇 أذكار المساء",day:"🌙 أذكار عامة"}, left=s.show?Math.max(0,Math.ceil((s.end-now)/1000)):s.next?Math.max(0,Math.ceil((s.next-now)/1000)):0, mm=t=>Math.floor(t/60)+":"+String(t%60).padStart(2,"0");
 const nxp=ctx.times?ATH_PRAYERS.find(([k])=>ctx.times[k]>now):null;
 el.innerHTML=`<div><small>${esc(loc.ar)} — الآن</small><b>${athFmtT(now,loc.tz)}</b></div><div><small>الفترة الحالية</small><b>${P[ctx.period]}${ctx.friday?" · 🕌 الجمعة":""}${ctx.ramadan?" · 🏮":""}</b></div><div><small>${athV(w,"athOn")===false?"الأذكار متوقفة":s.show?"يختفي بعد":"الذكر التالي بعد"}</small><b>${athV(w,"athOn")===false?"—":mm(left)}</b></div>
  ${nxp?`<div style="grid-column:span 3"><small>الصلاة القادمة</small><b>${nxp[1]} ${athFmtT(ctx.times[nxp[0]],loc.tz)}</b> <span class="mut small">${w.athPrayer?"· التنبيه مفعّل":"· التنبيه غير مفعّل"}</span></div>`:""}`;
 // تحديث المعاينة عند تبدّل الذكر
 const k=s.k+"|"+s.show; if(k!==S.athLastK){ S.athLastK=k; athPvApply() } }
function athMount(){ if(!document.getElementById("athcss")){ const st=document.createElement("style"); st.id="athcss"; st.textContent=ATH_CSSX; document.head.appendChild(st) }
 S.athPvV=null; athPvApply(); athStat(); clearInterval(S.athTick); S.athTick=setInterval(()=>{ if(S.page!=="athkar"){ clearInterval(S.athTick); return } athStat(); const c=document.querySelector("[data-athclock]"), w=athW(); if(c&&w) c.textContent=athFmtT(Date.now(),(athLoc(w)||ATH_CITY.riyadh).tz) },1000);
 athDesignPv() }
/* معاينات التصاميم: تُركّب فقط وهي ظاهرة (dpvObserve) — ولا تعمل في الخلفية */
function athDesignPv(){ if(!document.getElementById("ath-dg")) return; const w=athW(); const T=["سبحان الله وبحمده، سبحان الله العظيم","أستغفر الله وأتوب إليه","اللهم صل وسلم على نبينا محمد","لا حول ولا قوة إلا بالله"];
 dpvObserve("athd","[data-athdpv]",b=>{ const cv={w:600,h:180}; const stg=document.createElement("div"); stg.className="stage"; stg.style.cssText=`background:none;width:${cv.w}px;height:${cv.h}px;position:absolute;left:0;top:0;transform-origin:0 0`; b.innerHTML=""; b.appendChild(stg); dpvFit(b,stg,cv.w,cv.h);
  const i=ATH_DESIGNS.findIndex(d=>d.id===b.dataset.athdpv); const keep=w?{athAnim:w.athAnim,athOrn:w.athOrn}:{};
  const pw=newWidget("athkar",{...keep,id:"pv_athd_"+b.dataset.athdpv,athDesign:b.dataset.athdpv,athForce:T[i%T.length],x:.03,y:.06,w:.94,h:.88,locked:true,visible:true});
  const v=new View(pw,cv,{mute:true}); stg.appendChild(v.el); b.__v=v;
  b.parentElement.onmouseenter=()=>{ v.athKey=null; v.refreshAth(null,true) } },b=>{ b.innerHTML=""; b.__v=null },{hover:true}) }

const _rpAth=renderPage; renderPage=function(soft){ if(S.page!=="athkar") return _rpAth(soft);
 views.clear(); liveViews.clear(); const pg=document.getElementById("pg"); pg.innerHTML=athHTML(); athMount();
 document.querySelectorAll("[data-go]").forEach(b=>b.classList.toggle("on",b.dataset.go===S.page)); if(typeof v27Nav==="function"&&(typeof V71_ON==="undefined"||V71_ON)&&document.getElementById("nav")) v27Nav() };

function athPresetModal(id){ const p=ATH_PRESETS.find(x=>x.id===id), w=athW(); if(!p||!w) return; const next={...ATH_DEFAULTS,...w,...JSON.parse(JSON.stringify(p.p))};
 const m=modal(`<h3>${p.ic} ${esc(p.ar)}</h3><p class="mut">${esc(p.desc)}</p><div class="card"><b>الإعدادات بعد التفعيل:</b><ul class="ath-sum">${athSummary(next).map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>
  <div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn" data-close>رجوع</button><button class="btn pri" data-athpreok="${p.id}">تفعيل الوضع</button></div>`);
 m.querySelector("[data-athpreok]").onclick=()=>{ Object.assign(w,JSON.parse(JSON.stringify(p.p))); save(); pushLayout(); m.remove(); toast("✅ تم تفعيل "+p.ar); renderPage(true) } }

document.addEventListener("click",e=>{ if(S.page!=="athkar") return; const t=e.target.closest&&e.target.closest("[data-athstart],[data-athtoggle],[data-athtest],[data-athtab],[data-athd],[data-athpreset],[data-athaddc],[data-athdelc],[data-athsetsave],[data-athsetload],[data-athsetdel],[data-athpvctx],[data-athpvprayer],[data-athclr],[data-athclipdel],[data-athstudio]"); if(!t) return; const d=t.dataset, w=athW();
 if(d.athstart!==undefined){ athEnsure(); toast("📿 تمت إضافة الأذكار الذكية"); return renderPage(true) }
 if(!w) return;
 if(d.athtoggle!==undefined) return athSet("athOn",athV(w,"athOn")===false,true);
 if(d.athtest!==undefined){ w.athTest=Date.now(); save(); pushLayout(); const s=athState(w.athTest,w); S.athPvForce=null; S.athLastK=null; athPvApply(); toast("▶ يظهر الذكر الحين في البث"+(athV(w,"athOn")===false?" (تجربة — الأذكار متوقفة)":"")); return }
 if(d.athtab){ S.athTab=d.athtab; document.querySelectorAll("[data-athtab]").forEach(b=>b.classList.toggle("on",b.dataset.athtab===d.athtab)); document.getElementById("ath-tab").innerHTML=athTabHTML(w,d.athtab); athDesignPv(); return }
 if(d.athd){ w.athDesign=d.athd; if(w.athFont&&!e.shiftKey) {} save(); pushLayout(); document.querySelectorAll("[data-athd]").forEach(b=>b.classList.toggle("on",b.dataset.athd===d.athd)); S.athPvV=null; athPvApply(); return }
 if(d.athpreset) return athPresetModal(d.athpreset);
 if(d.athaddc!==undefined){ const i=document.getElementById("ath-newc"), v=(i&&i.value||"").trim(); if(!v) return toast("اكتب الذكر أولاً"); w.athCustom=(w.athCustom||[]).concat([{id:"c_"+Date.now().toString(36),t:v.slice(0,200)}]).slice(0,60); const c=Object.assign({},athV(w,"athCats")); c.custom=true; w.athCats=c; save(); pushLayout(); toast("✅ تمت إضافة الذكر"); return renderPage(true) }
 if(d.athdelc){ w.athCustom=(w.athCustom||[]).filter(x=>x.id!==d.athdelc); save(); pushLayout(); return renderPage(true) }
 if(d.athsetsave!==undefined){ const n=(document.getElementById("ath-setn").value||"").trim()||("مجموعة "+((w.athSets||[]).length+1)); w.athSets=(w.athSets||[]).concat([{name:n.slice(0,40),cats:{...athV(w,"athCats")},off:[...(w.athOff||[])]}]).slice(0,12); save(); pushLayout(); toast("💾 تم حفظ «"+n+"»"); return renderPage(true) }
 if(d.athsetload){ const s=(w.athSets||[])[+d.athsetload]; if(!s) return; w.athCats={...s.cats}; w.athOff=[...s.off]; save(); pushLayout(); toast("✅ تم تطبيق «"+s.name+"»"); return renderPage(true) }
 if(d.athsetdel){ w.athSets=(w.athSets||[]).filter((_,i)=>i!==+d.athsetdel); save(); pushLayout(); return renderPage(true) }
 if(d.athpvctx){ const it=ATH_DB.filter(x=>x.cat===d.athpvctx); const x=it[Math.floor(Math.random()*it.length)]; S.athPvForce={t:x.t,src:x.src,cat:x.cat,until:Date.now()+8000}; S.athPvV=null; athPvApply(); return }
 if(d.athpvprayer!==undefined){ S.athPvForce={t:"حان الآن وقت صلاة المغرب",src:"مواقيت الصلاة",cat:"prayer",until:Date.now()+8000}; S.athPvV=null; athPvApply(); const el=document.querySelector("#ath-pv .athw"); if(el) el.classList.add("ath-pr"); return }
 if(d.athclr) return athSet(d.athclr,"");
 if(d.athclipdel){ const c={...(w.athSoundClips||{})}; delete c[d.athclipdel]; w.athSoundClips=c; save(); pushLayout(); return renderPage(true) }
 if(d.athstudio!==undefined){ setTimeout(()=>toast("🖥 إذا انفتح بطوط ستوديو بتنضاف الأذكار كمصدر — وإذا ما انفتح: افتح البرنامج ← مكتبة الإضافات ← «عناصري الحالية» ← الأذكار الذكية"),300) }
});
document.addEventListener("change",async e=>{ if(S.page!=="athkar") return; const t=e.target, d=t.dataset, w=athW(); if(!w) return;
 if(d.athk) return athSet(d.athk,t.checked,["athSound","athPrayer","athTimed"].includes(d.athk));
 if(d.aths) return athSet(d.aths,t.value,["athBg","athSoundKind","athMethod"].includes(d.aths)||d.aths==="athAnim"&&false);
 if(d.athsn) return athSet(d.athsn,+t.value);
 if(d.athn){ const v=+t.value; if(!isFinite(v)) return; return athSet(d.athn,d.athn==="athEvery"?Math.max(10,Math.min(86400,Math.round(v))):v) }
 if(d.athtxt) return athSet(d.athtxt,t.value.trim().slice(0,60),d.athtxt==="athTz");
 if(d.athevery!==undefined){ if(t.value==="custom"){ w.athEvery=+w.athEvery===300?120:+w.athEvery; if(ATH_EVERY.some(x=>x[0]===+w.athEvery)) w.athEvery=120; save(); pushLayout(); return renderPage(true) } return athSet("athEvery",+t.value,true) }
 if(d.athcountry!==undefined){ if(t.value==="custom"){ const L0=athLoc(w)||ATH_CITY.riyadh; Object.assign(w,{athCity:"custom",athLat:L0.lat,athLng:L0.lng,athTz:L0.tz}) } else { const c=ATH_CITIES.find(c=>c[2]===t.value); if(c) Object.assign(w,{athCity:c[0],athLat:c[3],athLng:c[4],athTz:c[5]}) } save(); pushLayout(); return renderPage(true) }
 if(d.athcity!==undefined){ const c=ATH_CITY[t.value]; if(c) Object.assign(w,{athCity:c.id,athLat:c.lat,athLng:c.lng,athTz:c.tz}); save(); pushLayout(); return renderPage(true) }
 if(d.athcat){ const c=Object.assign({},athV(w,"athCats")); c[d.athcat]=t.checked; return athSet("athCats",c) }
 if(d.athoff){ const s=new Set(w.athOff||[]); t.checked?s.delete(d.athoff):s.add(d.athoff); return athSet("athOff",[...s]) }
 if(d.athpl){ const l=Object.assign({},athV(w,"athPrayerList")); l[d.athpl]=t.checked; return athSet("athPrayerList",l) }
 if(d.athadj){ const a=Object.assign({},w.athAdj||{}); a[d.athadj]=Math.max(-30,Math.min(30,Math.round(+t.value||0))); return athSet("athAdj",a,true) }
 if(d.athsid){ const s=new Set(w.athSoundIds||[]); t.checked?s.add(d.athsid):s.delete(d.athsid); return athSet("athSoundIds",[...s]) }
 if(d.athclip){ const f=t.files&&t.files[0]; if(!f) return; if(f.size>300*1024) return toast("التسجيل أكبر من 300KB — قصّره أو اضغطه"); const clips={...(w.athSoundClips||{})}; if(Object.keys(clips).length>=8&&!clips[d.athclip]) return toast("الحد 8 تسجيلات");
  const url=await new Promise(r=>{ const fr=new FileReader(); fr.onload=()=>r(fr.result); fr.readAsDataURL(f) }); if(!/^data:audio\//.test(url)) return toast("الملف لازم يكون صوت"); clips[d.athclip]=url; w.athSoundClips=clips; const s=new Set(w.athSoundIds||[]); s.add(d.athclip); w.athSoundIds=[...s]; w.athSoundKind="clip"; save(); pushLayout(); toast("🎙 تم رفع التسجيل"); return renderPage(true) }
});
document.addEventListener("input",e=>{ if(S.page!=="athkar") return; const t=e.target, d=t.dataset, w=athW(); if(!w) return;
 if(d.athr){ const v=+t.value, lab=document.querySelector(`[data-athrv="${d.athr}"]`); if(lab) lab.textContent=["athStrokeW","athShadow","athGlow"].includes(d.athr)&&v<0?"تلقائي":(["athFs","athOpacity","athBgA","athSoundVol"].includes(d.athr)?Math.round(v*100)+"%":v); w[d.athr]=v; clearTimeout(S.athRT); S.athRT=setTimeout(()=>{ save(); pushLayout() },250); athPvApply() }
 if(d.athc){ w[d.athc]=t.value; clearTimeout(S.athRT); S.athRT=setTimeout(()=>{ save(); pushLayout() },250); athPvApply() }
});
