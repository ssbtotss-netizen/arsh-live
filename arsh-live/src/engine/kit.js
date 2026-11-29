// ====== التراكبات — B6O6 Studio Kit V1 ====== 
// عنصر واحد «kit» بأنواع: تنبيهات (متابعة/إعجاب/دخول/مشاركة/هدية/اشتراك) · جرة الهدايا · شريط الأخبار · نافورة القلوب · الألعاب النارية · سأعود قريباً · نص نيون.
// البيانات حقيقية من أحداث البث، والتجربة (kitdemo) تُعرض فقط ولا تُحفظ في أي قائمة أو إحصائية.
import { WOW_DEFAULTS } from "./wow.js";
import { View } from "./view.js";
import { esc, avatar } from "./defs.js";
import { AL_LOVE_NAMES } from "./alerts.js";

export const KIT_KINDS={
 follow:{label:"تنبيه المتابعة",icon:"👤",alert:true,ev:["follow"],badge:"متابع جديد"},
 like:{label:"تنبيه الإعجاب",icon:"❤️",alert:true,ev:["like"],badge:"أرسل إعجابات"},
 join:{label:"تنبيه آخر دخول",icon:"🚪",alert:true,ev:["join"],badge:"دخل البث"},
 share:{label:"تنبيه آخر مشاركة",icon:"🔁",alert:true,ev:["share"],badge:"شارك البث"},
 gift:{label:"تنبيه الهدية",icon:"🎁",alert:true,ev:["gift"],badge:"أرسل هدية"},
 sub:{label:"تنبيه الاشتراك",icon:"⭐",alert:true,ev:["subscribe"],badge:"مشترك جديد"},
 jar:{label:"جرة الهدايا",icon:"🫙",ev:["gift"]},
 ticker:{label:"شريط الأخبار",icon:"📰",ev:["gift","follow"]},
 hearts:{label:"نافورة القلوب",icon:"💗",ev:["like"]},
 fireworks:{label:"الألعاب النارية",icon:"🎆",ev:["gift","follow","subscribe"]},
 brb:{label:"سأعود قريبًا",icon:"⏸️",ev:[]},
 neon:{label:"نص نيون",icon:"✳️",ev:[]},
 goal:{label:"هدف",icon:"🎯",ev:[]},
 wow:{label:"مؤثرات WOW",icon:"💥",ev:["gift","like","donation","wowdemo"]},
};
/** مصادر الأهداف — القيمة من بيانات البث الحقيقية ناقص نقطة البداية (gBase) */
export const GOAL_SRC={follow:{label:"هدف المتابعة",unit:"متابع",icon:"👤",title:"هدف المتابعين"},love:{label:"هدف «أحبني»",unit:"أحبني",icon:"❤️",title:"هدف أحبني"},gifts:{label:"هدف الهدايا",unit:"كوينز",icon:"🎁",title:"هدف الدعم"},likes:{label:"هدف الإعجابات",unit:"إعجاب",icon:"👍",title:"هدف اللايكات"}};
export const GOAL_SHAPES=[["bar","شريط"],["pill","كبسولة مضيئة"],["ring","حلقة"],["heart","قلب يتعبى"],["battery","بطارية"],["thermo","ميزان حرارة"],["image","صورتك (صمّم بنفسك)"]];
export function goalRaw(src,D){ D=D||{}; const t=D.tot||{}; if(src==="follow") return +t.follows||0; if(src==="likes") return +t.likes||0; if(src==="gifts") return +t.gifts||0;
 if(src==="love"){ let n=0; const N=D.giftNames||{}; for(const [k,c] of Object.entries(D.giftTot||{})){ const nm=String(N[k]||k).toLowerCase().trim(); if(AL_LOVE_NAMES.includes(nm)) n+=+c||0 } return n } return 0 }
/** أشكال التنبيه («اختر شكل») — كل شكل تخطيط مختلف فعلياً */
export const KIT_ALERT_SHAPES=[["glow","توهج ذهبي — صورة كبيرة واسم مضيء"],["card","بطاقة زجاجية"],["banner","شريط عريض"],["spot","صورة في الوسط والاسم تحتها"],["minimal","نص فقط"],["neonline","خط نيون سفلي"]];
/** إطارات الصورة المتحركة المرتبطة بالأفاتار */
export const KIT_FRAMES=[["ring","حلقة مضيئة دوّارة"],["pulse","نبض توهج"],["orbit","نقاط مدارية"],["double","حلقتان متعاكستان"],["sparks","شرر"],["none","بدون"]];
export const KIT_ENTER=[["pop","تكبير"],["slide","انزلاق"],["drop","سقوط"],["fade","تلاشي"],["flip","قلب"]];
export const KIT_JARS=[["heart","القلب"],["jar","الجرة"],["tub","الحوض"],["gold","الحوض الذهبي"]];
export const KIT_TAGS=[["kraft","كرافت"],["gold","ذهبي لامع"],["silver","فضي لامع"],["rose","روز قولد"],["black","أسود فخم"],["pearl","أبيض لؤلؤي"],["glass","زجاج شفاف"],["marbleW","رخام أبيض"],["marbleB","رخام أسود"],["wood","خشب"],["glitter","جليتر ذهبي"],["navy","قطيفة كحلي"]];
export const KIT_DEFAULTS={
 follow:{color:"#f6b000",dur:5,shape:"glow",frame:"ring",enter:"pop",nameScale:.8},
 like:{color:"#ff3d71",dur:4,shape:"glow",frame:"pulse",enter:"pop",nameScale:.8,likeMin:15},
 join:{color:"#4d8dff",dur:3,shape:"card",frame:"ring",enter:"slide",nameScale:.7},
 share:{color:"#22c55e",dur:4,shape:"card",frame:"orbit",enter:"slide",nameScale:.75},
 gift:{color:"#a855f7",dur:5,shape:"glow",frame:"double",enter:"drop",nameScale:.8,giftMin:1},
 sub:{color:"#f472b6",dur:6,shape:"spot",frame:"sparks",enter:"flip",nameScale:.85},
 jar:{jar:"heart",tag:"glitter",rope:"#c69a5d",jarSize:140,giftSize:100,sway:100,bubbles:true,top:true,total:true},
 ticker:{nwText:"أهلاً بكم في البث 💜 | لا تنسون الفولو | رابط الدعم في البايو",nwSpeed:60,nwLive:true,color:"#4d8dff",nwLabel:"عاجل"},
 hearts:{color:"#ff3d71",hMax:40,hSide:"right"},
 fireworks:{fwMin:99,fwFollow:false,fwSub:true,color:""},
 brb:{brbText:"سأعود قريبًا",brbSub:"لا تطلعون… راجعين بعد شوي",brbMin:5,color:"#4d8dff"},
 neon:{neonText:"رابط الدعم في البايو",color:"#ffffff",neonHand:true,neonFlicker:true},
 wow:WOW_DEFAULTS,
 goal:{gSrc:"follow",gTarget:100,gShape:"bar",color:"#22c55e",gAuto:true,gStep:100,gBase:0,gShowNum:true,gTitle:""},
};
export function kitDefaults(kind){ return {...(KIT_DEFAULTS[kind]||{})} }

/* ---------------- مساعدات ---------------- */
const kR=(a,b)=>a+Math.random()*(b-a);
const kitCol=c=>/^#[0-9a-f]{3,8}$/i.test(c||"")?c:"";
const kitAv=u=>u&&u.avatar?String(u.avatar):avatar(String((u&&(u.name||u.id))||"?"));
const kitName=u=>String((u&&(u.name||u.nick||u.id))||"مشاهد").slice(0,32);
let KIT_LIVE=0;
function kitFx(host,cls,css,life){ if(!host||KIT_LIVE>120) return null; const e=document.createElement("i"); e.className="kx "+cls; if(css) e.style.cssText=css; host.appendChild(e); KIT_LIVE++; setTimeout(()=>{ e.remove(); KIT_LIVE=Math.max(0,KIT_LIVE-1) },life||2000); return e }
function kA(el,kf,o){ if(!el||!el.animate) return null; try{ return el.animate(kf,Object.assign({fill:"both"},o)) }catch(e){ return null } }
const ROSE='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M20 38V22" stroke="#15803d" stroke-width="2.5"/><path d="M20 30c-5-1-8-4-8-4s5-1 8 2z" fill="#22c55e"/><circle cx="20" cy="15" r="11" fill="#e11d48"/><path d="M14 13c2-5 10-5 12 0-3-2-9-2-12 0zm1 5c3 3 7 3 10 0" stroke="#9f1239" stroke-width="1.6" fill="none"/><circle cx="20" cy="13" r="3.5" fill="#be123c"/></svg>');
const HAND='<svg viewBox="0 0 64 40" class="kt-hand"><path d="M4 18h30l-6-6c-2-2 0-5 3-4l14 11c2 1 2 3 0 4L31 34c-3 1-5-2-3-4l6-6H4c-2 0-3-1-3-3s1-3 3-3z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>';

/* ---------------- الجرة: أشكال وأماكن الهدايا ---------------- */
// كل شكل: مسار الزجاج (viewBox 200x240) + منطقة الهدايا (مسار القص) + نقطة تعليق البطاقة
const JAR_SVG={
 heart:{body:"M100 226C60 196 14 160 14 112 14 80 38 60 64 60c16 0 28 8 36 20 8-12 20-20 36-20 26 0 50 20 50 52 0 48-46 84-86 114z",neck:"M78 18c-6 6-8 16-2 24 4 6 4 14 0 18h48c-4-4-4-12 0-18 6-8 4-18-2-24-6 4-14 6-22 6s-16-2-22-6z",clip:"M100 218C64 190 22 156 22 113c0-28 20-45 42-45 14 0 26 8 36 22 10-14 22-22 36-22 22 0 42 17 42 45 0 43-42 77-78 105z",hang:[136,64]},
 jar:{body:"M46 52h108c8 0 14 6 14 14v146c0 12-10 22-22 22H54c-12 0-22-10-22-22V66c0-8 6-14 14-14z",neck:"M58 14h84v14c0 6-4 10-10 10H68c-6 0-10-4-10-10z M52 38h96v14H52z",clip:"M48 66h104c6 0 8 4 8 10v134c0 8-6 14-14 14H54c-8 0-14-6-14-14V76c0-6 2-10 8-10z",hang:[146,46]},
 tub:{body:"M30 70c-2 40 6 120 30 150 6 8 14 10 40 10s34-2 40-10c24-30 32-110 30-150z",neck:"M20 50c10 14 40 22 80 22s70-8 80-22c-8-8-14-12-14-20 0 0-20 10-66 10S34 30 34 30c0 8-6 12-14 20z",clip:"M38 78c0 40 6 110 28 138 4 6 12 8 34 8s30-2 34-8c22-28 28-98 28-138z",hang:[160,58]},
 gold:{body:"M30 70c-2 40 6 120 30 150 6 8 14 10 40 10s34-2 40-10c24-30 32-110 30-150z",neck:"M20 50c10 14 40 22 80 22s70-8 80-22c-8-8-14-12-14-20 0 0-20 10-66 10S34 30 34 30c0 8-6 12-14 20z",clip:"M38 78c0 40 6 110 28 138 4 6 12 8 34 8s30-2 34-8c22-28 28-98 28-138z",hang:[160,58],gold:true},
};
/** مكان الهدية رقم i داخل الجرة (تعبئة من الأسفل للأعلى بشكل طبيعي وثابت) */
export function jarSlot(i,shape){ const rows=shape==="heart"?[6,9,11,12,13,13,12,12,11,10,9]:[9,10,10,10,10,10,10,10,10,10,10,10]; let r=0, k=i; while(r<rows.length&&k>=rows[r]){ k-=rows[r]; r++ } if(r>=rows.length) return null;
 const n=rows[r], top=shape==="heart"?212:214, y=top-r*15, half=n*7.6; const seed=(i*9301+49297)%233280/233280; return {x:100-half+k*15.2+7.6+(seed-.5)*5,y:y+(seed-.5)*4,rot:(seed-.5)*60,cap:rows.reduce((a,b)=>a+b,0)} }

/* ---------------- الرسم ---------------- */
Object.assign(View.prototype,{
 applyKit(w,W,H){ ensureKitCSS(); if(w.kind==="store"){ this.el.className="wd kit-store"; this.el.style.display="none"; this.el.innerHTML=""; this.kit=null; return } const e=this.el, ed=this.opts.editor, k=KIT_KINDS[w.kind]?w.kind:"follow", K=KIT_KINDS[k], o={...KIT_DEFAULTS[k],...w};
  e.className=`wd kit kit-${k}${K.alert?" kit-alert kt-s-"+(o.shape||"glow"):""}${ed?(" "+(w.locked?"locked":"")+(w.visible?"":" hid")+(this.opts.sel===w.id?" sel":"")):""}`;
  if(!ed) e.style.display=w.visible===false?"none":"";
  const S=e.style, c=kitCol(o.color)||"#f6b000"; S.setProperty("--kc",c); S.setProperty("--kfs",Math.min(H*.2,W*.085)*(+o.scale||1)+"px"); S.setProperty("--kns",String(+o.nameScale||.8));
  S.setProperty("--ktx",kitCol(o.nameColor)||"#fff"); if(o.font&&o.font!=="default") S.setProperty("--kff",`"${String(o.font).replace(/["<>]/g,"")}"`); else S.removeProperty("--kff");
  this.kit={k,o,Q:[],busy:false,last:{},seen:new Set()};
  if(K.alert) e.innerHTML=`<div class="kt-stage"></div>`;
  else if(k==="jar") this.jarBuild(o,W,H);
  else if(k==="ticker") e.innerHTML=`<div class="kt-tick"><b class="kt-tlab">${esc(o.nwLabel||"")}</b><div class="kt-tview"><div class="kt-trun"></div></div></div>`;
  else if(k==="hearts") e.innerHTML=`<div class="kt-hearts kt-h-${o.hSide||"right"}"></div>`;
  else if(k==="fireworks") e.innerHTML=`<div class="kt-fw"></div>`;
  else if(k==="brb") e.innerHTML=`<div class="kt-brb"><i class="kt-brbg"></i><i class="kt-brring"></i><h2>${esc(o.brbText||"سأعود قريبًا")}</h2><p>${esc(o.brbSub||"")}</p><b class="kt-brcd"></b></div>`;
  else if(k==="goal") this.goalBuild(o);
  else if(k==="wow"){ e.innerHTML=""; this.wowInit(o) }
  else if(k==="neon") e.innerHTML=`<div class="kt-neon${o.neonFlicker!==false?" flick":""}" style="--nc:${kitCol(o.color)||"#fff"}"><span>${esc(o.neonText||"")}</span>${o.neonHand!==false?HAND:""}</div>`;
  if(e.firstElementChild) e.firstElementChild.dir=o.dir==="ltr"?"ltr":"rtl"; e.dataset.kdir=o.dir==="ltr"?"ltr":"rtl";
  if(ed) e.insertAdjacentHTML("beforeend",'<div class="rh"></div><div class="lockb">🔒</div>');
  if(k==="ticker") this.tickBuild(null);
 },
 refreshKit(src){ const K=this.kit; if(!K) return; this.kitSrc=src;
  if(K.k==="jar") this.jarSync(src);
  else if(K.k==="ticker"&&K.o.nwLive!==false){ const D=src&&src.D; const g=D&&D.recentGifts&&D.recentGifts[0]; const key=g?g.k:""; if(key!==K.tk){ K.tk=key; this.tickBuild(D) } }
  else if(K.k==="goal") this.goalSync(src);
  else if(K.k==="wow") this.wowSync(src);
  else if(K.k==="brb"){ const cd=this.el.querySelector(".kt-brcd"); if(!cd) return; const end=(+K.o.brbAt||0)+(+K.o.brbMin||0)*60000; const left=end-Date.now()-(src&&src.skew||0); cd.textContent=K.o.brbAt&&K.o.brbMin>0?(left>0?`${Math.floor(left/60000)}:${String(Math.floor(left/1000)%60).padStart(2,"0")}`:"راجعين الحين!"):"" } },
 /** حدث حقيقي أو تجربة */
 kitPush(ev,demo){ const K=this.kit; if(!K||!ev) return; const k=K.k, o=K.o; if(k==="goal"&&demo&&ev.type==="goaldemo") return this.goalDemo(12000); if(!(KIT_KINDS[k].ev||[]).includes(ev.type)) return;
  if(!demo&&ev.id){ if(K.seen.has(ev.id)) return; K.seen.add(ev.id); if(K.seen.size>400) K.seen=new Set([...K.seen].slice(-200)) }
  if(k==="wow") return this.wowPush(ev,demo);
  if(KIT_KINDS[k].alert){
   if(ev.type==="like"){ const key=ev.user&&(ev.user.id||ev.user.name)||"?", L=K.last[key]||(K.last[key]={n:0,t:0}); L.n+=Math.max(1,+ev.count||1); if(L.n<(+o.likeMin||1)&&!demo) return; if(Date.now()-L.t<15000&&!demo) return; ev={...ev,count:L.n}; L.n=0; L.t=Date.now() }
   if(ev.type==="gift"&&(+ev.value||0)<(+o.giftMin||0)&&!demo) return;
   if(K.Q.length>=30) K.Q.shift(); K.Q.push(ev); this.kitNext(); return }
  if(k==="jar") return this.jarAdd(ev,demo);
  if(k==="ticker"&&!demo) return;
  if(k==="ticker") return this.tickBuild(null,ev);
  if(k==="hearts") return this.heartBurst(Math.min(12,Math.max(1,Math.round(Math.sqrt(+ev.count||1)))));
  if(k==="fireworks"){ const big=ev.type==="gift"?(+ev.value||0)>=(+o.fwMin||0):ev.type==="follow"?o.fwFollow:ev.type==="subscribe"?o.fwSub!==false:false; if(big||demo) this.fireworks(ev.type==="gift"&&(+ev.value||0)>=1000?3:1) } },
 async kitNext(){ const K=this.kit; if(K.busy) return; const ev=K.Q.shift(); if(!ev) return; K.busy=true; try{ await this.kitPlay(ev) }catch(e){} K.busy=false; if(K.Q.length) setTimeout(()=>this.kitNext(),180) },
 kitPlay(ev){ const K=this.kit, o=K.o, st=this.el.querySelector(".kt-stage"); if(!st) return Promise.resolve(); const u=ev.user||{}, nm=kitName(u);
  const badge=o.badge||KIT_KINDS[K.k].badge, extra=ev.type==="gift"?`<span class="kt-gift">${ev.image?`<img src="${esc(ev.image)}" alt="">`:"🎁"}<b>×${+ev.count||1}</b>${ev.gift?`<small>${esc(String(ev.gift).slice(0,20))}</small>`:""}</span>`:ev.type==="like"&&ev.count>1?`<span class="kt-gift"><b>❤ ×${(+ev.count).toLocaleString("en-US")}</b></span>`:"";
  const frame=o.frame||"ring", box=document.createElement("div"); box.className=`kt-al kt-f-${frame}`;
  box.innerHTML=`${o.shape==="minimal"?"":`<div class="kt-av"><i class="kt-fr"></i>${frame==="orbit"?'<i class="kt-orb"><b></b><b></b><b></b></i>':""}${frame==="sparks"?'<i class="kt-spk"></i>':""}<img src="${esc(kitAv(u))}" alt="" referrerpolicy="no-referrer"></div>`}<div class="kt-tx"><span class="kt-badge">${esc(badge)}</span><b class="kt-nm">${esc(nm)}</b>${extra}</div>`;
  const img=box.querySelector("img"); if(img) img.onerror=()=>{ img.onerror=null; img.src=avatar(nm) };
  st.appendChild(box); const d=Math.max(1.5,Math.min(20,+o.dur||4))*1000, en=o.enter||"pop";
  const IN={pop:[{transform:"scale(.4)",opacity:0},{transform:"scale(1.06)",opacity:1,offset:.7},{transform:"scale(1)",opacity:1}],slide:[{transform:"translateX(40%)",opacity:0},{transform:"none",opacity:1}],drop:[{transform:"translateY(-60%)",opacity:0},{transform:"translateY(4%)",opacity:1,offset:.75},{transform:"none",opacity:1}],fade:[{opacity:0},{opacity:1}],flip:[{transform:"perspective(600px) rotateY(90deg)",opacity:0},{transform:"none",opacity:1}]}[en]||[{opacity:0},{opacity:1}];
  kA(box,IN,{duration:600,easing:"cubic-bezier(.2,.9,.3,1)"}); const av=box.querySelector(".kt-av"); kA(av,[{transform:"scale(.6) rotate(-20deg)"},{transform:"none"}],{duration:700,delay:120,easing:"cubic-bezier(.3,1.5,.5,1)"});
  kA(box.querySelector(".kt-nm"),[{opacity:0,letterSpacing:".2em"},{opacity:1,letterSpacing:"0"}],{duration:600,delay:250});
  return new Promise(r=>setTimeout(()=>{ const a=kA(box,[{opacity:1,transform:"none"},{opacity:0,transform:en==="slide"?"translateX(-30%)":"scale(.9)"}],{duration:450,easing:"ease-in"}); setTimeout(()=>{ box.remove(); r() },470) },d)) },
 /* ---- الأهداف ---- */
 goalBuild(o){ const G=GOAL_SRC[o.gSrc]||GOAL_SRC.follow, sh=o.gShape||"bar", u="kg"+Math.random().toString(36).slice(2,7), img=o.gImg&&/^data:image\/(png|jpeg|webp|gif);/.test(o.gImg)?o.gImg:"";
  const title=`<div class="kg-hd"><span class="kg-ic">${G.icon}</span><b class="kg-t">${esc(o.gTitle||G.title)}</b></div>`, num=`<div class="kg-num"><b class="kg-v">0</b><span>/</span><b class="kg-tg">0</b>${o.gShowNum!==false?`<em>${esc(G.unit)}</em>`:""}</div>`;
  let body="";
  if(sh==="bar"||sh==="pill") body=`<div class="kg-bar"><i class="kg-fill"></i><i class="kg-shine"></i></div>`;
  else if(sh==="ring") body=`<svg class="kg-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="kg-trk"/><circle cx="50" cy="50" r="42" class="kg-prg" pathLength="100"/></svg>`;
  else if(sh==="heart") body=`<svg class="kg-shape" viewBox="0 0 100 92"><defs><clipPath id="${u}"><path d="M50 90S4 62 4 30A23 23 0 0 1 50 16a23 23 0 0 1 46 14c0 32-46 60-46 60z"/></clipPath></defs><path d="M50 90S4 62 4 30A23 23 0 0 1 50 16a23 23 0 0 1 46 14c0 32-46 60-46 60z" fill="rgba(255,255,255,.12)" stroke="#fff" stroke-width="2.5"/><g clip-path="url(#${u})"><rect class="kg-lvl" x="0" y="92" width="100" height="92" fill="var(--kc)"/><path class="kg-wave" d="M0 0q12-5 25 0t25 0 25 0 25 0 25 0v6H0z" fill="var(--kc)"/></g></svg>`;
  else if(sh==="battery") body=`<div class="kg-batt"><div class="kg-bcells">${Array.from({length:10},()=>"<i></i>").join("")}</div><b class="kg-bcap"></b></div>`;
  else if(sh==="thermo") body=`<div class="kg-th"><div class="kg-tube"><i class="kg-fill"></i></div><i class="kg-bulb"></i></div>`;
  else if(sh==="image") body=img?`<div class="kg-img"><img class="kg-ie" src="${img}" alt=""><div class="kg-im"><img src="${img}" alt=""></div></div>`:`<div class="kg-noimg">ارفع صورة من «صمّم بنفسك»</div>`;
  this.el.innerHTML=`<div class="kg kgs-${sh}">${title}${body}${num}<div class="kg-fx"></div></div>`; this.goal={last:-1,done:false} },
 goalSync(src){ const g=this.goal; if(!g) return; const o=this.kit.o; let tgt=Math.max(1,+o.gTarget||100); const raw=goalRaw(o.gSrc,src&&src.D), v=Math.max(0,raw-(+o.gBase||0)+(this.goalDemoV||0));
  if(o.gAuto&&v>=tgt){ const st=Math.max(1,+o.gStep||tgt); tgt=tgt+Math.ceil((v-tgt+1)/st)*st }
  const key=v+"/"+tgt; if(key===g.key) return; const prevV=g.v; g.key=key; g.v=v; const p=Math.max(0,Math.min(1,v/tgt)), e=this.el;
  e.querySelector(".kg-v").textContent=v.toLocaleString("en-US"); e.querySelector(".kg-tg").textContent=tgt.toLocaleString("en-US");
  e.style.setProperty("--kp",String(p)); const prg=e.querySelector(".kg-prg"); if(prg) prg.style.strokeDasharray=`${p*100} 100`;
  const lvl=e.querySelector(".kg-lvl"), wv=e.querySelector(".kg-wave"); if(lvl){ const y=92-p*92; lvl.setAttribute("y",String(y)); if(wv) wv.setAttribute("transform",`translate(0 ${y-5})`) }
  e.querySelectorAll(".kg-bcells i").forEach((c,i)=>c.classList.toggle("on",i<Math.round(p*10)));
  const reached=!o.gAuto&&v>=tgt; e.querySelector(".kg").classList.toggle("done",reached);
  if(prevV!=null&&v>prevV&&g.lastT!==tgt&&(reached||(o.gAuto&&tgt>(g.tg||tgt)))) this.goalCheer(); g.tg=tgt; if(reached) g.lastT=tgt },
 goalCheer(){ const host=this.el.querySelector(".kg-fx"); if(!host) return; for(let i=0;i<40;i++){ const c=["#f6c94a","#22c55e","#ff3d71","#4d8dff","#fff"][i%5], p=kitFx(host,"kt-pt",`left:50%;top:50%;background:${c};color:${c}`,1800); const a=Math.random()*Math.PI*2, d=kR(60,180); kA(p,[{transform:"translate(-50%,-50%)",opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),calc(-50% + ${Math.sin(a)*d}px))`,opacity:0}],{duration:1500,easing:"cubic-bezier(.1,.7,.3,1)"}) } },
 goalDemo(ms){ const o=this.kit.o, tgt=Math.max(1,+o.gTarget||100), t0=Date.now(), dur=ms||12000; clearInterval(this.goalDT); this.goalDT=setInterval(()=>{ const t=(Date.now()-t0)/dur; if(t>=1){ clearInterval(this.goalDT); this.goalDemoV=0; this.goalSync(this.kitSrc); return } this.goalDemoV=Math.round(Math.min(1,t*1.15)*tgt); this.goalSync(this.kitSrc) },200) },
 /* ---- الجرة ---- */
 jarBuild(o,W,H){ const J=JAR_SVG[o.jar]||JAR_SVG.heart, u="kj"+Math.random().toString(36).slice(2,7), e=this.el;
  e.innerHTML=`<div class="kt-jar kt-j-${o.jar||"heart"}" style="--js:${Math.max(.4,Math.min(1.4,(+o.jarSize||140)/140))};--gs:${Math.max(.5,Math.min(2,(+o.giftSize||100)/100))};--sway:${Math.max(0,Math.min(200,+o.sway??100))/100};--rope:${kitCol(o.rope)||"#c69a5d"}">
  <div class="kt-jbox"><svg class="kt-jsvg" viewBox="0 0 200 240"><defs><linearGradient id="${u}g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".18" stop-color="#fff" stop-opacity=".08"/><stop offset=".8" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".45"/></linearGradient><linearGradient id="${u}r" x1="0" x2="1"><stop offset="0" stop-color="#fff7d6"/><stop offset=".5" stop-color="#d4a73c"/><stop offset="1" stop-color="#7c5512"/></linearGradient><clipPath id="${u}c"><path d="${J.clip}"/></clipPath></defs>
   <path d="${J.body}" fill="url(#${u}g)" stroke="${J.gold?`url(#${u}r)`:"rgba(255,255,255,.85)"}" stroke-width="${J.gold?5:3.2}"/><path d="${J.neck}" fill="url(#${u}g)" stroke="${J.gold?`url(#${u}r)`:"rgba(255,255,255,.85)"}" stroke-width="${J.gold?4:2.6}"/>
   <foreignObject x="0" y="0" width="200" height="240" clip-path="url(#${u}c)"><div xmlns="http://www.w3.org/1999/xhtml" class="kt-pile"></div></foreignObject>
   <path d="${J.body}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" transform="translate(5 3) scale(.95)"/><path d="M40 90c-4 30 0 70 14 100" stroke="#fff" stroke-opacity=".55" stroke-width="5" fill="none" stroke-linecap="round"/>
   <path class="kt-rope" d="M70 40c10 12 50 12 60 0M100 42c-10 6-18 14-14 22M100 42c10 6 18 14 14 22M${J.hang[0]-16} 44c10 4 14 14 16 ${J.hang[1]-36}" fill="none" stroke="var(--rope)" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="3 2"/></svg>
   <div class="kt-tag kt-tg-${o.tag||"kraft"}" style="left:${J.hang[0]/2}%;top:${J.hang[1]/2.4}%"><i class="kt-hole"></i><img class="kt-tav" alt="" referrerpolicy="no-referrer"><b class="kt-tnm"></b><span class="kt-tv"></span></div>
  </div><div class="kt-jinfo"><div class="kt-jlast"></div><div class="kt-jtot"></div></div><div class="kt-jfx"></div></div>`;
  this.jar={n:0,top:null,shape:o.jar||"heart",pile:e.querySelector(".kt-pile")} },
 /** إعادة بناء محتوى الجرة من سجل الهدايا الحقيقي منذ آخر تصفير (يبقى بعد إعادة التحميل) */
 jarSync(src){ const J=this.jar, o=this.kit.o; if(!J) return; const H=(src&&src.H)||[], since=+o.jarAt||0; let tot=0, cnt=0; const by={}; let last=null;
  for(const h of H){ if((h.t||0)<since) continue; tot+=+h.v||0; cnt+=Math.max(1,+h.c||1); const r=by[h.k]||(by[h.k]={name:h.name,av:h.av,v:0}); r.v+=+h.v||0; if(h.av) r.av=h.av; last=h }
  const top=Object.values(by).sort((a,b)=>b.v-a.v)[0]||null;
  const want=Math.min(cnt,(jarSlot(0,J.shape)||{cap:120}).cap); if(cnt===0&&J.n&&!J.pend&&!J.demo){ J.pile.innerHTML=""; J.n=0 } while(J.n+(J.pend||0)<want&&this.jarDrop(null,true));
  if(J.demo&&Date.now()<J.demo) return; J.demo=0; J.tot=tot; J.top=top; J.lastH=last;
  this.jarInfo() },
 jarInfo(){ const J=this.jar, o=this.kit.o, e=this.el, top=J.top, tag=e.querySelector(".kt-tag");
  tag.style.display=o.top!==false&&top?"":"none"; if(top){ const im=tag.querySelector(".kt-tav"); const src=top.av||avatar(top.name||"?"); if(im.getAttribute("src")!==src){ im.src=src; im.onerror=()=>{ im.onerror=null; im.src=avatar(top.name||"?") } } tag.querySelector(".kt-tnm").textContent=top.name||""; tag.querySelector(".kt-tv").textContent="🪙 "+(+top.v).toLocaleString("en-US") }
  const tt=e.querySelector(".kt-jtot"); tt.style.display=o.total!==false?"":"none"; tt.textContent="🪙 "+(J.tot||0).toLocaleString("en-US");
  const ls=e.querySelector(".kt-jlast"), L=J.lastH; ls.style.display=o.bubbles!==false&&L?"":"none"; if(L) ls.innerHTML=`<img src="${esc(L.av||avatar(L.name||"?"))}" alt="" referrerpolicy="no-referrer"><b>${esc(L.name||"")}</b><span>${(+L.v).toLocaleString("en-US")}</span>` },
 jarDrop(img,instant){ const J=this.jar; const s=jarSlot(J.n,J.shape); if(!s) return false; J.n++; const g=document.createElement("img"); g.className="kt-g"; g.src=img||ROSE; g.alt=""; g.referrerPolicy="no-referrer"; g.onerror=()=>{ g.onerror=null; g.src=ROSE };
  g.style.cssText=`left:${s.x}px;top:${s.y}px;--r:${s.rot}deg`; J.pile.appendChild(g); if(!instant) kA(g,[{transform:`translate(-50%,-50%) translateY(${-s.y-20}px) rotate(0deg)`},{transform:`translate(-50%,-50%) rotate(var(--r))`}],{duration:900+Math.random()*300,easing:"cubic-bezier(.5,0,.75,0)"}); return true },
 jarAdd(ev,demo){ const J=this.jar; if(!J) return; const n=Math.min(12,Math.max(1,+ev.count||1)); J.pend=(J.pend||0)+n; for(let i=0;i<n;i++) setTimeout(()=>{ J.pend=Math.max(0,J.pend-1); this.jarDrop(ev.image||null,false) },i*110);
  const o=this.kit.o; if(o.bubbles!==false){ const fx=this.el.querySelector(".kt-jfx"); for(let i=0;i<6;i++){ const b=kitFx(fx,"kt-bub",`left:${kR(30,70)}%;bottom:${kR(20,40)}%`,1800); kA(b,[{transform:"translateY(0) scale(.6)",opacity:.9},{transform:`translateY(-${kR(40,90)}px) scale(1)`,opacity:0}],{duration:1600,delay:i*90}) } }
  if(demo){ J.demo=Date.now()+12000; /* التجربة: تحديث البطاقة مؤقتاً بدون حفظ */ const u=ev.user||{}; J.lastH={name:kitName(u),av:u.avatar||"",v:+ev.value||0}; if(!J.top||(+ev.value||0)>J.top.v) J.top={name:kitName(u),av:u.avatar||"",v:+ev.value||0}; J.tot=(J.tot||0)+(+ev.value||0); this.jarInfo() } },
 /* ---- شريط الأخبار ---- */
 tickBuild(D,ev){ const o=this.kit.o, run=this.el.querySelector(".kt-trun"); if(!run) return; const items=String(o.nwText||"").split(/\s*\|\s*/).filter(Boolean).map(t=>esc(t));
  if(D&&o.nwLive!==false){ const g=D.recentGifts&&D.recentGifts[0], f=D.recentFollows&&D.recentFollows[0]; if(g) items.push(`🎁 شكراً <b>${esc(g.name)}</b> على الدعم`); if(f) items.push(`👤 أهلاً <b>${esc(f.name)}</b> نورت`) }
  if(ev) items.unshift(ev.type==="gift"?`🎁 شكراً <b>${esc(kitName(ev.user))}</b> على الدعم`:`👤 أهلاً <b>${esc(kitName(ev.user))}</b>`);
  const html=items.map(t=>`<span>${t}</span><i>◆</i>`).join(""); run.innerHTML=html+html; const sp=Math.max(10,+o.nwSpeed||60); run.style.animationDuration=Math.max(8,run.scrollWidth/2/sp)+"s" },
 /* ---- القلوب ---- */
 heartBurst(n){ const host=this.el.querySelector(".kt-hearts"); if(!host) return; const c=kitCol(this.kit.o.color)||"#ff3d71", max=+this.kit.o.hMax||40;
  for(let i=0;i<n;i++){ if(host.childElementCount>=max) break; const sz=kR(22,46), cols=[c,"#ff8fab","#fff","#ffd166"], e=kitFx(host,"kt-heart",`width:${sz}px;color:${cols[i%4===3?Math.floor(kR(1,4)):0]}`,3600); if(!e) break;
   e.innerHTML='<svg viewBox="0 0 24 22"><path fill="currentColor" d="M12 21s-9-5.6-9-12A5 5 0 0 1 12 5a5 5 0 0 1 9 4c0 6.4-9 12-9 12z"/></svg>'; const dx=kR(-80,30);
   kA(e,[{transform:"translate(0,0) scale(.3)",opacity:0},{transform:`translate(${dx*.3}px,-60px) scale(1)`,opacity:1,offset:.15},{transform:`translate(${dx}px,-${kR(260,420)}px) scale(.8) rotate(${kR(-25,25)}deg)`,opacity:0}],{duration:kR(2600,3400),delay:i*120,easing:"cubic-bezier(.3,.6,.4,1)"}) } },
 /* ---- الألعاب النارية ---- */
 fireworks(bursts){ const host=this.el.querySelector(".kt-fw"); if(!host) return; const fixed=kitCol(this.kit.o.color);
  for(let b=0;b<bursts;b++) setTimeout(()=>{ const x=kR(20,80), y=kR(18,45), hue=Math.floor(kR(0,360)), col=fixed||`hsl(${hue},95%,62%)`;
   const r=kitFx(host,"kt-rk",`left:${x}%;bottom:0;background:${col};color:${col}`,1200); kA(r,[{transform:"translateY(0)",opacity:1},{transform:`translateY(-${100-y}vh)`,opacity:1,offset:.95},{opacity:0}],{duration:800,easing:"cubic-bezier(.2,.6,.3,1)"});
   setTimeout(()=>{ for(let i=0;i<36;i++){ const a=i/36*Math.PI*2, d=kR(90,170), p=kitFx(host,"kt-pt",`left:${x}%;top:${y}%;background:${fixed||`hsl(${hue+kR(-25,25)},95%,${kR(55,75)}%)`}`,1900); kA(p,[{transform:"translate(-50%,-50%) scale(1)",opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),calc(-50% + ${Math.sin(a)*d+40}px)) scale(.3)`,opacity:0}],{duration:kR(1300,1800),easing:"cubic-bezier(.1,.7,.3,1)"}) } },780) },b*600) },
});

let kitCss=false;
function ensureKitCSS(){ if(kitCss||typeof document==="undefined") return; kitCss=true; const s=document.createElement("style"); s.id="b6o6-kit"; s.textContent=KIT_CSS; document.head.appendChild(s) }
const KIT_CSS=`
.kit{font-family:var(--kff,"Alexandria","IBM Plex Sans Arabic",sans-serif);pointer-events:none;overflow:visible}
.kx{position:absolute;display:block;pointer-events:none}
.kit-alert .kt-stage{position:absolute;inset:0;display:grid;place-items:center}
.kt-al{display:flex;align-items:center;gap:calc(var(--kfs)*.35);max-width:96%}
.kt-av{position:relative;width:calc(var(--kfs)*2.4);aspect-ratio:1;flex:none}.kt-av img{position:absolute;inset:7%;width:86%;height:86%;border-radius:50%;object-fit:cover;z-index:2;background:#222}
.kt-fr{position:absolute;inset:0;border-radius:50%;z-index:1}
.kt-f-ring .kt-fr{background:conic-gradient(from 0deg,var(--kc),transparent 30%,var(--kc) 50%,transparent 80%,var(--kc));animation:kt-spin 2.4s linear infinite;filter:drop-shadow(0 0 10px var(--kc))}
.kt-f-pulse .kt-fr{border:4px solid var(--kc);animation:kt-pul 1.4s ease-in-out infinite}
.kt-f-double .kt-fr{border:3px solid transparent;border-top-color:var(--kc);border-bottom-color:var(--kc);animation:kt-spin 1.8s linear infinite}.kt-f-double .kt-fr::after{content:"";position:absolute;inset:-8%;border-radius:50%;border:2px solid transparent;border-left-color:#fff;border-right-color:#fff;animation:kt-spin 2.6s linear infinite reverse}
.kt-f-orbit .kt-fr{border:2px solid color-mix(in srgb,var(--kc) 60%,transparent)}.kt-orb{position:absolute;inset:-6%;animation:kt-spin 3s linear infinite;z-index:3}.kt-orb b{position:absolute;width:10%;aspect-ratio:1;border-radius:50%;background:var(--kc);box-shadow:0 0 10px var(--kc)}.kt-orb b:nth-child(1){top:0;left:45%}.kt-orb b:nth-child(2){bottom:10%;left:8%}.kt-orb b:nth-child(3){bottom:10%;right:8%}
.kt-f-sparks .kt-fr{border:3px solid var(--kc);box-shadow:0 0 16px var(--kc)}.kt-spk{position:absolute;inset:-12%;border-radius:50%;background:radial-gradient(circle,var(--kc) 1.5px,transparent 2.5px) 0 0/18% 18%;-webkit-mask:radial-gradient(circle,transparent 55%,#000 58%,transparent 72%);animation:kt-spin 6s linear infinite;z-index:3}
.kt-f-none .kt-fr{display:none}
@keyframes kt-spin{to{transform:rotate(360deg)}}@keyframes kt-pul{50%{transform:scale(1.07);box-shadow:0 0 24px var(--kc)}}
.kt-tx{display:flex;flex-direction:column;align-items:flex-start;gap:.15em;min-width:0}
.kt-badge{font:700 calc(var(--kfs)*.32)/1 "IBM Plex Sans Arabic",sans-serif;background:var(--kc);color:#111;padding:.35em .9em;border-radius:99px;border:2px solid color-mix(in srgb,var(--kc) 70%,#fff);box-shadow:0 0 12px color-mix(in srgb,var(--kc) 60%,transparent)}
.kt-nm{font-weight:900;font-size:calc(var(--kfs)*var(--kns)*1.25);color:var(--ktx);line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;text-shadow:0 0 6px var(--kc),0 0 18px var(--kc),0 3px 8px rgba(0,0,0,.6)}
.kt-gift{display:inline-flex;align-items:center;gap:.3em;font-size:calc(var(--kfs)*.45);color:#fff;text-shadow:0 2px 6px #000}.kt-gift img{height:1.6em}.kt-gift small{opacity:.8;font-size:.7em}
.kt-s-card .kt-al{background:rgba(12,16,26,.72);backdrop-filter:blur(8px);border:1px solid color-mix(in srgb,var(--kc) 55%,transparent);border-radius:calc(var(--kfs)*.6);padding:.5em 1.1em .5em .7em;box-shadow:0 10px 30px rgba(0,0,0,.45),0 0 20px color-mix(in srgb,var(--kc) 30%,transparent);font-size:var(--kfs)}.kt-s-card .kt-av{width:calc(var(--kfs)*1.6)}.kt-s-card .kt-nm{text-shadow:0 2px 6px #000}
.kt-s-banner .kt-al{width:92%;justify-content:center;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--kc) 85%,#000) 15%,color-mix(in srgb,var(--kc) 85%,#000) 85%,transparent);padding:.3em 2em;clip-path:polygon(3% 0,97% 0,100% 50%,97% 100%,3% 100%,0 50%);font-size:var(--kfs)}.kt-s-banner .kt-av{width:calc(var(--kfs)*1.5)}.kt-s-banner .kt-badge{background:#111;color:var(--kc)}.kt-s-banner .kt-nm{text-shadow:0 2px 6px rgba(0,0,0,.6)}
.kt-s-spot .kt-al{flex-direction:column;text-align:center}.kt-s-spot .kt-tx{align-items:center}.kt-s-spot .kt-av{width:calc(var(--kfs)*2.8)}
.kt-s-minimal .kt-al{gap:0}.kt-s-minimal .kt-tx{align-items:center}
.kt-s-neonline .kt-tx{border-bottom:3px solid var(--kc);padding-bottom:.2em;box-shadow:0 10px 14px -10px var(--kc)}.kt-s-neonline .kt-badge{background:none;border:0;box-shadow:none;color:var(--kc);padding:0}
/* الجرة */
.kt-jar{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2%}
.kt-jbox{position:relative;height:calc(78% * var(--js));aspect-ratio:200/240;filter:drop-shadow(0 8px 18px rgba(0,0,0,.5))}
.kt-jsvg{width:100%;height:100%;overflow:visible}.kt-pile{position:relative;width:200px;height:240px}
.kt-g{position:absolute;width:calc(16px*var(--gs));height:calc(16px*var(--gs));transform:translate(-50%,-50%) rotate(var(--r));object-fit:contain;filter:drop-shadow(0 1px 1px rgba(0,0,0,.4))}
.kt-tag{position:absolute;width:24%;aspect-ratio:3/4.2;transform-origin:50% -18%;animation:kt-sway calc(3.2s) ease-in-out infinite;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5%;clip-path:polygon(22% 0,78% 0,100% 16%,100% 100%,0 100%,0 16%);padding:8% 4% 6%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.25);z-index:3}
@keyframes kt-sway{0%,100%{transform:rotate(calc(6deg*var(--sway)))}50%{transform:rotate(calc(-6deg*var(--sway)))}}
.kt-hole{position:absolute;top:5%;width:10%;aspect-ratio:1;border-radius:50%;background:#222;box-shadow:0 0 0 2px #c9a227}
.kt-tav{width:48%;aspect-ratio:1;border-radius:50%;object-fit:cover;border:2px solid #ff3d71;margin-top:10%}
.kt-tag{container-type:inline-size}.kt-tnm{font:800 12cqw/1.1 "IBM Plex Sans Arabic",sans-serif;color:#111;text-align:center;max-width:96%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kt-tv{font:800 10cqw/1 sans-serif;background:rgba(0,0,0,.75);color:#fde68a;padding:.25em .6em;border-radius:99px}
.kt-tg-kraft{background:linear-gradient(160deg,#d2a77a,#b98a5c)}.kt-tg-gold{background:linear-gradient(135deg,#fff3b0,#e0b23a 40%,#a87b14 60%,#f6d36b)}.kt-tg-silver{background:linear-gradient(135deg,#fff,#c6ccd6 40%,#8a93a3 60%,#eef1f6)}.kt-tg-rose{background:linear-gradient(135deg,#fde2e4,#e7a3a6 50%,#b76e79)}
.kt-tg-black{background:linear-gradient(160deg,#2a2a2a,#0a0a0a);box-shadow:inset 0 0 0 1.5px #c9a227}.kt-tg-black .kt-tnm{color:#f6d36b}.kt-tg-pearl{background:linear-gradient(160deg,#fff,#efe9f2 60%,#f8f3ea)}
.kt-tg-glass{background:linear-gradient(160deg,rgba(255,255,255,.55),rgba(255,255,255,.15));backdrop-filter:blur(3px)}.kt-tg-glass .kt-tnm{color:#fff;text-shadow:0 1px 3px #000}
.kt-tg-marbleW{background:linear-gradient(120deg,transparent 40%,rgba(120,120,120,.35) 42%,transparent 45%),linear-gradient(60deg,transparent 60%,rgba(150,150,150,.3) 61%,transparent 63%),#f4f4f2}
.kt-tg-marbleB{background:linear-gradient(120deg,transparent 40%,rgba(212,175,55,.5) 41.5%,transparent 43%),linear-gradient(50deg,transparent 62%,rgba(255,255,255,.25) 63%,transparent 65%),#151515}.kt-tg-marbleB .kt-tnm{color:#fff}
.kt-tg-wood{background:repeating-linear-gradient(100deg,#a8743f 0 6px,#8e5c2d 6px 9px,#b9844c 9px 15px)}.kt-tg-wood .kt-tnm{color:#fff;text-shadow:0 1px 2px #000}
.kt-tg-glitter{background:radial-gradient(circle,#fff6c8 1px,transparent 1.5px) 0 0/5px 5px,radial-gradient(circle,#b8860b 1px,transparent 1.6px) 2px 2px/6px 6px,linear-gradient(135deg,#f9e27a,#d4a017 50%,#f5d76e)}
.kt-tg-navy{background:radial-gradient(circle at 30% 20%,#2c3f8f,#141f4f)}.kt-tg-navy .kt-tnm{color:#fff}
.kt-jinfo{display:flex;flex-direction:column;align-items:center;gap:.4em;font:700 clamp(10px,3.6cqh,30px)/1 "IBM Plex Sans Arabic",sans-serif;color:#fff}
.kit-jar{container-type:size}.kt-jlast,.kt-jtot{display:inline-flex;align-items:center;gap:.4em;background:rgba(20,20,24,.82);padding:.35em .8em;border-radius:99px}.kt-jlast img{width:1.4em;height:1.4em;border-radius:50%;object-fit:cover}.kt-jlast span,.kt-jtot{color:#fde68a}
.kt-jfx{position:absolute;inset:0;pointer-events:none}.kt-bub{width:12px;height:12px;border-radius:50%;border:1.5px solid rgba(255,255,255,.75);background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.7),transparent 50%)}
/* شريط الأخبار */
.kt-tick{position:absolute;left:0;right:0;bottom:4%;height:min(14%,64px);display:flex;align-items:stretch;background:rgba(8,12,22,.86);border-top:2px solid var(--kc);border-bottom:2px solid var(--kc);font:700 calc(min(14cqh,64px)*.42)/1 "IBM Plex Sans Arabic",sans-serif;color:#fff;container-type:normal}
.kit-ticker{container-type:size}.kt-tlab{display:grid;place-items:center;padding:0 1em;background:var(--kc);color:#fff;font-weight:900;flex:none;box-shadow:0 0 20px var(--kc)}.kt-tlab:empty{display:none}
.kt-tview{flex:1;overflow:hidden;position:relative;direction:ltr}.kt-trun{position:absolute;left:0;top:0;bottom:0;display:inline-flex;align-items:center;white-space:nowrap;animation:kt-run 30s linear infinite}.kt-trun span{direction:rtl;unicode-bidi:isolate}.kt-trun span{padding:0 1.2em}.kt-trun b{color:var(--kc)}.kt-trun i{font-style:normal;color:var(--kc);opacity:.8}
@keyframes kt-run{from{transform:translateX(-50%)}to{transform:translateX(0)}}
/* القلوب */
.kt-hearts{position:absolute;bottom:0;top:0;width:30%}.kt-h-right{right:2%}.kt-h-left{left:2%}.kt-h-center{left:35%}.kt-heart{bottom:2%;right:30%;filter:drop-shadow(0 0 6px currentColor)}
/* الألعاب النارية */
.kt-fw{position:absolute;inset:0;overflow:hidden}.kt-rk{width:4px;height:14px;border-radius:2px;box-shadow:0 0 10px currentColor}.kt-pt{width:7px;height:7px;border-radius:50%;box-shadow:0 0 10px currentColor,0 0 3px #fff}
/* سأعود قريباً */
.kt-brb{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2%;color:#fff;overflow:hidden;border-radius:12px;text-align:center}
.kt-brbg{position:absolute;inset:-20%;background:radial-gradient(40% 50% at 30% 40%,color-mix(in srgb,var(--kc) 55%,transparent),transparent),radial-gradient(40% 50% at 70% 60%,rgba(168,85,247,.45),transparent),#070a14;animation:kt-bg 12s ease-in-out infinite alternate}
@keyframes kt-bg{to{transform:rotate(8deg) scale(1.1)}}
.kt-brring{position:absolute;width:42vmin;aspect-ratio:1;border-radius:50%;border:2px dashed color-mix(in srgb,var(--kc) 60%,transparent);animation:kt-spin 30s linear infinite}
.kt-brb h2{position:relative;margin:0;font:900 clamp(28px,9vmin,120px)/1.1 "Alexandria",sans-serif;text-shadow:0 0 30px var(--kc)}.kt-brb p{position:relative;margin:0;font:500 clamp(14px,3vmin,36px)/1.4 "IBM Plex Sans Arabic",sans-serif;opacity:.85}.kt-brcd{position:relative;font:800 clamp(18px,5vmin,64px)/1 "Orbitron",monospace;color:var(--kc)}
/* الأهداف */
.kg{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.5%;color:#fff;font-family:var(--kff,"Alexandria",sans-serif)}
.kg-hd{display:flex;align-items:center;gap:.4em;font:800 calc(var(--kfs)*.5)/1.1 "Alexandria",sans-serif;text-shadow:0 2px 8px rgba(0,0,0,.6)}.kg-ic{font-size:.9em}
.kg-num{display:flex;align-items:baseline;gap:.3em;font:800 calc(var(--kfs)*.48)/1 "Alexandria",sans-serif;direction:ltr;text-shadow:0 2px 8px rgba(0,0,0,.6)}.kg-num span{opacity:.6}.kg-num em{font:600 .55em/1 "IBM Plex Sans Arabic",sans-serif;opacity:.8;font-style:normal;direction:rtl}.kg-v{color:var(--kc)}
.kg-bar{position:relative;width:80%;height:calc(var(--kfs)*.55);border-radius:99px;background:rgba(10,14,22,.75);border:2px solid rgba(255,255,255,.25);overflow:hidden}
.kg-bar .kg-fill{position:absolute;inset:0;transform-origin:100% 50%;transform:scaleX(var(--kp,0));background:linear-gradient(90deg,color-mix(in srgb,var(--kc) 70%,#fff),var(--kc));transition:transform .8s cubic-bezier(.2,.9,.3,1)}
[data-kdir=ltr] .kg-bar .kg-fill{transform-origin:0 50%}
.kg-shine{position:absolute;inset:0;background:linear-gradient(110deg,transparent 40%,rgba(255,255,255,.45) 50%,transparent 60%) -200% 0/200% 100% no-repeat;animation:kg-sh 3s linear infinite}@keyframes kg-sh{to{background-position:200% 0}}
.kgs-pill .kg-bar{height:calc(var(--kfs)*.75);box-shadow:0 0 18px color-mix(in srgb,var(--kc) 60%,transparent);border-color:var(--kc)}
.kg-ring{width:auto;height:52%;aspect-ratio:1}.kg-trk{fill:none;stroke:rgba(255,255,255,.15);stroke-width:9}.kg-prg{fill:none;stroke:var(--kc);stroke-width:9;stroke-linecap:round;transform:rotate(-90deg);transform-origin:50% 50%;transition:stroke-dasharray .8s;filter:drop-shadow(0 0 6px var(--kc))}
.kg-shape{height:55%;width:auto;filter:drop-shadow(0 4px 12px rgba(0,0,0,.5))}.kg-lvl,.kg-wave{transition:all .8s}.kg-wave{animation:kg-wv 2s linear infinite}@keyframes kg-wv{to{translate:-25px 0}}
.kg-batt{position:relative;width:62%;height:34%;border:4px solid #fff;border-radius:14px;padding:4px}.kg-bcap{position:absolute;right:-14px;top:30%;width:10px;height:40%;background:#fff;border-radius:0 4px 4px 0}[data-kdir=rtl] .kg-bcap{right:auto;left:-14px;border-radius:4px 0 0 4px}
.kg-bcells{display:flex;gap:4px;height:100%}.kg-bcells i{flex:1;border-radius:5px;background:rgba(255,255,255,.08);transition:background .4s}.kg-bcells i.on{background:var(--kc);box-shadow:0 0 8px var(--kc)}
.kg-th{position:relative;height:55%;width:calc(var(--kfs)*.9);display:flex;flex-direction:column;align-items:center}.kg-tube{position:relative;flex:1;width:45%;border:3px solid #fff;border-bottom:0;border-radius:99px 99px 0 0;overflow:hidden;background:rgba(255,255,255,.08)}.kg-tube .kg-fill{position:absolute;left:0;right:0;bottom:0;height:calc(var(--kp,0)*100%);background:var(--kc);transition:height .8s}.kg-bulb{width:100%;aspect-ratio:1;border-radius:50%;background:var(--kc);border:3px solid #fff;margin-top:-6px;box-shadow:0 0 14px var(--kc)}
.kg-img{position:relative;height:58%;aspect-ratio:1}.kg-img img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.kg-ie{filter:grayscale(1) brightness(.35);opacity:.8}.kg-im{position:absolute;inset:0;clip-path:inset(calc((1 - var(--kp,0))*100%) 0 0 0);transition:clip-path .8s}.kg-im img{filter:drop-shadow(0 0 8px var(--kc))}
.kg-noimg{font:600 calc(var(--kfs)*.3)/1.4 "IBM Plex Sans Arabic",sans-serif;opacity:.7;border:2px dashed rgba(255,255,255,.3);padding:1em;border-radius:12px}
.kg.done .kg-hd::after{content:" ✓";color:var(--kc)}.kg-fx{position:absolute;inset:0;pointer-events:none}
/* نص نيون */
.kt-neon{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:.5em;white-space:nowrap;font:800 calc(var(--kfs)*.62)/1.2 "Alexandria",sans-serif;color:#fff;text-shadow:0 0 4px #fff,0 0 12px var(--nc),0 0 28px var(--nc),0 0 52px var(--nc)}
.kt-neon .kt-hand{height:1.1em;color:#fff;filter:drop-shadow(0 0 6px var(--nc)) drop-shadow(0 0 14px var(--nc));animation:kt-pt 1.2s ease-in-out infinite}
.kit[data-kdir=rtl] .kt-hand{transform:scaleX(-1);animation-name:kt-ptr}
@keyframes kt-pt{50%{translate:8px 0}}@keyframes kt-ptr{50%{translate:-8px 0}}
.kt-neon.flick span{animation:kt-flk 6s linear infinite}@keyframes kt-flk{0%,92%,100%{opacity:1}93%{opacity:.55}95%{opacity:1}96%{opacity:.7}}
`;
