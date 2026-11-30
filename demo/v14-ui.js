/* ====== V14 — Fantastic Unified Stream Studio ======
   استوديو الرابط الموحد: شاشة بث تجريبية (كاميرا + لعبة) للمعاينة فقط، مقاسات المنصات، 20 تخطيطاً جاهزاً، مناطق آمنة،
   تحديد متعدد/نسخ ولصق/تراجع وإعادة/محاذاة، قراءة المقاسات بالبكسل، تعليمات برنامج البث، وتجربة بث بمعزل عن البيانات الحقيقية.
   مهم: مشهد المعاينة (layout.scene) لا يُرسم في رابط OBS أبداً — الرابط يعرض الإضافات فقط على خلفية شفافة. */
const S14={hist:[],fut:[],last:null,lastT:0,lid:null,mute:false,multi:new Set(),clip:null,sb:null,sbT:null,zoom:0,tab:"add",mockEdit:false,warned:"",auto:null};
const s14D=(w,h)=>"\u2066"+w+"×"+h+"\u2069";
const S14_ORIENT=cv=>cv.w>cv.h?"h":cv.w<cv.h?"v":"v";
function s14Plat(l){ l=l||L(); const sc=l.scene||{}, cv=canvasOf(l), P=S14_PLAT_BY_ID[sc.plat]; if(P&&((P.id==="custom"&&String(l.canvas).startsWith("custom"))||(P.w===cv.w&&P.h===cv.h))) return sc.plat; const c=String(l.canvas||"vertical"); return c==="horizontal"?"tt_h":c==="hd"?"hd_h":c==="hdv"?"hd_v":c.startsWith("custom")?"custom":"tt_v" }
function s14Scene(l){ l=l||L(); if(!l.scene||typeof l.scene!=="object"){ l.scene=s14DefaultScene(S14_ORIENT(canvasOf(l))); l.scene.plat=s14Plat(l) } return l.scene }
function s14Src(){ return S14.sb&&S.page==="studio"?s14SbSrc():SRC() }

/* ---------- صور المعاينة الافتراضية (رسومات أصلية — لا تظهر في الرابط) ---------- */
const S14_IMG_CAM=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 720" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="r" cx=".7" cy=".35" r=".9"><stop offset="0" stop-color="#6b4a3a"/><stop offset=".55" stop-color="#2a1e22"/><stop offset="1" stop-color="#0d0a10"/></radialGradient><radialGradient id="b" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient><radialGradient id="b2" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9fb8ff" stop-opacity=".45"/><stop offset="1" stop-color="#9fb8ff" stop-opacity="0"/></radialGradient><linearGradient id="m" x1="1" x2="0"><stop offset="0" stop-color="#ffcf9a"/><stop offset=".25" stop-color="#3a2a26"/><stop offset="1" stop-color="#140e10"/></linearGradient></defs><rect width="640" height="720" fill="url(#r)"/><circle cx="560" cy="120" r="60" fill="url(#b)"/><circle cx="90" cy="200" r="45" fill="url(#b2)"/><circle cx="600" cy="320" r="34" fill="url(#b)"/><circle cx="40" cy="520" r="70" fill="url(#b)"/><rect y="600" width="640" height="120" fill="#120c0e" opacity=".6"/><path d="M160 720c6-130 70-200 160-200s154 70 160 200z" fill="url(#m)"/><ellipse cx="320" cy="400" rx="86" ry="104" fill="url(#m)"/><path d="M236 352c12-84 156-96 170 0-24-36-132-40-170 0z" fill="#0d0809"/><rect x="300" y="498" width="40" height="30" fill="#1a1214"/></svg>`;
const S14_IMG_GAME=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1b2a5a"/><stop offset=".55" stop-color="#e0773c"/><stop offset=".62" stop-color="#ffb36b"/></linearGradient><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2b3a2a"/><stop offset="1" stop-color="#0e140e"/></linearGradient><linearGradient id="rd" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3a3d46"/><stop offset="1" stop-color="#16171c"/></linearGradient></defs><rect width="1280" height="460" fill="url(#s)"/><circle cx="640" cy="420" r="70" fill="#ffd39a" opacity=".9"/><path d="M0 430l160-120 140 90 180-170 170 150 150-110 200 140 120-80 160 110v80H0z" fill="#2a1c2c" opacity=".9"/><rect y="440" width="1280" height="280" fill="url(#g)"/><path d="M560 440h160l420 280H140z" fill="url(#rd)"/><path d="M636 450h8l10 40h-28zM630 520h20l16 70h-52zM620 640h40l22 80h-84z" fill="#f4d35e" opacity=".85"/><g transform="translate(560 560)"><path d="M10 80l20-50h100l20 50z" fill="#c8102e"/><rect x="0" y="78" width="160" height="34" rx="8" fill="#9b0c23"/><rect x="40" y="40" width="80" height="26" rx="6" fill="#1d2433"/><circle cx="30" cy="114" r="16" fill="#111"/><circle cx="130" cy="114" r="16" fill="#111"/></g><g font-family="sans-serif" font-weight="700" fill="#fff"><rect x="30" y="30" width="230" height="64" rx="10" fill="#000" opacity=".45"/><text x="48" y="74" font-size="34">LAP 2/3</text><rect x="1050" y="590" width="200" height="100" rx="12" fill="#000" opacity=".45"/><text x="1070" y="660" font-size="54">186</text><text x="1182" y="660" font-size="22">KM/H</text><rect x="1060" y="30" width="190" height="130" rx="10" fill="#000" opacity=".45"/><path d="M1090 140c20-70 60-90 90-60s40 50 50 0" stroke="#7dd3fc" stroke-width="5" fill="none"/></g></svg>`;
const s14Uri=s=>"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s);
/** صور صانع المحتوى للمعاينة: تُحفظ في هذا المتصفح فقط (لا تُرفع ولا تظهر في الرابط إلا بتفعيل خيار «إظهار صوري في الرابط») */
function s14ImgKey(k){ return "b6o6.s14img."+k }
function s14Img(k){ try{ return localStorage.getItem(s14ImgKey(k))||"" }catch(_){ return "" } }
function s14ImgSet(k,v){ try{ if(v) localStorage.setItem(s14ImgKey(k),v); else localStorage.removeItem(s14ImgKey(k)); return true }catch(_){ toast("مساحة المتصفح لا تكفي للصورة — جرّب صورة أصغر"); return false } }
function s14Downscale(file,max){ return new Promise((res,rej)=>{ const fr=new FileReader(); fr.onerror=rej; fr.onload=()=>{ const im=new Image(); im.onerror=rej; im.onload=()=>{ const sc=Math.min(1,max/Math.max(im.width,im.height)), c=document.createElement("canvas"); c.width=Math.round(im.width*sc); c.height=Math.round(im.height*sc); c.getContext("2d").drawImage(im,0,0,c.width,c.height); res(c.toDataURL("image/jpeg",.82)) }; im.src=fr.result }; fr.readAsDataURL(file) }) }

/* ---------- الواجهة ---------- */
const S14_FEATURED=[["likes","❤️","أعلى المكبسين"],["gifts","🎁","أعلى الداعمين"],["recentGifts","🕒","آخر داعم"],["recentFollows","➕","آخر متابع"],["donLast5","🧾","آخر خمسة داعمين"],["subathon","⏳","مؤقت السابثون"],["duration","⏲️","مدة البث"],["srules","📜","قوانين السابثون"],["uchat","💬","الشات الموحد"],["fcount","👥","عداد المتابعين"],["sgoal","🎯","أهداف الدعم"],["goal","🎯","هدف التكبيس"],["donTicker","💸","شريط الدعم"],["abox","🔔","الأليرتات"],["rank","🏆","Top Gift"],["chatstats","📊","عدد المشاهدين والإحصائيات"],["rcard","🪧","نص / صورة / شعار"],["kit","🎛️","إطارات ومؤثرات متحركة"]];
function s14PlatOpts(cur){ return S14_PLATFORMS.map(p=>`<option value="${p.id}" ${p.id===cur?"selected":""}>${esc(p.name)} — ${p.orient==="v"?"عمودي":p.orient==="h"?"أفقي":"مخصص"}${p.w?" "+s14D(p.w,p.h):""}</option>`).join("") }
function s14TplSVG(t,cv){ const W=t.o==="h"?160:90, H=t.o==="h"?90:160, r=(x,c,op)=>x?`<rect x="${(x.x*W).toFixed(1)}" y="${(x.y*H).toFixed(1)}" width="${(x.w*W).toFixed(1)}" height="${(x.h*H).toFixed(1)}" rx="2" fill="${c}" opacity="${op}"/>`:"";
 return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="s14-tsvg"><rect width="${W}" height="${H}" rx="4" fill="#0c0f18"/>${r(t.game,"url(#s14gg)",1)}${r(t.cam,"url(#s14gc)",1)}${r(t.cam2,"url(#s14gc2)",1)}${(t.slots||[]).map(([k,x])=>r(x,"#e8c46a",.85)).join("")}
 ${t.cam?`<circle cx="${((t.cam.x+t.cam.w/2)*W).toFixed(1)}" cy="${((t.cam.y+t.cam.h*.42)*H).toFixed(1)}" r="${Math.min(t.cam.w*W,t.cam.h*H)*.16}" fill="#f1c9a5" opacity=".9"/>`:""}</svg>` }
function s14Defs(){ return `<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="s14gg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2b4a7a"/><stop offset="1" stop-color="#18321c"/></linearGradient><linearGradient id="s14gc" x1="0" x2="1"><stop offset="0" stop-color="#3a2a26"/><stop offset="1" stop-color="#6b4a3a"/></linearGradient><linearGradient id="s14gc2" x1="0" x2="1"><stop offset="0" stop-color="#2a2a40"/><stop offset="1" stop-color="#4a3a6b"/></linearGradient></defs></svg>` }
function s14HTML(){ const l=L(), cv=CV(), sc=s14Scene(l), pid=s14Plat(l), p=S14_PLAT_BY_ID[pid];
 return head("🎬 استوديو البث الموحد","رتّب شاشة بثك فوق معاينة واقعية للكاميرا واللعبة — ثم انسخ رابطاً واحداً لكل إضافاتك",`<button class="btn sm" data-lyimp>📥 استيراد تصميم</button><button class="btn sm" data-lyshare>📤 مشاركة التصميم</button>${LYS().undo?`<button class="btn sm" data-lyundo>↩ تراجع عن الاستيراد</button>`:""}<button class="btn sm" data-go="layouts">🎨 مكتبة التصاميم</button>`)+s14Defs()+
 `<div class="s14-top st-bar"><div class="s14-grp"><label>المنصة والمقاس</label><select class="inp" data-s14plat>${s14PlatOpts(pid)}</select>${pid==="custom"?`<input class="inp s14-n" type="number" min="200" max="7680" data-s14cw value="${cv.w}"><b>×</b><input class="inp s14-n" type="number" min="200" max="7680" data-s14ch value="${cv.h}"><button class="btn sm" data-s14custom>تطبيق</button>`:`<span class="tag">${s14D(cv.w,cv.h)}</span>`}</div>
  <div class="s14-grp"><label>مقاسات سريعة</label>${Object.entries(CANVASES).map(([k,c])=>`<button class="btn xs ${l.canvas===k?"on":""}" data-canvas="${k}">${c.label}</button>`).join("")}<button class="btn xs ${String(l.canvas).startsWith("custom")?"on":""}" data-canvas="custom">مخصص…</button></div>
  <div class="s14-grp"><label>المشهد</label>${layoutPicker()}<button class="btn sm" data-lay="new">+ جديد</button><button class="btn sm" data-lay="dup">نسخ</button><button class="btn sm" data-lay="ren">تسمية</button><button class="btn sm dng" data-lay="del">حذف</button></div></div>
 <div class="studio s14">
  <div class="card s14-lib">${s14LibHTML(l,cv,sc,pid)}</div>
  <div class="s14-mid"><div class="s14-tools">${s14ToolsHTML()}</div><div class="stagewrap" id="stagewrap"><div class="stage-outer" id="stageouter"><div class="stage ${S.settings.bg==="chk"?"chk":""} s14-stage" id="stage"></div></div></div>
   <div class="s14-bot"><button class="btn sm ${S14.sb?"pri":""}" data-s14sb>${S14.sb?"⏹ إيقاف تجربة البث":"🧪 تجربة البث"}</button>${S14.sb?`<span class="s14-demo">${[["gift","🎁 دعم"],["follow","➕ متابع"],["like","❤️ تكبيس"],["top","👑 تغيّر الترتيب"],["sub","⏳ +5 دقائق"],["alert","🔔 أليرت"],["chat","💬 رسالة"],["auto","▶ عرض تلقائي"]].map(([k,n])=>`<button class="btn xs" data-s14demo="${k}">${n}</button>`).join("")}</span><span class="tag">بيانات تجريبية منفصلة — لا تصل للبث الحقيقي</span>`:""}
    <span style="flex:1"></span><span class="pill small">✓ الحفظ تلقائي</span><button class="btn sm" data-preview="">👁 معاينة الرابط</button><button class="btn sm pri" data-s14copy>🔗 نسخ رابط البث الموحد</button></div></div>
  <div class="s14-side"><div class="card layers" id="layers"></div><div class="card" id="props"></div></div>
 </div><div class="s14-real"><span class="small mut">اختبار الرابط الحقيقي — أحداث تجريبية معلّمة تصل لروابط OBS (لتجربة الأصوات والأليرتات داخل برنامج البث). للتجربة داخل المحرر فقط استخدم «🧪 تجربة البث».</span>${testBar()}</div>` }
function s14ToolsHTML(){ const n=S14.multi.size;
 return `<button class="btn xs" data-s14t="undo" title="Ctrl+Z" ${S14.hist.length?"":"disabled"}>↩ تراجع</button><button class="btn xs" data-s14t="redo" title="Ctrl+Y" ${S14.fut.length?"":"disabled"}>↪ إعادة</button>
 <i class="s14-sep"></i><button class="btn xs" data-s14t="copy" title="Ctrl+C">📋 نسخ</button><button class="btn xs" data-s14t="paste" title="Ctrl+V" ${S14.clip?"":"disabled"}>📥 لصق</button><button class="btn xs" data-s14t="group" title="Shift+نقرة لتحديد أكثر من عنصر" ${n>1?"":"disabled"}>🔗 تجميع</button><button class="btn xs" data-s14t="ungroup">⛓️ فك التجميع</button>
 <i class="s14-sep"></i>${[["l","⇤ يمين"],["c","↔ وسط"],["r","⇥ يسار"],["t","⤒ أعلى"],["m","↕ منتصف"],["b","⤓ أسفل"]].map(([k,t])=>`<button class="btn xs" data-s14al="${k}" title="محاذاة">${t}</button>`).join("")}${n>2?`<button class="btn xs" data-s14al="dh">توزيع أفقي</button><button class="btn xs" data-s14al="dv">توزيع عمودي</button>`:""}
 <i class="s14-sep"></i><button class="btn xs ${S14.mockEdit?"pri":""}" data-s14t="mock">🎥 ${S14.mockEdit?"إنهاء ترتيب الكاميرا واللعبة":"ترتيب الكاميرا واللعبة"}</button><button class="btn xs" data-s14t="swap">⇅ عكس الترتيب</button>
 <i class="s14-sep"></i><label class="row small" style="gap:4px"><input type="checkbox" data-act="snap" ${S.settings.snap!==false?"checked":""}> التقاط ذكي</label><select class="inp" data-act="addW" style="width:auto;padding:3px 6px"><option value="">+ إضافة عنصر…</option><option value="@rotation">🔄 الحسابات المتناوبة</option><option value="@single">🌐 حساب منفرد</option><option value="@panel-social">🗂️ عرض جميع الحسابات</option><option value="@lb3">🏆 قائمة Pro — أفضل 3</option><option value="@lb5">🏆 قائمة Pro — أفضل 5</option><option value="@lb10">🏆 قائمة Pro — أفضل 10</option><option value="@lb20">🏆 قائمة Pro — أفضل 20</option><option value="@lbLikes">❤️ قائمة التكبيس Pro</option>${Object.entries(TYPES).filter(([k])=>k!=="social"&&k!=="socialPanel").map(([k,t])=>`<option value="${k}">${t.icon} ${t.label}</option>`).join("")}</select>
 <i class="s14-sep"></i><button class="btn xs" data-s14z="-">−</button><button class="btn xs" data-s14z="0">${S14.zoom?Math.round(S14.zoom*100)+"%":"ملاءمة"}</button><button class="btn xs" data-s14z="+">+</button>${n>1?`<span class="tag">${n} عناصر محددة</span>`:""}` }
function s14LibHTML(l,cv,sc,pid){ const tab=S14.tab, o=S14_ORIENT(cv);
 const tabs=`<div class="s14-tabs">${[["add","➕ الإضافات"],["tpl","🧩 التخطيطات"],["scene","🎥 المعاينة"],["guide","⚙️ إعدادات البرنامج"]].map(([k,n])=>`<button class="btn xs ${tab===k?"on":""}" data-s14tab="${k}">${n}</button>`).join("")}</div>`;
 if(tab==="tpl") return tabs+`<p class="mut small">التخطيط يرتّب الكاميرا واللعبة ويقترح أماكن عناصرك الحالية — لا يحذف أي عنصر.</p><label class="row small" style="gap:6px;margin:4px 0"><input type="checkbox" data-s14addmiss ${S.settings.s14AddMiss?"checked":""}> أضف العناصر الناقصة للتخطيط</label>
  ${[["v","البث العمودي"],["h","البث الأفقي"]].map(([k,n])=>`<h4>${n}${k!==o?` <span class="tag">يحتاج مقاساً ${k==="v"?"عمودياً":"أفقياً"}</span>`:""}</h4><div class="s14-tpls">${S14_TEMPLATES.filter(t=>t.o===k).map(t=>`<button class="s14-tpl ${sc.tpl===t.id?"on":""} ${k!==o?"dim":""}" data-s14tpl="${t.id}">${s14TplSVG(t,cv)}<span>${esc(t.name)}</span></button>`).join("")}</div>`).join("")}`;
 if(tab==="scene"){ const px=(k,n)=>{ const r=sc[k]; if(!r) return `<div class="s14-rr"><b>${n}</b><span class="mut small">غير موجودة في هذا التخطيط</span><button class="btn xs" data-s14addr="${k}">+ إضافة</button></div>`; const P=s14Px(r,cv); return `<div class="s14-rr"><b>${n}</b>${["x","y","w","h"].map(f=>`<label>${f==="w"?"العرض":f==="h"?"الارتفاع":f.toUpperCase()}<input class="inp s14-n" type="number" data-s14r="${k}.${f}" value="${P[f]}"></label>`).join("")}<button class="btn xs" data-s14rm="${k}" title="إزالة">✕</button></div>` };
  return tabs+`<div class="note small">الكاميرا واللعبة هنا صور توضيحية للمعاينة فقط — لا تظهر في الرابط. ضع الكاميرا الحقيقية والتقاط اللعبة في برنامج البث تحت طبقة الرابط.</div>
  <label class="row small s14-ck"><input type="checkbox" data-s14o="mock" ${sc.mock!==false?"checked":""}> إظهار الصور التجريبية</label><label class="row small s14-ck"><input type="checkbox" data-s14o="safe" ${sc.safe!==false?"checked":""}> إظهار المناطق الآمنة (واجهة ${esc(S14_PLAT_BY_ID[pid].app==="tiktok"?"تيك توك":S14_PLAT_BY_ID[pid].name)})</label>
  ${px("cam",sc.cam2?"الكاميرا 1":"الكاميرا")}${sc.cam2?px("cam2","الكاميرا 2"):""}${px("game","اللعبة")}
  <h4>صورك للمعاينة</h4><div class="s14-imgs">${[["cam","صورتك (الكاميرا)"],["game","صورة اللعبة"]].map(([k,n])=>`<div class="s14-im"><div class="s14-th" style="background-image:url('${s14Img(k)||s14Uri(k==="cam"?S14_IMG_CAM:S14_IMG_GAME)}')"></div><b class="small">${n}</b><label class="btn xs">رفع صورة<input type="file" accept="image/*" data-s14up="${k}" hidden></label>${s14Img(k)?`<button class="btn xs" data-s14imgx="${k}">الصورة الافتراضية</button>`:""}</div>`).join("")}</div>
  <p class="mut small">تُحفظ صورك في هذا المتصفح فقط.</p>
  <label class="row small s14-ck"><input type="checkbox" data-s14inlink ${l.widgets.some(w=>w.s14bg)?"checked":""}> إظهار صوري وخلفياتي داخل الرابط (اختياري)</label>
  <p class="mut small">عند تفعيله تُضاف صورك كطبقة مقفلة أسفل الإضافات في الرابط — مفيد إذا كانت صورة ثابتة أو خلفية. الكاميرا الحية والتقاط اللعبة يبقيان من برنامج البث.</p>` }
 if(tab==="guide"){ const G=s14Guide(pid,cv,sc), cs=S.settings.s14Src||{cam:"1920x1080",game:"1920x1080"}, srcOpt=(k,v)=>`<select class="inp" data-s14src="${k}" style="width:auto">${["1920x1080","1280x720","1080x1920","2560x1440","3840x2160"].map(x=>`<option ${v===x?"selected":""}>${x}</option>`).join("")}</select>`;
  const crop=(k,n)=>{ const r=s14Px(sc[k],cv); if(!r) return ""; const [sw,sh]=String(cs[k==="cam2"?"cam":k]||"1920x1080").split("x").map(Number), c=s14Crop(sw,sh,r.w,r.h); return c?`<tr><td>${n}</td><td>${s14D(sw,sh)}</td><td>${s14D(r.w,r.h)}</td><td>${c.left}</td><td>${c.right}</td><td>${c.top}</td><td>${c.bottom}</td></tr>`:"" };
  return tabs+`<div class="s14-guide"><h4>${esc(G.plat.name)} — ${G.plat.orient==="h"?"بث أفقي":G.plat.orient==="v"?"بث عمودي":"مقاس مخصص"} <span class="tag">${s14D(cv.w,cv.h)} · \u2066${G.ratio}\u2069</span></h4><ol>${G.steps.map(s=>`<li>${esc(s)}</li>`).join("")}</ol>
  <table class="s14-tb"><tr><th>العنصر</th><th>العرض</th><th>الارتفاع</th><th>X</th><th>Y</th></tr>${G.rows.map(r=>`<tr><td>${esc(r.name)}</td><td>${r.w}</td><td>${r.h}</td><td>${r.x}</td><td>${r.y}</td></tr>`).join("")}</table>
  <button class="btn sm pri" data-s14copyg>📋 نسخ الإعدادات</button>
  <h4 style="margin-top:12px">✂️ قص الكاميرا واللعبة بدون تشويه</h4><p class="mut small">اختر مقاس المصدر الأصلي، ونحسب لك مقدار القص من كل جهة (بكسل من المصدر) لملء المنطقة مع المحافظة على النسبة. في OBS: Alt + السحب أو Edit Transform ← Crop.</p>
  <div class="row small" style="gap:6px">الكاميرا ${srcOpt("cam",cs.cam)} اللعبة ${srcOpt("game",cs.game)}</div>
  <table class="s14-tb"><tr><th>العنصر</th><th>المصدر</th><th>المنطقة</th><th>قص يسار</th><th>يمين</th><th>أعلى</th><th>أسفل</th></tr>${crop("cam",sc.cam2?"الكاميرا 1":"الكاميرا")}${crop("cam2","الكاميرا 2")}${crop("game","اللعبة")}</table>
  <p class="mut small">الرابط لا يلتقط الكاميرا أو اللعبة بنفسه — هذه تُضاف من برنامج البث تحت طبقة الرابط.</p></div>` }
 return tabs+`<div class="s14-adds">${S14_FEATURED.filter(([k])=>TYPES[k]).map(([k,i,n])=>`<button class="s14-add" data-s14add="${k}"><span>${i}</span><b>${esc(n)}</b></button>`).join("")}</div>
  <details><summary class="small">كل العناصر (${Object.keys(TYPES).length})</summary><div class="s14-adds">${Object.entries(TYPES).filter(([k])=>k!=="social"&&k!=="socialPanel").map(([k,t])=>`<button class="s14-add sm" data-s14add="${k}"><span>${t.icon}</span><b>${esc(t.label)}</b></button>`).join("")}<button class="s14-add sm" data-s14add="@rotation"><span>🔄</span><b>الحسابات المتناوبة</b></button><button class="s14-add sm" data-s14add="@lb5"><span>🏆</span><b>قائمة Pro</b></button></div></details>
  <p class="mut small">بعد الإضافة اختر تصميمه وخصّصه من لوحة الخصائص يسار الشاشة.</p>` }

/* ---------- طبقة المعاينة والمناطق الآمنة داخل الشاشة ---------- */
function s14Mount(){ const stage=document.getElementById("stage"); if(!stage) return; const l=L(), sc=s14Scene(l), cv=CV();
 stage.querySelectorAll(":scope>.s14-mock,:scope>.s14-safe,:scope>.s14-read").forEach(x=>x.remove());
 const m=document.createElement("div"); m.className="s14-mock"+(S14.mockEdit?" edit":"")+(sc.mock===false?" off":""); stage.prepend(m);
 for(const k of ["game","cam","cam2"]){ const r=sc[k]; if(!r) continue; const P=s14Px(r,cv), b=document.createElement("div"); b.className="s14-mb s14-"+k; b.dataset.s14m=k;
  const img=s14Img(k==="cam2"?"cam":k)||s14Uri(k==="game"?S14_IMG_GAME:S14_IMG_CAM); b.style.cssText=`left:${P.x}px;top:${P.y}px;width:${P.w}px;height:${P.h}px;background-image:url("${img}")`;
  b.innerHTML=`<span class="s14-ml">${k==="game"?"🎮 اللعبة":k==="cam2"?"🎥 الكاميرا 2":"🎥 الكاميرا"} · ${s14D(P.w,P.h)}</span><i class="s14-mh"></i>`; m.appendChild(b) }
 if(sc.safe!==false){ const z=document.createElement("div"); z.className="s14-safe"; z.innerHTML=s14SafeFor(s14Plat(l)).map(x=>{ const P=s14Px(x.r,cv); return `<div class="s14-z" style="left:${P.x}px;top:${P.y}px;width:${P.w}px;height:${P.h}px"><span>${esc(x.name)}</span></div>` }).join(""); stage.appendChild(z) }
 if(!stage.__s14){ stage.__s14=true; stage.addEventListener("pointerdown",s14MockDown,true) }
 s14MarkMulti(); s14Warn(true) }
function s14MockDown(e){ if(!S14.mockEdit) return; const b=e.target.closest(".s14-mb"); if(!b) return; e.stopPropagation(); e.preventDefault(); const sc=s14Scene(), k=b.dataset.s14m, r=sc[k], cv=CV(), rs=e.target.classList.contains("s14-mh"), o={...r}, sx=e.clientX, sy=e.clientY;
 const mv=ev=>{ const dx=(ev.clientX-sx)/stageScale/cv.w, dy=(ev.clientY-sy)/stageScale/cv.h, q=v=>Math.round(v*10000)/10000, sn=(v,c)=>{ for(const t of c) if(Math.abs(v-t)<8/cv.w) return t; return v };
  if(rs){ r.w=q(clamp(sn(o.x+o.w+dx,[1,.5])-o.x,.05,1-o.x)); r.h=q(clamp(sn(o.y+o.h+dy,[1,.5])-o.y,.05,1-o.y)) }
  else { r.x=q(clamp(sn(o.x+dx,[0,.5-o.w/2,1-o.w]),0,1-r.w)); r.y=q(clamp(sn(o.y+dy,[0,.5-o.h/2,1-o.h]),0,1-r.h)) }
  const P=s14Px(r,cv); Object.assign(b.style,{left:P.x+"px",top:P.y+"px",width:P.w+"px",height:P.h+"px"}); b.querySelector(".s14-ml").textContent=`${k==="game"?"🎮 اللعبة":"🎥 الكاميرا"} · ${s14D(P.w,P.h)} · X ${P.x} · Y ${P.y}` };
 const up=()=>{ removeEventListener("pointermove",mv); removeEventListener("pointerup",up); s14SyncBg(); save(); pushLayout(); if(S14.tab==="scene"||S14.tab==="guide") s14LibRefresh() };
 addEventListener("pointermove",mv); addEventListener("pointerup",up) }
function s14LibRefresh(){ const el=document.querySelector(".s14-lib"); if(el) el.innerHTML=s14LibHTML(L(),CV(),s14Scene(),s14Plat()) }
function s14ToolsRefresh(){ const el=document.querySelector(".s14-tools"); if(el) el.innerHTML=s14ToolsHTML() }
function s14MarkMulti(){ for(const v of views.values()) v.el.classList.toggle("s14-ms",S14.multi.has(v.w.id)&&S14.multi.size>1) }

/** المقاس والموقع بالبكسل + المسافات لأقرب عنصر أو حافة أثناء التحريك */
function s14Read(w){ const stage=document.getElementById("stage"); if(!stage) return; stage.querySelectorAll(".s14-read,.s14-gap").forEach(x=>x.remove()); if(!w) return; const cv=CV(), P=s14Px(w,cv);
 const t=document.createElement("div"); t.className="s14-read"; t.style.cssText=`left:${P.x}px;top:${Math.max(0,P.y-44)}px`; t.textContent=`${P.w}×${P.h} · X ${P.x} · Y ${P.y}`; stage.appendChild(t);
 const others=L().widgets.filter(o=>o.id!==w.id&&o.visible!==false&&!S14.multi.has(o.id)).map(o=>s14Px(o,cv)), ov=(a1,a2,b1,b2)=>Math.min(a2,b2)-Math.max(a1,b1)>0;
 const gaps=[["l",P.x,others.filter(o=>o.x+o.w<=P.x&&ov(P.y,P.y+P.h,o.y,o.y+o.h)).reduce((m,o)=>Math.min(m,P.x-(o.x+o.w)),P.x)],["r",cv.w-P.x-P.w,others.filter(o=>o.x>=P.x+P.w&&ov(P.y,P.y+P.h,o.y,o.y+o.h)).reduce((m,o)=>Math.min(m,o.x-P.x-P.w),cv.w-P.x-P.w)],["t",P.y,others.filter(o=>o.y+o.h<=P.y&&ov(P.x,P.x+P.w,o.x,o.x+o.w)).reduce((m,o)=>Math.min(m,P.y-(o.y+o.h)),P.y)],["b",cv.h-P.y-P.h,others.filter(o=>o.y>=P.y+P.h&&ov(P.x,P.x+P.w,o.x,o.x+o.w)).reduce((m,o)=>Math.min(m,o.y-P.y-P.h),cv.h-P.y-P.h)]];
 for(const [k,,g] of gaps){ if(g<=0) continue; const e=document.createElement("div"); e.className="s14-gap s14-g"+k;
  if(k==="l") e.style.cssText=`left:${P.x-g}px;top:${P.y+P.h/2}px;width:${g}px`; else if(k==="r") e.style.cssText=`left:${P.x+P.w}px;top:${P.y+P.h/2}px;width:${g}px`; else if(k==="t") e.style.cssText=`left:${P.x+P.w/2}px;top:${P.y-g}px;height:${g}px`; else e.style.cssText=`left:${P.x+P.w/2}px;top:${P.y+P.h}px;height:${g}px`;
  e.innerHTML=`<span>${Math.round(g)}</span>`; stage.appendChild(e) } }
/** تنبيه المناطق الآمنة */
function s14Warn(silent){ const l=L(), sc=s14Scene(l); const W=s14Warnings(l.widgets,s14Plat(l)); const ids=new Set(W.map(x=>x.id));
 document.querySelectorAll("#layers [data-selw]").forEach(e=>{ const on=ids.has(e.dataset.selw); e.classList.toggle("s14-warn",on); let b=e.querySelector(".s14-wb"); if(on&&!b){ b=document.createElement("span"); b.className="s14-wb"; b.textContent="⚠"; e.querySelector(".nm")?.after(b) } if(b) b.title=on?"قد تغطيه واجهة التطبيق: "+W.find(x=>x.id===e.dataset.selw).zones.join("، "):""; if(!on&&b) b.remove() });
 for(const v of views.values()) v.el.classList.toggle("s14-zw",ids.has(v.w.id)&&sc.safe!==false);
 const sig=W.map(x=>x.id+x.zones.join()).join("|"); if(!silent&&sig&&sig!==S14.warned){ const x=W[W.length-1]; toast(`⚠ «${x.name}» داخل منطقة قد تحجبها واجهة التطبيق: ${x.zones[0]}`) } S14.warned=sig; return W }

/* ---------- السجل: تراجع/إعادة ---------- */
function s14State(){ const l=L(); return JSON.stringify({w:l.widgets,s:l.scene||null,c:l.canvas,cw:l.cw,ch:l.ch}) }
function s14Track(){ if(S14.mute) return; const l=L(); if(!l) return; const cur=s14State(); if(S14.lid!==l.id){ S14.lid=l.id; S14.hist=[]; S14.fut=[]; S14.last=cur; return } if(cur===S14.last) return; const now=Date.now();
 if(now-S14.lastT>600||!S14.hist.length){ S14.hist.push(S14.last); if(S14.hist.length>80) S14.hist.shift() } S14.last=cur; S14.lastT=now; S14.fut=[]; if(S.page==="studio") s14ToolsRefresh() }
function s14Restore(st){ const o=JSON.parse(st), l=L(); l.widgets=o.w; l.scene=o.s||undefined; l.canvas=o.c; if(o.cw) l.cw=o.cw; if(o.ch) l.ch=o.ch; S14.last=st; S14.lastT=0; S14.mute=true; try{ save(); pushLayout() }finally{ S14.mute=false } if(!l.widgets.some(w=>w.id===S.sel)) S.sel=null; S14.multi=new Set([...S14.multi].filter(id=>l.widgets.some(w=>w.id===id))); renderPage() }
function s14Undo(){ if(!S14.hist.length) return toast("لا يوجد ما يُتراجع عنه"); S14.fut.push(s14State()); s14Restore(S14.hist.pop()) }
function s14Redo(){ if(!S14.fut.length) return toast("لا يوجد ما يُعاد"); S14.hist.push(s14State()); s14Restore(S14.fut.pop()) }

/* ---------- التحديد المتعدد، النسخ، المحاذاة ---------- */
function s14Sel(){ const l=L(), ids=S14.multi.size>1?S14.multi:new Set(S.sel?[S.sel]:[]); return l.widgets.filter(w=>ids.has(w.id)) }
function s14Copy(){ const a=s14Sel(); if(!a.length) return toast("حدّد عنصراً أولاً"); S14.clip=JSON.parse(JSON.stringify(a)); toast(`📋 نُسخ ${a.length===1?"العنصر":a.length+" عناصر"}`); s14ToolsRefresh() }
function s14Paste(){ if(!S14.clip) return; const l=L(), z0=Math.max(0,...l.widgets.map(x=>x.z)), ids=[]; const map={};
 S14.clip.forEach((o,i)=>{ const w=JSON.parse(JSON.stringify(o)); w.id="w_"+uid(); map[o.group||""]=map[o.group||""]||(o.group?o.group+"·"+Math.random().toString(36).slice(2,4):""); if(o.group) w.group=map[o.group]; w.x=clamp(w.x+.02,0,1-w.w); w.y=clamp(w.y+.02,0,1-w.h); w.z=z0+1+i; w.locked=false; w.pos="custom"; w.name=(w.name||"")+" (نسخة)"; delete w.s14bg; l.widgets.push(w); ids.push(w.id) });
 S.sel=ids[0]; S14.multi=new Set(ids.length>1?ids:[]); save(); pushLayout(); renderPage(); toast("📥 تم اللصق") }
function s14Group(){ const a=s14Sel(); if(a.length<2) return toast("حدّد عنصرين أو أكثر (Shift + نقرة)"); const g="مجموعة "+(new Set(L().widgets.map(w=>w.group).filter(Boolean)).size+1); a.forEach(w=>w.group=g); save(); pushLayout(); renderPage(); toast("🔗 تم التجميع: "+g) }
function s14Ungroup(){ const a=s14Sel(); const gs=new Set(a.map(w=>w.group).filter(Boolean)); if(!gs.size) return toast("العنصر المحدد ليس ضمن مجموعة"); L().widgets.forEach(w=>{ if(gs.has(w.group)) delete w.group }); save(); pushLayout(); renderPage(); toast("⛓️ تم فك التجميع") }
function s14Align(k){ const a=s14Sel().filter(w=>!w.locked); if(!a.length) return toast("حدّد عنصراً أولاً"); const one=a.length===1, b=one?{x:0,y:0,X:1,Y:1}:{x:Math.min(...a.map(w=>w.x)),y:Math.min(...a.map(w=>w.y)),X:Math.max(...a.map(w=>w.x+w.w)),Y:Math.max(...a.map(w=>w.y+w.h))};
 /* الواجهة عربية: «يمين» = حافة الشاشة اليمنى */
 if(k==="dh"||k==="dv"){ const ax=k==="dh"?"x":"y", sz=k==="dh"?"w":"h", s=[...a].sort((p,q)=>p[ax]-q[ax]), tot=s.reduce((n,w)=>n+w[sz],0), span=(k==="dh"?b.X-b.x:b.Y-b.y), gap=(span-tot)/(s.length-1); let c=k==="dh"?b.x:b.y; for(const w of s){ w[ax]=Math.round(c*1000)/1000; c+=w[sz]+gap } }
 else for(const w of a){ if(k==="l") w.x=b.X-w.w; if(k==="r") w.x=b.x; if(k==="c") w.x=(b.x+b.X)/2-w.w/2; if(k==="t") w.y=b.y; if(k==="b") w.y=b.Y-w.h; if(k==="m") w.y=(b.y+b.Y)/2-w.h/2; w.x=Math.round(clamp(w.x,0,1-w.w)*1000)/1000; w.y=Math.round(clamp(w.y,0,1-w.h)*1000)/1000; w.pos="custom" }
 a.forEach(refreshView); save(); pushLayout(); renderProps() }
/** يُستدعى من onStageDown: Shift+نقرة = إضافة/إزالة من التحديد */
function s14PickMulti(e,w){ if(!e.shiftKey){ if(!S14.multi.has(w.id)) { S14.multi.clear(); s14MarkMulti(); s14ToolsRefresh() } return false }
 if(!S14.multi.size&&S.sel&&S.sel!==w.id) S14.multi.add(S.sel); if(S14.multi.has(w.id)) S14.multi.delete(w.id); else S14.multi.add(w.id); s14MarkMulti(); s14ToolsRefresh(); return true }
function s14MultiMates(w){ if(S14.multi.size<2||!S14.multi.has(w.id)) return []; return L().widgets.filter(x=>x!==w&&S14.multi.has(x.id)&&!x.locked) }

/* ---------- خانات البكسل في الخصائص ---------- */
function s14PxHTML(w,cv){ const P=s14Px(w,cv); return `<div class="fld"><label>المقاس والموقع (بكسل)</label><div class="s14-pxr">${[["x","X"],["y","Y"],["w","العرض"],["h","الارتفاع"]].map(([f,n])=>`<label>${n}<input class="inp s14-n" type="number" data-s14px="${f}" data-wid="${w.id}" value="${P[f]}"></label>`).join("")}</div></div>` }

/* ---------- «إظهار صوري داخل الرابط»: طبقة صورة مقفلة أسفل الإضافات (اختياري) ---------- */
function s14SyncBg(){ const l=L(), sc=s14Scene(l); const on=l.widgets.some(w=>w.s14bg); if(!on) return; for(const w of l.widgets.filter(w=>w.s14bg)){ const r=sc[w.s14bg]; if(!r){ w.visible=false; continue } Object.assign(w,{x:r.x,y:r.y,w:r.w,h:r.h,visible:true}); const v=views.get(w.id); if(v) refreshView(w) } }
function s14BgSet(on){ const l=L(), sc=s14Scene(l); l.widgets=l.widgets.filter(w=>!w.s14bg); if(on){ const zMin=Math.min(1,...l.widgets.map(w=>w.z)); let n=0;
  for(const k of ["game","cam","cam2"]){ const r=sc[k], img=s14Img(k==="cam2"?"cam":k); if(!r||!img) continue; l.widgets.push(newWidget("rcard",{id:"w_"+uid(),name:k==="game"?"صورتي — اللعبة":"صورتي — الكاميرا",s14bg:k,rcMode:"media",rcSrc:img,rcFit:"cover",rcBg:false,x:r.x,y:r.y,w:r.w,h:r.h,z:zMin-2+(k==="game"?0:1),locked:true,visible:true,pos:"custom"})); n++ }
  if(!n){ toast("ارفع صورتك أو صورة اللعبة أولاً من «صورك للمعاينة»"); } else toast("✓ ستظهر صورك داخل الرابط أسفل الإضافات") }
 save(); pushLayout(); renderPage() }

/* ---------- تجربة البث: غرفة معزولة محلياً — لا تُرسل أي حدث للخادم ولا تلمس البيانات الحقيقية ---------- */
const S14_NAMES=["سارة","فهد","نورة","خالد","ريم","تركي","لمى","سلطان","جود","عبدالله"];
function s14SbSrc(){ const R2=S14.sb; return {D:R2.D,H:R2.H,C:R2.C,skew:0,SO:S.socials,DN:R2.DN,DC:S.donCfg,CHAT:R2.CHAT||[],LG:R2.logs||[]} }
function s14SbStart(){ const R2=newRoom(); try{ R2.C=JSON.parse(JSON.stringify(R.C)) }catch(_){ } R2.C.live=null; R2.C.session=null; R2.C.stats=undefined; R2.logs=[]; S14.sb=R2;
 const s=R2.C.subathon; if(s&&s.status!=="running"){ s.status="running"; s.endsAt=Date.now()+(remaining(s,Date.now())||2*3600e3) }
 for(let i=0;i<5;i++) s14SbEv({type:"gift",user:s14User(i),gift:GIFTS[2][0],giftId:GIFTS[2][2],diamonds:GIFTS[2][1],value:GIFTS[2][1]*(9-i*2),count:9-i*2},true);
 for(let i=0;i<5;i++) s14SbEv({type:"like",user:s14User(i+3),count:900-i*150},true);
 clearInterval(S14.sbT); S14.sbT=setInterval(()=>{ if(!S14.sb||S.page!=="studio") return; const src=s14SbSrc(); for(const v of views.values()) if(TYPES[v.w.type]?.tick) v.refresh(src) },250); renderPage() }
function s14SbStop(){ S14.sb=null; clearInterval(S14.sbT); clearInterval(S14.auto); S14.auto=null; renderPage() }
function s14User(i){ const n=S14_NAMES[i%S14_NAMES.length]; return {id:"s14demo_"+i,name:n,avatar:avatar(n)} }
function s14SbEv(ev,quiet){ const R2=S14.sb; if(!R2) return; const now=Date.now(); ev={platform:"tiktok",...ev,id:"s14_"+uid()+now,t:now,test:true,sim:true}; let res; try{ res=roomEvent(R2,ev,now) }catch(e){ applyEvent(R2.D,R2.H,ev); res={out:[{t:"event",ev}],logs:[]} }
 for(const l of res.logs||[]) R2.logs.unshift(l); R2.logs.length=Math.min(R2.logs.length,100);
 if(!quiet){ const vs=[...views.values()], src=s14SbSrc(); for(const m of res.out||[]) if(m&&m.t&&m.t!=="glog") deliver(vs,m,src) } return res }
function s14Demo(k){ if(!S14.sb) return; const vs=[...views.values()], src=s14SbSrc(), now=Date.now(), i=Math.floor(Math.random()*10);
 if(k==="gift") s14SbEv({type:"gift",user:s14User(i),gift:GIFTS[4][0],giftId:GIFTS[4][2],diamonds:GIFTS[4][1],value:GIFTS[4][1]*3,count:3});
 else if(k==="follow") s14SbEv({type:"follow",user:{...s14User(i),id:"s14demo_f"+now}});
 else if(k==="like") s14SbEv({type:"like",user:s14User(i),count:1000});
 else if(k==="chat") s14SbEv({type:"comment",user:s14User(i),text:["هلا والله 🔥","كفو!","أبدعت 👏","يا هلا بالجميع","❤️❤️"][i%5]});
 else if(k==="top"){ const a=Object.values(S14.sb.D.gifts).sort((x,y)=>y.v-x.v); const u=a[1]?{id:a[1].k,name:a[1].name,avatar:a[1].av}:s14User(9); const need=(a[0]?a[0].v-(a[1]?a[1].v:0):0)+600; s14SbEv({type:"gift",user:u,gift:GIFTS[6][0],giftId:GIFTS[6][2],diamonds:GIFTS[6][1],value:need,count:Math.max(1,Math.ceil(need/GIFTS[6][1]))}) }
 else if(k==="sub"){ const logs=subathonOp(S14.sb.C.subathon,{op:"add",ms:5*60e3,source:"manual",reason:"تجربة"},now)||[]; deliver(vs,{t:"clock",C:S14.sb.C,now,logs},src) }
 else if(k==="alert"){ const u=s14User(i); deliver(vs,{t:"alert",items:[{id:"s14a"+now,alertId:"tpl:royal",event:"follow",vars:{display_name:u.name,username:u.name},priority:1,test:true}]},src) }
 else if(k==="auto"){ if(S14.auto){ clearInterval(S14.auto); S14.auto=null; return toast("⏹ توقف العرض التلقائي") } const seq=["gift","follow","like","chat","top","sub","alert","gift","chat","like"]; let n=0; S14.auto=setInterval(()=>{ if(!S14.sb||S.page!=="studio"){ clearInterval(S14.auto); S14.auto=null; return } s14Demo(seq[n++%seq.length]) },1400); toast("▶ عرض تلقائي — اضغط مرة ثانية للإيقاف") } }

/* ---------- الأحداث ---------- */
function s14SetPlat(id){ const l=L(), p=S14_PLAT_BY_ID[id]; if(!p) return; const sc=s14Scene(l), before=S14_ORIENT(canvasOf(l)); sc.plat=id;
 if(id!=="custom"){ l.canvas=s14CanvasKey(p); if(String(l.canvas).startsWith("custom:")){ l.cw=p.w; l.ch=p.h } }
 else if(!String(l.canvas).startsWith("custom")){ const cv=canvasOf(l); l.cw=cv.w; l.ch=cv.h; l.canvas="custom:"+cv.w+"x"+cv.h }
 const after=S14_ORIENT(canvasOf(l)); if(after!==before){ const d=s14DefaultScene(after); Object.assign(sc,{tpl:d.tpl,cam:d.cam,cam2:null,game:d.game}); s14SyncBg(); toast("تغيّر اتجاه الشاشة — اختر تخطيطاً مناسباً من «التخطيطات» وراجع أماكن العناصر") }
 save(); pushLayout(); renderPage() }
document.addEventListener("click",e=>{ if(S.page!=="studio") return; const t=e.target.closest&&e.target.closest("[data-s14tab],[data-s14tpl],[data-s14add],[data-s14t],[data-s14al],[data-s14z],[data-s14sb],[data-s14demo],[data-s14copy],[data-s14copyg],[data-s14custom],[data-s14imgx],[data-s14rm],[data-s14addr]"); if(!t) return; const d=t.dataset;
 if(d.s14tab){ S14.tab=d.s14tab; return s14LibRefresh() }
 if(d.s14tpl){ const l=L(), T=S14_TPL_BY_ID[d.s14tpl], o=S14_ORIENT(CV()); if(T.o!==o){ const pid=s14Plat(l), ap=S14_PLAT_BY_ID[pid].app, alt=S14_PLATFORMS.find(p=>p.app===ap&&p.orient===T.o)||S14_PLATFORMS.find(p=>p.orient===T.o); s14Scene(l).plat=alt.id; l.canvas=s14CanvasKey(alt) }
  const r=s14ApplyTemplate(l,T.id); if(S.settings.s14AddMiss&&r.missing.length){ for(const [type,rr] of T.slots) if(r.missing.includes(type)&&TYPES[type]){ const w=addWidget(type); Object.assign(w,{x:rr.x,y:rr.y,w:rr.w,h:rr.h,pos:"custom"}) } }
  s14SyncBg(); save(); pushLayout(); renderPage(); return toast(`🧩 «${T.name}» — ${r.moved.length} عنصر رُتّب${r.missing.length&&!S.settings.s14AddMiss?` · عناصر غير موجودة: ${r.missing.map(k=>TYPES[k]?.label||k).join("، ")}`:""}`) }
 if(d.s14add){ const v=d.s14add; if(v.startsWith("@lb")) addLB(v.slice(3)); else if(v.startsWith("@")) addSocialWidget(v.slice(1)); else addWidget(v); return renderPage() }
 if(d.s14t){ const k=d.s14t; if(k==="undo") return s14Undo(); if(k==="redo") return s14Redo(); if(k==="copy") return s14Copy(); if(k==="paste") return s14Paste(); if(k==="group") return s14Group(); if(k==="ungroup") return s14Ungroup();
  if(k==="mock"){ S14.mockEdit=!S14.mockEdit; if(S14.mockEdit){ const sc=s14Scene(); if(sc.mock===false){ sc.mock=true; save() } toast("🎥 اسحب الكاميرا أو اللعبة لتحريكها، واسحب الزاوية لتغيير الحجم") } s14ToolsRefresh(); return s14Mount() }
  if(k==="swap"){ if(!s14Swap(s14Scene())) return toast("التخطيط الحالي فيه منطقة واحدة فقط"); s14SyncBg(); save(); pushLayout(); s14Mount(); return s14LibRefresh() } }
 if(d.s14al) return s14Align(d.s14al);
 if(d.s14z){ const z=S14.zoom||stageScale; S14.zoom=d.s14z==="0"?0:clamp(z*(d.s14z==="+"?1.25:.8),.1,3); fitStage(); return s14ToolsRefresh() }
 if(d.s14sb!==undefined) return S14.sb?s14SbStop():s14SbStart();
 if(d.s14demo) return s14Demo(d.s14demo);
 if(d.s14copy!==undefined){ copy(overlayURL(L())); return toast("🔗 نُسخ رابط البث الموحد — أضفه مرة واحدة في برنامج البث، والتعديلات تصله تلقائياً") }
 if(d.s14copyg!==undefined) return copy(s14Guide(s14Plat(),CV(),s14Scene()).text);
 if(d.s14custom!==undefined){ const a=+document.querySelector("[data-s14cw]").value, b=+document.querySelector("[data-s14ch]").value; if(!(a>=200&&a<=7680&&b>=200&&b<=7680)) return toast("المقاس بين 200 و 7680 بكسل"); const l=L(); l.cw=Math.round(a); l.ch=Math.round(b); l.canvas="custom:"+l.cw+"x"+l.ch; s14Scene(l).plat="custom"; save(); pushLayout(); return renderPage() }
 if(d.s14imgx){ s14ImgSet(d.s14imgx,""); if(L().widgets.some(w=>w.s14bg)) s14BgSet(true); else { s14Mount(); s14LibRefresh() } return }
 if(d.s14rm){ const sc=s14Scene(); sc[d.s14rm]=null; s14SyncBg(); save(); pushLayout(); s14Mount(); return s14LibRefresh() }
 if(d.s14addr){ const sc=s14Scene(), o=S14_ORIENT(CV()); sc[d.s14addr]=d.s14addr==="game"?(o==="h"?{x:0,y:0,w:1,h:1}:{x:0,y:.4,w:1,h:.6}):(o==="h"?{x:.76,y:.03,w:.22,h:.3}:{x:0,y:0,w:1,h:.4}); save(); pushLayout(); s14Mount(); return s14LibRefresh() } });
document.addEventListener("change",e=>{ if(S.page!=="studio") return; const t=e.target, d=t.dataset||{};
 if(d.s14plat!==undefined) return s14SetPlat(t.value);
 if(d.s14o){ s14Scene()[d.s14o]=t.checked; save(); pushLayout(); return s14Mount() }
 if(t.hasAttribute&&t.hasAttribute("data-s14addmiss")){ S.settings.s14AddMiss=t.checked; return save() }
 if(t.hasAttribute&&t.hasAttribute("data-s14inlink")) return s14BgSet(t.checked);
 if(d.s14src){ S.settings.s14Src={...(S.settings.s14Src||{}),[d.s14src]:t.value}; save(); return s14LibRefresh() }
 if(d.s14r){ const [k,f]=d.s14r.split("."), sc=s14Scene(), cv=CV(), r=sc[k]; if(!r) return; const v=+t.value, dim=f==="x"||f==="w"?cv.w:cv.h; r[f]=Math.round(clamp(v/dim,f==="w"||f==="h"?.02:0,1)*10000)/10000; r.x=clamp(r.x,0,1-r.w); r.y=clamp(r.y,0,1-r.h); s14SyncBg(); save(); pushLayout(); s14Mount(); return s14LibRefresh() }
 if(d.s14px){ const w=findW(d.wid); if(!w||w.locked) return toast(w&&w.locked?"العنصر مقفل":""); const cv=CV(), f=d.s14px, dim=f==="x"||f==="w"?cv.w:cv.h; w[f]=Math.round(clamp(+t.value/dim,f==="w"?.05:f==="h"?.02:0,1)*1000)/1000; w.x=clamp(w.x,0,1-w.w); w.y=clamp(w.y,0,1-w.h); w.pos="custom"; refreshView(w); save(); pushLayout(); s14Warn(); return renderProps() }
 if(d.s14up){ const f=t.files&&t.files[0]; if(!f) return; if(!/^image\//.test(f.type)) return toast("اختر ملف صورة"); s14Downscale(f,1280).then(u=>{ if(!s14ImgSet(d.s14up,u)) return; if(L().widgets.some(w=>w.s14bg)) s14BgSet(true); else { s14Mount(); s14LibRefresh() } toast("✓ تم تحديث صورة المعاينة") }).catch(()=>toast("تعذّر قراءة الصورة")) } });
addEventListener("keydown",e=>{ if(S.page!=="studio"||/INPUT|SELECT|TEXTAREA/.test((document.activeElement||{}).tagName||"")) return; const c=e.ctrlKey||e.metaKey, k=(e.key||"").toLowerCase();
 if(c&&k==="z"&&!e.shiftKey){ e.preventDefault(); return s14Undo() } if(c&&(k==="y"||(k==="z"&&e.shiftKey))){ e.preventDefault(); return s14Redo() }
 if(c&&k==="c"){ if(window.getSelection&&String(window.getSelection())) return; e.preventDefault(); return s14Copy() } if(c&&k==="v"&&S14.clip){ e.preventDefault(); return s14Paste() }
 if(c&&k==="g"){ e.preventDefault(); return e.shiftKey?s14Ungroup():s14Group() }
 if(k==="escape"&&(S14.multi.size||S14.mockEdit)){ S14.multi.clear(); S14.mockEdit=false; s14MarkMulti(); s14ToolsRefresh(); s14Mount() } });
