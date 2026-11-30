// ====== التصنيفات — B6O6 Rankings Studio V1 ======
// عنصر «rank»: قوائم ترتيب بشكلين (دائري توب 5 / قائمة توب 10) وإطارات متحركة وتاج للمركز الأول وإضاءة حواف وبنر واسم وعداد.
// كل الخيارات مفاتيح rk* في العنصر نفسه، والتصاميم الجاهزة/المحفوظة مجرد مجموعة قيم لهذه المفاتيح.
import { L7_BY_ID } from "./lux7.js";
import { View } from "./view.js";
import { esc, avatar } from "./defs.js";
import { R6_BY_ID, R6_LEGACY } from "./rank60.js";
import { donorTotals, defaultDonCfg } from "./donations.js";

/** التصميم V5 الفعلي: المختار، أو بديل آمن للتصاميم القديمة الجاهزة (تصاميم المستخدم المخصصة تبقى كما هي) */
export function rkV5Of(w){ if(w.rkD&&L7_BY_ID[w.rkD]) return ""; if(w.rkD&&R6_BY_ID[w.rkD]) return w.rkD; if(w.rkLegacy) return ""; const d=w.rkDesign; if(d&&String(d).startsWith("my_")) return ""; return R6_LEGACY[d||"def"]||"" }
export const RK_SOURCES={
 likes:{label:"أعلى الإعجابات",icon:"heart",scope:"likes"},
 gifts:{label:"أفضل الداعمين",icon:"coin",scope:"gifts"},
 combo:{label:"الإعجابات والهدايا",icon:"star",scope:"all"},
 shares:{label:"أفضل المشاركات",icon:"share",scope:"shares"},
 lastgift:{label:"آخر هدية",icon:"gift",scope:"gifts",recent:true},
 weekgift:{label:"أعلى هدية في الأسبوع",icon:"coin",scope:null},
 don:{label:"داعمو الدونيشن",icon:"money",scope:null},
};
const ICONS={heart:'<svg viewBox="0 0 24 22"><path fill="#ff3d71" d="M12 21s-9-5.6-9-12A5 5 0 0 1 12 5a5 5 0 0 1 9 4c0 6.4-9 12-9 12z"/></svg>',coin:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#f6c94a"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#b7791f" stroke-width="1.6"/></svg>',star:'<svg viewBox="0 0 24 24"><path fill="#fde047" d="m12 2 3 7 7 .6-5.4 4.7L18 21l-6-3.6L6 21l1.4-6.7L2 9.6 9 9z"/></svg>',share:'<svg viewBox="0 0 24 24"><path fill="#38bdf8" d="M14 4v4C6 9 3 14 2 20c3-4 7-6 12-6v4l8-7z"/></svg>',gift:'<svg viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="12" rx="2" fill="#a855f7"/><rect x="2" y="6" width="20" height="4" rx="1.5" fill="#c084fc"/><path d="M12 6v15" stroke="#fde68a" stroke-width="2.4"/></svg>'};

/* --- الإطارات المتحركة: حلقة + زخارف مكررة حول الدائرة --- */
const ORN={leaf:'<path d="M0-7C4-4 4 3 0 7-4 3-4-4 0-7z"/>',petal:'<ellipse rx="3.4" ry="6"/>',heart:'<path d="M0 5S-6 1-6-2.5A3 3 0 0 1 0-4a3 3 0 0 1 6 1.5C6 1 0 5 0 5z"/>',star:'<path d="m0-6 1.8 3.8 4.2.5-3.1 2.9.8 4.1L0 3.3-3.7 5.3l.8-4.1-3.1-2.9 4.2-.5z"/>',diamond:'<path d="M0-6 4 0 0 6-4 0z"/>',dot:'<circle r="2.6"/>',flame:'<path d="M0 6C-4 4-4-1 0-7c4 6 4 11 0 13z"/>',bolt:'<path d="M1-7-4 1h3l-1 6 5-8H0z"/>',shard:'<path d="M0-8 2 0 0 7-2 0z"/>'};
export const RK_FRAMES=[["none","بدون"],["neonBlue","نيون أزرق"],["neonPink","نيون وردي"],["rgb","قوس قزح"],["royal","ملكي ذهبي"],["laurel","غار ذهبي"],["flowers","زهور"],["sakura","ساكورا"],["forest","أوراق الغابة"],["hearts","قلوب"],["lightning","برق"],["fire","نار"],["ice","جليد"],["galaxy","مجرة"],["crystal","كريستال"],["stars","نجوم"]];
const FR={neonBlue:{ring:"conic",c:["#22e1ff","#3b82f6"],spin:1},neonPink:{ring:"conic",c:["#ff4fd8","#a855f7"],spin:1},rgb:{ring:"rgb",spin:1},royal:{ring:"solid",c:["#f6c94a"],o:"dot",oc:"#fff3b0",n:18},laurel:{ring:"solid",c:["#b7791f"],o:"leaf",oc:"#e0b23a",n:22,tilt:1},flowers:{ring:"thin",c:["#f9a8d4"],o:"petal",oc:["#f9a8d4","#fde68a","#c4b5fd","#86efac"],n:16},sakura:{ring:"thin",c:["#fbcfe8"],o:"petal",oc:["#fbcfe8","#f472b6"],n:20,fall:1},forest:{ring:"thin",c:["#4ade80"],o:"leaf",oc:["#22c55e","#16a34a","#86efac"],n:20,tilt:1},hearts:{ring:"thin",c:["#ff6b9a"],o:"heart",oc:["#ff3d71","#ff8fab"],n:12,spin:1},lightning:{ring:"conic",c:["#a78bfa","#e0e7ff"],o:"bolt",oc:"#e0e7ff",n:8,flick:1},fire:{ring:"conic",c:["#f97316","#facc15"],o:"flame",oc:["#f97316","#facc15","#ef4444"],n:14,flick:1},ice:{ring:"solid",c:["#a5f3fc"],o:"shard",oc:["#e0f2fe","#67e8f9"],n:14},galaxy:{ring:"conic",c:["#7c3aed","#22d3ee"],o:"dot",oc:["#fff","#c4b5fd","#93c5fd"],n:24,spin:1},crystal:{ring:"conic",c:["#fff","#93c5fd","#f0abfc"],o:"diamond",oc:["#fff","#bfdbfe","#f5d0fe"],n:12},stars:{ring:"thin",c:["#fde68a"],o:"star",oc:"#fde68a",n:10,spin:1}};
function frameSVG(id,uid){ const f=FR[id]; if(!f||!f.o) return ""; const cols=[].concat(f.oc||"#fff"); let s=""; for(let i=0;i<f.n;i++){ const a=i/f.n*360; s+=`<g transform="rotate(${a} 50 50) translate(50 3)${f.tilt?" rotate(35)":""}" fill="${cols[i%cols.length]}">${ORN[f.o]}</g>` } return `<svg class="rk-orn${f.spin?" spin":""}${f.flick?" flick":""}${f.fall?" fall":""}" viewBox="-4 -4 108 108">${s}</svg>` }
/* --- التيجان --- */
const CROWN_SHAPES={classic:"M6 30 10 10l12 10L32 4l10 16 12-10 4 20z",royal:"M4 30 7 12l9 7 6-13 10 9 10-9 6 13 9-7 3 18z",tiara:"M4 30c4-14 14-22 28-24 14 2 24 10 28 24-8-6-18-8-28-8S12 24 4 30z",spikes:"M4 30 8 6l8 14 8-18 8 16 8-16 8 18 8-14 4 24z",wings:"M14 30 18 12l7 6 7-12 7 12 7-6 4 18zM14 26C8 24 2 18 0 10c6 4 10 6 15 7zM50 26c6-2 12-8 14-16-6 4-10 6-15 7z"};
export const RK_CROWNS=[["none","بدون تاج"],["gold","ذهبي","classic","#f6c94a"],["silver","فضي","classic","#e5e7eb"],["rose","وردي","royal","#f9a8d4"],["purple","بنفسجي","royal","#a855f7"],["red","أحمر ناري","spikes","#ef4444"],["blue","أزرق","royal","#3b82f6"],["green","زمردي","classic","#22c55e"],["cyan","سماوي","tiara","#22d3ee"],["pink","زهري","tiara","#f472b6"],["wings","مجنّح","wings","#f6c94a"],["ice","جليدي","spikes","#a5f3fc"]];
function crownSVG(id,col,img){ if(img) return `<img class="rk-crown" src="${esc(img)}" alt="">`; const c=RK_CROWNS.find(x=>x[0]===id); if(!c||id==="none") return ""; const fill=col||c[3];
 return `<svg class="rk-crown" viewBox="-2 0 68 40"><defs><linearGradient id="cg${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".45" stop-color="${fill}"/><stop offset="1" stop-color="${fill}" stop-opacity=".75"/></linearGradient></defs><path d="${CROWN_SHAPES[c[2]]}" fill="url(#cg${id})" stroke="rgba(0,0,0,.35)" stroke-width="1"/><rect x="${c[2]==="wings"?16:6}" y="30" width="${c[2]==="wings"?32:52}" height="6" rx="2" fill="${fill}" stroke="rgba(0,0,0,.3)"/><circle cx="32" cy="${c[2]==="tiara"?14:22}" r="3.4" fill="#ef4444" stroke="#fff" stroke-width="1"/><circle cx="20" cy="33" r="1.8" fill="#60a5fa"/><circle cx="44" cy="33" r="1.8" fill="#22c55e"/></svg>` }
export const RK_EDGES=[["none","بدون"],["solid","خط طاقة"],["neon","نيون متحرك"],["double","نيون مزدوج"],["glow","مدبّب"],["run","لمعات تجري على الحواف"],["laser","ليزر"],["rgb","RGB متحرك"]];
export const RK_PLATES=[["pill","كبسولة"],["glass","زجاجي"],["solid","صلب"],["ribbon","شريط"],["outline","إطار فقط"],["none","بدون خلفية"]];
export const RK_DEFAULT={rkSrc:"likes",rkShape:"list",rkFrame:"neonBlue",rkCrown:"gold",rkCrownC:"",rkCrownImg:"",rkEdge:"neon",rkEdgeC:"",rkPlate:"pill",rkPlateC:"#7c3aed",rkPlateC2:"#4c1d95",rkNameC:"#ffffff",rkValC:"#ffffff",rkColor:"#a855f7",rkN:3,rkDir:"rtl",rkOrient:"v",rkScale:1,rkFont:"",rkNameS:1,rkValS:1};
/** تصاميم جاهزة (أسماء وألوان أصلية للمنصة) */
export const RK_PRESETS=[
 {id:"def",name:"الافتراضي",rkShape:"list",rkFrame:"neonBlue",rkCrown:"gold",rkEdge:"none",rkPlate:"none",rkColor:"#4d8dff",rkN:3},
 {id:"purpleList",name:"البنفسجي اللامع",rkShape:"list",rkFrame:"neonPink",rkCrown:"purple",rkEdge:"neon",rkPlate:"pill",rkPlateC:"#7c3aed",rkPlateC2:"#5b21b6",rkColor:"#a855f7",rkN:5},
 {id:"royalBlue",name:"الأزرق الملكي",rkShape:"podium",rkFrame:"lightning",rkCrown:"silver",rkEdge:"glow",rkPlate:"glass",rkPlateC:"#1e3a8a",rkPlateC2:"#1e40af",rkColor:"#60a5fa",rkN:5},
 {id:"cloudKingdom",name:"مملكة السحاب",rkShape:"podium",rkFrame:"royal",rkCrown:"silver",rkEdge:"none",rkPlate:"pill",rkPlateC:"#e5e7eb",rkPlateC2:"#9ca3af",rkNameC:"#111827",rkValC:"#111827",rkColor:"#e5e7eb",rkN:3},
 {id:"pinkSport",name:"الوردي الرياضي",rkShape:"podium",rkFrame:"neonPink",rkCrown:"rose",rkEdge:"double",rkPlate:"pill",rkPlateC:"#be185d",rkPlateC2:"#831843",rkColor:"#f472b6",rkN:3},
 {id:"forestGuard",name:"حارس الغابة",rkShape:"podium",rkFrame:"forest",rkCrown:"green",rkEdge:"none",rkPlate:"solid",rkPlateC:"#14532d",rkPlateC2:"#166534",rkColor:"#22c55e",rkN:3},
 {id:"amethyst",name:"الجمشت",rkShape:"podium",rkFrame:"flowers",rkCrown:"purple",rkEdge:"glow",rkPlate:"solid",rkPlateC:"#581c87",rkPlateC2:"#6b21a8",rkColor:"#c084fc",rkN:3},
 {id:"desertRose",name:"وردة الصحراء",rkShape:"podium",rkFrame:"sakura",rkCrown:"pink",rkEdge:"none",rkPlate:"pill",rkPlateC:"#9d174d",rkPlateC2:"#be185d",rkColor:"#f9a8d4",rkN:3},
 {id:"snowList",name:"الثلجي",rkShape:"list",rkFrame:"ice",rkCrown:"ice",rkEdge:"run",rkPlate:"glass",rkPlateC:"#e0f2fe",rkPlateC2:"#bae6fd",rkNameC:"#0f172a",rkValC:"#0f172a",rkColor:"#67e8f9",rkN:5},
 {id:"boltList",name:"قائمة البرق",rkShape:"list",rkFrame:"lightning",rkCrown:"blue",rkEdge:"laser",rkPlate:"pill",rkPlateC:"#2563eb",rkPlateC2:"#1d4ed8",rkColor:"#3b82f6",rkN:5},
 {id:"kingFlame",name:"شعلة الملك",rkShape:"podium",rkFrame:"fire",rkCrown:"red",rkEdge:"glow",rkPlate:"ribbon",rkPlateC:"#b45309",rkPlateC2:"#7c2d12",rkColor:"#f97316",rkN:3},
 {id:"galaxyPod",name:"المجرّة",rkShape:"podium",rkFrame:"galaxy",rkCrown:"wings",rkEdge:"rgb",rkPlate:"glass",rkPlateC:"#1e1b4b",rkPlateC2:"#312e81",rkColor:"#818cf8",rkN:5},
];
export function rkPresetVals(p){ if(p&&p.v17){ const o={...p}; delete o.id; delete o.name; delete o.v17; delete o.rkSrc; return o } const o={...RK_DEFAULT}; delete o.rkSrc; for(const k of Object.keys(RK_DEFAULT)) if(k!=="rkSrc"&&p[k]!==undefined) o[k]=p[k]; return o }

const DEMO_N=["نورة","فهد","سارة","عبدالله","ريم","خالد","هيا","تركي","لمى","سعود"];
export function rkDemoRows(src,n){ return DEMO_N.slice(0,n).map((nm,i)=>({k:"d"+i,name:nm,av:avatar(nm),v:src==="likes"?[526000,520000,434000,98000,61000,40200,33000,21000,12000,9000][i]:src==="shares"?[320,190,135,90,64,40,33,21,12,9][i]:[13000,7600,5400,2100,900,640,330,210,120,90][i]})) }
/** صفوف القائمة من بيانات البث الحقيقية */
export function rkRows(w,src){ const D=(src&&src.D)||{}, n=Math.max(1,Math.min(10,+w.rkN||3)), s=w.rkSrc||"likes", top=o=>Object.values(o||{}).filter(r=>r&&r.v>0).sort((a,b)=>b.v-a.v).slice(0,n).map(r=>({k:r.k,name:r.name,av:r.av,v:r.v}));
 if(s==="likes") return top(D.likes); if(s==="gifts") return top(D.gifts); if(s==="shares") return top(D.shares);
 if(s==="don"){ if(!src||!src.DN) return []; const cfg=src.DC||defaultDonCfg(), L=src.DN.list||[]; let cur=cfg.currency; if(!L.some(d=>d.currency===cur)&&L.length) cur=L[L.length-1].currency; return donorTotals(src.DN,cfg,{period:"session",currency:cur,now:Date.now()}).slice(0,n).map(r=>({k:r.k,name:r.name,av:r.av,v:r.v})) }
 if(s==="combo"){ const m={}; for(const [k,r] of Object.entries(D.likes||{})) m[k]={k,name:r.name,av:r.av,v:r.v}; for(const [k,r] of Object.entries(D.gifts||{})){ const x=m[k]||(m[k]={k,name:r.name,av:r.av,v:0}); x.v+=r.v; if(r.av) x.av=r.av } return top(m) }
 if(s==="lastgift") return (D.recentGifts||[]).slice(0,n).map(r=>({k:r.k,name:r.name,av:r.av,v:r.v}));
 if(s==="weekgift"){ const since=Date.now()-7*864e5, best={}; for(const h of (src&&src.H)||[]){ if((h.t||0)<since) continue; const b=best[h.k]; if(!b||h.v>b.v) best[h.k]={k:h.k,name:h.name,av:h.av,v:h.v} } return top(best) }
 return [] }
const fmtK=v=>v>=1e6?(v/1e6).toFixed(v>=1e7?0:1).replace(/\.0$/,"")+"M":v>=1e3?(v/1e3).toFixed(v>=1e4?0:1).replace(/\.0$/,"")+"K":String(Math.round(v));

Object.assign(View.prototype,{
 applyRank(w,W,H){ if(w.rkD&&L7_BY_ID[w.rkD]){ this.rk=null; this.r6=null; return this.applyL7(w,W,H) } if(this.l7c){ try{ this.l7c.destroy() }catch(_){} this.l7c=null } this.l7=null; const v5=rkV5Of(w); if(v5){ this.rk=null; this.rkRowsFn=rkRows; this.applyR6({...w,rkD:v5},W,H); return } this.r6=null; ensureRkCSS(); const e=this.el, ed=this.opts.editor, o={...RK_DEFAULT,...w};
  e.className=`wd rk rk-${o.rkShape==="podium"?"pod":"list"} rk-o-${o.rkOrient==="h"?"h":"v"} rk-e-${o.rkEdge||"none"} rk-p-${o.rkPlate||"pill"}${ed?(" "+(w.locked?"locked":"")+(w.visible?"":" hid")+(this.opts.sel===w.id?" sel":"")):""}`;
  if(!ed) e.style.display=w.visible===false?"none":"";
  const S=e.style, set=(k,v)=>v?S.setProperty(k,v):S.removeProperty(k), c=x=>/^#[0-9a-f]{3,8}$/i.test(x||"")?x:"";
  set("--rc",c(o.rkColor)||"#a855f7"); set("--rpc",c(o.rkPlateC)); set("--rpc2",c(o.rkPlateC2)||c(o.rkPlateC)); set("--rnc",c(o.rkNameC)); set("--rvc",c(o.rkValC)); set("--rec",c(o.rkEdgeC)||c(o.rkColor)||"#a855f7");
  set("--rns",String(+o.rkNameS||1)); set("--rvs",String(+o.rkValS||1)); set("--rkff",o.rkFont?`"${String(o.rkFont).replace(/["<>]/g,"")}"`:"");
  const n=Math.max(1,Math.min(10,+o.rkN||3)), pod=o.rkShape==="podium";
  const u=pod?Math.min(H*.3,W/(Math.min(n,5)*1.25+.4)):(o.rkOrient==="h"?Math.min(H*.42,W/(n*2.6)):Math.min(H/(n*1.35+.3),W*.14)); set("--ru",u*(+o.rkScale||1)+"px");
  e.innerHTML=`<div class="rk-in" dir="${o.rkDir==="ltr"?"ltr":"rtl"}"></div>${ed?'<div class="rh"></div><div class="lockb">🔒</div>':""}`; this.rk={o,key:""} },
 refreshRank(src,force){ if(this.l7) return this.refreshL7(src,force); if(this.r6) return this.refreshR6(src,force); const R=this.rk; if(!R) return; const o=R.o, n=Math.max(1,Math.min(10,+o.rkN||3)); let rows=this.rkDemoUntil>Date.now()||this.opts.rkDemo?rkDemoRows(o.rkSrc,n):rkRows(o,src);
  if(o.rkShape==="podium") rows=rows.slice(0,Math.min(n,5));
  const key=rows.map(r=>r.k+":"+r.v+":"+r.av).join("|"); if(key===R.key&&!force) return; R.key=key; const host=this.el.querySelector(".rk-in"); if(!host) return;
  const ic=ICONS[(RK_SOURCES[o.rkSrc]||RK_SOURCES.likes).icon], fr=o.rkFrame||"none", F=FR[fr]||{};
  const item=(r,i)=>{ const big=i===0; return `<div class="rk-it rk-i${i+1}${big?" first":""}" data-k="${esc(r.k)}"><div class="rk-av rk-f-${fr} rk-r-${F.ring||"none"}" style="${F.c?`--f1:${F.c[0]};--f2:${F.c[1]||F.c[0]};--f3:${F.c[2]||F.c[0]}`:""}">${big?crownSVG(o.rkCrown,o.rkCrownC,o.rkCrownImg):""}<i class="rk-ring"></i>${frameSVG(fr)}<img src="${esc(r.av||avatar(r.name||"?"))}" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${avatar(String(r.name||"?")).replace(/'/g,"%27")}'"><b class="rk-n">${i+1}</b></div>
   <div class="rk-pl"><span class="rk-nm">${esc(String(r.name||"").slice(0,24))}</span><span class="rk-v">${ic}${fmtK(+r.v||0)}</span><i class="rk-edge"></i></div></div>` };
  if(!rows.length){ host.innerHTML=`<div class="rk-empty">${esc((RK_SOURCES[o.rkSrc]||{}).label||"")} — بانتظار أول تفاعل</div>`; return }
  if(o.rkShape==="podium"){ const order=[3,1,0,2,4].filter(i=>i<rows.length); host.innerHTML=order.map(i=>item(rows[i],i)).join("") }
  else host.innerHTML=rows.map(item).join("") },
 rkDemo(ms){ this.rkDemoUntil=Date.now()+(ms||12000); if(this.l7){ this.l7Demo=null; clearTimeout(this.l7DT); this.l7DT=setTimeout(()=>{ if(this.l7&&this.rkDemoUntil>Date.now()) this.l7TestShuffle() },1800) } if(this.r6) this.r6Shuffle=(this.r6Shuffle||0)+1; this.refreshRank(null,true); clearTimeout(this.rkDT); this.rkDT=setTimeout(()=>{ this.rkDemoUntil=0; this.refreshRank(this.opts.data?this.opts.data():null,true) },(ms||12000)+50) },
});

export const FR_PUB=FR, rkFrameSVG=frameSVG, rkCrownSVG=crownSVG;
let rkCss=false;
function ensureRkCSS(){ if(rkCss||typeof document==="undefined") return; rkCss=true; const s=document.createElement("style"); s.id="b6o6-rk"; s.textContent=RK_CSS; document.head.appendChild(s) }
const RK_CSS=`
.rk{font-family:var(--rkff,"Alexandria","IBM Plex Sans Arabic",sans-serif);color:#fff}
.rk-in{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
.rk-list.rk-o-v .rk-in{flex-direction:column;gap:calc(var(--ru)*.32)}.rk-list.rk-o-h .rk-in{flex-direction:row;gap:calc(var(--ru)*.3)}
.rk-it{position:relative;display:flex;align-items:center}
.rk-list .rk-it{flex-direction:row}.rk-list .rk-av{width:var(--ru);z-index:2}.rk-list .rk-pl{margin-inline-start:calc(var(--ru)*-.32);padding-inline:calc(var(--ru)*.45) calc(var(--ru)*.35);height:calc(var(--ru)*.62);min-width:calc(var(--ru)*3.1);display:flex;align-items:center;justify-content:space-between;gap:.6em}
.rk-av{position:relative;aspect-ratio:1;flex:none}.rk-av img{position:absolute;inset:9%;width:82%;height:82%;border-radius:50%;object-fit:cover;z-index:2;background:#1f2937}
.rk-ring{position:absolute;inset:3%;border-radius:50%;z-index:1}
.rk-r-conic .rk-ring{background:conic-gradient(var(--f1),var(--f2),var(--f3),var(--f1));-webkit-mask:radial-gradient(circle,transparent 60%,#000 62%);mask:radial-gradient(circle,transparent 60%,#000 62%);animation:rk-spin 3s linear infinite;filter:drop-shadow(0 0 6px var(--f1))}
.rk-r-rgb .rk-ring{background:conic-gradient(#ff3b3b,#ffe14d,#3ddc84,#3aa0ff,#a855f7,#ff3b3b);-webkit-mask:radial-gradient(circle,transparent 60%,#000 62%);mask:radial-gradient(circle,transparent 60%,#000 62%);animation:rk-spin 2.4s linear infinite}
.rk-r-solid .rk-ring{border:calc(var(--ru)*.05) solid var(--f1);box-shadow:0 0 10px var(--f1)}.rk-r-thin .rk-ring{border:2px solid var(--f1)}
.rk-orn{position:absolute;inset:-12%;width:124%;height:124%;z-index:3;overflow:visible;filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))}.rk-orn.spin{animation:rk-spin 14s linear infinite}.rk-orn.flick{animation:rk-flk 1.6s steps(2) infinite}.rk-orn.fall{animation:rk-spin 24s linear infinite reverse}
@keyframes rk-spin{to{transform:rotate(360deg)}}@keyframes rk-flk{50%{opacity:.55}}
.rk-crown{position:absolute;left:50%;top:-44%;width:72%;}.rk-list .rk-crown{top:-52%;width:86%}.rk-crown{transform:translateX(-50%);z-index:5;filter:drop-shadow(0 3px 4px rgba(0,0,0,.5));animation:rk-bob 2.6s ease-in-out infinite}img.rk-crown{object-fit:contain;height:50%}
@keyframes rk-bob{50%{transform:translateX(-50%) translateY(-6%)}}
.rk-n{position:absolute;bottom:-4%;inset-inline-end:-4%;z-index:4;width:30%;aspect-ratio:1;border-radius:50%;display:grid;place-items:center;font:800 calc(var(--ru)*.17)/1 "Alexandria",sans-serif;background:#f6c94a;color:#111;border:2px solid #111}
.rk-i2 .rk-n{background:#d1d5db}.rk-i3 .rk-n{background:#d6884a}.rk-it:nth-child(n+4) .rk-n{background:#4d8dff;color:#fff}
.rk-pl{position:relative;border-radius:99px}
.rk-p-pill .rk-pl{background:linear-gradient(90deg,var(--rpc,#7c3aed),var(--rpc2,#4c1d95));box-shadow:0 4px 14px rgba(0,0,0,.4)}
.rk-p-glass .rk-pl{background:linear-gradient(90deg,color-mix(in srgb,var(--rpc,#1e3a8a) 55%,transparent),color-mix(in srgb,var(--rpc2,#1e40af) 40%,transparent));backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.25)}
.rk-p-solid .rk-pl{background:var(--rpc,#222);border-radius:calc(var(--ru)*.14)}
.rk-p-ribbon .rk-pl{background:linear-gradient(90deg,var(--rpc,#b45309),var(--rpc2,#7c2d12));border-radius:0;clip-path:polygon(0 0,100% 0,94% 50%,100% 100%,0 100%,6% 50%)}
.rk-p-outline .rk-pl{border:2px solid var(--rc);background:rgba(0,0,0,.35)}
.rk-p-none .rk-pl{background:none}
.rk-nm{font-weight:800;font-size:calc(var(--ru)*.24*var(--rns));color:var(--rnc,#fff);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(var(--ru)*2);text-shadow:0 1px 3px rgba(0,0,0,.6)}
.rk-v{display:inline-flex;align-items:center;gap:.25em;font:800 calc(var(--ru)*.22*var(--rvs))/1 "Alexandria",sans-serif;color:var(--rvc,#fff);direction:ltr}.rk-v svg{height:1em;width:1em}
/* دائري (منصة) */
.rk-pod .rk-in{align-items:flex-end;gap:calc(var(--ru)*.18);padding-bottom:4%}
.rk-pod .rk-it{flex-direction:column;gap:calc(var(--ru)*.05)}.rk-pod .rk-av{width:calc(var(--ru)*.82)}.rk-pod .first .rk-av{width:var(--ru)}.rk-pod .rk-i2 .rk-av,.rk-pod .rk-i3 .rk-av{width:calc(var(--ru)*.86)}
.rk-pod .first{margin-bottom:calc(var(--ru)*.35)}.rk-pod .rk-i2,.rk-pod .rk-i3{margin-bottom:calc(var(--ru)*.12)}
.rk-pod .rk-pl{display:flex;flex-direction:column;align-items:center;padding:.3em .9em;border-radius:calc(var(--ru)*.16);min-width:calc(var(--ru)*.95)}.rk-pod .rk-nm{font-size:calc(var(--ru)*.15*var(--rns));max-width:calc(var(--ru)*1.1)}.rk-pod .rk-v{font-size:calc(var(--ru)*.13*var(--rvs))}
.rk-pod .rk-n{width:26%;font-size:calc(var(--ru)*.12);bottom:auto;top:62%;inset-inline-end:auto;inset-inline-start:-2%}
/* إضاءة الحواف */
.rk-edge{position:absolute;inset:-2px;border-radius:inherit;pointer-events:none;display:none}
.rk-e-solid .rk-edge{display:block;border:2px solid var(--rec)}
.rk-e-neon .rk-edge,.rk-e-rgb .rk-edge,.rk-e-double .rk-edge{display:block;padding:2px;background:conic-gradient(from var(--ra,0deg),var(--rec),transparent 30%,var(--rec) 55%,transparent 80%,var(--rec));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:rk-ang 2.6s linear infinite;filter:drop-shadow(0 0 6px var(--rec))}
.rk-e-rgb .rk-edge{background:conic-gradient(from var(--ra,0deg),#ff3b3b,#ffe14d,#3ddc84,#3aa0ff,#a855f7,#ff3b3b)}
.rk-e-double .rk-edge{box-shadow:0 0 0 4px color-mix(in srgb,var(--rec) 30%,transparent)}
.rk-e-glow .rk-edge{display:block;box-shadow:0 0 14px var(--rec),inset 0 0 8px color-mix(in srgb,var(--rec) 60%,transparent);border:1px solid var(--rec)}
.rk-e-run .rk-edge{display:block;border:1px solid color-mix(in srgb,var(--rec) 50%,transparent)}.rk-e-run .rk-edge::after{content:"";position:absolute;top:-3px;width:18%;height:5px;border-radius:9px;background:linear-gradient(90deg,transparent,#fff,var(--rec),transparent);animation:rk-run 2.2s linear infinite}
.rk-e-laser .rk-edge{display:block;border-bottom:2px solid var(--rec);box-shadow:0 6px 10px -6px var(--rec);border-radius:0}
@property --ra{syntax:"<angle>";inherits:false;initial-value:0deg}@keyframes rk-ang{to{--ra:360deg}}@keyframes rk-run{from{left:-18%}to{left:100%}}
.rk-empty{font:600 calc(var(--ru)*.2)/1.3 "IBM Plex Sans Arabic",sans-serif;opacity:.6;text-align:center}
`;
