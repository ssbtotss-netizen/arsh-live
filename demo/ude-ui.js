/* ====== B6O6 V36 — محرر التصاميم الموحد (UNIVERSAL DESIGN EDITOR) — مرحلة الاعتماد الأولى ======
   اختر التصميم ← خصصه ← عاينه ← احفظه ← أضفه للبث — نفس الطريقة في كل الأدوات.
   - التعديل على مسودة منفصلة عن البث: لا يتغير الرابط إلا عند «حفظ» (أو «تحديث البث مباشرة» إذا فعّله المستخدم).
   - مخفي خلف ?v36=1 حتى الاعتماد — لا يغيّر شيئاً للمستخدمين الحاليين. */
const V36_ON=(()=>{ try{ const q=new URLSearchParams(location.search).get("v36"); if(q==="1") localStorage.setItem("b6s_v36","1"); if(q==="0") localStorage.removeItem("b6s_v36"); return localStorage.getItem("b6s_v36")==="1" }catch(e){ return false } })();
V71_SVG.bar='<rect x="2" y="9" width="20" height="6" rx="2"/><path d="M8 9v6M16 9v6"/>';
[["v36likes","تصاميم أعلى المكبسين","🏆"],["v36bar","بار لايف","▭"],["v36timer","تصاميم مؤقت السابثون","⏳"]].forEach(p=>{ if(!PAGES.some(x=>x[0]===p[0])) PAGES.push(p) });
if(V36_ON&&typeof V71_NAV!=="undefined"){ const G=id=>V71_NAV.find(g=>g[0]===id);
 const d=G("designs"); if(d){ const li=d[3].find(i=>i[0]==="likes"); if(li&&li[3][0]!=="v36likes") li[3].unshift("v36likes"); if(!d[3].some(i=>i[0]==="livebar")) d[3].splice(d[3].indexOf(li)+1,0,["livebar","بار لايف","bar",["v36bar"]]) }
 const s=G("sub"); if(s&&!s[3].some(i=>i[0]==="s-design")) s[3].splice(1,0,["s-design","تصاميم المؤقت","palette",["v36timer"]]) }

/* ================= ألوان جاهزة ومنسقة (Smart Color Studio) ================= */
const UDE_PAL=[
 {id:"blackGold",ar:"الأسود والذهبي",bg:"#0b0906",bgA:.94,line:"#c9a24a",text:"#fff7e2",muted:"#d9bf7a",accent:"#f2cf72",a2:"#d9dde3",a3:"#cd8a4f",glow:"#f2cf72"},
 {id:"blackSilver",ar:"الأسود والفضي",bg:"#0c0d10",bgA:.94,line:"#9aa3ad",text:"#ffffff",muted:"#aab2bc",accent:"#e5e9ee",a2:"#b9c0c8",a3:"#8a929c",glow:"#dfe6ee"},
 {id:"whiteGray",ar:"الأبيض والرمادي",bg:"#f4f5f7",bgA:.96,line:"#c9ced6",text:"#15181d",muted:"#6b7380",accent:"#2b2f36",a2:"#6b7380",a3:"#9aa1ab",glow:"#ffffff"},
 {id:"purple",ar:"البنفسجي",bg:"#150b26",bgA:.92,line:"#a855f7",text:"#ffffff",muted:"#c4a5f5",accent:"#d8b4fe",a2:"#a78bfa",a3:"#f0abfc",glow:"#a855f7"},
 {id:"royalBlue",ar:"الأزرق الملكي",bg:"#0b1633",bgA:.94,line:"#3d7bff",text:"#ffffff",muted:"#98b8f5",accent:"#7fb2ff",a2:"#c7d7ff",a3:"#4d8dff",glow:"#3d7bff"},
 {id:"navy",ar:"الأزرق البحري",bg:"#06182a",bgA:.92,line:"#1f9bd1",text:"#eaf7ff",muted:"#8fc5e0",accent:"#38bdf8",a2:"#7dd3fc",a3:"#0ea5e9",glow:"#22a6e0"},
 {id:"redBlack",ar:"الأحمر والأسود",bg:"#0d0506",bgA:.94,line:"#e11d48",text:"#ffffff",muted:"#f2a1b0",accent:"#ff4d6d",a2:"#ffb3c1",a3:"#c9184a",glow:"#ff2d55"},
 {id:"softPink",ar:"الوردي الناعم",bg:"#2a1220",bgA:.88,line:"#f9a8d4",text:"#fff1f7",muted:"#f5b8d6",accent:"#f9a8d4",a2:"#fbcfe8",a3:"#f472b6",glow:"#f472b6"},
 {id:"emerald",ar:"الأخضر الزمردي",bg:"#05201a",bgA:.94,line:"#10b981",text:"#ecfdf5",muted:"#8fdcbc",accent:"#34d399",a2:"#a7f3d0",a3:"#d4b061",glow:"#10b981"},
 {id:"crystal",ar:"الكريستالي",bg:"#ffffff",bgA:.12,line:"#e0f2fe",text:"#ffffff",muted:"#dbeafe",accent:"#e0f2fe",a2:"#bae6fd",a3:"#c4b5fd",glow:"#e0f2fe"},
 {id:"tiffany",ar:"التيفاني",bg:"#04211f",bgA:.9,line:"#81d8d0",text:"#f0fffd",muted:"#9fe3dc",accent:"#81d8d0",a2:"#c8f2ee",a3:"#5cc5bb",glow:"#81d8d0"},
 {id:"gradient",ar:"الألوان المتدرجة",bg:"#140c2c",bgA:.92,line:"#ff7ad9",text:"#ffffff",muted:"#c9b6ff",accent:"#7c5cff",a2:"#ff7ad9",a3:"#22d3ee",glow:"#ff7ad9",grad:"linear-gradient(90deg,#7c5cff,#ff7ad9,#22d3ee)"},
 {id:"transparent",ar:"الشفاف",bg:"#000000",bgA:0,line:"#ffffff",text:"#ffffff",muted:"#e5e7eb",accent:"#ffffff",a2:"#e5e7eb",a3:"#d1d5db",glow:"#ffffff"}
];
const UDE_PAL_BY=Object.fromEntries(UDE_PAL.map(p=>[p.id,p]));
const udeHexA=(h,a)=>{ const m=/^#?([0-9a-f]{6})$/i.exec(String(h||"")); if(!m) return h; const n=parseInt(m[1],16); return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})` };

/* ================= المحوّلات: كل أداة تربط عناصر المحرر بخصائصها الحالية (بدون تغيير تصاميمها) ================= */
const UDE_PRESETS=[["basic","Basic","كتابة فقط"],["minimal","Minimal","كتابة وأيقونة بسيطة"],["premium","Premium","التصميم الكامل"],["animated","Animated","مع المؤثرات"],["custom","Custom","تخصيص كامل"]];
const UDE_LB_DEMO=[{k:"1",name:"reem.x",v:18420},{k:"2",name:"ziyad.k",v:12360},{k:"3",name:"hessa_m",v:9810},{k:"4",name:"abdo.9",v:6230},{k:"5",name:"lulu",v:4100},{k:"6",name:"saad_77",v:3500},{k:"7",name:"turki.sa",v:2900},{k:"8",name:"nouf",v:2210},{k:"9",name:"fahad",v:1800},{k:"10",name:"sara.m",v:1240}];
function udeLbPick(){ const by={}; for(const d of LB_DESIGNS){ (by[d.cat]=by[d.cat]||[]).push(d) } const out=[]; for(const c in by) out.push(...by[c].slice(0,4)); return out }
const UDE={
 bar:{page:"v36bar",type:"livebar",title:"بار لايف",sub:"كل تفاعلات جمهورك في شريط واحد",ic:"bar",
  designs:()=>LB_DESIGNS6.map(d=>({id:d.id,name:d.name,sub:d.ar,cat:d.cat})),dk:"lbDesign",card:{w:1080,h:122},
  opts:()=>({lbDemo:(k)=>UDE_ST.demo!==false?lbDemo(k):null}),
  colors:[["lbBg","الخلفية"],["lbBorderC","الإطار"],["lbTitleC","العنوان"],["lbNameC","الاسم"],["lbAmtC","مبلغ الدعم والأرقام"],["lbIconC","الأيقونة"],["lbAccent","اللون المميز"],["lbGlowC","الإضاءة والنيون"],["lbBigC","لون الدعم الكبير"]],
  pal:p=>({lbBg:p.bg,lbBgA:p.bgA,lbBorderC:p.line,lbTitleC:p.muted,lbNameC:p.text,lbAmtC:p.accent,lbIconC:p.accent,lbAccent:p.accent,lbGlowC:p.glow,lbShowBg:p.id!=="transparent",lbShowFrame:p.id!=="transparent"}),
  colorReset:["lbBg","lbBgA","lbBorderC","lbTitleC","lbNameC","lbAmtC","lbIconC","lbAccent","lbGlowC","lbBigC"],
  font:{k:"lbFont",list:()=>Object.entries(LB_FONTS).map(([k,v])=>[k,v[1],v[0]])},size:{k:"lbFs",min:.6,max:1.6,st:.05},weight:"lbFw",
  toggles:[["lbShowTitle","عنوان التفاعل"],["lbShowAv","صورة الحساب"],["lbShowIcon","الأيقونة"],["lbShowName","الاسم"],["lbShowAmt","مبلغ الدعم"],["lbShowCur","رمز العملة"],["lbShowDiv","الفواصل"],["lbShowBg","الخلفية"],["lbShowFrame","الإطار"],["lbFx","المؤثرات"],["lbShadow","الظل"]],
  presets:{basic:{lbShowBg:false,lbShowFrame:false,lbShowAv:false,lbShowIcon:false,lbFx:false,lbShadow:false,lbShowDiv:true,lbShowTitle:true},minimal:{lbShowBg:true,lbShowFrame:false,lbShowAv:false,lbShowIcon:true,lbFx:false,lbShadow:false,lbShowTitle:true},premium:{lbShowBg:true,lbShowFrame:true,lbShowAv:true,lbShowIcon:true,lbFx:true,lbShadow:true,lbShowTitle:true},animated:{lbShowBg:true,lbShowFrame:true,lbShowAv:true,lbShowIcon:true,lbFx:true,lbShadow:true,lbAnimOn:true,__anim:"gold"}},
  motion:{on:"lbAnimOn",ms:"lbAnimMs",list:LB_ANIMS}},
 likes:{page:"v36likes",type:"lb",title:"تصاميم أعلى المكبسين",sub:"قائمة المكبسين بتصاميم حقيقية — غيّر الألوان والخط والعناصر من مكان واحد",ic:"tap",
  match:w=>w.type==="lb"&&w.source==="likes",create:{source:"likes",title:"أعلى المكبسين",topN:5,design:"goldenHalo"},
  designs:()=>udeLbPick().map(d=>({id:d.id,name:d.name,sub:d.desc,cat:d.cat})),dk:"design",card:{w:520,h:420},
  opts:()=>({data:()=>Object.assign({},SRC(),UDE_ST.demo!==false?{preview:UDE_LB_DEMO}:{})}),
  colors:[["rank0","المركز الأول"],["rank1","المركز الثاني"],["rank2","المركز الثالث"],["acc","اللون المميز"],["tx","لون الكتابة"]],
  get:(w,k)=>/^rank\d$/.test(k)?((w.rankColors||[])[+k[4]]||""):w[k], set:(w,k,v)=>{ if(/^rank\d$/.test(k)){ const r=(w.rankColors||[]).slice(); while(r.length<5) r.push(""); r[+k[4]]=v; w.rankColors=r.some(Boolean)?r:null } else w[k]=v },
  pal:p=>({rankColors:[p.accent,p.a2,p.a3,p.muted,p.muted],acc:p.accent,tx:p.text}),colorReset:["rankColors","acc","tx"],
  font:{k:"udeFont",list:()=>Object.entries(UDE_FONTS).map(([k,v])=>[k,v.ar,v.f.split(",")[0].replace(/'/g,"")])},size:{k:"fontScale",min:.6,max:1.6,st:.05},
  toggles:[["showTitle","العنوان"],["showAv","الصور الشخصية"],["showRank","رقم المركز"],["showIcon","الأيقونة"],["showDeco","الزخارف والتيجان"],["shine","لمعة المرور"],["effects","المؤثرات"]],
  inv:{},presets:{basic:{showAv:false,showDeco:false,shine:false,effects:false,showIcon:false,crown1:false},minimal:{showAv:true,showDeco:false,shine:false,effects:false,showIcon:true,crown1:false},premium:{showAv:true,showDeco:true,shine:false,effects:true,showIcon:true,crown1:true},animated:{showAv:true,showDeco:true,shine:true,effects:true,showIcon:true,crown1:true}},
  motion:{ms:"animSpeed",msRange:[.4,2.5,.1],msLabel:"سرعة التحريك"},
  topN:[1,3,5,10,20]},
 timer:{page:"v36timer",type:"subathon",title:"تصاميم مؤقت السابثون",sub:"كل أشكال المؤقت بمعاينات حقيقية — غيّر ألوان الأرقام والخلفية والإطار مباشرة",ic:"timer",
  designs:()=>ST_DESIGNS.filter(d=>!d.tt).map(d=>({id:d.id,name:d.name,sub:d.desc,cat:(ST_GROUPS[d.grp]||"").replace(/^[^\s]+\s/,"")})),dk:"design",card:{w:640,h:220},
  opts:()=>{ const demo=()=>{ const b=SRC(), sa=(b.C&&b.C.subathon)||{}, ms=(5*3600+42*60+18)*1000, t0=UDE_ST.t0||(UDE_ST.t0=Date.now()); return {...sa,status:"running",endsAt:t0+ms,remainingMs:Math.max(0,t0+ms-Date.now()),startedAt:t0-3600e3} };
   return {stPreview:UDE_ST.demo!==false?{s:demo()}:null,data:()=>{ const b=SRC(); return UDE_ST.demo!==false?{...b,C:{...(b.C||{}),subathon:demo()}}:b }} },
  colors:[["stNum","الأرقام"],["stBg","الخلفية"],["stFr","الإطار"],["stLn","الخطوط والفواصل"]],
  pal:p=>({stNum:p.accent,stBg:p.bg,stBgOp:p.id==="transparent"?0:p.bgA,stFr:p.line,stLn:p.glow,stNoBg:p.id==="transparent"}),colorReset:["stNum","stBg","stBgOp","stFr","stLn","stNoBg"],
  font:{k:"udeFont",list:()=>Object.entries(UDE_FONTS).map(([k,v])=>[k,v.ar,v.f.split(",")[0].replace(/'/g,"")])},size:{k:"fontScale",min:.5,max:1.8,st:.05},
  toggles:[["stNoTitle","العنوان",1],["stNoBg","الخلفية",1],["stNoFrame","الإطار",1],["stNoDeco","الزخارف",1],["stNoLine","الخط السفلي",1],["stFxOn","مؤثرات الإضافة"]],
  presets:{basic:{stNoBg:true,stNoFrame:true,stNoDeco:true,stNoLine:true,stTextOnly:true,stFxOn:false},minimal:{stNoBg:false,stNoFrame:true,stNoDeco:true,stNoLine:false,stTextOnly:false,stFxOn:false},premium:{stNoBg:false,stNoFrame:false,stNoDeco:false,stNoLine:false,stTextOnly:false,stFxOn:true},animated:{stNoBg:false,stNoFrame:false,stNoDeco:false,stNoLine:false,stTextOnly:false,stFxOn:true,animOn:true}},
  motion:{on:"animOn",ms:"animSpeed",msRange:[.4,2.5,.1],msLabel:"سرعة التحريك"},
  formats:[["hms","الساعات والدقائق والثواني",{stFmt:"hms",stNoTitle:false}],["dhms","الأيام والساعات",{stFmt:"dhms"}],["units","الوقت الكامل",{stFmt:"units"}],["num","الأرقام فقط",{stNoTitle:true,stTextOnly:false,stNoDeco:true}],["title","العنوان مع الوقت",{stNoTitle:false}],["alpha","مؤقت شفاف",{stNoBg:true,stNoFrame:true}],["anim","مؤقت متحرك",{animOn:true,stFxOn:true}]]}
};
const UDE_BY_PAGE=Object.fromEntries(Object.entries(UDE).map(([k,a])=>[a.page,k]));

/* ================= الحالة: مسودة + تاريخ التراجع ================= */
const UDE_ST={id:null,aid:null,draft:null,orig:null,hist:[],fut:[],mode:null,cat:"",tab:"design",live:false,demo:true,palAll:false,pal:"",bg:"game"};
const udeClone=o=>JSON.parse(JSON.stringify(o));
const udeA=()=>UDE[UDE_ST.aid];
const udeList=a=>L().widgets.filter(w=>a.match?a.match(w):w.type===a.type);
const udeGet=(a,w,k)=>a.get?a.get(w,k):w[k];
const udeSet=(a,w,k,v)=>a.set?a.set(w,k,v):(w[k]=v);
function udeMode(){ try{ return localStorage.getItem("b6s_udemode")||"easy" }catch(e){ return "easy" } }
function udeFavs(){ try{ return JSON.parse(localStorage.getItem("b6s_udefav")||"{}") }catch(e){ return {} } }
function udeOpen(aid){ const a=UDE[aid], ws=udeList(a); let w=ws.find(x=>x.id===UDE_ST.pick)||ws[0];
 if(UDE_ST.aid!==aid||!UDE_ST.draft||!w||UDE_ST.id!==w.id){ UDE_ST.aid=aid; UDE_ST.id=w?w.id:null; UDE_ST.draft=w?udeClone(w):null; UDE_ST.orig=w?udeClone(w):null; UDE_ST.hist=[]; UDE_ST.fut=[]; UDE_ST.pal="" } }
const udeDirty=()=>UDE_ST.draft&&JSON.stringify(UDE_ST.draft)!==JSON.stringify(UDE_ST.orig);
function udeChange(fn,coalesce){ const d=UDE_ST.draft; if(!d) return; const snap=JSON.stringify(d); if(!(coalesce&&UDE_ST.lastCo===coalesce&&Date.now()-UDE_ST.lastAt<900)) { UDE_ST.hist.push(snap); if(UDE_ST.hist.length>80) UDE_ST.hist.shift() } UDE_ST.lastCo=coalesce||null; UDE_ST.lastAt=Date.now(); UDE_ST.fut=[]; fn(d); udeAfter() }
function udeAfter(){ if(UDE_ST.live) udeCommit(true); udePv(); udeBarState() }
function udeCommit(silent){ const w=L().widgets.find(x=>x.id===UDE_ST.id); if(!w) return; const d=UDE_ST.draft; Object.keys(w).forEach(k=>{ if(!(k in d)) delete w[k] }); Object.assign(w,udeClone(d),{id:w.id}); save(); pushLayout(); if(!silent){ UDE_ST.orig=udeClone(UDE_ST.draft); toast("✅ تم الحفظ — الرابط نفسه تحدّث") } udeBarState() }

/* ================= الواجهة ================= */
const UDE_CSS=`
.ude{--u1:#0b0f19;--u2:#0f1524;--u3:#141c2e;--ul:#1f2a40;--ua:#3d7bff}
.ude-hd{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:12px}.ude-hd .ic{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(160deg,#1c2b4d,#0f1830);border:1px solid var(--ul);color:#8ab4ff}.ude-hd .ic svg{width:24px;height:24px}
.ude-hd h1{margin:0;font-size:22px}.ude-hd p{margin:2px 0 0;color:var(--mut);font-size:13px}.ude-hd .sp{flex:1}
.ude-steps{display:flex;gap:4px;align-items:center;font-size:12px;color:var(--mut)}.ude-steps b{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:99px;background:var(--u2);border:1px solid var(--ul);font-weight:600}.ude-steps b i{font-style:normal;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;background:#1a2440;font-size:11px}.ude-steps b.on{color:#fff;border-color:#2c4b8f}.ude-steps b.on i{background:var(--ua)}.ude-steps s{width:10px;height:1px;background:var(--ul)}
.ude-mode{display:inline-flex;padding:3px;border-radius:12px;background:var(--u2);border:1px solid var(--ul)}.ude-mode button{border:0;background:none;color:var(--mut);padding:6px 12px;border-radius:9px;font:inherit;font-size:13px;cursor:pointer}.ude-mode button.on{background:#1d2a47;color:#fff}
.ude-bar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:8px;border-radius:14px;background:var(--u1);border:1px solid var(--ul);margin-bottom:12px;position:sticky;top:0;z-index:6}
.ude-bar .sp{flex:1}.ude-bar .btn{padding:7px 11px;font-size:13px}.ude-bar .ib{width:34px;height:34px;display:grid;place-items:center;border-radius:10px;border:1px solid var(--ul);background:var(--u2);color:var(--tx);cursor:pointer}.ude-bar .ib:disabled{opacity:.35;cursor:default}.ude-bar .ib svg{width:17px;height:17px}
.ude-dirty{font-size:12px;color:#f5c04a;display:none}.ude-dirty.on{display:inline}
.ude-dim{font:600 11px 'Changa';color:var(--mut);padding:3px 7px;border-radius:6px;background:var(--u2);direction:ltr}
.ude-grid{display:grid;grid-template-columns:minmax(260px,330px) minmax(0,1fr) minmax(300px,380px);grid-template-areas:"a b c";gap:12px;align-items:start}
.ude.wide .ude-grid{grid-template-columns:minmax(0,1fr) minmax(320px,400px);grid-template-areas:"b b" "a c"}.ude.wide .ude-b{position:sticky;top:64px;z-index:5;box-shadow:0 12px 30px rgba(0,0,0,.45)}
.ude-a{grid-area:a}.ude-b{grid-area:b}.ude-c{grid-area:c}
.ude-p{background:var(--u1);border:1px solid var(--ul);border-radius:16px;padding:12px}
.ude-p h3{margin:0 0 10px;font-size:14px;display:flex;align-items:center;gap:8px}.ude-p h3 small{color:var(--mut);font-weight:500}
.ude-cats{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:8px}.ude-cats button{flex:none;padding:5px 10px;border-radius:99px;border:1px solid var(--ul);background:var(--u2);color:var(--mut);font:inherit;font-size:12px;cursor:pointer}.ude-cats button.on{color:#fff;border-color:var(--ua);background:#13213f}
.ude-dg{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;max-height:640px;overflow:auto;padding:2px}
.ude.wide .ude-dg{grid-template-columns:1fr}
.ude-dc{border-radius:12px;border:1px solid var(--ul);background:var(--u2);overflow:hidden;cursor:pointer;position:relative}.ude-dc.on{border-color:#22c55e;box-shadow:0 0 0 1px #22c55e}
.ude-dc .pv{position:relative;aspect-ratio:var(--ar,1.3);background:#0a0e17 repeating-conic-gradient(#0f1522 0 25%,#0a0e17 0 50%) 0 0/14px 14px}
.ude-dc .nm{display:flex;align-items:center;gap:6px;padding:6px 8px;font-size:12px}.ude-dc .nm b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ude-dc .nm small{color:var(--mut);font-size:10px}
.ude-dc .fav{position:absolute;top:6px;left:6px;width:26px;height:26px;border-radius:8px;border:0;background:rgba(0,0,0,.55);color:#cbd5e1;cursor:pointer;display:grid;place-items:center;font-size:14px;z-index:3}.ude-dc .fav.on{color:#f5c542}
.ude-dc .use{position:absolute;bottom:34px;right:6px;z-index:3;padding:4px 9px;border-radius:8px;border:0;background:var(--ua);color:#fff;font:inherit;font-size:11px;cursor:pointer;opacity:0;transition:.15s}.ude-dc:hover .use,.ude-dc:focus-within .use{opacity:1}
.ude-pv{position:relative;border-radius:14px;overflow:hidden;border:1px solid var(--ul);min-height:120px}
.ude-pv.bg-grid{background:#0a0e17 repeating-conic-gradient(#111827 0 25%,#0a0e17 0 50%) 0 0/20px 20px}
.ude-pv.bg-game{background:radial-gradient(120% 70% at 50% 100%,#2f4f2a 0%,#1d3320 40%,transparent 62%),linear-gradient(180deg,#5d8fc8 0%,#a9c7e0 40%,#d9c79a 52%,#58784a 60%,#2b3d25 100%)}
.ude-pv.bg-dark{background:#05070c}.ude-pv.bg-light{background:#e9edf2}
.ude-pvt{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:10px}.ude-pvt .sp{flex:1}.ude-pvt .chip{padding:5px 10px;border-radius:99px;border:1px solid var(--ul);background:var(--u2);color:var(--mut);font:inherit;font-size:12px;cursor:pointer}.ude-pvt .chip.on{color:#fff;border-color:var(--ua)}
.ude-pre{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-top:10px}.ude-pre button{padding:8px 4px;border-radius:12px;border:1px solid var(--ul);background:var(--u2);color:var(--tx);font:inherit;cursor:pointer;display:flex;flex-direction:column;gap:2px;align-items:center}.ude-pre button small{font-size:10px;color:var(--mut)}.ude-pre button.on{border-color:var(--ua);background:#13213f}
.ude-sec{border-top:1px solid var(--ul);padding:12px 0}.ude-sec:first-child{border-top:0;padding-top:0}.ude-sec>h4{margin:0 0 9px;font-size:13px;display:flex;align-items:center;gap:6px}.ude-sec>h4 .sp{flex:1}
.ude-pal{display:grid;grid-template-columns:repeat(7,1fr);gap:7px}.ude-sw{position:relative;aspect-ratio:1;border-radius:12px;border:1px solid var(--ul);cursor:pointer;overflow:hidden;padding:0}.ude-sw i,.ude-sw b{position:absolute;inset:0}.ude-sw b{clip-path:polygon(100% 0,100% 100%,0 100%)}.ude-sw.on{outline:2px solid #fff;outline-offset:1px}.ude-sw[data-tip]:hover::after{content:attr(data-tip);position:absolute;bottom:105%;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:11px;background:#000;padding:3px 7px;border-radius:6px}
.ude-cs{display:grid;grid-template-columns:auto 1fr auto auto;gap:8px;align-items:center;font-size:13px;margin:6px 0}.ude-cs input[type=color]{width:38px;height:30px;border-radius:8px;border:1px solid var(--ul);background:var(--u2);padding:2px}.ude-cs input[type=text]{width:96px;padding:5px 7px;border-radius:8px;border:1px solid var(--ul);background:var(--u2);color:var(--tx);font:12px 'Changa';direction:ltr}.ude-cs .x{border:0;background:none;color:var(--mut);cursor:pointer}
.ude-used{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 8px}.ude-used span{width:20px;height:20px;border-radius:6px;border:1px solid rgba(255,255,255,.2)}
.ude-fonts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.ude-fonts button{padding:8px;border-radius:10px;border:1px solid var(--ul);background:var(--u2);color:var(--tx);cursor:pointer;text-align:center;font-size:15px}.ude-fonts button small{display:block;font:500 10px 'IBM Plex Sans Arabic';color:var(--mut)}.ude-fonts button.on{border-color:var(--ua);background:#13213f}
.ude-rng{display:grid;grid-template-columns:110px 1fr 46px;gap:8px;align-items:center;font-size:13px;margin:7px 0}.ude-rng b{font:600 12px 'Changa';text-align:center}
.ude-tg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.ude-tg label{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;border:1px solid var(--ul);background:var(--u2);font-size:13px;cursor:pointer}
.ude-sw2{position:relative;width:34px;height:20px;flex:none}.ude-sw2 input{opacity:0;position:absolute;inset:0;margin:0;cursor:pointer}.ude-sw2 i{position:absolute;inset:0;border-radius:99px;background:#334155;transition:.2s;pointer-events:none}.ude-sw2 i::after{content:"";position:absolute;top:3px;right:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:.2s}.ude-sw2 input:checked+i{background:#22c55e}.ude-sw2 input:checked+i::after{right:17px}
.ude-mo{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.ude-mo button{padding:8px 6px;border-radius:10px;border:1px solid var(--ul);background:var(--u2);color:var(--tx);font:inherit;font-size:12px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px}.ude-mo button.on{border-color:var(--ua);background:#13213f}
.ude-mo .demo{width:60px;height:18px;border-radius:6px;background:#1b2540;position:relative;overflow:hidden}.ude-mo .demo i{position:absolute;inset:3px 8px;border-radius:4px;background:#8ab4ff}
.ude-mo button:hover .demo i{animation:udeMo 1s ease both}
.ude-mo button[data-m=fade]:hover .demo i{animation-name:udeMoFade}.ude-mo button[data-m=slide]:hover .demo i{animation-name:udeMoSlide}.ude-mo button[data-m=swap]:hover .demo i{animation-name:udeMoSwap}.ude-mo button[data-m=pulse]:hover .demo i{animation-name:udeMoPulse}.ude-mo button[data-m=spin]:hover .demo i{animation-name:udeMoSpin}.ude-mo button[data-m=gold]:hover .demo::after,.ude-mo button[data-m=metal]:hover .demo::after{content:"";position:absolute;top:0;bottom:0;width:40%;background:linear-gradient(90deg,transparent,rgba(255,215,120,.85),transparent);animation:udeMoSweep 1s ease both}.ude-mo button[data-m=none]:hover .demo i{animation:none}
@keyframes udeMoFade{from{opacity:0}}@keyframes udeMoSlide{from{transform:translateY(120%);opacity:0}}@keyframes udeMoSwap{from{transform:translateX(-60%);opacity:0;filter:blur(3px)}}@keyframes udeMoPulse{30%{transform:scale(1.25)}}@keyframes udeMoSpin{from{transform:rotate(-180deg) scale(.5);opacity:0}}@keyframes udeMoSweep{from{left:-40%}to{left:110%}}
.ude-secs{display:flex;flex-direction:column;gap:6px}.ude-si{border:1px solid var(--ul);border-radius:12px;background:var(--u2);padding:8px}.ude-si.drag{opacity:.4}.ude-si .h{display:flex;align-items:center;gap:6px;font-size:13px}.ude-si .h .grip{cursor:grab;color:var(--mut);padding:0 4px;user-select:none}.ude-si .h .sp{flex:1}
.ude-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}.ude-chips span{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:99px;background:#13213f;border:1px solid #2c4b8f;font-size:12px}.ude-chips span i{font-style:normal;cursor:pointer;color:#9fb6e8}
.ude-tests{display:flex;gap:6px;flex-wrap:wrap}.ude-tests button{padding:6px 10px;border-radius:10px;border:1px solid var(--ul);background:var(--u2);color:var(--tx);font:inherit;font-size:12px;cursor:pointer}
.ude-adv{display:none}.ude.adv .ude-adv{display:block}.ude.adv .ude-easyonly{display:none}
.ude-note{font-size:12px;color:var(--mut);line-height:1.8}
.ude-mtabs{display:none}
@media(max-width:1180px){.ude-grid,.ude.wide .ude-grid{grid-template-columns:minmax(0,1fr) minmax(300px,380px);grid-template-areas:"b b" "a c"}}
@media(max-width:820px){.ude{min-width:0;max-width:100%}.ude-p{min-width:0}.ude-pre{grid-template-columns:repeat(3,minmax(0,1fr))}.ude-pre button b{font-size:13px}.ude-grid,.ude.wide .ude-grid{grid-template-columns:minmax(0,1fr);grid-template-areas:"b" "m" "a" "c"}.ude-mtabs{display:flex;grid-area:m;gap:6px}.ude-mtabs button{flex:1;padding:10px;border-radius:12px;border:1px solid var(--ul);background:var(--u2);color:var(--mut);font:inherit;font-weight:600}.ude-mtabs button.on{color:#fff;border-color:var(--ua);background:#13213f}
 .ude[data-mt=design] .ude-c,.ude[data-mt=custom] .ude-a{display:none}.ude-b{position:sticky;top:0;z-index:5}.ude-bar{position:static}.ude-steps{display:none}.ude-dg{max-height:none;grid-template-columns:repeat(2,1fr)}.ude.wide .ude-dg{grid-template-columns:1fr}.ude-pal{grid-template-columns:repeat(7,1fr)}.ude-bar .btn{flex:1 1 auto}.ude-rng{grid-template-columns:92px 1fr 42px}}
`;
const UI_SVG={undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',reset:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'};
const uIc=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${UI_SVG[k]}</svg>`;

function udePx(w){ const cv=CV(); return [Math.round(w.w*cv.w),Math.round(w.h*cv.h)] }
function udeHTML(aid){ const a=UDE[aid]; udeOpen(aid); const d=UDE_ST.draft, mode=UDE_ST.mode||udeMode(), ws=udeList(a);
 const steps=["اختر التصميم","خصصه","عاينه","احفظه","أضفه للبث"].map((s,i)=>`<b class="${i<(UDE_ST.step||1)?"on":""}"><i>${i+1}</i>${s}</b>`).join("<s></s>");
 const hd=`<div class="ude-hd"><span class="ic">${ic71(a.ic)}</span><div><h1>${esc(a.title)}</h1><p>${esc(a.sub)}</p></div><span class="sp"></span><div class="ude-steps">${steps}</div><div class="ude-mode"><button data-udemode="easy" class="${mode==="easy"?"on":""}">الوضع السهل</button><button data-udemode="adv" class="${mode==="adv"?"on":""}">المتقدم</button></div></div>`;
 if(!d) return `<div class="ude">${hd}<div class="ude-p" style="text-align:center;padding:40px"><h3 style="justify-content:center">ابدأ ${esc(a.type==="livebar"?"بار لايف":a.create?a.create.title:"مؤقت السابثون")}</h3><p class="mut">أنشئ أول ${a.type==="livebar"?"شريط":"عنصر"} وبعدها اختر تصميمك وخصصه — له رابط ثابت ما يتغير.</p><button class="btn pri" data-udenew>+ إنشاء ${a.type==="livebar"?"بار لايف":a.create?a.create.title:"مؤقت سابثون"}</button></div></div>`;
 const [pw,ph]=udePx(d);
 const bar=`<div class="ude-bar">${ws.length>1||a.type==="livebar"?`<select class="inp" data-udepick style="width:auto">${ws.map(w=>`<option value="${w.id}" ${w.id===UDE_ST.id?"selected":""}>${esc(w.name)}</option>`).join("")}</select><button class="btn" data-udenew title="إنشاء جديد">+ جديد</button>`:""}
  <button class="ib" data-udeundo title="تراجع">${uIc("undo")}</button><button class="ib" data-uderedo title="إعادة">${uIc("redo")}</button><button class="ib" data-udereset title="استعادة الإعدادات الأصلية">${uIc("reset")}</button>
  <span class="ude-dirty" id="ude-dirty">● تغييرات غير محفوظة</span><span class="sp"></span>
  <label class="small ude-adv" style="display:none" title="أي تعديل يظهر في البث فوراً بدون حفظ"><input type="checkbox" data-udelive ${UDE_ST.live?"checked":""}> تحديث البث مباشرة</label>
  <button class="btn" data-udetest>▶ تجربة</button><button class="btn" data-udecopy title="نسخ التصميم كنسخة جديدة">⧉ نسخة جديدة</button>
  <button class="btn pri" data-udesave>💾 حفظ</button><button class="btn" data-copylink="${d.id}" data-udecl>🔗 نسخ الرابط</button><span class="ude-dim" title="المقاس في برنامج البث">${pw}×${ph}</span>
  <a class="btn" href="b6o6studio://add?lid=${encodeURIComponent(L().id)}&wid=${encodeURIComponent(d.id)}" style="text-decoration:none">🖥 بطوط ستوديو</a></div>`;
 const cats=[...new Set(a.designs().map(x=>x.cat).filter(Boolean))], fav=(udeFavs()[aid]||[]);
 const A=`<section class="ude-a ude-p"><h3>① اختر التصميم <small>${a.designs().length} تصميم</small></h3><div class="ude-cats"><button data-udecat="" class="${!UDE_ST.cat?"on":""}">الكل</button><button data-udecat="__fav" class="${UDE_ST.cat==="__fav"?"on":""}">★ المفضلة</button>${cats.map(c=>`<button data-udecat="${esc(c)}" class="${UDE_ST.cat===c?"on":""}">${esc(c)}</button>`).join("")}</div>
  <div class="ude-dg" id="ude-dg">${a.designs().filter(x=>!UDE_ST.cat||(UDE_ST.cat==="__fav"?fav.includes(x.id):x.cat===UDE_ST.cat)).map(x=>`<div class="ude-dc${d[a.dk]===x.id?" on":""}" data-uded="${esc(x.id)}" style="--ar:${(a.card.w/a.card.h).toFixed(3)}"><button class="fav${fav.includes(x.id)?" on":""}" data-udefav="${esc(x.id)}" title="المفضلة">★</button><div class="pv" data-udedpv="${esc(x.id)}"></div><button class="use" data-uded="${esc(x.id)}">استخدام</button><div class="nm"><b>${esc(x.name)}</b>${x.sub&&a.type==="livebar"?`<small>${esc(x.sub)}</small>`:""}</div></div>`).join("")||'<p class="mut small">ما فيه تصاميم في المفضلة بعد — اضغط ★ على أي تصميم.</p>'}</div></section>`;
 const B=`<section class="ude-b ude-p"><h3>③ المعاينة المباشرة <small>تتحدث فوراً — والبث ما يتغير إلا بعد الحفظ</small></h3><div class="ude-pv bg-${UDE_ST.bg}" id="ude-pv"></div>
  <div class="ude-pvt"><span class="mut small">الخلفية:</span>${[["game","فوق لعبة"],["grid","شفاف"],["dark","داكن"],["light","فاتح"]].map(([k,l])=>`<button class="chip${UDE_ST.bg===k?" on":""}" data-udebg="${k}">${l}</button>`).join("")}<span class="sp"></span><label class="small"><input type="checkbox" data-udedemo ${UDE_ST.demo!==false?"checked":""}> بيانات تجريبية</label></div>
  <div class="ude-pre">${UDE_PRESETS.map(([k,l,s])=>`<button data-udepre="${k}"><b>${l}</b><small>${s}</small></button>`).join("")}</div>
  ${a.type==="livebar"?`<div class="ude-tests" style="margin-top:10px"><span class="mut small" style="align-self:center">تجربة (في المعاينة فقط):</span>${[["follow","متابعة"],["donation","دونيشن"],["gift","هدية"],["like","تكبيس"],["share","أحبني/مشاركة"],["rotate","التبديل التلقائي"]].map(([k,l])=>`<button data-udelbt="${k}">${l}</button>`).join("")}</div>`:""}</section>`;
 const C=`<section class="ude-c ude-p"><h3>② خصّصه</h3>${udeCustom(a,d)}</section>`;
 return `<div class="ude ${mode==="adv"?"adv":""} ${a.type==="livebar"?"wide":""}" data-mt="${UDE_ST.mtab||"design"}">${hd}${bar}<div class="ude-grid">${B}<div class="ude-mtabs"><button data-udemt="design" class="${(UDE_ST.mtab||"design")==="design"?"on":""}">التصاميم</button><button data-udemt="custom" class="${UDE_ST.mtab==="custom"?"on":""}">التخصيص</button></div>${A}${C}</div></div>` }

function udeCustom(a,d){ const cur=UDE_ST.pal;
 const sw=p=>`<button class="ude-sw${cur===p.id?" on":""}" data-udepal="${p.id}" data-tip="${esc(p.ar)}"><i style="background:${p.id==="transparent"?"repeating-conic-gradient(#3a4252 0 25%,#1d2330 0 50%) 0 0/10px 10px":p.grad||p.bg}"></i><b style="background:${p.grad||p.accent}"></b></button>`;
 const used=[...new Set(a.colors.map(([k])=>udeGet(a,d,k)).filter(c=>/^#/.test(c||"")))];
 const colors=`<div class="ude-sec"><h4>🎨 الألوان<span class="sp"></span><button class="btn xs" data-udecolreset>استعادة الألوان الأصلية</button></h4><div class="ude-pal">${UDE_PAL.map(sw).join("")}<label class="ude-sw" data-tip="لون مخصص" style="display:grid;place-items:center;background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red)"><input type="color" data-udecustpal style="opacity:0;position:absolute;inset:0;cursor:pointer"></label></div>
   <label class="small" style="display:block;margin-top:8px"><input type="checkbox" data-udepalall ${UDE_ST.palAll?"checked":""}> تطبيق الألوان على جميع إضافاتي عند الحفظ</label>
   <div class="ude-adv"><div class="ude-note" style="margin:8px 0 2px">الألوان المستخدمة الحين:</div><div class="ude-used">${used.map(c=>`<span style="background:${c}" title="${c}"></span>`).join("")||'<span class="mut small" style="width:auto;border:0">ألوان التصميم الأصلية</span>'}</div>
   ${a.colors.map(([k,l])=>{ const v=udeGet(a,d,k)||""; return `<div class="ude-cs"><span>${esc(l)}</span><span></span><input type="color" value="${/^#[0-9a-f]{6}$/i.test(v)?v:"#ffffff"}" data-udec="${k}"><input type="text" value="${esc(v)}" placeholder="الأصلي" data-udech="${k}" maxlength="9"></div>` }).join("")}
   ${a.type==="livebar"?`<div class="ude-rng"><span>شفافية الخلفية</span><input type="range" min="0" max="1" step=".05" value="${d.lbBgA>=0?d.lbBgA:.94}" data-uder="lbBgA"><b data-uderv="lbBgA">${Math.round((d.lbBgA>=0?d.lbBgA:.94)*100)}%</b></div>`:a.type==="subathon"?`<div class="ude-rng"><span>شفافية الخلفية</span><input type="range" min="0" max="1" step=".05" value="${d.stBgOp!=null&&d.stBgOp!==""?d.stBgOp:1}" data-uder="stBgOp"><b data-uderv="stBgOp">${Math.round((d.stBgOp!=null&&d.stBgOp!==""?d.stBgOp:1)*100)}%</b></div>`:""}
   <p class="ude-note">HEX مثل #F5C542 أو RGB مثل rgb(245,197,66) — اتركه فاضي = لون التصميم الأصلي.</p></div></div>`;
 const F=a.font, fl=F.list(), fv=d[F.k]||"";
 const font=`<div class="ude-sec"><h4>🔤 الخط</h4><div class="ude-fonts"><button data-udefont="" class="${!fv?"on":""}">خط التصميم<small>الأصلي</small></button>${fl.map(([k,l,fam])=>`<button data-udefont="${k}" class="${fv===k?"on":""}" style="font-family:'${fam}','IBM Plex Sans Arabic'">بطوط 123<small>${esc(l)}</small></button>`).join("")}</div>
   <div class="ude-rng"><span>حجم الخط</span><input type="range" min="${a.size.min}" max="${a.size.max}" step="${a.size.st}" value="${d[a.size.k]||1}" data-uder="${a.size.k}"><b data-uderv="${a.size.k}">${Math.round((d[a.size.k]||1)*100)}%</b></div>
   ${a.weight?`<div class="ude-adv"><div class="ude-rng"><span>سماكة الخط</span><input type="range" min="400" max="800" step="100" value="${d[a.weight]||700}" data-uder="${a.weight}"><b data-uderv="${a.weight}">${d[a.weight]||700}</b></div></div>`:""}
   <div class="ude-adv"><div class="ude-rng"><span>المسافة بين الحروف</span><input type="range" min="-2" max="8" step="1" value="${d.udeLs||0}" data-uder="udeLs"><b data-uderv="udeLs">${d.udeLs||0}</b></div></div></div>`;
 const tg=`<div class="ude-sec ude-adv"><h4>👁 إظهار وإخفاء العناصر</h4><div class="ude-tg">${a.toggles.map(([k,l,inv])=>{ const on=inv?!d[k]:d[k]!==false; return `<label>${esc(l)}<span class="ude-sw2"><input type="checkbox" data-udet="${k}" data-inv="${inv?1:""}" ${on?"checked":""}><i></i></span></label>` }).join("")}</div><p class="ude-note">عند إخفاء أي عنصر تترتب البقية تلقائياً بدون فراغات.</p></div>`;
 let mo=""; const M=a.motion;
 if(M){ mo=`<div class="ude-sec ude-adv"><h4>✨ التحريك</h4>${M.on?`<div class="ude-tg" style="grid-template-columns:1fr;margin-bottom:8px"><label>تشغيل التحريك<span class="ude-sw2"><input type="checkbox" data-udet="${M.on}" ${d[M.on]!==false?"checked":""}><i></i></span></label></div>`:""}
   ${M.list?`<div class="ude-note" style="margin-bottom:6px">حركة وصول تفاعل جديد (لكل الأقسام — وتقدر تحدد لكل قسم تحت):</div><div class="ude-mo">${Object.entries(M.list).map(([k,l])=>`<button data-udeanim="${k}" data-m="${k}"><span class="demo"><i></i></span>${esc(l)}</button>`).join("")}</div>`:""}
   ${M.ms?(M.msRange?`<div class="ude-rng"><span>${M.msLabel}</span><input type="range" min="${M.msRange[0]}" max="${M.msRange[1]}" step="${M.msRange[2]}" value="${d[M.ms]||1}" data-uder="${M.ms}"><b data-uderv="${M.ms}">${(+d[M.ms]||1).toFixed(1)}×</b></div>`:`<div class="ude-rng"><span>مدة الحركة</span><input type="range" min="200" max="1600" step="50" value="${d[M.ms]||650}" data-uder="${M.ms}"><b data-uderv="${M.ms}">${d[M.ms]||650}ms</b></div>`):""}</div>` }
 let extra="";
 if(a.type==="livebar") extra=udeBarExtra(a,d);
 if(a.topN) extra=`<div class="ude-sec"><h4>🏆 طريقة العرض</h4><div class="ude-cats" style="flex-wrap:wrap">${a.topN.map(n=>`<button data-udetopn="${n}" class="${(d.topN||5)===n?"on":""}">توب ${n}</button>`).join("")}</div><div class="ude-adv"><div class="ude-rng"><span>حجم الصور</span><input type="range" min=".5" max="1.6" step=".05" value="${d.avatarScale||1}" data-uder="avatarScale"><b data-uderv="avatarScale">${Math.round((d.avatarScale||1)*100)}%</b></div></div></div>`;
 if(a.formats) extra=`<div class="ude-sec"><h4>⏱ شكل الوقت</h4><div class="ude-cats" style="flex-wrap:wrap">${a.formats.map(([k,l])=>`<button data-udefmt="${k}">${esc(l)}</button>`).join("")}</div><p class="ude-note">حماية الدقائق الأخيرة والقوانين والاختصارات والمؤقتات الطويلة ما تتأثر — هذي إعدادات الشكل فقط.</p></div>`;
 return extra+colors+font+tg+mo+`<div class="ude-sec ude-easyonly"><p class="ude-note">تبي تتحكم بكل جزء لحاله (ألوان مستقلة، إخفاء عناصر، تحريك)؟ اضغط «المتقدم» فوق.</p></div>` }

function udeBarExtra(a,d){ const secs=d.lbSecs||[], cv=CV(), orient=cv.w>=cv.h?"horizontal":"vertical", [pw,ph]=udePx(d), groups={};
 Object.entries(LB_KINDS).forEach(([k,v])=>{ (groups[v.g]=groups[v.g]||[]).push([k,v]) });
 const kindSel=(i)=>`<select class="inp" data-udelbadd="${i}" style="width:auto;font-size:12px;padding:4px 6px"><option value="">+ إضافة تفاعل</option>${Object.entries(groups).map(([g,L])=>`<optgroup label="${esc(g)}">${L.map(([k,v])=>`<option value="${k}">${esc(v.ar)}</option>`).join("")}</optgroup>`).join("")}</select>`;
 return `<div class="ude-sec"><h4>▭ الأقسام <span class="mut small">(${secs.length})</span><span class="sp"></span>${secs.length<6?`<button class="btn xs" data-udelbsec="add">+ قسم</button>`:""}</h4>
  <div class="ude-cats" style="flex-wrap:wrap">${[1,2,3,4,5,6].map(n=>`<button data-udelbn="${n}" class="${secs.length===n?"on":""}">${n} ${n===1?"قسم":n===2?"قسمان":"أقسام"}</button>`).join("")}</div>
  <div class="ude-secs" id="ude-secs">${secs.map((s,i)=>`<div class="ude-si" draggable="true" data-udesi="${i}"><div class="h"><span class="grip" title="اسحب للترتيب">⋮⋮</span><b>${["اليمين","الوسط","اليسار"][secs.length===3?i:9]||("القسم "+(i+1))}</b><span class="sp"></span>
   ${(s.kinds||[]).length>1?`<select class="inp" data-udelbdur="${i}" style="width:auto;font-size:12px;padding:3px 6px">${[[5,"5 ثوانٍ"],[10,"10 ثوانٍ"],[15,"15 ثانية"],[30,"30 ثانية"],[60,"دقيقة"]].map(([v,l])=>`<option value="${v}" ${+s.dur===v?"selected":""}>${l}</option>`).join("")}${[5,10,15,30,60].includes(+s.dur)?"":`<option selected>${s.dur} ث</option>`}</select>`:""}
   <select class="inp ude-adv" data-udelbanim="${i}" style="width:auto;font-size:12px;padding:3px 6px">${Object.entries(LB_ANIMS).map(([k,l])=>`<option value="${k}" ${(s.anim||"slide")===k?"selected":""}>${l}</option>`).join("")}</select>
   ${secs.length>1?`<button class="btn xs dng" data-udelbsec="del:${i}" title="حذف القسم">✕</button>`:""}</div>
   <div class="ude-chips">${(s.kinds||[]).map((k,j)=>`<span>${esc((LB_KINDS[k]||{}).ar||k)}${(s.kinds||[]).length>1?`<i data-udelbrm="${i}:${j}" title="إزالة">✕</i>`:""}</span>`).join((s.kinds||[]).length>1?'<span style="background:none;border:0;padding:0 2px">←</span>':"")} ${kindSel(i)}</div>
   ${(s.kinds||[]).some(k=>k==="custom"||k==="sponsor"||k==="creator")?`<input class="inp" style="margin-top:6px;font-size:12px" placeholder="النص (للنص المخصص / الراعي / اسمك)" value="${esc(s.text||"")}" data-udelbtxt="${i}" maxlength="60">`:""}</div>`).join("")}</div>
  <p class="ude-note">أكثر من تفاعل في نفس القسم = تبديل تلقائي بينها. اسحب الأقسام لترتيبها — وعند حذف قسم تتوزع المساحة تلقائياً.</p></div>
  <div class="ude-sec"><h4>📐 المقاس <span class="mut small">${pw}×${ph}</span></h4><div class="ude-cats" style="flex-wrap:wrap">${LB_SIZES[orient].filter(([w])=>w<=cv.w).map(([w,h])=>`<button data-udelbsz="${w}x${h}" class="${pw===w&&ph===h?"on":""}">${w}×${h}</button>`).join("")}<button data-udelbsz="custom">مخصص</button></div>
   <div class="ude-adv"><div class="ude-rng"><span>المسافة بين العناصر</span><input type="range" min=".4" max="2" step=".1" value="${d.lbGap||1}" data-uder="lbGap"><b data-uderv="lbGap">${(+d.lbGap||1).toFixed(1)}</b></div><div class="ude-rng"><span>حجم الأيقونات</span><input type="range" min=".5" max="1.6" step=".05" value="${d.lbIconS||1}" data-uder="lbIconS"><b data-uderv="lbIconS">${Math.round((d.lbIconS||1)*100)}%</b></div><div class="ude-rng"><span>حجم الصورة</span><input type="range" min=".5" max="1.4" step=".05" value="${d.lbAvS||1}" data-uder="lbAvS"><b data-uderv="lbAvS">${Math.round((d.lbAvS||1)*100)}%</b></div>
   <div class="ude-rng"><span>شكل إطار الصورة</span><select class="inp" data-udesel="lbAvShape">${[["","حسب التصميم"],["circle","دائري"],["square","مربع ناعم"],["hex","سداسي"]].map(([v,l])=>`<option value="${v}" ${(d.lbAvShape||"")===v?"selected":""}>${l}</option>`).join("")}</select><span></span></div></div></div>
  <div class="ude-sec ude-adv"><h4>👑 تمييز الدعم الكبير<span class="sp"></span><span class="ude-sw2"><input type="checkbox" data-udet="lbBigOn" ${d.lbBigOn!==false?"checked":""}><i></i></span></h4>
   <div class="ude-rng"><span>دونيشن من</span><input type="range" min="5" max="500" step="5" value="${d.lbBigMoney||20}" data-uder="lbBigMoney"><b data-uderv="lbBigMoney">$${d.lbBigMoney||20}</b></div>
   <div class="ude-rng"><span>كوينز من</span><input type="range" min="100" max="30000" step="100" value="${d.lbBigCoins||1000}" data-uder="lbBigCoins"><b data-uderv="lbBigCoins">${d.lbBigCoins||1000}</b></div>
   <div class="ude-rng"><span>مدة التأثير</span><input type="range" min="3" max="30" step="1" value="${d.lbBigSec||8}" data-uder="lbBigSec"><b data-uderv="lbBigSec">${d.lbBigSec||8}ث</b></div><p class="ude-note">الدونيشن المالي والكوينز منفصلين تماماً — كل واحد له حده.</p></div>` }

/* المعاينة: نفس محرك العرض الحقيقي على المسودة */
function udePv(){ const box=document.getElementById("ude-pv"), a=udeA(), d=UDE_ST.draft; if(!box||!a||!d) return; const [pw,ph]=udePx(d);
 const maxW=box.clientWidth-24, maxH=a.type==="livebar"?Math.max(120,Math.min(260,ph*maxW/pw+40)):Math.min(520,Math.max(260,window.innerHeight*.5)); const s=Math.min(maxW/pw,(maxH-24)/ph,a.type==="livebar"?1:1.6);
 const bh=Math.round(ph*s+(a.type==="livebar"?60:40)); box.style.height=bh+"px"; const pos=`position:absolute;left:${Math.round((box.clientWidth-pw*s)/2)}px;top:${Math.round((bh-ph*s)/2)}px;transform-origin:0 0;transform:scale(${s})`;
 const pd={...udeClone(d),id:"pv_ude",x:0,y:0,w:1,h:1,locked:true,visible:true}; if(UDE_ST.lbt) pd.lbTest=UDE_ST.lbt;
 if(UDE_ST.pv&&UDE_ST.pv.el.isConnected&&UDE_ST.pvKey===pw+"x"+ph){ UDE_ST.pv.el.parentNode.style.cssText=`background:none;width:${pw}px;height:${ph}px;${pos}`; UDE_ST.pv.opts=Object.assign(UDE_ST.pv.opts,a.opts()); UDE_ST.pv.apply(pd); return }
 box.innerHTML=""; const stg=document.createElement("div"); stg.className="stage"; stg.style.cssText=`background:none;width:${pw}px;height:${ph}px;${pos}`; box.appendChild(stg);
 const v=new View(pd,{w:pw,h:ph},{mute:true,...a.opts()}); stg.appendChild(v.el); liveViews.add(v); UDE_ST.pv=v; UDE_ST.pvKey=pw+"x"+ph }
function udeBarState(){ const el=document.getElementById("ude-dirty"); if(el) el.classList.toggle("on",!!udeDirty()); const u=document.querySelector("[data-udeundo]"), r=document.querySelector("[data-uderedo]"); if(u) u.disabled=!UDE_ST.hist.length; if(r) r.disabled=!UDE_ST.fut.length;
 const st=UDE_ST.step=udeDirty()?3:(UDE_ST.saved?5:1); }
function udeCards(){ const a=udeA(); if(!a||!document.getElementById("ude-dg")) return; const d=UDE_ST.draft;
 dpvObserve("ude"+UDE_ST.aid,"[data-udedpv]",b=>{ const cv=a.card; const stg=document.createElement("div"); stg.className="stage"; stg.style.cssText=`background:none;width:${cv.w}px;height:${cv.h}px;position:absolute;left:0;top:0;transform-origin:0 0`; b.innerHTML=""; b.appendChild(stg); dpvFit(b,stg,cv.w,cv.h);
  const base=a.create?{...a.create}:{}; const pw=newWidget(a.type,{...base,id:"pv_uded_"+b.dataset.udedpv,[a.dk]:b.dataset.udedpv,x:a.type==="livebar"?0:.04,y:a.type==="livebar"?0:.04,w:a.type==="livebar"?1:.92,h:a.type==="livebar"?1:.92,locked:true,visible:true,...(a.type==="livebar"?{lbSecs:d?d.lbSecs:undefined}:{})});
  const v=new View(pw,cv,{mute:true,...a.opts()}); stg.appendChild(v.el); b.__v=v },b=>{ b.innerHTML=""; b.__v=null },{hover:true}) }
window.addEventListener("resize",()=>{ if(UDE_BY_PAGE[S.page]) udePv() });
function udeMount(){ if(!document.getElementById("udecss")){ const st=document.createElement("style"); st.id="udecss"; st.textContent=UDE_CSS; document.head.appendChild(st) } UDE_ST.pv=null; udePv(); udeCards(); udeBarState();
 clearInterval(UDE_ST.tick); UDE_ST.tick=setInterval(()=>{ if(!UDE_BY_PAGE[S.page]){ clearInterval(UDE_ST.tick); return } if(UDE_ST.pv){ const o=UDE_ST.pv.opts; UDE_ST.pv.refresh(o.data?o.data():SRC()) } if(UDE_ST.lbt&&Date.now()-UDE_ST.lbt.at>7200){ UDE_ST.lbt=null; udePv() } },250);
 const L2=document.getElementById("ude-secs"); if(L2){ let from=null; L2.addEventListener("dragstart",e=>{ const it=e.target.closest("[data-udesi]"); if(!it) return; from=+it.dataset.udesi; it.classList.add("drag") }); L2.addEventListener("dragend",e=>{ const it=e.target.closest("[data-udesi]"); if(it) it.classList.remove("drag") }); L2.addEventListener("dragover",e=>e.preventDefault());
  L2.addEventListener("drop",e=>{ e.preventDefault(); const it=e.target.closest("[data-udesi]"); if(!it||from==null) return; const to=+it.dataset.udesi; if(to===from) return; udeChange(d=>{ const s=d.lbSecs.splice(from,1)[0]; d.lbSecs.splice(to,0,s) }); udeRe() }) } }
function udeRe(){ renderPage(true) }

const _rpUde=renderPage; renderPage=function(soft){ const aid=UDE_BY_PAGE[S.page]; if(!aid) return _rpUde(soft);
 views.clear(); liveViews.clear(); const pg=document.getElementById("pg"); pg.innerHTML=udeHTML(aid); udeMount();
 document.querySelectorAll("[data-go]").forEach(b=>b.classList.toggle("on",b.dataset.go===S.page)); if(typeof v27Nav==="function"&&(typeof V71_ON==="undefined"||V71_ON)&&document.getElementById("nav")) v27Nav() };

/* ================= الأحداث ================= */
function udeApplyPal(p){ const a=udeA(); UDE_ST.pal=p.id; udeChange(d=>Object.assign(d,a.pal(p))); }
document.addEventListener("click",e=>{ if(!UDE_BY_PAGE[S.page]) return; const t=e.target.closest&&e.target.closest("[data-udemode],[data-udenew],[data-udeundo],[data-uderedo],[data-udereset],[data-udesave],[data-udecopy],[data-udetest],[data-udecat],[data-uded],[data-udefav],[data-udebg],[data-udepre],[data-udelbt],[data-udepal],[data-udecolreset],[data-udefont],[data-udeanim],[data-udetopn],[data-udefmt],[data-udelbsec],[data-udelbn],[data-udelbrm],[data-udelbsz],[data-udemt],[data-udecl]"); if(!t) return; const ds=t.dataset, a=udeA();
 if(ds.udemode){ UDE_ST.mode=ds.udemode; try{ localStorage.setItem("b6s_udemode",ds.udemode) }catch(_){} const r=document.querySelector(".ude"); if(r){ r.classList.toggle("adv",ds.udemode==="adv"); document.querySelectorAll("[data-udemode]").forEach(b=>b.classList.toggle("on",b.dataset.udemode===ds.udemode)); document.querySelector("[data-udelive]")?.closest("label")?.style.setProperty("display",ds.udemode==="adv"?"":"none") } return }
 if(ds.udemt){ UDE_ST.mtab=ds.udemt; const r=document.querySelector(".ude"); if(r) r.dataset.mt=ds.udemt; document.querySelectorAll("[data-udemt]").forEach(b=>b.classList.toggle("on",b.dataset.udemt===ds.udemt)); if(ds.udemt==="design") udeCards(); return }
 if(ds.udenew!==undefined){ const n=udeList(a).length; const w=addWidget(a.type,a.create||{}); if(a.type==="livebar"){ Object.assign(w,{x:0,y:.47,w:1,h:122/CV().h,name:n?"بار لايف "+(n+1):"بار لايف",lbCreator:S.profile.name||""}) } else if(a.create) Object.assign(w,a.create,{name:a.create.title}); save(); pushLayout(); UDE_ST.pick=w.id; UDE_ST.draft=null; UDE_ST.aid=null; udeRe(); setTimeout(()=>{ if(!UDE_ST.draft&&UDE_BY_PAGE[S.page]){ UDE_ST.aid=null; udeRe() } },60); return }
 if(!UDE_ST.draft) return;
 if(ds.udeundo!==undefined){ const p=UDE_ST.hist.pop(); if(!p) return; UDE_ST.fut.push(JSON.stringify(UDE_ST.draft)); UDE_ST.draft=JSON.parse(p); return udeRe() }
 if(ds.uderedo!==undefined){ const n=UDE_ST.fut.pop(); if(!n) return; UDE_ST.hist.push(JSON.stringify(UDE_ST.draft)); UDE_ST.draft=JSON.parse(n); return udeRe() }
 if(ds.udereset!==undefined){ const def=newWidget(a.type,a.create||{}); udeChange(d=>{ const keep={id:d.id,name:d.name,x:d.x,y:d.y,w:d.w,h:d.h,z:d.z,visible:d.visible,locked:d.locked,[a.dk]:d[a.dk],lbSecs:d.lbSecs,source:d.source,title:d.title}; Object.keys(d).forEach(k=>delete d[k]); Object.assign(d,def,keep) }); toast("↺ رجعت الإعدادات الأصلية للتصميم (المسودة فقط — احفظ لتطبيقها)"); return udeRe() }
 if(ds.udesave!==undefined){ udeCommit(); UDE_ST.saved=true; if(UDE_ST.palAll&&UDE_ST.pal) udePalAll(UDE_PAL_BY[UDE_ST.pal]||UDE_ST.palCustom); return udeBarState() }
 if(ds.udecl!==undefined){ if(udeDirty()) setTimeout(()=>toast("⚠️ عندك تغييرات غير محفوظة — الرابط يعرض آخر نسخة محفوظة"),900); return }
 if(ds.udecopy!==undefined){ const w=udeClone(UDE_ST.draft); w.id="w_"+Math.random().toString(36).slice(2,10); w.name=(w.name||a.title)+" (نسخة)"; w.z=Math.max(0,...L().widgets.map(x=>x.z))+1; L().widgets.push(w); save(); pushLayout(); UDE_ST.pick=w.id; UDE_ST.draft=null; toast("⧉ تم إنشاء نسخة جديدة لها رابط مستقل"); return udeRe() }
 if(ds.udetest!==undefined){ if(a.type==="livebar"){ UDE_ST.lbt={kind:"rotate",at:Date.now()}; udePv(); return } UDE_ST.pv=null; udePv(); toast("▶ إعادة تشغيل المعاينة"); return }
 if(ds.udecat!==undefined){ UDE_ST.cat=ds.udecat; return udeRe() }
 if(ds.udefav){ e.stopPropagation(); const F=udeFavs(), L0=F[UDE_ST.aid]=F[UDE_ST.aid]||[]; const i=L0.indexOf(ds.udefav); i<0?L0.push(ds.udefav):L0.splice(i,1); try{ localStorage.setItem("b6s_udefav",JSON.stringify(F)) }catch(_){} t.classList.toggle("on",i<0); return }
 if(ds.uded){ udeChange(d=>{ d[a.dk]=ds.uded }); document.querySelectorAll("[data-uded].ude-dc").forEach(b=>b.classList.toggle("on",b.dataset.uded===ds.uded)); UDE_ST.pv=null; udePv(); return }
 if(ds.udebg){ UDE_ST.bg=ds.udebg; const b=document.getElementById("ude-pv"); if(b) b.className="ude-pv bg-"+ds.udebg; document.querySelectorAll("[data-udebg]").forEach(x=>x.classList.toggle("on",x.dataset.udebg===ds.udebg)); return }
 if(ds.udepre){ if(ds.udepre==="custom"){ UDE_ST.mode="adv"; try{ localStorage.setItem("b6s_udemode","adv") }catch(_){} return udeRe() } const P=a.presets[ds.udepre]; if(!P) return; udeChange(d=>{ Object.entries(P).forEach(([k,v])=>{ if(k==="__anim"&&d.lbSecs) d.lbSecs.forEach(s=>s.anim=v); else if(!k.startsWith("__")) d[k]=v }) }); document.querySelectorAll("[data-udepre]").forEach(b=>b.classList.toggle("on",b.dataset.udepre===ds.udepre)); return udeRe() }
 if(ds.udelbt){ const v=lbDemo(ds.udelbt); UDE_ST.lbt=ds.udelbt==="rotate"?{kind:"rotate",at:Date.now()}:{kind:ds.udelbt,v:{...v,sig:"t"+Date.now()},at:Date.now()}; udePv(); return }
 if(ds.udepal){ const p=UDE_PAL_BY[ds.udepal]; if(p){ udeApplyPal(p); document.querySelectorAll("[data-udepal]").forEach(b=>b.classList.toggle("on",b.dataset.udepal===p.id)) } return }
 if(ds.udecolreset!==undefined){ UDE_ST.pal=""; udeChange(d=>{ (a.colorReset||[]).forEach(k=>delete d[k]) }); return udeRe() }
 if(ds.udefont!==undefined){ udeChange(d=>{ if(ds.udefont) d[a.font.k]=ds.udefont; else delete d[a.font.k] }); document.querySelectorAll("[data-udefont]").forEach(b=>b.classList.toggle("on",b.dataset.udefont===ds.udefont)); return }
 if(ds.udeanim){ udeChange(d=>{ (d.lbSecs||[]).forEach(s=>s.anim=ds.udeanim); if(a.motion&&a.motion.on) d[a.motion.on]=ds.udeanim!=="none" }); UDE_ST.lbt={kind:"rotate",at:Date.now()}; udePv(); document.querySelectorAll("[data-udeanim]").forEach(b=>b.classList.toggle("on",b.dataset.udeanim===ds.udeanim)); return }
 if(ds.udetopn){ udeChange(d=>{ d.topN=+ds.udetopn; const want={1:.14,3:.26,5:.36,10:.6,20:.86}[ds.udetopn]; if(want) d.h=Math.min(.95,want) }); UDE_ST.pv=null; return udeRe() }
 if(ds.udefmt){ const f=a.formats.find(x=>x[0]===ds.udefmt); if(f) udeChange(d=>Object.assign(d,f[2])); document.querySelectorAll("[data-udefmt]").forEach(b=>b.classList.toggle("on",b.dataset.udefmt===ds.udefmt)); return }
 if(ds.udelbsec){ const [op,i]=ds.udelbsec.split(":"); udeChange(d=>{ if(op==="add"&&d.lbSecs.length<6) d.lbSecs.push({kinds:["custom"],text:S.profile.name||"",dur:10,anim:"slide"}); if(op==="del") d.lbSecs.splice(+i,1) }); UDE_ST.pv=null; return udeRe() }
 if(ds.udelbn){ const n=+ds.udelbn; udeChange(d=>{ const pool=[["follow"],["donation"],["gift"],["topLiker"],["totalLikes"],["followers"]]; while(d.lbSecs.length<n) d.lbSecs.push({kinds:pool[d.lbSecs.length]||["custom"],dur:10,anim:"slide"}); d.lbSecs.length=n }); UDE_ST.pv=null; return udeRe() }
 if(ds.udelbrm){ const [i,j]=ds.udelbrm.split(":").map(Number); udeChange(d=>{ d.lbSecs[i].kinds.splice(j,1) }); return udeRe() }
 if(ds.udelbsz){ const cv=CV(); let w,h; if(ds.udelbsz==="custom"){ const r=prompt("اكتب المقاس (العرض×الارتفاع) مثل 1080x110",udePx(UDE_ST.draft).join("x")); const m=/^(\d{2,4})\s*[x×*]\s*(\d{2,4})$/.exec(String(r||"").trim()); if(!m) return; w=+m[1]; h=+m[2] } else [w,h]=ds.udelbsz.split("x").map(Number);
  w=Math.min(w,cv.w); h=Math.min(h,cv.h); udeChange(d=>{ d.w=w/cv.w; d.h=h/cv.h; d.x=Math.max(0,Math.min(d.x,1-d.w)); d.y=Math.max(0,Math.min(d.y,1-d.h)) }); UDE_ST.pv=null; return udeRe() }
});
document.addEventListener("change",e=>{ if(!UDE_BY_PAGE[S.page]||!UDE_ST.draft) return; const t=e.target, ds=t.dataset, a=udeA();
 if(ds.udepick!==undefined){ if(udeDirty()&&!confirm("عندك تغييرات غير محفوظة — تبي تتركها؟")) return; UDE_ST.pick=t.value; UDE_ST.draft=null; return udeRe() }
 if(ds.udelive!==undefined){ UDE_ST.live=t.checked; if(t.checked) udeCommit(true); return }
 if(ds.udedemo!==undefined){ UDE_ST.demo=t.checked; UDE_ST.pv=null; udePv(); return }
 if(ds.udepalall!==undefined){ UDE_ST.palAll=t.checked; return }
 if(ds.udet){ const inv=!!ds.inv; udeChange(d=>{ d[ds.udet]=inv?!t.checked:t.checked }); return }
 if(ds.udesel){ udeChange(d=>{ d[ds.udesel]=t.value }); return }
 if(ds.udech){ const v=t.value.trim(); if(v&&!/^#[0-9a-f]{3,8}$|^rgba?\([\d\s.,%]+\)$/i.test(v)) return toast("صيغة اللون غير صحيحة — مثال #F5C542 أو rgb(245,197,66)"); udeChange(d=>{ v?udeSet(a,d,ds.udech,v):(a.get?udeSet(a,d,ds.udech,""):delete d[ds.udech]) }); return udeRe() }
 if(ds.udelbadd){ if(!t.value) return; const i=+ds.udelbadd; udeChange(d=>{ const k=d.lbSecs[i].kinds; if(!k.includes(t.value)) k.push(t.value); if(!d.lbSecs[i].dur) d.lbSecs[i].dur=10 }); return udeRe() }
 if(ds.udelbdur){ udeChange(d=>{ d.lbSecs[+ds.udelbdur].dur=+t.value||10 }); return }
 if(ds.udelbanim){ udeChange(d=>{ d.lbSecs[+ds.udelbanim].anim=t.value }); UDE_ST.lbt={kind:"rotate",at:Date.now()}; udePv(); return }
 if(ds.udelbtxt){ udeChange(d=>{ d.lbSecs[+ds.udelbtxt].text=t.value.slice(0,60) }); return }
 if(ds.udecustpal!==undefined){ const c=t.value, p={id:"custom",ar:"مخصص",bg:"#0b0f17",bgA:.92,line:c,text:"#ffffff",muted:udeHexA(c,.75),accent:c,a2:c,a3:c,glow:c}; UDE_ST.palCustom=p; udeApplyPal(p); return }
});
document.addEventListener("input",e=>{ if(!UDE_BY_PAGE[S.page]||!UDE_ST.draft) return; const t=e.target, ds=t.dataset, a=udeA();
 if(ds.uder){ const v=+t.value, k=ds.uder, lab=document.querySelector(`[data-uderv="${k}"]`); if(lab) lab.textContent=/Fs$|fontScale|avatarScale|lbIconS|lbAvS|BgA|stBgOp/.test(k)?Math.round(v*100)+"%":k==="lbAnimMs"?v+"ms":k==="lbBigMoney"?"$"+v:k==="lbBigSec"?v+"ث":k==="animSpeed"||k==="lbGap"?v.toFixed(1)+(k==="animSpeed"?"×":""):v; udeChange(d=>{ d[k]=v },"r:"+k) }
 if(ds.udec){ udeChange(d=>udeSet(a,d,ds.udec,t.value),"c:"+ds.udec); const h=document.querySelector(`[data-udech="${ds.udec}"]`); if(h) h.value=t.value }
});
/** «تطبيق الألوان على جميع إضافاتي» — مع تأكيد وقائمة الإضافات المتأثرة (لا تغيير بدون موافقة) */
function udePalAll(p){ if(!p) return; const others=L().widgets.filter(w=>w.id!==UDE_ST.id&&Object.values(UDE).some(a=>(a.match?a.match(w):w.type===a.type)));
 if(!others.length) return; const m=modal(`<h3>🎨 تطبيق «${esc(p.ar)}» على إضافاتك</h3><p class="mut">بيتغير لون هذي الإضافات (الخطوط والعناصر وباقي التخصيص ما تتغير):</p><ul style="line-height:2">${others.map(w=>`<li>${esc(w.name)}</li>`).join("")}</ul><div class="row" style="justify-content:flex-end;gap:8px"><button class="btn" data-close>لا، بس هذا</button><button class="btn pri" data-udepalok>تطبيق على الكل</button></div>`);
 m.querySelector("[data-udepalok]").onclick=()=>{ others.forEach(w=>{ const a=Object.values(UDE).find(a=>a.match?a.match(w):w.type===a.type); Object.assign(w,a.pal(p)) }); save(); pushLayout(); m.remove(); toast("✅ تم تطبيق الألوان على "+others.length+" إضافة") } }
