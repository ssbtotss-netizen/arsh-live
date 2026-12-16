/* ====== V27.1 — PREMIUM EXPERIENCE: قائمة جانبية احترافية (SVG) + رئيسية جديدة + صفحة أليرتات بأربعة تبويبات
   (أليرتاتي · مكتبة المقاطع الحقيقية · التفعيل السريع · تعديل الكتابة) + مساعد بطوط مربوط بالصفحات الفعلية.
   لا يحذف أي صفحة: كل الصفحات موجودة تحت عناصر القائمة أو كتبويبات داخلها. الباقات القديمة أزيلت من الواجهة فقط —
   أليرتات من فعّلها سابقاً تبقى كما هي في «أليرتاتي». ====== */

/* V28: الواجهة الجديدة هي الافتراضية لكل صناع المحتوى (اعتمدها المالك). مفتاح طوارئ للمستخدم: ?v271=0 يرجع للواجهة السابقة، و?v271=1 يلغيه. */
const V71_ON=(()=>{ try{ const q=location.search+location.hash; if(/[?&]v271=0/.test(q)) localStorage.setItem("b6o6.v271","0"); if(/[?&]v271=1/.test(q)) localStorage.removeItem("b6o6.v271"); return localStorage.getItem("b6o6.v271")!=="0"&&!window.B6O6_V271_OFF }catch(e){ return true } })();
/* ---------- أيقونات SVG موحدة ---------- */
const V71_SVG={
 home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 grid:'<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
 pulse:'<path d="M3 12h4l2.5-6 5 12L17 12h4"/>',
 monitor:'<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8.5 20.5h7M12 16.5v4"/>',
 link:'<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.1 1.1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.1-1.1"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
 chat:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
 layout:'<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M3 9h18M9 9v12"/>',
 bell:'<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
 film:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7.5 4v16M16.5 4v16M3 9h4.5M3 15h4.5M16.5 9H21M16.5 15H21"/>',
 dollar:'<circle cx="12" cy="12" r="9"/><path d="M15 8.8c-.6-1-1.7-1.5-3-1.5-1.8 0-3 .9-3 2.3 0 3.2 6 1.8 6 5 0 1.4-1.3 2.4-3 2.4-1.4 0-2.6-.6-3.1-1.6M12 5.5v13"/>',
 timer:'<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5"/>',
 scroll:'<path d="M7 3h11a2 2 0 0 1 2 2v2h-4M7 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V7"/><path d="M8.5 9h6M8.5 12.5h6M8.5 16h4"/>',
 sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
 trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20.5h7M9.5 17h5"/>',
 tap:'<path d="M9.5 11V5.5a1.5 1.5 0 0 1 3 0V11l4.6.9a2 2 0 0 1 1.6 2.3l-.9 4.6a2.5 2.5 0 0 1-2.5 2H11a3 3 0 0 1-2.4-1.2l-3-4a1.5 1.5 0 0 1 2.2-2l1.7 1.6"/>',
 coins:'<ellipse cx="9" cy="7" rx="5.5" ry="2.5"/><path d="M3.5 7v4c0 1.4 2.5 2.5 5.5 2.5M3.5 11v4c0 1.4 2.5 2.5 5.5 2.5"/><ellipse cx="15" cy="13" rx="5.5" ry="2.5"/><path d="M9.5 13v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4"/>',
 spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
 target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
 clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
 users:'<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 5.2a3.5 3.5 0 0 1 0 6.6M18.5 14.5a6.5 6.5 0 0 1 3 5.5"/>',
 palette:'<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.4-1.3-1.8-1.3-3 0-1 .8-1.8 1.8-1.8h2.2A4.5 4.5 0 0 0 21 10c0-3.9-4-7-9-7z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>',
 heart:'<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/>',
 folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 music:'<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
 volume:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
 mute:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
 share:'<circle cx="17.5" cy="5.5" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="m8.7 10.8 6.6-4M8.7 13.2l6.6 4"/>',
 chart:'<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
 plug:'<path d="M9 3v4M15 3v4M7 7h10v4a5 5 0 0 1-10 0zM12 16v5"/>',
 card:'<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 20.5a8 8 0 0 1 16 0"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 0 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3.6 14H3.5a2 2 0 0 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 10 3.6V3.5a2 2 0 0 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7h.1a2 2 0 0 1 0 4h-.1a1.6 1.6 0 0 0-1.4 1z"/>',
 tool:'<path d="M14.5 6.5a4 4 0 0 0 5 5l-8.5 8.5a2.1 2.1 0 0 1-3-3z"/><path d="M14.5 6.5 17 4l3 3-2.5 2.5"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
 chev:'<path d="m15 18-6-6 6-6"/>',
 collapse:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M15 4v16M10 10l-2 2 2 2"/>',
 star:'<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
 play:'<path d="M8 5.5v13l10.5-6.5z"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 swap:'<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
 edit:'<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/>',
 trash:'<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
 check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 bolt:'<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
 type:'<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
 assist:'<path d="M12 3c4.97 0 9 3.6 9 8s-4.03 8-9 8c-1 0-2-.15-2.9-.43L4 20.5l1.4-4.1C4.5 15 3 13.1 3 11c0-4.4 4.03-8 9-8z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/>',
 tt:'<path d="M14 3c.3 2.4 1.8 4 4.5 4.3v3.1c-1.6 0-3.1-.5-4.4-1.4v6.4a5.6 5.6 0 1 1-5.6-5.6v3.2a2.4 2.4 0 1 0 2.4 2.4V3z"/>',
};
const ic71=(k,cls)=>`<svg class="i71 ${cls||""}" viewBox="0 0 24 24" aria-hidden="true">${V71_SVG[k]||V71_SVG.grid}</svg>`;

/* ---------- هيكل القائمة الجديد (V27.1 §7) — كل عنصر = صفحة رئيسية + صفحات مدموجة كتبويبات ---------- */
const V71_NAV=[
 ["main","الرئيسية","home",[["home","نظرة عامة","grid",["home","overview","stats","perf"]],["live","حالة البث","pulse",["live"]]]],
 ["studio","استوديو البث","monitor",[["obs","الرابط الموحد","link",["obs"]],["layers","الطبقات","layers",["layers","overlays"]],["livechat","الشات الموحد","chat",["livechat","chatcfg","comments"]],["studio","ترتيب شاشة البث","layout",["studio","layouts"]]]],
 ["alerts","الأليرتات والدعم","bell",[["a-mine","أليرتاتي","bell",["salerts:mine","alerts","falerts","donalerts","actions"]],["a-lib","مكتبة الأليرتات","film",["salerts:lib","alib"]],["donations","الدونيشن","dollar",["donations","dondiag"]]]],
 ["sub","السابثون","timer",[["s-timer","المؤقت","timer",["subathon","timers","stlib"]],["s-rules","القوانين","scroll",["subathon#rules"]],["s-cfg","إعدادات السابثون","sliders",["subathon#cfg"]]]],
 ["lists","القوائم والأهداف","trophy",[["likes","المكبسين","tap",["likes"]],["gifts","الداعمين","coins",["gifts","boards","ranks","rotations"]],["latest","آخر التفاعلات","spark",["latest"]],["kgoals","الأهداف","target",["kgoals"]],["duration","مدة البث","clock",["duration"]],["followers","عداد المتابعين","users",["followers"]]]],
 ["designs","مكتبة التصاميم","palette",[["d-all","التصاميم","palette",["library","collections"]],["d-fav","المفضلة","heart",["library:fav"]],["d-mine","تصاميمي الخاصة","folder",["mydesigns"]]]],
 ["tools","أدوات البث","tool",[["music","بوت الأغاني","music",["music"]],["bots","البوت الصوتي","mic",["bots"]],["sounds","الأصوات","volume",["sounds"]],["socials","حسابات التواصل","share",["socials","bio","community"]],["poststats","ملخص البث","chart",["poststats"]]]],
 ["acct","الإعدادات","gear",[["connections","ربط الحسابات","plug",["connections"]],["billing","الاشتراك","card",["billing"]],["settings","إعدادات الحساب","user",["settings","account","academy"]]]],
];
/* V35 (للمراجعة: ?v35=1) — 8 أقسام فقط، وكل أداة داخل قسمها. نفس الصفحات الحالية بدون حذف أي ميزة. */
const V35_ON=(()=>{ try{ const q=new URLSearchParams(location.search).get("v35"); if(q==="0") localStorage.setItem("b6s_v35","0"); if(q==="1") localStorage.removeItem("b6s_v35"); return localStorage.getItem("b6s_v35")!=="0" }catch(e){ return true } })();
if(V35_ON){ V71_NAV.length=0; V71_NAV.push(
 ["main","الرئيسية","home",[["home","نظرة عامة","grid",["home"]],["live","حالة البث","pulse",["live"]]]],
 ["studio","استوديو البث","monitor",[["obs","الرابط الموحد","link",["obs"]],["studio","ترتيب شاشة البث","layout",["studio","layouts"]],["layers","الطبقات","layers",["layers","overlays"]],["livechat","الشات الموحد","chat",["livechat","chatcfg","comments"]],["b6studio","بطوط ستوديو للويندوز","monitor",["b6studio"]]]],
 ["designs","التصاميم والإضافات","palette",[["d-all","مكتبة التصاميم","palette",["library","collections"]],["likes","المكبسين","tap",["likes"]],["gifts","الداعمين","coins",["gifts","boards","ranks","rotations"]],["latest","آخر التفاعلات","spark",["latest"]],["kgoals","الأهداف","target",["kgoals"]],["duration","مدة البث","clock",["duration"]],["followers","عداد المتابعين","users",["followers"]],["d-fav","المفضلة","heart",["library:fav"]],["d-mine","تصاميمي الخاصة","folder",["mydesigns"]]]],
 ["alerts","الدعم والأليرتات","bell",[["a-mine","أليرتاتي","bell",["salerts:mine","alerts","falerts","donalerts","actions"]],["a-lib","مكتبة الأليرتات","film",["salerts:lib","alib"]],["donations","الدونيشن","dollar",["donations","dondiag"]]]],
 ["sub","السابثون","timer",[["s-timer","المؤقت","timer",["subathon","timers","stlib"]],["s-rules","القوانين","scroll",["subathon#rules"]],["s-cfg","إعدادات السابثون","sliders",["subathon#cfg"]]]],
 ["tools","أدوات صانع المحتوى","tool",[["music","بوت الأغاني","music",["music"]],["bots","البوت الصوتي","mic",["bots"]],["sounds","مكتبة الأصوات","volume",["sounds"]],["socials","حسابات التواصل","share",["socials","bio","community"]]]],
 ["stats","الإحصائيات","chart",[["stats","إحصائيات البث","chart",["stats","overview"]],["poststats","ملخص نهاية البث","scroll",["poststats"]],["perf","أداء البث","pulse",["perf"]]]],
 ["acct","الإعدادات","gear",[["connections","ربط الحسابات","plug",["connections"]],["billing","الاشتراك","card",["billing"]],["settings","إعدادات الحساب","user",["settings","account","academy"]]]]) }
/* أسماء قصيرة للتبويبات المدموجة داخل الصفحة */
const V71_TABL={home:"نظرة عامة",overview:"اللوحة التفصيلية",stats:"الإحصائيات",perf:"أداء البث",layers:"الطبقات",overlays:"التراكبات",livechat:"الشات",chatcfg:"إعدادات الشات",comments:"التعليقات",studio:"ترتيب الشاشة",layouts:"تخطيطات جاهزة",
 "salerts:mine":"أليرتاتي",alerts:"إشعارات الدعم",falerts:"تنبيهات المتابعين",donalerts:"مستويات الدونيشن (السابق)",actions:"الإجراءات التلقائية","salerts:lib":"مكتبة المقاطع",alib:"المكتبة الكاملة",donations:"الدونيشن",dondiag:"فحص الاتصال",
 subathon:"المؤقت والقوانين",timers:"مؤقتات البث",stlib:"تصاميم المؤقت",gifts:"أعلى الداعمين",boards:"قوائم الترتيب",ranks:"التصنيفات",rotations:"القوائم المتناوبة",library:"كل التصاميم",collections:"مجموعات البث",
 socials:"حساباتي",bio:"رابط البايو",community:"المجتمعات",settings:"إعدادات المنصة",account:"حسابي",academy:"الدعم والأكاديمية"};
if(V71_ON&&!PAGES.some(p=>p[0]==="overview")) PAGES.push(["overview","اللوحة التفصيلية","📋"]);
if(V71_ON&&!PAGES.some(p=>p[0]==="mydesigns")) PAGES.push(["mydesigns","تصاميمي الخاصة","🗂"]);
const v71All=()=>V71_NAV.flatMap(g=>g[3].map(i=>({g:g[0],id:i[0],l:i[1],ic:i[2],pages:i[3]})));
const v71Split=s=>{ const [a,anc]=String(s).split("#"), [p,tab]=a.split(":"); return {p,tab:tab||"",anc:anc||""} };
function v71Cur(){ const V=typeof V21==="function"?V21():{}, out=[];
 for(const it of v71All()) it.pages.forEach((s,ix)=>{ const x=v71Split(s); if(x.p!==S.page||x.anc==="win") return; let sc=ix===0?2:1;
  if(x.p==="salerts"){ const tb=V.tab==="lib"?"lib":"mine"; if(x.tab&&x.tab!==tb) return; if(x.tab===tb) sc+=4 }
  if(x.p==="library"){ const fav=S.galStyle==="fav"&&(S.libTab||"gallery")==="gallery"; if((x.tab==="fav")!==fav) return; sc+=2 }
  if(x.p==="subathon"){ if((S.v71anc||"")!==x.anc) return; sc+=3 }
  out.push([sc,it]) }); out.sort((a,b)=>b[0]-a[0]); return out[0]?out[0][1]:null }
function v71Open(s){ const x=v71Split(s); if(x.anc==="win"&&typeof v28WinOpen==="function") return v28WinOpen(); S.v71anc=x.anc;
 if(x.p==="salerts"&&typeof V21==="function") V21().tab=x.tab||(V21().tab==="lib"?"mine":V21().tab)||"mine";
 if(x.p==="library"){ S.libTab="gallery"; S.galStyle=x.tab==="fav"?"fav":(S.galStyle==="fav"?"":S.galStyle) }
 go(x.p); if(x.anc) setTimeout(()=>v71Scroll(x.anc),120) }
function v71Scroll(anc){ const pg=document.getElementById("pg"); if(!pg) return; const re=anc==="rules"?/قوانين|القواعد|قاعدة/:/إعدادات|الإعداد|ضبط/;
 const el=[...pg.querySelectorAll("h3,summary,h2")].find(e=>re.test(e.textContent||"")); if(el){ const d=el.closest("details"); if(d) d.open=true; el.scrollIntoView({behavior:"smooth",block:"start"}); el.closest(".card")&&el.closest(".card").classList.add("v71-flash"); setTimeout(()=>el.closest(".card")&&el.closest(".card").classList.remove("v71-flash"),1600) } }

/* ---------- القائمة الجانبية ---------- */
function v71NavHTML(){ const cur=v71Cur(), curG=cur&&cur.g, open=S.settings.navOpen1||curG||"main", favs=(S.settings.navFav||[]).map(id=>v71All().find(i=>i.id===id)).filter(Boolean);
 const item=(it,pin)=>`<div class="n71-it ${cur&&cur.id===it.id?"on":""}"><button data-v71i="${it.id}" data-tip="${esc(it.l)}">${ic71(it.ic)}<span class="n71-l">${esc(it.l)}</span></button><button class="n71-pin ${pin?"pinned":""}" data-v71pin="${it.id}" title="${pin?"إزالة من الاختصارات":"إضافة للاختصارات"}">${ic71("star")}</button></div>`;
 return `<div class="n71-top"><button class="n71-srchb" data-v71srch data-tip="بحث">${ic71("search")}<span class="n71-l">ابحث في المنصة</span><kbd>/</kbd></button><div class="n71-srch"><input class="inp" placeholder="سابثون، تكبيس، دونيشن…" data-v27q autocomplete="off"><div class="v27-res" data-v27res></div></div></div>`+
 (favs.length?`<div class="n71-sec"><div class="n71-sh">${ic71("star")}<span class="n71-l">اختصاراتي</span></div>${favs.map(it=>item(it,true)).join("")}</div>`:"")+
 V71_NAV.map(([k,n,ic,items])=>{ const isOpen=open===k, hasOn=curG===k; return `<div class="n71-g ${isOpen?"open":""} ${hasOn?"has":""}"><button class="n71-gh" data-v71g="${k}" data-tip="${esc(n)}">${ic71(ic)}<span class="n71-l">${esc(n)}</span>${ic71("chev","n71-cv")}</button><div class="n71-gi">${items.map(i=>item({g:k,id:i[0],l:i[1],ic:i[2],pages:i[3]},(S.settings.navFav||[]).includes(i[0]))).join("")}</div></div>` }).join("")+
 `<div class="n71-foot"><button class="n71-win" data-v28win data-tip="تحميل بطوط ستريم للويندوز">${V28_WIN}<span class="n71-l">تحميل بطوط ستريم للويندوز</span></button><button data-v71asst data-tip="مساعد بطوط">${ic71("assist")}<span class="n71-l">مساعد بطوط</span></button><button data-v71mini data-tip="${S.settings.navMini?"توسيع القائمة":"طي القائمة"}">${ic71("collapse")}<span class="n71-l">طي القائمة</span></button></div>` }
function v27Nav(){ const n=document.getElementById("nav"); if(n){ n.className="nav n71"; n.innerHTML=v71NavHTML() } document.body.classList.toggle("n71-mini",!!S.settings.navMini);
 const m=document.getElementById("mobnav"); if(m) m.innerHTML=v71All().map(it=>`<button data-v71i="${it.id}" class="${(v71Cur()||{}).id===it.id?"on":""}">${ic71(it.ic)} ${esc(it.l)}</button>`).join("") }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-v71i],[data-v71g],[data-v71pin],[data-v71mini],[data-v71srch],[data-v71tab],[data-v71asst]"); if(!b) return; e.stopImmediatePropagation(); e.preventDefault(); const d=b.dataset;
 if(d.v71i){ const it=v71All().find(x=>x.id===d.v71i); if(it){ S.settings.navOpen1=it.g; save(); v71Open(it.pages[0]) } return }
 if(d.v71tab) return v71Open(d.v71tab);
 if(d.v71g){ S.settings.navOpen1=S.settings.navOpen1===d.v71g?"_":d.v71g; if(S.settings.navMini){ S.settings.navMini=false } save(); return v27Nav() }
 if(d.v71pin){ const s=new Set(S.settings.navFav||[]); s.has(d.v71pin)?s.delete(d.v71pin):s.add(d.v71pin); S.settings.navFav=[...s].slice(0,8); save(); return v27Nav() }
 if(d.hasOwnProperty("v71mini")){ S.settings.navMini=!S.settings.navMini; save(); return v27Nav() }
 if(d.hasOwnProperty("v71asst")) return v27AsstOpen();
 if(d.hasOwnProperty("v71srch")){ if(S.settings.navMini){ S.settings.navMini=false; save(); v27Nav() } const i=document.querySelector("#nav [data-v27q]"); i&&i.focus() } },true);
document.addEventListener("keydown",e=>{ if(e.key==="/"&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||"")){ const i=document.querySelector("#nav [data-v27q]"); if(i){ e.preventDefault(); if(S.settings.navMini){ S.settings.navMini=false; v27Nav() } (document.querySelector("#nav [data-v27q]")||i).focus() } } });
/* تبويبات الصفحات المدموجة أعلى الصفحة */
function v71TabsHTML(){ if(S.page==="salerts") return ""; const it=v71Cur(); if(!it) return ""; const pg=it.pages.filter(s=>!v71Split(s).anc); if(pg.length<2) return "";
 const curS=pg.find(s=>{ const x=v71Split(s); return x.p===S.page&&(!x.tab||(x.p==="salerts"?((V21().tab==="lib")===(x.tab==="lib")):x.tab===(S.galStyle==="fav"?"fav":""))) })||pg[0];
 return `<div class="t71-row">${pg.map(s=>`<button class="${s===curS?"on":""}" data-v71tab="${s}">${esc(V71_TABL[s]||((PAGES.find(p=>p[0]===v71Split(s).p)||[])[1])||s)}</button>`).join("")}</div>` }

/* ---------- البحث الذكي (مرادفات عامية) ---------- */
const V27_SYN=[["تكبيس","لايكات","لايك","إعجابات","اعجابات","likes","مكبسين"],["دونيشن","دعم مالي","تبرع","تبرعات","donation","ستريم لابس","streamlabs"],["اليرت","أليرت","آليرت","تنبيه","تنبيهات","alert","اشعار","مقطع","مقاطع"],["مؤقت","موقت","عداد وقت","تايمر","timer"],["سابثون","سبثون","subathon"],["هدف","اهداف","أهداف","goal"],["قائمة","قوائم","ترتيب","توب","top"],["رابط","لينك","obs","او بي اس","تيك توك ستوديو","link"],["شات","تعليقات","chat"],["صوت","اصوات","أصوات","sound"],["متابع","فولو","متابعين","follow"],["هدية","هدايا","كوينز","coins","gift","داعمين"],["تصميم","تصاميم","شكل","مكتبة"],["أغاني","اغاني","بوت","music"],["كتابة","خط","نص","اسم الداعم","رسالة"]];
const v27Norm=s=>String(s||"").toLowerCase().replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/^ال/,"").trim();
function v27Expand(q){ const n=v27Norm(q), out=new Set([n]); for(const g of V27_SYN) if(g.some(w=>n.includes(v27Norm(w)))) g.forEach(w=>out.add(v27Norm(w))); return [...out] }
const V27_IDX=()=>[...v71All().flatMap(it=>it.pages.map((s,ix)=>({t:ix?V71_TABL[s]||it.l:it.l,sub:ix?it.l:(V71_NAV.find(g=>g[0]===it.g)||[])[1],open:s,k:it.l+" "+(V71_TABL[s]||"")+" "+s}))),
 {t:"التفعيل السريع لأليرتات الدونيشن",sub:"الأليرتات",open:"salerts:quick",k:"تفعيل سريع جاهز دونيشن اليرتات تلقائي"},{t:"تعديل كتابة الدونيشن",sub:"الأليرتات",open:"salerts:text",k:"كتابة دونيشن نص رسالة اسم مبلغ خط"},
 {t:"القوانين المتبدلة",sub:"مكتبة التصاميم",lib:"rrot",k:"قوانين متبدلة سابثون"},{t:"تصاميم مؤقتات السابثون ومدة البث",sub:"مكتبة التصاميم",lib:"clocks",k:"مؤقت سابثون تصاميم مدة البث"},{t:"أهداف الدونيشن",sub:"مكتبة التصاميم",lib:"dgoal",k:"هدف دونيشن"},
 ...V27_KB.map(a=>({t:a.q,sub:"مساعد بطوط",kb:a.id,k:a.q+" "+a.k}))];
function v27Search(q){ const W=v27Expand(q); if(!v27Norm(q)) return []; const seen=new Set(); return V27_IDX().map(x=>({...x,s:W.reduce((a,w)=>a+(v27Norm(x.k).includes(w)?(v27Norm(x.t).includes(w)?3:1):0),0)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).filter(x=>{ const k=x.t+x.open; if(seen.has(k)) return false; seen.add(k); return true }).slice(0,8) }
const v71ResHTML=(R0,q)=>R0.length?R0.map(x=>`<button ${x.open?`data-v71open="${x.open}"`:x.lib?`data-v27lib="${x.lib}"`:`data-v27kb="${x.kb}"`}><b>${esc(x.t)}</b><small>${esc(x.sub||"")}</small></button>`).join(""):(String(q||"").trim()?`<div class="mut small" style="padding:10px">ما لقيت شي — جرّب مساعد بطوط</div>`:"");
document.addEventListener("input",e=>{ const t=e.target; if(!t.dataset||!t.dataset.hasOwnProperty("v27q")) return; const box=t.parentElement.querySelector("[data-v27res]"); box.innerHTML=v71ResHTML(v27Search(t.value),t.value) },true);
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-v27lib],[data-v27kb],[data-v71open]"); if(!b) return; e.stopImmediatePropagation();
 if(b.dataset.v71open){ const x=v71Split(b.dataset.v71open); if(x.p==="salerts"){ V21().tab=x.tab||"mine"; go("salerts") } else v71Open(b.dataset.v71open) }
 else if(b.dataset.v27lib){ S.libTab=b.dataset.v27lib; go("library") } else v27AsstOpen(b.dataset.v27kb);
 document.querySelectorAll("[data-v27res]").forEach(x=>x.innerHTML=""); document.querySelectorAll("[data-v27q],[data-v71hq]").forEach(x=>x.value="") },true);

/* ---------- بيانات حقيقية مشتركة ---------- */
const v71TT=()=>typeof TK!=="undefined"&&TK&&TK.state==="connected";
function v71DonSum(){ const DN=R.DN||{}, from=+DN.sessionStart||0; let s=0; for(const d of DN.list||[]){ if(d.test||d.provider==="test"||(+d.t||0)<from) continue; const n=Math.max(0,(+d.amount||0)-(+d.refunded||0)); s+=typeof alConvert==="function"?alConvert(n,d.currency||"USD","USD"):n } return s }
function v71Dur(){ try{ const D=durOf(R.C,Date.now()+skew); return D.idle?0:D.ms }catch(e){ return 0 } }
const v71HMS=ms=>{ const s=Math.floor(ms/1000), h=Math.floor(s/3600), m=Math.floor(s%3600/60); return h?`${h}س ${m}د`:`${m}د` };
function v71Accounts(){ const C=S.conns||{}, P=(typeof DNS==="function"&&DNS().prov)||{}; return [
 ["tiktok","TikTok",S.settings.tiktok?"@"+S.settings.tiktok:"",v71TT()?"on":S.settings.tiktok?"idle":"off"],
 ["streamlabs","Streamlabs","",P.streamlabs&&P.streamlabs.connected?"on":P.streamlabs&&P.streamlabs.enabled?"idle":"off"],
 ...["youtube","kick","twitch"].map(p=>[p,{youtube:"YouTube",kick:"Kick",twitch:"Twitch"}[p],C[p]&&C[p].accountName||"",C[p]&&C[p].connected?"on":"off"])].filter(a=>a[3]!=="off"||a[0]==="tiktok"||a[0]==="streamlabs") }

/* الأيام المتبقية للاشتراك (من حالة الحساب الحقيقية) */
function v71SubChip(){ const st=(S.bill&&S.bill.data&&S.bill.data.status)||(CFG&&CFG.profile&&CFG.profile.sub); if(!st) return "";
 const left=st.daysLeft!=null?+st.daysLeft:(st.until?Math.max(0,Math.ceil((new Date(st.until)-Date.now())/864e5)):null);
 const t=st.state==="trial"?`تجربة مجانية — متبقي ${left} يوم`:st.state==="active"?`مشترك — متبقي ${left} يوم`:st.state==="comp"?`منحة — متبقي ${left} يوم`:st.state==="pending"?"التجربة تبدأ مع أول بث":st.state==="expired"?"انتهى الاشتراك — جدّد الآن":"";
 if(!t) return ""; const cls=st.state==="expired"?"off":left!=null&&left<=3&&st.state!=="pending"?"idle":"on";
 return `<span class="h71-acc h71-sub ${cls}" data-go="billing"><i></i>${esc(t)}</span>` }
/* ---------- V35: جاهزية الإضافات + المفضلة + آخر بث (بيانات حقيقية فقط) ---------- */
function v35HomeExtra(trig,used,accs){ const P=(typeof DNS==="function"&&DNS().prov)||{}, tt=accs.find(a=>a[0]==="tiktok"), sl=P.streamlabs, sa=(R.C&&R.C.subathon)||{}, reps=typeof psReports==="function"?psReports().filter(r=>!r.test):[], last=reps[0];
 const chk=(ok,warn,t,sub,btn)=>`<div class="h35-c ${ok?"ok":warn?"warn":"no"}"><i></i><div><b>${t}</b><small>${sub}</small></div>${btn||""}</div>`;
 const favs=(S.settings.navFav||[]).map(id=>v71All().find(i=>i.id===id)).filter(Boolean);
 return `<section class="h35-grid"><div class="h35-card"><h2 class="h71-h">جاهزية بثك</h2>
  ${chk(tt&&tt[3]==="on",tt&&tt[3]==="idle","حساب TikTok",tt&&tt[2]?tt[2]+(tt[3]==="on"?" — متصل":" — غير متصل الحين"):"ما ربطت حسابك بعد",`<button class="btn sm" data-v71i="${tt&&tt[2]?"live":"connections"}">${tt&&tt[3]==="on"?"عرض":"ربط"}</button>`)}
  ${chk(used.length>0,false,"تصاميم البث",used.length?`${used.length} إضافة في مشاهدك`:"ما أضفت قوائم أو مؤقتات بعد",`<button class="btn sm" data-v71i="d-all">${used.length?"إدارة":"إضافة"}</button>`)}
  ${chk(trig.length>0,false,"الأليرتات",trig.length?`${trig.length} أليرت مفعّل`:"ما فعّلت أليرتات بعد",`<button class="btn sm" data-v71open="salerts:quick">${trig.length?"عرض":"تجهيز"}</button>`)}
  ${chk(!!(sl&&sl.connected),!!(sl&&sl.enabled),"الدونيشن",sl&&sl.connected?"Streamlabs مربوط":"غير مربوط — الدونيشن ما يوصل للأليرتات",`<button class="btn sm" data-go="donations">${sl&&sl.connected?"عرض":"ربط"}</button>`)}
  ${chk(sa.status&&sa.status!=="idle",false,"السابثون",sa.status==="running"?"المؤقت شغّال":sa.status==="paused"?"متوقف مؤقتاً":"غير مستخدم",`<button class="btn sm" data-v71i="s-timer">فتح</button>`)}
 </div><div class="h35-card"><h2 class="h71-h">المفضلة</h2>${favs.length?`<div class="h35-favs">${favs.map(it=>`<button data-v71i="${it.id}">${ic71(it.ic)} ${esc(it.l)}</button>`).join("")}</div>`:`<p class="mut small">ثبّت أي أداة تستخدمها كثير بالضغط على ★ جنبها في القائمة، وتظهر هنا.</p>`}
  <h2 class="h71-h" style="margin-top:16px">آخر بث</h2>${last?`<div class="h35-last"><span>${psDur(last.durationMs)}</span><span>${psNum0(last.totals.likes)} تكبيسة</span><span>${psNum0(last.totals.follows)} متابع</span><button class="btn sm" data-go="poststats">الملخص</button></div>`:`<p class="mut small">يظهر هنا ملخص بثك بعد ما تخلص أول بث.</p>`}
</div></section>` }
/* ---------- الرئيسية (V27.1 §9) ---------- */
function v71Usage(){ const out=[]; for(const l of S.layouts||[]) for(const w of l.widgets||[]) if(w&&w.type&&TYPES[w.type]) out.push(w); return out.slice(0,8) }
function v27HomeHTML(){ const on=v71TT(), D=R.D||{tot:{}}, tot=D.tot||{}, C=S.conns||{}, av=(C.tiktok&&C.tiktok.avatarUrl)||(typeof avatar==="function"?avatar(S.profile.name):""), s=R.C.subathon, accs=v71Accounts();
 if(typeof dnLoadProv==="function") try{ dnLoadProv() }catch(e){}
 const kpi=(k,l,v,ic)=>`<div class="h71-k"><span class="h71-ki">${ic71(ic)}</span><b ${k?`data-v71k="${k}"`:""}>${on?v:"—"}</b><small>${l}</small></div>`;
 const used=v71Usage(), trig=(typeof v21Lib==="function"?v21Lib().trig:[]).filter(t=>t.enabled&&t.alertId), sa=R.C.subathon||{};
 const top=Object.entries(D.likes||{}).sort((a,b)=>(b[1].n||b[1].count||b[1]||0)-(a[1].n||a[1].count||a[1]||0)).slice(0,3);
 const card=(go,t,sub,art)=>`<button class="h71-q" ${go}><div class="h71-art">${art}</div><div class="h71-qt"><b>${t}</b><small>${sub}</small></div></button>`;
 return `<div class="h71">
 <section class="h71-hero"><div class="h71-who">${av?`<img class="h71-av" src="${esc(av)}" alt="">`:""}<div>${V35_ON?`<small class="mut">هلا والله يا عسل 👋</small><h1>${esc(S.profile.name||"صانع المحتوى")}</h1><p class="h35-q">وش بنضبط في بثك اليوم؟</p>`:`<small class="mut">مرحباً بعودتك</small><h1>${esc(S.profile.name||"صانع المحتوى")}</h1>`}
  <div class="h71-accs">${v71SubChip()}${accs.map(([k,n,acc,st])=>`<span class="h71-acc ${st}" data-v71i="connections"><i></i>${n}${acc?` <em>${esc(acc)}</em>`:""}</span>`).join("")}</div></div></div>
  <div class="h71-cta"><span class="h71-live ${on?"on":""}"><i></i>${on?"البث متصل الآن":"البث غير متصل"}</span><button class="btn pri lg" data-go="studio">${ic71("monitor")} فتح استوديو البث</button>${typeof V28_WIN!=="undefined"&&!(window.b6o6Desktop)?`<button class="btn win28" data-v28win>${V28_WIN} تحميل بطوط ستريم للويندوز</button>`:""}</div></section>
 <section class="h71-kpis">${kpi("likes","التكبيس",fmt(tot.likes||0),"tap")}${kpi("coins","الدعم بالكوينز",fmt(tot.gifts||0),"coins")}${kpi("don","الدونيشن","$"+v71DonSum().toLocaleString("en-US",{maximumFractionDigits:2}),"dollar")}${kpi("fol","المتابعون الجدد",fmt(tot.follows||0),"users")}${kpi("dur","مدة البث",v71HMS(v71Dur()),"clock")}
  ${on?"":`<div class="h71-off">${ic71("pulse")} الأرقام تظهر لما تتصل ببثك — ما نعرض أرقام تجريبية. <button class="btn sm" data-v71i="live">الاتصال بالبث</button></div>`}</section>
${V35_ON?v35HomeExtra(trig,used,accs):""}
 <section><h2 class="h71-h">الوصول السريع</h2><div class="h71-qs">
  ${card(`data-go="studio"`,"استوديو البث",`${used.length} عنصر في مشاهدك`,`<div class="a71-studio"><i style="left:8%;top:10%;width:38%;height:22%"></i><i style="right:8%;top:10%;width:26%;height:46%"></i><i style="left:8%;bottom:12%;width:84%;height:16%"></i></div>`)}
  ${card(`data-v71open="salerts:lib"`,"الأليرتات",trig.length?`${trig.length} أليرت مفعّل`:"ما فعّلت أليرتات بعد",`<div class="a71-alert">${ic71("film")}<span>${trig.length||"+"}</span></div>`)}
  ${card(`data-v71i="s-timer"`,"السابثون",sa.status==="running"?"المؤقت شغّال":sa.status==="paused"?"المؤقت متوقف مؤقتاً":"جاهز للبدء",`<div class="a71-clock" data-live-clock="subathon">${fmtClock(remaining(s,Date.now()+skew))}</div>`)}
  ${card(`data-go="likes"`,"القوائم",top.length?"أعلى المكبسين الآن":"المكبسين والداعمين",`<div class="a71-list">${(top.length?top.map(([n],i)=>[i+1,n]):[[1,"—"],[2,"—"],[3,"—"]]).map(([r,n])=>`<p><b>${r}</b><span>${esc(String(n).slice(0,14))}</span></p>`).join("")}</div>`)}
  ${card(`data-go="kgoals"`,"الأهداف","تكبيس، متابعين، دعم، دونيشن",`<div class="a71-goal"><div><i style="width:${Math.min(100,Math.round((tot.likes||0)/Math.max(1,(S.settings.likeGoal||10000))*100))}%"></i></div><small>${fmt(tot.likes||0)} / ${fmt(S.settings.likeGoal||10000)}</small></div>`)}
  ${card(`data-v71i="d-all"`,"مكتبة التصاميم","قوائم، مؤقتات، أهداف، قوانين",`<div class="a71-lib"><i></i><i></i><i></i><i></i></div>`)}
 </div></section>
 <section><div class="row" style="justify-content:space-between;align-items:baseline"><h2 class="h71-h">آخر التصاميم المستخدمة</h2>${used.length?`<button class="btn sm" data-v71i="d-mine">عرض الكل</button>`:""}</div>
  ${used.length?`<div class="h71-used">${used.slice(0,4).map(w=>`<div class="h71-u"><div class="h71-upv" data-v71pv="${esc(w.id)}"></div><div class="row" style="justify-content:space-between;align-items:center;gap:6px"><b>${esc(w.name||(TYPES[w.type]||{}).name||"عنصر")}</b><button class="btn sm" data-edit="${esc(w.id)}">${ic71("edit")} تعديل</button></div></div>`).join("")}</div>`:`<div class="h71-empty">ما أضفت تصاميم لبثك بعد. <button class="btn sm pri" data-v71i="d-all">تصفح المكتبة</button></div>`}</section>
 <section class="h71-ask"><h2>وش تبي تضبط في بثك اليوم؟</h2><form data-v71hform><input class="inp" data-v71hq placeholder="مثلاً: أبي أضبط أليرتات الدونيشن" autocomplete="off"><button class="btn pri">${ic71("assist")} اسأل بطوط</button></form>
  <div class="h71-sugg">${["أبي أضبط أليرتات الدونيشن","أبي قوانين السابثون","الأليرت يطلع بدون صوت","أبي هدف تكبيس"].map(q=>`<button data-v71ask="${esc(q)}">${esc(q)}</button>`).join("")}</div></section>
 </div>` }
function v71HomeMount(){ const pg=document.getElementById("pg"); if(!pg) return; const ws=v71Usage();
 pg.querySelectorAll("[data-v71pv]").forEach(h=>{ const w=ws.find(x=>x.id===h.dataset.v71pv); if(!w||typeof rkStage!=="function") return; try{ const W=w.w>w.h?640:420, H=Math.round(W*Math.max(.3,Math.min(1.6,(w.h||.3)/(w.w||.3)))*(16/9)/(16/9)); rkStage(h,w,W,Math.min(H,560)) }catch(e){ h.innerHTML=`<div class="mut small" style="padding:10px">${esc((TYPES[w.type]||{}).name||"")}</div>` } }) }
document.addEventListener("submit",e=>{ const f=e.target; if(!f.dataset||!f.dataset.hasOwnProperty("v71hform")) return; e.preventDefault(); const q=f.querySelector("[data-v71hq]").value.trim(); if(!q) return; v27AsstOpen(); v71AsstAsk(q) },true);
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-v71ask]"); if(!b) return; e.stopImmediatePropagation(); v27AsstOpen(); v71AsstAsk(b.dataset.v71ask) },true);

/* ---------- تصاميمي الخاصة: العناصر الفعلية في مشاهدك + أليرتاتك المرفوعة ---------- */
function v71MineHTML(){ const ws=[]; for(const l of S.layouts||[]) for(const w of l.widgets||[]) if(w&&TYPES[w.type]) ws.push([l,w]);
 const mine=(typeof alLocal==="function"?alLocal():[]).concat(((S.v71lib||{}).items||[]).filter(a=>a.mine));
 return head("تصاميمي الخاصة","العناصر المستخدمة فعلياً في مشاهدك، والمقاطع اللي رفعتها بنفسك.")+
 `<h2 class="h71-h">في مشاهدك (${ws.length})</h2>${ws.length?`<div class="h71-used">${ws.map(([l,w])=>`<div class="h71-u"><div class="h71-upv" data-v71pv="${esc(w.id)}"></div><div class="row" style="justify-content:space-between;align-items:center;gap:6px"><span><b>${esc(w.name||(TYPES[w.type]||{}).name)}</b><small class="mut"> · ${esc(l.name||"")}</small></span><button class="btn sm" data-edit="${esc(w.id)}">${ic71("edit")} تعديل</button></div></div>`).join("")}</div>`:`<div class="h71-empty">ما فيه عناصر في مشاهدك بعد. <button class="btn sm pri" data-v71i="d-all">تصفح المكتبة</button></div>`}
 <h2 class="h71-h" style="margin-top:22px">مقاطعي المرفوعة (${mine.length})</h2>${mine.length?`<div class="l71-grid">${mine.map(a=>v71ClipCard(a)).join("")}</div>`:`<div class="h71-empty">ما رفعت مقاطع خاصة. <button class="btn sm" data-go="alerts">رفع مقطع</button></div>`}` }

/* ---------- مكتبة مقاطع الأليرتات الحقيقية (V27.1 §2-3) ---------- */
const V71_CATS=[["","الكل"],["anime","أنمي",a=>a.category==="anime"||/أنمي|انمي|anime/i.test(v71Tx(a))],["meme","ميمز عربية",a=>/ميم|meme/i.test(v71Tx(a))],["saudi","سعودي وخليجي",a=>a.category==="saudi"||/سعودي|خليجي|كويتي|اماراتي|قطري|بحريني|عماني|saudi|khaleeji/i.test(v71Tx(a))],["funny","مضحك",a=>a.category==="funny"||/ضحك|مضحك|funny|lol/i.test(v71Tx(a))],["react","ردات فعل",a=>/ردة فعل|ردات|رياكشن|react/i.test(v71Tx(a))],["hype","حماس",a=>["fire","lightning","celebrate","enemy"].includes(a.category)||/حماس|نار|hype/i.test(v71Tx(a))],["gaming","ألعاب",a=>a.category==="gaming"||/لعب|قيم|game/i.test(v71Tx(a))],["cinematic","سينمائي",a=>a.category==="cinematic"||/سينما|cinematic|movie/i.test(v71Tx(a))],["strong","دعم قوي",a=>typeof v21Strong==="function"&&v21Strong(a)],["audio","صوتيات",a=>a.kind==="audio"],["fav","المفضلة",a=>v71IsFav(a)]];
const v71Tx=a=>[a.name,a.description,...(a.tags||[])].join(" ");
const v71IsFav=a=>!!(a.my&&a.my.fav)||(typeof v21Favs==="function"&&v21Favs().has(a.id));
const v71DurS=a=>{ const m=a.meta||{}; const d=+m.durationSec||+m.duration||+a.durationSec||0; return d };
const v71Real=a=>a&&!a.official&&!a.unavailable&&!a.removed&&/^(video|gif|audio)$/.test(a.kind||"")&&(a.mediaUrl||a.mediaData||a.audioUrl);
function v71Lib(){ return S.v71lib||(S.v71lib={items:[],at:0,loading:false,cat:"",q:"",sort:"trending",err:""}) }
async function v71LibLoad(force){ const L=v71Lib(); if(L.loading||(!force&&L.at&&Date.now()-L.at<60000)) return; L.loading=true; L.err="";
 try{ let items=[]; if(CFG){ const secs=["all","using","mine"]; const got=await Promise.all(secs.map(async sec=>{ const out=[]; for(let p=0;p<(sec==="all"?5:2);p++){ const j=await alApi(`/api/alerts?section=${sec}&page=${p}`); if(j.error){ if(sec==="all") L.err=j.error; break } out.push(...(j.items||[])); if(!j.total||out.length>=j.total) break } return out }));
   const m=new Map(); for(const a of got.flat()) if(a&&a.id&&!a.unavailable) m.set(a.id,{...(m.get(a.id)||{}),...a}); items=[...m.values()] }
  else items=(typeof alLocal==="function"?alLocal():[]).map(a=>({...a,mine:true}));
  L.items=items.filter(v71Real); for(const a of L.items){ try{ ALS().cache[a.id]=a }catch(e){} } L.at=Date.now() }catch(e){ L.err=String(e&&e.message||e) }
 L.loading=false; if(S.page==="salerts"&&["lib","quick","text"].includes(V21().tab)) renderPage(true); else if(S.page==="mydesigns") renderPage(true) }
function v71Thumb(a,big){ const cov=a.coverUrl||a.coverData, src=a.mediaUrl||a.mediaData;
 if(a.kind==="audio") return `<div class="c71-aud">${ic71("volume")}<span>${[...Array(18)].map((_,i)=>`<i style="height:${20+((i*37)%60)}%"></i>`).join("")}</span></div>`;
 return cov?`<img src="${esc(cov)}" alt="" loading="lazy">`:src?`<video src="${esc(src)}#t=0.6" muted playsinline preload="metadata"></video>`:"" }
function v71ClipCard(a,opt){ opt=opt||{}; const d=v71DurS(a), cat=(V71_CATS.find(c=>c[2]&&c[0]!=="fav"&&c[0]!=="strong"&&c[2](a))||[])[1]||"أليرت", fav=v71IsFav(a), used=(typeof v21Lib==="function"?v21Lib().trig:[]).filter(t=>t.alertId===a.id&&t.enabled).length;
 return `<article class="c71" data-c71="${esc(a.id)}"><div class="c71-th" data-c71hv>${v71Thumb(a)}<span class="c71-dur">${d?(d<10?d.toFixed(1):Math.round(d))+" ث":""}</span>${used?`<span class="c71-used">${ic71("check")} مفعّل</span>`:""}
  <button class="c71-snd" data-c71snd title="تشغيل الصوت">${ic71("mute")}</button><button class="c71-play" data-c71play title="معاينة كما تظهر في البث">${ic71("play")}</button></div>
  <div class="c71-b"><h4 title="${esc(a.name||"")}">${esc(a.name||"مقطع")}</h4><div class="c71-m"><span class="c71-cat">${esc(cat)}</span>${a.designer&&a.designer.name?`<span class="mut">${esc(a.designer.name)}</span>`:""}</div>
  <div class="c71-a">${opt.pick?`<button class="btn sm pri" data-v71pick="${esc(a.id)}">${ic71("check")} اختيار هذا المقطع</button>`:`<button class="btn sm pri" data-v21use="${esc(a.id)}">${ic71("plus")} إضافة</button><button class="btn sm c71-fav ${fav?"on":""}" data-v21fav="${esc(a.id)}" title="المفضلة">${ic71("heart")}</button>`}</div></div></article>` }
function v71LibHTML(){ const L=v71Lib(); v71LibLoad(); const q=v27Norm(L.q||""), cat=V71_CATS.find(c=>c[0]===L.cat);
 let list=L.items.filter(a=>(!cat||!cat[2]||cat[2](a))&&(!q||v27Norm(v71Tx(a)).includes(q)));
 if(L.sort==="new") list=list.slice().sort((a,b)=>String(b.publishedAt||b.createdAt||"").localeCompare(String(a.publishedAt||a.createdAt||"")));
 else if(L.sort==="short") list=list.slice().sort((a,b)=>v71DurS(a)-v71DurS(b));
 const cnt=c=>L.items.filter(a=>!c[2]||c[2](a)).length;
 return `<div class="l71-bar"><div class="l71-s">${ic71("search")}<input class="inp" placeholder="ابحث باسم المقطع أو الوسم" value="${esc(L.q||"")}" data-v71lq></div>
  <select class="inp" data-v71ls style="width:auto"><option value="trending" ${L.sort==="trending"?"selected":""}>الأكثر استخداماً</option><option value="new" ${L.sort==="new"?"selected":""}>الأحدث</option><option value="short" ${L.sort==="short"?"selected":""}>الأقصر</option></select>
  <button class="btn sm" data-go="alerts">${ic71("plus")} رفع مقطعك</button></div>
 <div class="l71-cats">${V71_CATS.map(c=>{ const n=cnt(c); return (c[0]===""||n||c[0]===L.cat)?`<button class="${L.cat===c[0]?"on":""}" data-v71lc="${c[0]}">${c[1]} <small>${n}</small></button>`:"" }).join("")}</div>
 ${L.loading&&!L.items.length?`<div class="l71-grid">${[...Array(8)].map(()=>`<div class="c71 sk"><div class="c71-th"></div><div class="c71-b"><h4>&nbsp;</h4></div></div>`).join("")}</div>`:
  list.length?`<div class="l71-grid" data-l71grid>${list.map(a=>v71ClipCard(a)).join("")}</div>`:
  `<div class="h71-empty">${L.err?"تعذر تحميل المكتبة الآن — حاول بعد قليل.":L.items.length?"ما فيه مقاطع بهذا التصنيف.":CFG?"ما فيه مقاطع منشورة في المكتبة بعد. المقاطع تظهر هنا لما يرفعها صناع المحتوى ويسمحون بمشاركتها.":"المكتبة تعرض المقاطع الحقيقية من حسابك على المنصة."}</div>`}
 <p class="mut small l71-note">المقاطع هنا رفعها صناع محتوى وأكدوا حقوق مشاركتها. المقاطع الخاصة ما تظهر لغير أصحابها.</p>` }
/* معاينة عند التمرير + تشغيل الصوت عند الطلب */
let V71HV=null;
function v71HvStart(th,snd){ if(V71HV&&V71HV.th!==th) v71HvStop(); const card=th.closest("[data-c71]"), a=alFind(card.dataset.c71)||v71Lib().items.find(x=>x.id===card.dataset.c71); if(!a) return;
 if(a.kind==="audio"){ if(!snd) return; let au=V71HV&&V71HV.au; if(!au){ au=new Audio(a.audioUrl||a.mediaUrl||a.mediaData); V71HV={th,au}; } au.play().catch(()=>{}); th.classList.add("snd"); return }
 let v=th.querySelector("video.c71-live"); if(!v){ v=document.createElement("video"); v.className="c71-live"; v.src=a.mediaUrl||a.mediaData; v.loop=true; v.playsInline=true; v.muted=true; th.appendChild(v) }
 if(snd){ v.muted=false; v.volume=.8; th.classList.add("snd") } V71HV={th,v}; th.classList.add("hv"); v.play().catch(()=>{}) }
function v71HvStop(){ if(!V71HV) return; const {th,v,au}=V71HV; if(v){ try{ v.pause() }catch(e){} v.remove() } if(au){ try{ au.pause() }catch(e){} } th.classList.remove("hv","snd"); V71HV=null }
document.addEventListener("mouseover",e=>{ const th=e.target.closest&&e.target.closest("[data-c71hv]"); if(th&&matchMedia("(hover:hover)").matches&&(!V71HV||V71HV.th!==th)) v71HvStart(th) });
document.addEventListener("mouseout",e=>{ if(!V71HV) return; const th=e.target.closest&&e.target.closest("[data-c71hv]"); if(th===V71HV.th&&!(e.relatedTarget&&th.contains(e.relatedTarget))) v71HvStop() });
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-c71snd],[data-c71play],[data-v71lc],[data-v71qplay]"); if(!b) return; e.stopImmediatePropagation(); e.preventDefault();
 if(b.dataset.hasOwnProperty("v71lc")){ v71Lib().cat=b.dataset.v71lc; return renderPage(true) }
 if(b.dataset.v71qplay) return v21Preview(b.dataset.v71qplay);
 const th=b.closest("[data-c71hv]"), id=b.closest("[data-c71]").dataset.c71;
 if(b.dataset.hasOwnProperty("c71play")) return v21Preview(id);
 if(V71HV&&V71HV.th===th&&th.classList.contains("snd")){ v71HvStop(); b.innerHTML=ic71("mute") } else { v71HvStart(th,true); b.innerHTML=ic71("volume") } },true);
document.addEventListener("input",e=>{ const t=e.target; if(t.dataset&&t.dataset.hasOwnProperty("v71lq")){ v71Lib().q=t.value; clearTimeout(v71Lib().qt); v71Lib().qt=setTimeout(()=>{ const pos=t.selectionStart; renderPage(true); const i=document.querySelector("[data-v71lq]"); if(i){ i.focus(); try{ i.setSelectionRange(pos,pos) }catch(_){} } },220) } },true);
document.addEventListener("change",e=>{ const t=e.target; if(t.dataset&&t.dataset.hasOwnProperty("v71ls")){ v71Lib().sort=t.value; renderPage(true) } },true);

/* ---------- صفحة الأليرتات: أربعة تبويبات فقط (V27.1 §5) ---------- */
const V71_ATABS=[["mine","أليرتاتي","bell"],["lib","مكتبة الأليرتات","film"],["quick","التفعيل السريع","bolt"],["text","تخصيص الكتابة والصوت","type"],["test","اختبار الأليرتات","play"]];
const V71_KGRP=[["donation","الدونيشن المالي","dollar",["donation"]],["coins","الكوينز والهدايا","coins",["coins","gift"]],["love","أحبني","heart",["love"]],["likes","التكبيس","tap",["likes"]],["follow","المتابعين","users",["follow"]],["sub","الاشتراكات","star",["sub"]],["other","بقية الأحداث","spark",[]]];
const _v21HTML71=v21HTML; if(V71_ON) v21HTML=function(){ const V=V21(); if(V.tab==="active") V.tab="mine"; if(!["mine","lib","quick","text","test","box"].includes(V.tab)) V.tab="mine";
 const on=v21Lib().trig.filter(t=>t.enabled&&t.alertId).length;
 return `<div class="a71-head"><div><h1>الأليرتات</h1><p class="mut">${on?`${on} أليرت مفعّل`:"اختر مقاطعك من المكتبة وحدد متى تشتغل."}</p></div><div class="a71-tools"><button class="btn sm" data-v351audit title="يكتشف الأليرتات المربوطة بتصنيف خاطئ">${ic71("check")} فحص وتصحيح ترتيب أليرتاتي</button><button class="btn sm ${V.tab==="box"?"on":""}" data-v21tab="box">الرابط والعدادات</button><button class="btn sm" data-v21ctl="${V.muted?"unmute":"mute"}">${ic71(V.muted?"mute":"volume")} ${V.muted?"الصوت مكتوم":"الصوت شغّال"}</button><button class="btn sm" data-v21ctl="skip">تخطي الحالي</button></div></div>
 <div class="a71-tabs">${V71_ATABS.map(([k,n,i])=>`<button class="${V.tab===k?"on":""}" data-v21tab="${k}">${ic71(i)}<span>${n}</span>${k==="mine"&&on?`<em>${on}</em>`:""}</button>`).join("")}</div>
 <div class="a71-body">${V.tab==="lib"?v71LibHTML():V.tab==="quick"?v71QuickHTML():V.tab==="text"?v71TextHTML():V.tab==="test"?v21TestHTML():V.tab==="box"?v21BoxHTML():v71MineAlertsHTML()}</div>` };
function v71MineAlertsHTML(){ const lib=v21Lib(), T=lib.trig; const grp=k=>T.filter(t=>{ const g=V71_KGRP.find(x=>x[3].includes(t.kind)); return (g?g[0]:"other")===k });
 if(!T.length) return `<div class="h71-empty big">${ic71("film","big")}<h3>ما فعّلت أي أليرت بعد</h3><p class="mut">اختر مقطع من المكتبة، أو جهّز أليرتات الدونيشن كاملة بضغطة.</p><div class="row" style="justify-content:center;gap:8px"><button class="btn pri" data-v21tab="quick">${ic71("bolt")} التفعيل السريع</button><button class="btn" data-v21tab="lib">${ic71("film")} مكتبة الأليرتات</button></div></div>`;
 return V71_KGRP.map(([k,n,i])=>{ const L=grp(k); if(!L.length) return ""; if(k==="donation"||k==="coins") L.sort((a,b)=>(+a.value||0)-(+b.value||0));
  return `<section class="m71-g"><h3>${ic71(i)} ${n} <small>${L.length}</small></h3><div class="m71-rows">${L.map(t=>{ const a=t.alertId?alFind(t.alertId):null;
   return `<div class="m71-r ${t.enabled?"":"off"}"><div class="m71-th" data-c71="${esc(t.alertId||"")}">${a?v71Thumb(a):""}</div><div class="m71-i"><b>${esc((a&&a.name)||t.label||"مقطع غير متوفر")}</b><span>${esc(alTrigText(t))}</span></div>
    <label class="m71-sw"><input type="checkbox" data-v21on="${t.id}" ${t.enabled?"checked":""}><i></i></label>
    <div class="m71-a"><button class="btn sm" data-v21try="${t.id}" title="تجربة">${ic71("play")}</button><button class="btn sm" data-v21edit="${t.id}" title="تعديل">${ic71("edit")}</button><button class="btn sm" data-v21swap="${t.id}" title="تغيير المقطع">${ic71("swap")}</button>${t.kind==="donation"||t.kind==="coins"?`<button class="btn sm" data-v71txt="${t.id}" title="تعديل الكتابة">${ic71("type")}</button>`:""}<button class="btn sm dng" data-v21del="${t.id}" title="حذف">${ic71("trash")}</button></div></div>` }).join("")}</div></section>` }).join("")+
 `<p class="mut small" style="margin-top:12px">الدونيشن المالي (Streamlabs وغيره) منفصل تماماً عن الكوينز والهدايا في TikTok.</p>` }

/* ---------- التفعيل السريع — V35.1: لكل قسم مكتبته فقط (الفصل حسب نوع الحدث المحفوظ مع المقطع) ----------
 * السبب القديم: v71QuickBuild كان ياخذ كل مقاطع المكتبة (أحبني، التكبيس، الفولو…) ويوزعها على مبالغ الدونيشن.
 * الحين: كل قسم يختار من مقاطع تصنيفها مطابق فقط، بدون تكرار، وما نسد النقص من قسم ثاني — الخانة الناقصة تطلب منك تختار مقطع بنفسك. */
const V351_Q=[
 {k:"donation",n:"الدونيشن",ic:"dollar",ev:["donation"],tiers:[2,5,10,20,30,50,100,200,300,500,1000],unit:"$",trig:(v)=>({kind:"donation",mode:"min",value:v,currency:"USD"}),money:1},
 {k:"likes",n:"التكبيس",ic:"tap",ev:["like_total","like_user"],tiers:[1000,5000,10000,50000,100000,500000,1000000],unit:"تكبيسة",trig:(v)=>({kind:"likes",value:v})},
 {k:"love",n:"أحبني",ic:"heart",ev:["love"],tiers:[0],trig:()=>({kind:"love"})},
 {k:"gifts",n:"الهدايا (كوينز)",ic:"coins",ev:["gift_value","gift","first_gift"],tiers:[1,10,100,500,1000,5000,10000,30000],unit:"كوين",trig:(v)=>({kind:"coins",mode:"min",value:v,scope:"single"}),money:1},
 {k:"follow",n:"الفولو",ic:"users",ev:["follow"],tiers:[0],trig:()=>({kind:"follow"})},
 {k:"sub",n:"الاشتراكات",ic:"star",ev:["subscribe"],tiers:[0],trig:()=>({kind:"sub"})}];
const V71_TIERS=V351_Q[0].tiers; // للتوافق مع أي كود قديم
/* مواقع كتابة جاهزة: الثلث السفلي فوق الفيديو، أوضح للمقاطع العمودية */
const v71TxtPreset=a=>{ const T=alDonTxt({}); const vert=a&&a.meta&&+a.meta.height>+a.meta.width; T.y=vert?74:70; T.maxW=vert?70:86; T.amount.color="#f2c443"; return T };
const v351Cat=k=>V351_Q.find(x=>x.k===k)||V351_Q[0];
const v351EvOf=a=>String((a&&a.event)||"").trim();
/** المقطع يصلح لقسم: تصنيفه المحفوظ مطابق (المقاطع القديمة بدون تصنيف ما تدخل التفعيل التلقائي) */
const v351Fits=(a,C)=>!!a&&a.kind!=="audio"&&C.ev.includes(v351EvOf(a));
/** قوة المقطع: مفضلة/تقييم/استخدام/مدة — الدعم البسيط ياخذ الأخف، والكبير ياخذ الأقوى */
const v351Score=a=>{ const m=a.meta||{}, d=v71DurS(a), r=(+a.ratingCount>0?(+a.ratingSum)/(+a.ratingCount):3); return (v71IsFav(a)?2:0)+((typeof v21Strong==="function"&&v21Strong(a))?3:0)+Math.min(3,d/6)+r*.4+Math.min(2,Math.log10(1+(+a.uses||0)+(+a.likes||0)))+((+m.height||0)>=720?.5:0)+(a.audioUrl||m.hasAudio?.3:0) };
function v351Build(k,amts){ const C=v351Cat(k), L=v71Lib(), pool=L.items.filter(a=>v351Fits(a,C)), tiers=(amts||C.tiers).slice().sort((x,y)=>x-y);
 const sorted=pool.slice().sort((a,b)=>v351Score(a)-v351Score(b)||String(a.id).localeCompare(String(b.id)));
 // توزيع بدون تكرار: إذا المقاطع أقل من المبالغ، نعطي الأعلى الأقوى ونترك الأقل فاضية لاختيارك
 const n=tiers.length, m=sorted.length, rows=tiers.map((v,i)=>{ let id=null; if(m>=n) id=sorted[Math.round(i*(m-1)/Math.max(1,n-1))].id; else { const j=i-(n-m); if(j>=0) id=sorted[j].id } return {v,alertId:id,on:!!id} });
 return {k,rows,pool:m,at:Date.now()} }
function v71QuickBuild(){ return v351Build("donation") }
const v351Val=(C,v)=>C.money&&C.k==="donation"?"$"+Number(v).toLocaleString("en-US"):C.tiers.length===1?C.n:Number(v).toLocaleString("en-US")+" "+(C.unit||"");
function v71QuickHTML(){ const L=v71Lib(); v71LibLoad(); const P=(typeof DNS==="function"&&DNS().prov)||{}, slOn=!!(P.streamlabs&&P.streamlabs.connected); try{ dnLoadProv() }catch(e){}
 const k=S.v351k||"donation", C=v351Cat(k); if((!S.v71q||S.v71q.k!==k)&&L.items.length) S.v71q=v351Build(k, k==="donation"&&S.v351amts?S.v351amts:null); const Q=S.v71q&&S.v71q.k===k?S.v71q:null, lib=v21Lib();
 const kindOf=x=>C.trig(0).kind, exist=lib.trig.filter(t=>t.kind===kindOf()&&t.alertId&&!String(t.pack||"").startsWith("quick:"));
 const cats=`<div class="q351-cats">${V351_Q.map(c=>`<button class="${c.k===k?"on":""}" data-v351k="${c.k}">${ic71(c.ic)} تجهيز ${c.n}</button>`).join("")}<button class="q351-all" data-v351all>${ic71("bolt")} تجهيز جميع أليرتات البث</button></div>`;
 const head0=`<div class="q71-hd"><div><h2>تجهيز أليرتات ${C.n} تلقائياً</h2><p class="mut">نختار فقط من مقاطع مصنّفة «${C.n}» في المكتبة — ما نستخدم مقاطع التكبيس أو أحبني أو الهدايا لسد نقص قسم ثاني. راجع كل مقطع قبل الاعتماد.</p></div>${C.k==="donation"?`<span class="q71-sl ${slOn?"on":""}"><i></i>${slOn?"Streamlabs مربوط":"Streamlabs غير مربوط"}</span>`:""}</div>`+cats;
 if(L.loading&&!L.items.length) return head0+`<div class="h71-empty">جاري تحميل المقاطع…</div>`;
 if(!Q) return head0+`<div class="h71-empty">المكتبة ما فيها مقاطع منشورة بعد. ما نستخدم مقاطع وهمية.</div>`;
 const amtEd=C.k==="donation"?`<div class="q351-amts"><span class="mut small">المبالغ:</span>${Q.rows.map((r,i)=>`<span class="q351-chip">$${r.v}<button title="حذف المبلغ" data-v351del="${i}">✕</button></span>`).join("")}<input class="inp" type="number" min="1" max="100000" placeholder="مبلغ مخصص" data-v351add><button class="btn sm" data-v351addb>${ic71("plus")} إضافة</button></div>`:"";
 const miss=Q.rows.filter(r=>!r.alertId).length;
 return head0+(C.k==="donation"&&!slOn?`<div class="q71-warn">${ic71("plug")} اربط Streamlabs عشان توصل الدونيشن للأليرتات. <button class="btn sm" data-go="donations">ربط Streamlabs</button></div>`:"")+amtEd+
 (miss?`<div class="q71-warn">${ic71("film")} المكتبة فيها ${Q.pool} مقطع مصنّف «${C.n}» فقط — ${miss} خانة فاضية. اختر لها مقطع بنفسك، أو احذفها.</div>`:"")+
 `<div class="q71-rows">${Q.rows.map((r,i)=>{ const a=r.alertId?(alFind(r.alertId)||L.items.find(x=>x.id===r.alertId)||{}):null; const d=a?v71DurS(a):0;
  return `<div class="q71-r ${r.on?"":"off"} ${a?"":"empty"}"><div class="q71-amt"><b>${esc(v351Val(C,r.v))}</b><small>${esc(C.n)}</small></div>
  <div class="q71-th" data-c71="${esc((a&&a.id)||"")}">${a&&a.id?v71Thumb(a):`<span class="mut small">بدون مقطع</span>`}</div><div class="q71-n"><b>${esc((a&&a.name)||"اختر مقطع")}</b><small>${d?Math.round(d)+" ث":""}${a&&a.designerName?" · "+esc(a.designerName):""}</small></div>
  <div class="q71-a">${a?`<button class="btn sm" data-v71qplay="${esc(a.id)}" title="تشغيل">${ic71("play")}</button>`:""}<button class="btn sm" data-v71qsw="${i}">${ic71("swap")} ${a?"استبدال":"اختيار مقطع"}</button>${C.money&&a?`<button class="btn sm" data-v351tx="${i}" title="تعديل الكتابة">${ic71("type")}</button>`:""}<button class="btn sm" data-v351rm="${i}" title="حذف">✕</button><label class="m71-sw"><input type="checkbox" data-v71qon="${i}" ${r.on?"checked":""} ${a?"":"disabled"}><i></i></label></div></div>` }).join("")}</div>
 <div class="q71-foot">${exist.length?`<label class="q71-keep"><input type="checkbox" data-v71qkeep ${S.v71qKeep!==false?"checked":""}> أبقي أليرتات ${C.n} الحالية (${exist.length}) كما هي — الجديدة تشتغل للقيم اللي ما لها أليرت</label>`:""}
  <div class="row" style="gap:8px"><button class="btn" data-v71qre>${ic71("swap")} اقتراح مجموعة ثانية</button><button class="btn pri lg" data-v71qgo ${Q.rows.some(r=>r.on&&r.alertId)?"":"disabled"}>${ic71("bolt")} اعتماد ${Q.rows.filter(r=>r.on&&r.alertId).length} أليرت</button></div></div>
 <p class="mut small">ما نستبدل أليرتاتك الحالية بدون موافقتك. بعد الاعتماد تقدر تجرب كل أليرت من «اختبار الأليرتات».</p>` }
function v71QuickGo(){ const Q=S.v71q; if(!Q) return; const C=v351Cat(Q.k), lib=v21Lib(), now=Date.now(), keep=S.v71qKeep!==false, kind=C.trig(0).kind, tag="quick:"+C.k+":";
 const exist=lib.trig.filter(t=>t.kind===kind&&t.alertId&&!String(t.pack||"").startsWith("quick:")), has=new Set(exist.filter(t=>t.enabled).map(t=>+t.value||0));
 // نستبدل فقط مجموعة التفعيل السريع السابقة لنفس القسم (والقديمة «quick:<مبلغ>» تخص الدونيشن)
 lib.trig=lib.trig.filter(t=>{ const pk=String(t.pack||""); if(pk.startsWith(tag)) return false; if(C.k==="donation"&&/^quick:\d/.test(pk)) return false; return true });
 if(!keep) for(const t of exist) if(Q.rows.some(r=>r.on&&r.alertId&&r.v===(+t.value||0))) t.enabled=false;
 const add=Q.rows.map((r,i)=>({r,i})).filter(({r})=>r.on&&r.alertId&&!(keep&&has.has(r.v))).map(({r,i})=>{ const a=alFind(r.alertId)||{}; return alTrig({...C.trig(r.v),alertId:r.alertId,prio:Math.min(9,Math.floor(i/2)),pack:tag+r.v,label:v351Val(C,r.v)+" — "+(a.name||""),...(C.money?{txt:v71TxtPreset(a)}:{}),at:now+i}) });
 lib.trig.push(...add); for(const t of add) mlAdopt(alFind(t.alertId)); v21Save(false);
 const skipped=Q.rows.filter(r=>r.on&&r.alertId).length-add.length; toast(`تم اعتماد ${add.length} أليرت ${C.n}${skipped?` — وتركنا ${skipped} قيمة عليها أليرتك الحالي`:""}`); if(S.v351queue&&S.v351queue.length){ S.v351k=S.v351queue.shift(); S.v71q=null; return renderPage(true) } V21().tab="mine"; renderPage(true) }
function v71Picker(title,onPick,k){ const L=v71Lib(), C=k?v351Cat(k):null; let all=!C; const draw=()=>L.items.filter(a=>a.kind!=="audio"&&(all||v351Fits(a,C))).map(a=>v71ClipCard(a,{pick:1})).join("")||`<p class="mut">ما فيه مقاطع مصنّفة «${C?C.n:""}» — فعّل «عرض كل المكتبة» إذا تبي تختار مقطع من قسم ثاني بنفسك.</p>`;
 const m=modal(`<div class="p71"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${esc(title)}</h3><button class="btn sm" data-close>✕</button></div><div class="row" style="gap:8px;align-items:center;margin:10px 0"><div class="l71-s" style="flex:1">${ic71("search")}<input class="inp" placeholder="ابحث" data-p71q></div>${C?`<label class="small"><input type="checkbox" data-p71all> عرض كل المكتبة</label>`:""}</div><div class="l71-grid" data-p71g>${draw()}</div></div>`); m.classList.add("p71-modal");
 m.addEventListener("input",e=>{ if(!e.target.dataset.hasOwnProperty("p71q")) return; const q=v27Norm(e.target.value); m.querySelectorAll("[data-c71]").forEach(c=>{ const a=alFind(c.dataset.c71)||{}; c.style.display=!q||v27Norm(v71Tx(a)).includes(q)?"":"none" }) });
 m.addEventListener("change",e=>{ if(e.target.dataset.hasOwnProperty("p71all")){ all=e.target.checked; m.querySelector("[data-p71g]").innerHTML=draw() } });
 m.addEventListener("click",e=>{ const b=e.target.closest("[data-v71pick]"); if(!b) return; e.stopPropagation(); v71HvStop(); m.remove(); onPick(b.dataset.v71pick) }) }
/** فحص وتصحيح: قواعد مربوطة بمقطع من تصنيف مختلف (خصوصاً من التفعيل السريع القديم) */
function v351Audit(){ const lib=v21Lib(), out=[]; const catOfTrig=t=>({donation:"donation",likes:"likes",love:"love",coins:"gifts",gift:"gifts",follow:"follow",sub:"sub"})[t.kind];
 for(const t of lib.trig){ if(!t.alertId) continue; const a=alFind(t.alertId)||v71Lib().items.find(x=>x.id===t.alertId); const ck=catOfTrig(t); if(!ck||!a) continue; const C=v351Cat(ck); if(v351Fits(a,C)) continue;
  const fromQuick=String(t.pack||"").startsWith("quick:"), ev=v351EvOf(a), evName=(V351_Q.find(c=>c.ev.includes(ev))||{}).n||(ev?ev:"بدون تصنيف");
  const used=new Set(lib.trig.map(x=>x.alertId)), rep=v71Lib().items.filter(x=>v351Fits(x,C)&&!used.has(x.id)).sort((x,y)=>v351Score(y)-v351Score(x))[0];
  out.push({t,a,C,fromQuick,evName,rep}) } return out }
function v351AuditModal(){ const L=v351Audit(); const m=modal(`<div class="p71"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">فحص وتصحيح ترتيب أليرتاتي</h3><button class="btn sm" data-close>✕</button></div>
 ${L.length?`<p class="mut">لقينا ${L.length} أليرت مربوط بمقطع من قسم مختلف. ما راح نحذف أي مقطع — نقترح نبدّله بمقطع من القسم الصحيح، أو نوقف القاعدة إذا ما فيه بديل.</p><div class="q351-audit">${L.map((x,i)=>`<label class="q351-ar"><input type="checkbox" data-v351fx="${i}" ${x.fromQuick?"checked":""}><b>${esc(alTrigText(x.t))}</b><span>المقطع «${esc(x.a.name||"")}» مصنّف «${esc(x.evName)}» وهو مربوط بـ«${esc(x.C.n)}»${x.fromQuick?" (من التفعيل السريع القديم)":""}</span><em>${x.rep?`نبدّله بـ «${esc(x.rep.name)}»`:"ما فيه بديل مصنّف — نوقف القاعدة"}</em></label>`).join("")}</div><div class="row" style="gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn pri" data-v351fix>اعتماد التصحيحات المحددة</button></div>`:`<p>كل أليرتاتك مربوطة بالتصنيف الصحيح 👌</p>`}</div>`);
 m.addEventListener("click",e=>{ if(!e.target.closest("[data-v351fix]")) return; let n=0; m.querySelectorAll("[data-v351fx]").forEach(c=>{ if(!c.checked) return; const x=L[+c.dataset.v351fx]; if(x.rep){ x.t.alertId=x.rep.id; x.t.label=(x.t.label||"").replace(/—.*$/,"— "+x.rep.name); mlAdopt(x.rep) } else x.t.enabled=false; n++ }); v21Save(false); m.remove(); toast(`تم تصحيح ${n} أليرت`); renderPage(true) }) }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-v71qsw],[data-v71qgo],[data-v71qre],[data-v71txt],[data-v351k],[data-v351all],[data-v351rm],[data-v351del],[data-v351addb],[data-v351tx],[data-v351audit],[data-v351allgo]"); if(!b) return; e.stopImmediatePropagation(); const d=b.dataset;
 if(d.v351k){ S.v351k=d.v351k; S.v71q=null; S.v351queue=null; return renderPage(true) }
 if(d.hasOwnProperty("v351all")){ const m=modal(`<div class="p71"><h3 style="margin-top:0">تجهيز جميع أليرتات البث</h3><p class="mut">اختر الأقسام اللي تبي تجهزها — كل قسم ياخذ مقاطعه فقط، وتراجع كل قسم قبل الاعتماد.</p><div class="q351-pick">${V351_Q.map(c=>`<label><input type="checkbox" data-v351c="${c.k}" checked> ${c.n} <small class="mut">(${v71Lib().items.filter(a=>v351Fits(a,c)).length} مقطع)</small></label>`).join("")}</div><div class="row" style="gap:8px;justify-content:flex-end"><button class="btn" data-close>إلغاء</button><button class="btn pri" data-v351allgo>ابدأ المراجعة</button></div></div>`);
  return m.addEventListener("click",ev=>{ if(!ev.target.closest("[data-v351allgo]")) return; const ks=[...m.querySelectorAll("[data-v351c]:checked")].map(x=>x.dataset.v351c); m.remove(); if(!ks.length) return; S.v351k=ks.shift(); S.v351queue=ks; S.v71q=null; renderPage(true) }) }
 if(d.hasOwnProperty("v351audit")) return v351AuditModal();
 if(d.v351rm!=null){ S.v71q.rows.splice(+d.v351rm,1); return renderPage(true) }
 if(d.v351del!=null){ S.v71q.rows.splice(+d.v351del,1); S.v351amts=S.v71q.rows.map(r=>r.v); return renderPage(true) }
 if(d.hasOwnProperty("v351addb")){ const inp=document.querySelector("[data-v351add]"), v=Math.round(+((inp&&inp.value)||0)); if(!(v>0)||S.v71q.rows.some(r=>r.v===v)) return; const amts=[...S.v71q.rows.map(r=>r.v),v].sort((x,y)=>x-y); const keepIds=Object.fromEntries(S.v71q.rows.map(r=>[r.v,r])); S.v351amts=amts; const Q=v351Build("donation",amts); Q.rows.forEach(r=>{ if(keepIds[r.v]) Object.assign(r,keepIds[r.v]) }); S.v71q=Q; return renderPage(true) }
 if(d.v351tx!=null){ toast("عدّل الكتابة بعد الاعتماد من «تخصيص الكتابة والصوت»"); return }
 if(d.v71qsw!=null){ const i=+d.v71qsw, C=v351Cat(S.v71q.k); return v71Picker(`${S.v71q.rows[i].alertId?"استبدال":"اختيار"} مقطع ${v351Val(C,S.v71q.rows[i].v)}`,id=>{ S.v71q.rows[i].alertId=id; S.v71q.rows[i].on=true; renderPage(true) },C.k) }
 if(d.hasOwnProperty("v71qgo")) return v71QuickGo();
 if(d.hasOwnProperty("v71qre")){ const C=v351Cat(S.v71q.k), pool=v71Lib().items.filter(a=>v351Fits(a,C)); if(pool.length){ S.v71qSeed=(S.v71qSeed||0)+1; const n=pool.length, used=new Set(); S.v71q.rows.forEach((r,i)=>{ if(!r.alertId&&i<S.v71q.rows.length-n) return; let j=(i*3+S.v71qSeed*7)%n, g=0; while(used.has(pool[j].id)&&g++<n) j=(j+1)%n; if(used.has(pool[j].id)) return; used.add(pool[j].id); r.alertId=pool[j].id }) } return renderPage(true) }
 if(d.v71txt){ S.v71tx={tid:d.v71txt,el:"name"}; V21().tab="text"; return renderPage(true) } },true);
document.addEventListener("change",e=>{ const t=e.target, d=t.dataset||{}; if(d.v71qon!=null&&S.v71q){ S.v71q.rows[+d.v71qon].on=t.checked; renderPage(true) } else if(d.hasOwnProperty("v71qkeep")) S.v71qKeep=t.checked },true);

/* ---------- تعديل كتابة الدونيشن بالسحب والإفلات (V27.1 §6) — نفس دالة الرسم المستخدمة في OBS ---------- */
const V71_TXEL=[["name","اسم الداعم"],["amount","المبلغ"],["msg","رسالة الداعم"]];
function v71TxState(){ return S.v71tx||(S.v71tx={tid:"",el:"name"}) }
function v71TxTarget(){ const X=v71TxState(), lib=v21Lib(), t=X.tid&&lib.trig.find(x=>x.id===X.tid); return t?{t,T:alDonTxt(t.txt||lib.don.txt)}:{t:null,T:alDonTxt(lib.don.txt)} }
function v71TextHTML(){ const X=v71TxState(), lib=v21Lib(), dons=lib.trig.filter(t=>(t.kind==="donation"||t.kind==="coins")&&t.alertId), {t,T}=v71TxTarget(), E=T[X.el];
 const fonts=typeof AL_DTX_FONTS!=="undefined"?AL_DTX_FONTS:[["alex","Alexandria"]];
 return `<div class="x71"><div class="x71-side"><label class="mut small">الأليرت</label><select class="inp" data-v71tsel><option value="">الكتابة الافتراضية لكل أليرتات الدونيشن</option>${dons.map(x=>`<option value="${x.id}" ${X.tid===x.id?"selected":""}>${esc(x.label||alTrigText(x))}</option>`).join("")}</select>
  <div class="x71-els">${V71_TXEL.map(([k,n])=>`<button class="${X.el===k?"on":""} ${T[k].show?"":"hid"}" data-v71tel="${k}">${n}</button>`).join("")}</div>
  <label class="x71-row"><span>إظهار</span><label class="m71-sw"><input type="checkbox" data-v71tf="show" ${E.show?"checked":""}><i></i></label></label>
  <label class="x71-row"><span>الخط</span><select class="inp" data-v71tf="font">${fonts.map(([k,n])=>`<option value="${k}" ${E.font===k?"selected":""}>${esc(n)}</option>`).join("")}</select></label>
  <label class="x71-row"><span>اللون</span><input type="color" data-v71tf="color" value="${E.color}"></label>
  <label class="x71-row"><span>الحجم</span><input type="range" min="2" max="18" step=".1" value="${E.size}" data-v71tf="size"></label>
  <label class="x71-row"><span>الحدود</span><input type="range" min="0" max="8" step=".5" value="${E.stroke}" data-v71tf="stroke"></label>
  <div class="x71-pos"><span class="mut small">موقع الكتابة كاملة</span><div>${[["أعلى",22],["وسط",50],["أسفل",74]].map(([n,y])=>`<button class="btn sm ${Math.abs(T.y-y)<4?"on":""}" data-v71ty="${y}">${n}</button>`).join("")}</div></div>
  <div class="row" style="gap:6px;margin-top:auto"><button class="btn sm" data-v71treset>إرجاع المواقع</button>${t?`<button class="btn sm" data-v21try="${t.id}">${ic71("play")} تجربة في البث</button>`:""}</div>
  <p class="mut small">اسحب الاسم أو المبلغ أو الرسالة فوق المقطع. يتحفظ تلقائياً ويظهر بنفس الشكل في OBS وTikTok LIVE Studio.</p></div>
 <div class="x71-stage" data-v71stage></div></div>` }
function v71TextMount(){ const host=document.querySelector("[data-v71stage]"); if(!host) return; const {t,T}=v71TxTarget(), a=t&&alFind(t.alertId), X=v71TxState();
 host.innerHTML=""; const vid=a&&a.kind!=="audio"&&(a.mediaUrl||a.mediaData); if(vid){ const v=document.createElement("video"); v.src=vid; v.muted=true; v.loop=true; v.autoplay=true; v.playsInline=true; v.className="x71-vid"; host.appendChild(v); v.play().catch(()=>{}) } else host.insertAdjacentHTML("beforeend",`<div class="x71-ph">${t?"":"اختر أليرت من القائمة عشان تشوف المقطع الحقيقي تحت الكتابة"}</div>`);
 if(!document.getElementById("b6o6-abox")&&typeof AB_CSS!=="undefined"){ const st=document.createElement("style"); st.id="b6o6-abox"; st.textContent=AB_CSS; document.head.appendChild(st) }
 const r=document.createElement("div"); r.className="ab-root x71-r"; host.appendChild(r); const H=host.clientHeight||360;
 View.prototype.aboxDonText.call({},r,{vars:{display_name:"سارة",username:"sara",amount:t&&t.value?String(t.value):"25",currency:"USD",currency_symbol:"$",message:"شكراً على البث الرائع!"},over:{dtx:T,dshow:{name:true,amount:true,msg:true}}},{speed:4},H);
 r.querySelectorAll(".ab-dn-t").forEach(el=>{ const k=(el.className.match(/ab-dn-(name|amount|msg)/)||[])[1]; if(!k) return; el.dataset.v71k=k; el.classList.toggle("x71-sel",k===X.el);
  el.addEventListener("pointerdown",ev=>{ ev.preventDefault(); X.el=k; r.querySelectorAll(".ab-dn-t").forEach(x=>x.classList.toggle("x71-sel",x===el)); document.querySelectorAll("[data-v71tel]").forEach(b=>b.classList.toggle("on",b.dataset.v71tel===k)); el.setPointerCapture(ev.pointerId);
   const sx=ev.clientX, sy=ev.clientY, {T:T0}=v71TxTarget(), dx0=T0[k].dx, dy0=T0[k].dy; let nx=dx0, ny=dy0;
   const mv=e2=>{ nx=Math.max(-45,Math.min(45,dx0+(e2.clientX-sx)/H*100)); ny=Math.max(-70,Math.min(70,dy0+(e2.clientY-sy)/H*100)); el.style.translate=`${nx/100*H}px ${ny/100*H}px` };
   const up=()=>{ el.removeEventListener("pointermove",mv); el.removeEventListener("pointerup",up); if(nx!==dx0||ny!==dy0) v71TxSet(T2=>{ T2[k].dx=Math.round(nx*10)/10; T2[k].dy=Math.round(ny*10)/10 },true) };
   el.addEventListener("pointermove",mv); el.addEventListener("pointerup",up) }) }) }
function v71TxSet(fn,noRender){ const {t}=v71TxTarget(), lib=v21Lib(); const T=alDonTxt(JSON.parse(JSON.stringify(t?(t.txt||lib.don.txt):lib.don.txt)||"{}")); fn(T); const T2=alDonTxt(T);
 if(t) t.txt=T2; else lib.don.txt=T2; v21Save(false); if(!noRender) renderPage(true) }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-v71tel],[data-v71ty],[data-v71treset]"); if(!b) return; e.stopImmediatePropagation(); const d=b.dataset;
 if(d.v71tel){ v71TxState().el=d.v71tel; return renderPage(true) } if(d.v71ty) return v71TxSet(T=>{ T.y=+d.v71ty });
 if(d.hasOwnProperty("v71treset")){ const {t}=v71TxTarget(), a=t&&alFind(t.alertId), P=v71TxtPreset(a); return v71TxSet(T=>{ for(const [k] of V71_TXEL){ T[k].dx=0; T[k].dy=0 } T.y=P.y; T.maxW=P.maxW }) } },true);
document.addEventListener("change",e=>{ const t=e.target, d=t.dataset||{}; if(d.hasOwnProperty("v71tsel")){ v71TxState().tid=t.value; return renderPage(true) }
 if(d.v71tf){ const k=v71TxState().el, f=d.v71tf, v=t.type==="checkbox"?t.checked:t.type==="range"?+t.value:t.value; v71TxSet(T=>{ T[k][f]=v }) } },true);
document.addEventListener("input",e=>{ const t=e.target, d=t.dataset||{}; if(d.v71tf&&t.type==="range"){ const k=v71TxState().el; clearTimeout(S.v71txT); S.v71txT=setTimeout(()=>v71TxSet(T=>{ T[k][d.v71tf]=+t.value }),120) } },true);

/* ---------- مساعد بطوط: يفهم اللهجة، يوجّه للصفحة الفعلية، ويفحص الإعدادات (قراءة فقط) ---------- */
const V27_KB=[
 {id:"donalerts",q:"أبي أضبط أليرتات الدونيشن",k:"اضبط اليرتات دونيشن تفعيل جاهز مقاطع",a:"عندك طريقتين: «التفعيل السريع» يجهّز لك 10 مقاطع حقيقية من 2$ إلى 1,000$ وتفعّلها بضغطة، أو تختار المقاطع بنفسك من المكتبة.",btn:[["salerts:quick","التفعيل السريع"],["salerts:mine","أليرتاتي"]],chk:"don"},
 {id:"subathon",q:"أبي أسوي سابثون",k:"سابثون ابدا تشغيل وقت مؤقت",a:"افتح المؤقت، حدّد مدة البداية واضغط «بدء»، وبعدها أضف قوانين الزيادة (هدايا، فولو، دونيشن).",btn:[["subathon","المؤقت"],["subathon#rules","القوانين"]]},
 {id:"rules",q:"أبي قوانين السابثون",k:"قوانين قانون زيادة نقص سابثون",a:"هذي صفحة القوانين مباشرة. وللعرض على البث تقدر تستخدم لوحة القوانين أو «القوانين المتبدلة».",btn:[["subathon#rules","فتح القوانين"],["lib:rrot","القوانين المتبدلة"]]},
 {id:"nosound",q:"الأليرت يطلع بدون صوت",k:"بدون صوت ما فيه صوت ساكت مكتوم",a:"فحصت إعداداتك:",btn:[["salerts:mine","أليرتاتي"]],chk:"sound",tail:"وإذا كل شي سليم: في OBS فعّل «Control audio via OBS» في مصدر المتصفح وارفع صوته، وفي TikTok LIVE Studio تأكد أن صوت المصدر مو مكتوم."},
 {id:"dtext",q:"كيف أعدل كتابة الدونيشن",k:"كتابة دونيشن تغيير خط لون مكان اسم مبلغ رسالة",a:"افتح «تعديل الكتابة»: تشوف المقطع الحقيقي وتسحب الاسم والمبلغ والرسالة لمكانها، وتغيّر الخط واللون والحجم.",btn:[["salerts:text","تعديل الكتابة"]]},
 {id:"lastdon",q:"أبي أحط آخر داعم",k:"اخر داعم دونيشن",a:"من «آخر التفاعلات» اختر «آخر داعم» وتصميمه، وانسخ الرابط.",btn:[["latest","آخر التفاعلات"]]},
 {id:"likegoal",q:"أبي هدف تكبيس",k:"هدف تكبيس لايكات",a:"صفحة الأهداف فيها هدف التكبيس: حدد الرقم واختر الشكل.",btn:[["kgoals","الأهداف"]]},
 {id:"nomsg",q:"رسالة الدونيشن ما تظهر",k:"رسالة دونيشن ما تظهر",a:"الرسالة تظهر بس إذا كتبها الداعم. تأكد إن «رسالة الداعم» ظاهرة في تعديل الكتابة، وافحص اتصال الدونيشن.",btn:[["salerts:text","تعديل الكتابة"],["dondiag","فحص الدونيشن"]]},
 {id:"reset",q:"التكبيس ما يتصفر",k:"تصفير تكبيس عدادات",a:"من شريط الاتصال اضغط «تجديد العدادات» واختر التكبيس. وعند الاتصال ببث جديد اختر «بدء جديد».",btn:[["live","حالة البث"]]},
 {id:"saadd",q:"السابثون ما يزيد",k:"سابثون ما يزيد وقت",a:"فحصت إعداداتك:",btn:[["subathon","المؤقت"]],chk:"sa"},
 {id:"nodon",q:"الدونيشن ما يوصل",k:"دونيشن ما يوصل streamlabs",a:"فحصت إعداداتك:",btn:[["dondiag","فحص الدونيشن"],["donations","ربط Streamlabs"]],chk:"don"},
 {id:"obs",q:"الرابط ما يشتغل في OBS",k:"رابط obs ما يشتغل",a:"في OBS أضف Browser Source والصق الرابط كامل، 1080×1920 للعمودي أو 1920×1080. لا تفعّل «Shutdown source when not visible».",btn:[["obs","الرابط الموحد"]]},
 {id:"nodesign",q:"التصميم ما يظهر",k:"تصميم ما يظهر مختفي",a:"تأكد إن العنصر ظاهر في الاستوديو وداخل حدود الشاشة، وإنك نسخت رابط نفس المشهد.",btn:[["studio","ترتيب شاشة البث"]]},
 {id:"music",q:"البوت ما يشغل الأغاني",k:"اغاني بوت ما يشغل",a:"تأكد إن بوت الأغاني مفعّل وأمر الطلب صحيح، وإن مشغل الأغاني مضاف للبث.",btn:[["music","بوت الأغاني"]]},
 {id:"chat",q:"الشات ما يطلع",k:"شات ما يطلع تعليقات",a:"الشات يحتاج اتصال TikTok فعّال، وعنصر الشات ظاهر في المشهد.",btn:[["livechat","الشات الموحد"],["live","حالة البث"]],chk:"tt"},
 {id:"tt",q:"التيك توك ما يتصل",k:"تيك توك ما يتصل اتصال",a:"الاتصال يحتاج تكون لايف فعلاً واسم الحساب صحيح بدون @.",btn:[["live","حالة البث"]],chk:"tt"},
];
const V27_PAGE_TIPS={subathon:["rules","saadd","subathon"],salerts:["donalerts","nosound","dtext"],donations:["nodon","donalerts"],kgoals:["likegoal"],live:["tt","reset"],obs:["obs","nodesign"],studio:["nodesign","obs"],home:["donalerts","rules","nosound"]};
/* فحص حقيقي للإعدادات (قراءة فقط — لا يغيّر شيء) */
function v71Check(kind){ const out=[], V=V21(), lib=v21Lib(), sa=R.C.subathon||{}, P=(typeof DNS==="function"&&DNS().prov)||{};
 const ok=(b,t)=>out.push([b?"ok":"bad",t]);
 if(kind==="sound"){ ok(!V.muted,V.muted?"زر «كتم الأصوات» في صفحة الأليرتات مفعّل":"كتم الأصوات العام غير مفعّل"); ok(!(sa.soundsOff),sa.soundsOff?"مفتاح أصوات السابثون الرئيسي مطفي":"أصوات السابثون شغّالة");
  const mute=lib.trig.filter(t=>t.enabled&&(t.mute||(+t.volume===0))); ok(!mute.length,mute.length?`${mute.length} أليرت صوته 0% أو مكتوم`:"صوت الأليرتات المفعلة مو صفر") }
 if(kind==="don"){ const on=!!(P.streamlabs&&P.streamlabs.connected); ok(on,on?"Streamlabs مربوط":"Streamlabs غير مربوط"); const n=lib.trig.filter(t=>t.kind==="donation"&&t.enabled&&t.alertId).length; ok(n>0,n?`${n} أليرت دونيشن مفعّل`:"ما فيه أليرت دونيشن مفعّل") }
 if(kind==="sa"){ ok(sa.status==="running"||(sa.status==="paused"&&sa.countWhilePaused),sa.status==="running"?"المؤقت شغّال":sa.status==="paused"?(sa.countWhilePaused?"المؤقت متوقف لكن يحتسب الأحداث":"المؤقت متوقف ولا يحتسب الأحداث"):"المؤقت ما بدأ"); ok(v71TT(),v71TT()?"TikTok متصل":"TikTok غير متصل") }
 if(kind==="tt") ok(v71TT(),v71TT()?"TikTok متصل":`TikTok غير متصل${S.settings.tiktok?" — الحساب @"+S.settings.tiktok:""}`);
 return out }
function v27AsstOpen(kb){ let p=document.querySelector(".v27-asst"); if(!p){ p=document.createElement("div"); p.className="v27-asst"; document.body.appendChild(p) } p.classList.add("open");
 const tips=(V27_PAGE_TIPS[S.page]||V27_PAGE_TIPS.home).map(id=>V27_KB.find(x=>x.id===id)).filter(Boolean);
 p.innerHTML=`<div class="v27-ah"><b>${ic71("assist")} مساعد بطوط</b><button data-v27aclose>✕</button></div><div class="v27-alog" data-v27alog><div class="v27-msg bot">هلا! وش تبي تضبط؟<div class="v27-tips">${tips.map(t=>`<button data-v27ask="${t.id}">${esc(t.q)}</button>`).join("")}</div></div></div>
  <form class="v27-ain" data-v27aform><input class="inp" placeholder="اكتب طلبك…" data-v27ain><button class="btn pri sm">إرسال</button></form><div class="mut small v27-anote">يوجّهك للصفحة ويفحص إعداداتك للقراءة فقط — ما يغيّر شي بدون موافقتك.</div>`;
 if(kb) v27AsstAnswer(V27_KB.find(x=>x.id===kb)); setTimeout(()=>{ const i=p.querySelector("[data-v27ain]"); i&&i.focus() },50) }
function v27AsstMatch(q){ const W=v27Expand(q).flatMap(w=>w.split(/\s+/)).map(v27Norm).filter(w=>w.length>1&&!/^(ابي|ابغى|ابغا|ودي|كيف|وش|ليش|في|من|على|يطلع)$/.test(w)); let best=null,bs=0; for(const a of V27_KB){ const k=v27Norm(a.q+" "+a.k); const s=W.reduce((x,w)=>x+(k.includes(w)?(v27Norm(a.q).includes(w)?2:1):0),0); if(s>bs){ bs=s; best=a } } return bs>=2?best:null }
function v71Btn([g,l]){ return /^lib:/.test(g)?`<button data-v27lib="${g.slice(4)}">${l}</button>`:`<button data-v71open="${g}">${l}</button>` }
function v27AsstAnswer(a,q){ const log=document.querySelector("[data-v27alog]"); if(!log) return; if(q) log.insertAdjacentHTML("beforeend",`<div class="v27-msg me">${esc(q)}</div>`);
 if(a){ const ck=a.chk?v71Check(a.chk):[]; log.insertAdjacentHTML("beforeend",`<div class="v27-msg bot">${esc(a.a)}${ck.length?`<ul class="v71-ck">${ck.map(([s,t])=>`<li class="${s}">${ic71(s==="ok"?"check":"bolt")}${esc(t)}</li>`).join("")}</ul>`:""}${a.tail?`<p>${esc(a.tail)}</p>`:""}<div class="v27-tips">${a.btn.map(v71Btn).join("")}</div></div>`) }
 else { const R0=v27Search(q||""); log.insertAdjacentHTML("beforeend",`<div class="v27-msg bot">${R0.length?"هذي أقرب الأقسام لطلبك:":"ما فهمت طلبك بالضبط. جرّب: سابثون، أليرت، دونيشن، هدف، رابط OBS."}${R0.length?`<div class="v27-tips">${R0.slice(0,4).map(x=>x.open?`<button data-v71open="${x.open}">${esc(x.t)}</button>`:x.lib?`<button data-v27lib="${x.lib}">${esc(x.t)}</button>`:`<button data-v27ask="${x.kb}">${esc(x.t)}</button>`).join("")}</div>`:""}</div>`) }
 log.scrollTop=log.scrollHeight }
function v71AsstAsk(q){ v27AsstAnswer(v27AsstMatch(q),q) }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-v27aclose],[data-v27ask],.v27-fab"); if(!b) return; e.stopImmediatePropagation(); if(b.classList.contains("v27-fab")) return v27AsstOpen(); if(b.dataset.hasOwnProperty("v27aclose")) return document.querySelector(".v27-asst").classList.remove("open"); const a=V27_KB.find(x=>x.id===b.dataset.v27ask); v27AsstAnswer(a,a&&a.q) },true);
document.addEventListener("submit",e=>{ const f=e.target; if(!f.dataset||!f.dataset.hasOwnProperty("v27aform")) return; e.preventDefault(); const i=f.querySelector("[data-v27ain]"), q=i.value.trim(); if(!q) return; i.value=""; v71AsstAsk(q) },true);

/* ---------- خيار ما بعد ربط Streamlabs داخل صفحة الدونيشن ---------- */
function v71SlCard(){ const P=(typeof DNS==="function"&&DNS().prov)||{}; if(!(P.streamlabs&&P.streamlabs.connected)) return ""; const n=v21Lib().trig.filter(t=>t.kind==="donation"&&t.enabled&&t.alertId).length;
 return `<div class="card s71">${ic71("bolt","big")}<div><b>جهّز أليرتات الدونيشن تلقائياً</b><p class="mut small">Streamlabs مربوط${n?` وعندك ${n} أليرت دونيشن`:""}. نختار لك مقاطع حقيقية من المكتبة من 2$ إلى 1,000$ — تشوفها وتستبدل اللي تبي قبل التفعيل.</p></div><button class="btn pri" data-v71open="salerts:quick">ابدأ</button></div>` }

/* ---------- التركيب ---------- */
const _renderPage27=renderPage; if(V71_ON) renderPage=function(soft){
 if(S.page==="packs"){ S.page="salerts"; V21().tab="quick" } // الباقات القديمة أزيلت — من يفتح رابطها القديم يروح للتفعيل السريع
 if(S.page==="overview"){ S.page="home"; _renderPage27(soft); S.page="overview" }
 else if(S.page==="mydesigns"){ views.clear(); liveViews.clear(); const pg=document.getElementById("pg"); pg.innerHTML=v71MineHTML(); v71LibLoad(); setTimeout(v71HomeMount,30) }
 else { _renderPage27(soft); if(S.page==="home"){ const pg=document.getElementById("pg"); pg.innerHTML=v27HomeHTML(); setTimeout(v71HomeMount,30) } }
 const pg=document.getElementById("pg");
 if(pg){ const tb=v71TabsHTML(); if(tb&&!pg.querySelector(":scope > .t71-row")){ const h=pg.querySelector(":scope > .top, :scope > .a71-head"); h?h.insertAdjacentHTML("afterend",tb):pg.insertAdjacentHTML("afterbegin",tb) }
  if(S.page==="donations"&&!pg.querySelector(".s71")){ const c=v71SlCard(); if(c){ const h=pg.querySelector(":scope > .t71-row")||pg.querySelector(":scope > .top"); h?h.insertAdjacentHTML("afterend",c):pg.insertAdjacentHTML("afterbegin",c) } }
  if(S.page==="salerts"&&V21().tab==="text") setTimeout(v71TextMount,20) }
 if(document.getElementById("nav")&&(S.v27navPage!==S.page+(V21().tab||"")+(S.galStyle||"")+(S.v71anc||""))){ S.v27navPage=S.page+(V21().tab||"")+(S.galStyle||"")+(S.v71anc||""); v27Nav() } };
const _copy27=typeof copy==="function"?copy:null; if(_copy27) copy=function(t){ if(/overlay|\/o\//.test(String(t||""))){ S.settings.v27copied=true; save() } return _copy27(t) };
setInterval(()=>{ if(!V71_ON||S.page!=="home") return; const pg=document.getElementById("pg"); if(!pg||!v71TT()) return; const tot=(R.D&&R.D.tot)||{}, set=(k,v)=>{ const e=pg.querySelector(`[data-v71k="${k}"]`); if(e&&e.textContent!==v) e.textContent=v };
 set("likes",fmt(tot.likes||0)); set("coins",fmt(tot.gifts||0)); set("fol",fmt(tot.follows||0)); set("don","$"+v71DonSum().toLocaleString("en-US",{maximumFractionDigits:2})); set("dur",v71HMS(v71Dur())) },2000);
if(V71_ON) (function v27Boot(){ let n=0; const t=setInterval(()=>{ n++; if(document.getElementById("nav")&&S.settings){ clearInterval(t); document.body.classList.add("v271"); v27Nav(); if(!document.querySelector(".v27-fab")){ const b=document.createElement("button"); b.className="v27-fab"; b.title="مساعد بطوط"; b.innerHTML=ic71("assist"); document.body.appendChild(b) } renderPage(true) } if(n>40) clearInterval(t) },250) })();
if(V71_ON) (function(){ const st=document.createElement("style"); st.id="v271-css"; st.textContent=`
/* ===== V27.1 هوية بصرية: أسود/كحلي هادئ، خط أكبر، حدود ناعمة ===== */
body.v271{background-attachment:fixed!important;--bg:#05070d;--card:#0a0f1b;--card2:#0f1626;--line:#ffffff12;--line2:#ffffff1f;--tx:#eef2fb;--mut:#8c97b2;--acc:#3d7bff;--acc2:#7aa2ff;font-size:15px;background:radial-gradient(1200px 600px at 85% -10%,#0d1d44 0%,transparent 60%),#05070d}
body.v271 .main{padding:28px 34px 80px;max-width:1500px;overflow-x:clip}
body.v271 .card{background:linear-gradient(180deg,#0b111e,#080c16);border:1px solid var(--line);border-radius:16px}
body.v271 .top h1{font-size:28px;font-weight:700;letter-spacing:0}body.v271 .top p{font-size:14.5px}
body.v271 .btn{border-radius:10px;border-color:var(--line2);background:#111a2b;font-size:13.5px;padding:9px 14px}body.v271 .btn:hover{border-color:#ffffff33;background:#152036}
body.v271 .btn.pri{background:linear-gradient(180deg,#4a86ff,#2f66e8);border-color:#5b91ff;color:#fff;box-shadow:0 6px 18px -8px #3d7bffaa}
body.v271 .btn.on{border-color:#3d7bff;background:#3d7bff1f;color:#cfe0ff}
body.v271 .btn.lg{padding:12px 20px;font-size:15px;border-radius:12px}
.i71{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.i71.big{width:34px;height:34px}
.btn .i71{width:17px;height:17px}
/* ===== القائمة الجانبية ===== */
@media(min-width:821px){body.v271 .app{grid-template-columns:272px 1fr;transition:grid-template-columns .2s}body.v271.n71-mini .app{grid-template-columns:76px 1fr}}@media(max-width:820px){body.v271 .app{grid-template-columns:1fr}body.v271 .side{display:none!important}.mobnav button{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.h71-hero{padding:18px}.h71-who h1{font-size:23px}.q71-amt{width:auto}}
body.v271 .side{background:#070a12;border-left:1px solid var(--line);padding:18px 14px 12px;display:flex;flex-direction:column}
body.v271 .side>.pill{display:none}
.n71{display:flex;flex-direction:column;gap:2px;flex:1;min-height:0}
.n71 button{font-family:"IBM Plex Sans Arabic",sans-serif}
.n71-top{position:relative;margin:0 0 14px}.n71-srchb{display:none!important}
.n71-srch{position:relative}.n71-srch .inp{width:100%;font-size:14px;padding:10px 12px;border-radius:10px;background:#0d1322;border:1px solid var(--line2)}
.v27-res{position:absolute;inset-inline:0;top:calc(100% + 4px);z-index:60;background:#0d1322;border:1px solid var(--line2);border-radius:12px;overflow:hidden;box-shadow:0 16px 40px #000a}.v27-res:empty{display:none}
.v27-res button{display:flex!important;flex-direction:column;align-items:flex-start;gap:2px;width:100%;padding:10px 12px!important;border:0;border-bottom:1px solid #ffffff0a!important;background:none;color:var(--tx);cursor:pointer;text-align:start}.v27-res button:hover{background:#3d7bff18}.v27-res small{color:var(--mut);font-size:12px}
.n71-sec{margin-bottom:10px;padding-bottom:10px;border-bottom:1px solid var(--line)}
.n71-sh{display:flex;align-items:center;gap:10px;color:var(--mut);font-size:12.5px;padding:4px 12px 6px}.n71-sh .i71{width:15px;height:15px;stroke:#e9b949}
.n71-g{margin-bottom:4px}
.n71-gh{display:flex!important;align-items:center;gap:12px;width:100%;padding:11px 12px!important;border-radius:11px;background:none;border:0;color:#c9d2e6!important;font-size:15px!important;font-weight:600;cursor:pointer}
.n71-gh:hover{background:#ffffff08;color:#fff!important}.n71-g.has>.n71-gh{color:#fff!important}.n71-g.has>.n71-gh .i71:first-child{stroke:var(--acc2)}
.n71-cv{margin-inline-start:auto;width:16px!important;height:16px!important;opacity:.45;transition:transform .2s}.n71-g.open .n71-cv{transform:rotate(-90deg)}
.n71-gi{display:none;flex-direction:column;gap:1px;margin:2px 0 8px;padding-inline-start:20px;position:relative}.n71-gi:before{content:"";position:absolute;inset-inline-start:21px;top:4px;bottom:4px;width:1px;background:var(--line2)}
.n71-g.open .n71-gi{display:flex}/* V35 — رقم 4: أيقونات ملونة داخل كروت */.n71-gh[data-v71g="main"]{--sc:#3d7bff}.n71-g:has(>[data-v71g="main"]){--sc:#3d7bff}.n71-gh[data-v71g="studio"]{--sc:#8b5cf6}.n71-g:has(>[data-v71g="studio"]){--sc:#8b5cf6}.n71-gh[data-v71g="designs"]{--sc:#ec4899}.n71-g:has(>[data-v71g="designs"]){--sc:#ec4899}.n71-gh[data-v71g="alerts"]{--sc:#f59e0b}.n71-g:has(>[data-v71g="alerts"]){--sc:#f59e0b}.n71-gh[data-v71g="sub"]{--sc:#10b981}.n71-g:has(>[data-v71g="sub"]){--sc:#10b981}.n71-gh[data-v71g="tools"]{--sc:#06b6d4}.n71-g:has(>[data-v71g="tools"]){--sc:#06b6d4}.n71-gh[data-v71g="stats"]{--sc:#6366f1}.n71-g:has(>[data-v71g="stats"]){--sc:#6366f1}.n71-gh[data-v71g="acct"]{--sc:#94a3b8}.n71-g:has(>[data-v71g="acct"]){--sc:#94a3b8}body:not(.n71-mini) .n71-g{margin:0 0 6px;border-radius:14px;background:#0b1120;border:1px solid #ffffff0a}body:not(.n71-mini) .n71-g.open{background:#0e1628;border-color:#ffffff14}body:not(.n71-mini) .n71-gh{padding:9px 10px!important}.n71-gh>.i71:first-child{background:color-mix(in srgb,var(--sc,#3d7bff) 14%,transparent);stroke:var(--sc,#3d7bff)!important;padding:6px;border-radius:9px;width:30px!important;height:30px!important;box-sizing:border-box;flex:none}body:not(.n71-mini) .n71-gi{padding-inline-start:12px;margin:0 0 6px}body:not(.n71-mini) .n71-gi:before{display:none}.n71-gi .n71-it>button:first-child .i71{stroke:var(--sc,currentColor)}.n71-it.on:after{background:var(--sc,var(--acc))}.n71-it>button:first-child{border-radius:9px}
.n71-it{display:flex;align-items:center;position:relative}
.n71-it>button:first-child{display:flex!important;align-items:center;gap:11px;flex:1;padding:9px 12px 9px 8px!important;border-radius:10px;background:none;border:0;color:var(--mut)!important;font-size:14.5px!important;cursor:pointer;text-align:start;box-shadow:none!important}
.n71-it>button:first-child .i71{width:18px;height:18px;opacity:.85}
.n71-it>button:first-child:hover{background:#ffffff08;color:#fff!important}
.n71-it.on>button:first-child{background:linear-gradient(90deg,#3d7bff10,#3d7bff26);color:#fff!important;font-weight:600}.n71-it.on>button:first-child .i71{stroke:var(--acc2);opacity:1}
.n71-it.on:after{content:"";position:absolute;inset-inline-start:-1px;top:8px;bottom:8px;width:3px;border-radius:3px;background:var(--acc)}
.n71-sec .n71-it.on:after{display:none}
.n71-pin{position:absolute;inset-inline-end:4px;opacity:0;background:none!important;border:0;color:var(--mut);cursor:pointer;padding:6px!important;width:auto!important}.n71-pin .i71{width:14px;height:14px}
.n71-it:hover .n71-pin{opacity:.6}.n71-pin:hover{opacity:1!important;color:#e9b949}.n71-pin.pinned{opacity:.9;color:#e9b949}.n71-pin.pinned .i71{fill:#e9b949}.n71 .n71-pin{box-shadow:none!important}
.n71-foot{margin-top:auto;padding-top:12px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:2px;position:sticky;bottom:0;background:#070a12}
.n71-foot .n71-win{background:linear-gradient(180deg,#1f6feb2e,#1f6feb14)!important;border:1px solid #1f6feb66!important;color:#cfe0ff!important;margin-bottom:6px}.n71-win svg{width:18px;height:18px;flex:none}
.n71-foot button{display:flex!important;align-items:center;gap:11px;padding:10px 12px!important;border-radius:10px;background:none;border:0;color:var(--mut)!important;font-size:14px!important;cursor:pointer}.n71-foot button:hover{background:#ffffff08;color:#fff!important}
/* الوضع المطوي */
body.v271.n71-mini .side{padding:16px 10px;overflow:visible}
body.n71-mini .brand>div:last-child,body.n71-mini .n71-l,body.n71-mini .n71-cv,body.n71-mini .n71-gi,body.n71-mini .n71-srch,body.n71-mini .n71-pin,body.n71-mini .n71-sh{display:none!important}
body.n71-mini .brand{justify-content:center;padding:4px 0 16px}body.n71-mini .n71-srchb{display:flex!important;justify-content:center;padding:11px!important;border-radius:11px;background:none;border:0;color:var(--mut);cursor:pointer;width:100%}
body.n71-mini .n71-gh,body.n71-mini .n71-foot button,body.n71-mini .n71-it>button:first-child{justify-content:center;padding:11px!important}
body.n71-mini [data-tip]{position:relative}body.n71-mini [data-tip]:hover:after{content:attr(data-tip);position:absolute;inset-inline-start:calc(100% + 10px);top:50%;transform:translateY(-50%);background:#141c2e;border:1px solid var(--line2);color:#fff;padding:6px 10px;border-radius:8px;font-size:13px;white-space:nowrap;z-index:99;pointer-events:none;box-shadow:0 8px 20px #0009}
body.n71-mini .n71-foot button[data-v71mini] .i71{transform:scaleX(-1)}
.mobnav .i71{width:16px;height:16px;vertical-align:-3px}
/* تبويبات الصفحات المدموجة */
.t71-row{display:flex;gap:4px;margin:-4px 0 18px;border-bottom:1px solid var(--line);overflow:auto}
.t71-row button{background:none;border:0;border-bottom:2px solid transparent;color:var(--mut);padding:10px 14px;font-size:14.5px;cursor:pointer;white-space:nowrap}.t71-row button:hover{color:#fff}.t71-row button.on{color:#fff;border-bottom-color:var(--acc);font-weight:600}
.v71-flash{outline:2px solid #3d7bff88;transition:outline .3s}
/* ===== الرئيسية ===== */
.h71{display:flex;flex-direction:column;gap:30px}
.h71-hero{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:26px 28px;border-radius:20px;border:1px solid var(--line);background:radial-gradient(600px 220px at 15% 0%,#1d3d8a55,transparent 70%),linear-gradient(135deg,#0c1426,#080c16);flex-wrap:wrap}
.h71-who{display:flex;align-items:center;gap:18px}.h71-av{width:72px;height:72px;border-radius:50%;object-fit:cover;border:2px solid #ffffff22;box-shadow:0 0 0 4px #3d7bff22}
.h71-who h1{margin:2px 0 10px;font-size:30px;font-family:Alexandria,sans-serif;font-weight:700}
.h71-accs{display:flex;gap:8px;flex-wrap:wrap}.h71-acc{display:inline-flex;align-items:center;gap:7px;padding:5px 11px;border-radius:999px;background:#ffffff08;border:1px solid var(--line2);font-size:13px;color:#c9d2e6;cursor:pointer}.h71-acc i{width:7px;height:7px;border-radius:50%;background:#5b6478}.h71-acc.on i{background:#34d399;box-shadow:0 0 8px #34d399}.h71-acc.idle i{background:#e9b949}.h71-acc em{font-style:normal;color:var(--mut)}
.h71-cta{display:flex;flex-direction:column;align-items:flex-end;gap:12px}.h71-live{display:inline-flex;align-items:center;gap:8px;font-size:14px;color:var(--mut)}.h71-live i{width:9px;height:9px;border-radius:50%;background:#f87171}.h71-live.on{color:#a7f3d0}.h71-live.on i{background:#34d399;box-shadow:0 0 10px #34d399;animation:h71p 1.6s infinite}@keyframes h71p{50%{opacity:.4}}
.h71-kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:14px;position:relative}
.h71-k{padding:20px 20px 18px;border-radius:16px;background:#0a0f1b;border:1px solid var(--line);display:flex;flex-direction:column;gap:4px}.h71-ki{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:#3d7bff18;color:var(--acc2);margin-bottom:8px}
.h71-k b{font-size:32px;font-weight:700;font-family:Alexandria,sans-serif;direction:ltr;text-align:right;line-height:1.15}.h71-k small{color:var(--mut);font-size:13.5px}
.h71-off{grid-column:1/-1;display:flex;align-items:center;gap:10px;color:var(--mut);font-size:14px;padding:4px 4px 0}.h71-off .btn{margin-inline-start:auto}
.h71-h{font-size:19px;margin:0 0 14px;font-family:Alexandria,sans-serif;font-weight:600}
.h71-qs{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.h71-q{display:flex;flex-direction:column;padding:0;border-radius:18px;border:1px solid var(--line);background:#0a0f1b;color:var(--tx);cursor:pointer;overflow:hidden;text-align:start;transition:border-color .15s,transform .15s}.h71-q:hover{border-color:#3d7bff66;transform:translateY(-2px)}
.h71-art{height:150px;position:relative;background:radial-gradient(300px 150px at 50% 120%,#1e3a8a44,transparent),#070b14;border-bottom:1px solid var(--line);display:grid;place-items:center;overflow:hidden}
.h71-qt{padding:14px 16px 16px;display:flex;flex-direction:column;gap:3px}.h71-qt b{font-size:16.5px}.h71-qt small{color:var(--mut);font-size:13.5px}
.a71-studio{position:absolute;inset:16px 34%;border-radius:10px;border:1px solid #ffffff26;background:linear-gradient(180deg,#121a2d,#0b1120)}.a71-studio i{position:absolute;border-radius:5px;background:linear-gradient(135deg,#3d7bff55,#3d7bff22);border:1px solid #6b9bff55}
.a71-alert{display:flex;align-items:center;gap:14px;color:var(--acc2)}.a71-alert .i71{width:54px;height:54px;stroke-width:1.2}.a71-alert span{font-size:44px;font-weight:800;font-family:Alexandria,sans-serif;color:#fff}
.a71-clock{font-family:Orbitron,monospace;font-size:38px;font-weight:800;color:#fff;letter-spacing:2px;text-shadow:0 0 24px #3d7bff99;direction:ltr}
.a71-list{width:70%;display:flex;flex-direction:column;gap:7px}.a71-list p{margin:0;display:flex;gap:10px;align-items:center;padding:7px 12px;border-radius:9px;background:#ffffff08;border:1px solid #ffffff10;font-size:14px}.a71-list p b{color:var(--acc2);width:16px}
.a71-goal{width:76%;display:flex;flex-direction:column;gap:10px;align-items:center}.a71-goal>div{width:100%;height:14px;border-radius:9px;background:#ffffff10;overflow:hidden;border:1px solid #ffffff14}.a71-goal i{display:block;height:100%;min-width:4%;background:linear-gradient(90deg,#3d7bff,#9bb8ff);border-radius:9px}.a71-goal small{color:#c9d2e6;direction:ltr}
.a71-lib{display:grid;grid-template-columns:repeat(4,46px);gap:10px}.a71-lib i{height:80px;border-radius:9px;border:1px solid #ffffff1c;background:linear-gradient(160deg,#1a2a52,#0b1120)}.a71-lib i:nth-child(2){transform:translateY(-10px);background:linear-gradient(160deg,#2c3e74,#0b1120)}.a71-lib i:nth-child(3){transform:translateY(6px)}
.h71-used{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}
.h71-u{display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:16px;background:#0a0f1b;border:1px solid var(--line)}
.h71-upv{height:170px;border-radius:11px;overflow:hidden;position:relative;background:repeating-conic-gradient(#0d1322 0 25%,#0a0f1b 0 50%) 0 0/18px 18px}
.h71-empty{padding:26px;border-radius:16px;border:1px dashed var(--line2);color:var(--mut);text-align:center;display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap}
.h71-empty.big{flex-direction:column;padding:48px 20px}.h71-empty.big h3{margin:0;color:#fff;font-size:19px}.h71-empty.big p{margin:0}
.h71-ask{padding:26px 28px;border-radius:20px;border:1px solid var(--line);background:linear-gradient(135deg,#0d1730,#080c16)}.h71-ask h2{margin:0 0 14px;font-family:Alexandria,sans-serif;font-size:21px;font-weight:600}
.h71-ask form{display:flex;gap:10px}.h71-ask .inp{flex:1;padding:14px 16px;font-size:15px;border-radius:12px;background:#070b14;border:1px solid var(--line2)}
.h71-sugg{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.h71-sugg button,.v27-tips button{padding:7px 13px;border-radius:999px;background:#ffffff08;border:1px solid var(--line2);color:#c9d2e6;cursor:pointer;font-size:13px}.h71-sugg button:hover,.v27-tips button:hover{border-color:#3d7bff88;color:#fff}
@media(max-width:1200px){.h71-kpis{grid-template-columns:repeat(3,1fr)}}@media(max-width:820px){.h71-qs,.h71-kpis{grid-template-columns:1fr 1fr}.h71-cta{align-items:stretch;width:100%}body.v271 .main{padding:16px}}
/* ===== صفحة الأليرتات ===== */
.a71-head{display:flex;justify-content:space-between;align-items:flex-end;gap:14px;flex-wrap:wrap;margin-bottom:16px}.a71-head h1{margin:0;font-size:28px;font-family:Alexandria,sans-serif;font-weight:700}.a71-head p{margin:4px 0 0}
.a71-tools{display:flex;gap:6px;flex-wrap:wrap}
.a71-tabs{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;padding:6px;border-radius:14px;background:#0a0f1b;border:1px solid var(--line);margin-bottom:20px}
.a71-tabs button{display:flex;align-items:center;justify-content:center;gap:9px;padding:12px;border-radius:10px;border:0;background:none;color:var(--mut);font-size:15px;cursor:pointer}.a71-tabs button:hover{color:#fff}.a71-tabs button.on{background:#3d7bff22;color:#fff;font-weight:600;box-shadow:inset 0 0 0 1px #3d7bff55}.a71-tabs em{font-style:normal;font-size:12px;background:#3d7bff;color:#fff;border-radius:99px;padding:1px 8px}
@media(max-width:700px){.a71-tabs{grid-template-columns:1fr 1fr}}
.l71-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.l71-s{display:flex;align-items:center;gap:8px;flex:1;min-width:220px;padding:0 12px;border-radius:11px;background:#0a0f1b;border:1px solid var(--line2);color:var(--mut)}.l71-s .inp{border:0;background:none;padding:11px 0;flex:1;outline:none}
.l71-cats{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:18px}.l71-cats button{padding:8px 15px;border-radius:999px;border:1px solid var(--line2);background:#0a0f1b;color:#c9d2e6;cursor:pointer;font-size:14px}.l71-cats button small{color:var(--mut);margin-inline-start:4px}.l71-cats button.on{background:#eef2fb;color:#05070d;border-color:#eef2fb;font-weight:600}.l71-cats button.on small{color:#05070d99}
.l71-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:18px}
.c71{display:flex;flex-direction:column;border-radius:16px;overflow:hidden;background:#0a0f1b;border:1px solid var(--line);transition:border-color .15s,transform .15s}.c71:hover{border-color:#ffffff30;transform:translateY(-2px)}
.c71-th{position:relative;aspect-ratio:16/10;background:#000;overflow:hidden}.c71-th img,.c71-th video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.c71-th video.c71-live{z-index:1}
.c71-dur{position:absolute;bottom:8px;inset-inline-start:8px;z-index:2;background:#000b;color:#fff;font-size:12px;padding:2px 7px;border-radius:6px;direction:ltr}
.c71-used{position:absolute;top:8px;inset-inline-start:8px;z-index:2;display:flex;align-items:center;gap:4px;background:#065f46e6;color:#d1fae5;font-size:12px;padding:3px 8px;border-radius:7px}.c71-used .i71{width:13px;height:13px}
.c71-play,.c71-snd{position:absolute;z-index:2;border:0;cursor:pointer;color:#fff;display:grid;place-items:center;transition:opacity .15s}
.c71-play{inset:0;margin:auto;width:54px;height:54px;border-radius:50%;background:#ffffff26;backdrop-filter:blur(6px);opacity:0}.c71-play .i71{width:24px;height:24px;fill:#fff;stroke:none}
.c71-snd{top:8px;inset-inline-end:8px;width:34px;height:34px;border-radius:50%;background:#000a;opacity:0}.c71-snd .i71{width:17px;height:17px}
.c71-th:hover .c71-play,.c71-th:hover .c71-snd,.c71-th.snd .c71-snd{opacity:1}.c71-th.hv .c71-play{opacity:.0}.c71-th.hv:hover .c71-play{opacity:.85}
.c71-aud{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:14px;background:linear-gradient(135deg,#13204a,#0a0f1b);color:var(--acc2)}.c71-aud .i71{width:30px;height:30px}.c71-aud span{display:flex;align-items:center;gap:3px;height:50%}.c71-aud span i{width:3px;border-radius:2px;background:#7aa2ff88}
.c71-b{padding:12px 14px 14px;display:flex;flex-direction:column;gap:8px;flex:1}.c71-b h4{margin:0;font-size:15.5px;line-height:1.45;font-weight:600;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.9em}
.c71-m{display:flex;gap:8px;align-items:center;font-size:12.5px;flex-wrap:wrap}.c71-cat{padding:2px 9px;border-radius:6px;background:#3d7bff1c;color:#a9c3ff}
.c71-a{display:flex;gap:6px;margin-top:auto}.c71-a .btn.pri{flex:1}.c71-fav.on{color:#ff6b8b;border-color:#ff6b8b66}.c71-fav.on .i71{fill:#ff6b8b}
.c71.sk .c71-th,.c71.sk h4{background:linear-gradient(90deg,#0d1322,#141c2e,#0d1322);background-size:200% 100%;animation:sk71 1.2s infinite}@keyframes sk71{to{background-position:-200% 0}}
.l71-note{margin-top:16px}
.m71-g{margin-bottom:22px}.m71-g h3{display:flex;align-items:center;gap:9px;font-size:17px;margin:0 0 10px;font-family:Alexandria,sans-serif;font-weight:600}.m71-g h3 small{color:var(--mut);font-weight:400;font-size:13px}.m71-g h3 .i71{color:var(--acc2)}
.m71-rows{display:flex;flex-direction:column;gap:8px}
.m71-r,.q71-r{display:flex;align-items:center;gap:14px;padding:10px 12px;border-radius:14px;background:#0a0f1b;border:1px solid var(--line)}.m71-r.off,.q71-r.off{opacity:.5}
.m71-th,.q71-th{width:120px;aspect-ratio:16/10;border-radius:9px;overflow:hidden;position:relative;background:#000;flex:none}.m71-th img,.m71-th video,.q71-th img,.q71-th video{width:100%;height:100%;object-fit:cover}
.m71-i,.q71-n{flex:1;display:flex;flex-direction:column;gap:3px;min-width:0}.m71-i b,.q71-n b{font-size:15px}.m71-i span,.q71-n small{color:var(--mut);font-size:13px}
.m71-a,.q71-a{display:flex;gap:6px;align-items:center}.m71-a .btn{padding:8px 10px}
.m71-sw{position:relative;display:inline-block;width:42px;height:24px;flex:none;cursor:pointer}.m71-sw input{opacity:0;width:0;height:0;position:absolute}.m71-sw i{position:absolute;inset:0;border-radius:99px;background:#2a3348;transition:.15s}.m71-sw i:after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:.15s}.m71-sw input:checked+i{background:#3d7bff}.m71-sw input:checked+i:after{inset-inline-start:21px}
.q71-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:16px;flex-wrap:wrap}.q71-hd h2{margin:0 0 6px;font-family:Alexandria,sans-serif;font-size:21px;font-weight:600}.q71-hd p{margin:0;max-width:640px}
.q71-sl{display:inline-flex;align-items:center;gap:8px;padding:7px 13px;border-radius:99px;border:1px solid var(--line2);font-size:13.5px;color:var(--mut)}.q71-sl i{width:8px;height:8px;border-radius:50%;background:#f87171}.q71-sl.on{color:#a7f3d0}.q71-sl.on i{background:#34d399}
.q71-warn{display:flex;align-items:center;gap:10px;padding:12px 16px;border-radius:12px;background:#e9b94914;border:1px solid #e9b94944;color:#f5d98b;margin-bottom:14px}.q71-warn .btn{margin-inline-start:auto}
.q71-rows{display:flex;flex-direction:column;gap:8px}.h35-q{margin:2px 0 8px;color:var(--mut);font-size:15px}.h35-grid{display:grid;grid-template-columns:1.3fr 1fr;gap:14px;margin:6px 0 18px}.h35-card{padding:16px;border-radius:16px;background:#0a0f1b;border:1px solid var(--line)}.h35-card .h71-h{margin-top:0}.h35-c{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--line)}.h35-c:last-child{border:0}.h35-c>i{width:9px;height:9px;border-radius:50%;background:#64748b;flex:none}.h35-c.ok>i{background:#34d399}.h35-c.warn>i{background:#f5c04a}.h35-c>div{flex:1;display:flex;flex-direction:column}.h35-c small{color:var(--mut)}.h35-favs{display:flex;flex-wrap:wrap;gap:6px}.h35-favs button{display:inline-flex;align-items:center;gap:6px;padding:7px 11px;border-radius:10px;border:1px solid var(--line);background:#0f1628;color:var(--tx);cursor:pointer}.h35-last{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.h35-last span{padding:4px 10px;border-radius:8px;background:#0f1628;font-size:12px}.h35-win{margin-top:16px;width:100%;justify-content:center}@media(max-width:900px){.h35-grid{grid-template-columns:1fr}}.q351-cats{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.q351-cats button{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:10px;border:1px solid var(--line);background:#0a0f1b;color:var(--mut);cursor:pointer}.q351-cats button.on{color:var(--tx);border-color:var(--acc);background:#2f7bff1a}.q351-cats .q351-all{margin-inline-start:auto;color:var(--tx)}.q351-amts{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 10px}.q351-chip{display:inline-flex;align-items:center;gap:4px;padding:3px 4px 3px 9px;border-radius:20px;background:#0a0f1b;border:1px solid var(--line);font-size:12px}.q351-chip button{border:0;background:none;color:var(--mut);cursor:pointer}.q351-amts .inp{width:120px}.q71-r.empty{border-style:dashed;opacity:.85}.q351-audit{display:flex;flex-direction:column;gap:8px;max-height:60vh;overflow:auto}.q351-ar{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;padding:10px;border:1px solid var(--line);border-radius:10px}.q351-ar input{grid-row:1/4}.q351-ar span{color:var(--mut);font-size:12px}.q351-ar em{font-style:normal;color:#f5d98b;font-size:12px}.q351-pick{display:grid;gap:8px;margin:10px 0 14px}
.q71-amt{width:110px;flex:none;display:flex;flex-direction:column}.q71-amt b{font-size:22px;font-family:Alexandria,sans-serif;direction:ltr;text-align:right}.q71-amt small{color:var(--mut);font-size:12.5px}
.q71-th{width:150px}
.q71-foot{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin:18px 0 8px;padding:16px;border-radius:14px;background:#0a0f1b;border:1px solid var(--line)}.q71-keep{display:flex;gap:8px;align-items:center;font-size:14px;color:#c9d2e6}
@media(max-width:820px){.q71-r,.m71-r{flex-wrap:wrap}.q71-th,.m71-th{width:100px}}
.p71-modal .mbox{max-width:1100px;width:94vw;max-height:88vh;overflow:auto}
.s71{display:flex;align-items:center;gap:16px;margin-bottom:16px;border-color:#3d7bff55!important;background:linear-gradient(135deg,#10204a,#0a0f1b)!important}.s71 .i71{color:var(--acc2)}.s71>div{flex:1}.s71 p{margin:4px 0 0}
/* محرر الكتابة */
.x71{display:grid;grid-template-columns:300px minmax(0,1fr);gap:18px;align-items:start}@media(max-width:900px){.x71{grid-template-columns:1fr}}
.x71-side{display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:16px;background:#0a0f1b;border:1px solid var(--line)}
.x71-els{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;border-radius:11px;background:#070b14;border:1px solid var(--line)}.x71-els button{padding:9px 4px;border:0;border-radius:8px;background:none;color:var(--mut);cursor:pointer;font-size:13.5px}.x71-els button.on{background:#3d7bff26;color:#fff}.x71-els button.hid{text-decoration:line-through;opacity:.6}
.x71-row{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:14px}.x71-row .inp{max-width:170px}.x71-row input[type=range]{flex:1;max-width:170px}.x71-row input[type=color]{width:46px;height:30px;border:1px solid var(--line2);border-radius:8px;background:none;padding:2px}
.x71-pos{display:flex;flex-direction:column;gap:6px}.x71-pos>div{display:flex;gap:6px}.x71-pos .btn{flex:1}
.x71-stage{position:relative;width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:repeating-conic-gradient(#0d1322 0 25%,#0a0f1b 0 50%) 0 0/22px 22px;border:1px solid var(--line2)}
.x71-vid{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.x71-ph{position:absolute;inset:0;display:grid;place-items:center;color:var(--mut);padding:20px;text-align:center}
.x71-r{position:absolute;inset:0}.x71-r .ab-dn{pointer-events:none}.x71-r .ab-dn-t{pointer-events:auto;cursor:grab;outline:1px dashed transparent;outline-offset:4px;border-radius:4px;touch-action:none;user-select:none}.x71-r .ab-dn-t:hover{outline-color:#ffffff66}.x71-r .ab-dn-t.x71-sel{outline:1.5px dashed #7aa2ff}.x71-r .ab-dn-t:active{cursor:grabbing}
/* المساعد */
.v27-fab{position:fixed;bottom:22px;inset-inline-end:22px;z-index:70;width:54px;height:54px;border-radius:50%;border:1px solid #6b9bff66;background:linear-gradient(180deg,#4a86ff,#2f66e8);color:#fff;cursor:pointer;display:grid;place-items:center;box-shadow:0 10px 30px -6px #3d7bffaa}.v27-fab .i71{width:24px;height:24px}
.v27-asst{position:fixed;bottom:88px;inset-inline-end:22px;z-index:71;width:380px;max-width:calc(100vw - 30px);max-height:72vh;display:none;flex-direction:column;border-radius:18px;background:#0b111e;border:1px solid var(--line2);box-shadow:0 24px 60px #000c;overflow:hidden}.v27-asst.open{display:flex}
.v27-ah{display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-bottom:1px solid var(--line)}.v27-ah b{display:flex;align-items:center;gap:8px}.v27-ah .i71{color:var(--acc2)}.v27-ah button{background:none;border:0;color:var(--mut);cursor:pointer;font-size:16px}
.v27-alog{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px}
.v27-msg{padding:11px 13px;border-radius:13px;font-size:14px;line-height:1.7;max-width:92%}.v27-msg.bot{background:#111a2b;align-self:flex-start}.v27-msg.me{background:#3d7bff;color:#fff;align-self:flex-end}.v27-msg p{margin:6px 0 0}
.v27-tips{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.v71-ck{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:5px}.v71-ck li{display:flex;gap:8px;align-items:center;font-size:13.5px}.v71-ck .i71{width:16px;height:16px}.v71-ck li.ok .i71{color:#34d399}.v71-ck li.bad{color:#fbbf24}
.v27-ain{display:flex;gap:6px;padding:10px;border-top:1px solid var(--line)}.v27-ain .inp{flex:1}.v27-anote{padding:0 12px 10px}
`; document.head.appendChild(st) })();
