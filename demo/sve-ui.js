/* ====== B6O6 Stream Visual Editor — محرر شاشة البث الجديد ======
   يمين: العناصر والطبقات · الوسط: معاينة حية كبيرة · يسار: إعدادات العنصر المحدد فقط (تبويبات).
   كل التعديلات على «مسودة» منفصلة عن البث: تظهر فوراً في المعاينة، وتُحفظ تلقائياً في المتصفح،
   ولا تصل للرابط إلا بزر «تطبيق على البث». الروابط الموحدة الحالية لا تتغير أبداً.
   الواجهة القديمة متاحة بـ ?sve=0 (لا نحذف أي نظام). */
const SVE_ON=(()=>{ try{ const q=new URLSearchParams(location.search).get("sve"); if(q==="0") localStorage.setItem("b6s_sve","0"); if(q==="1") localStorage.removeItem("b6s_sve"); return localStorage.getItem("b6s_sve")!=="0" }catch(e){ return true } })();
const SVE={tab:"design",hideL:false,hideR:false,bounds:false,bg:"game",zoom:0,anim:false,lockAR:false,q:"",cat:"",fold:{},ctx:null,lastTab:{},colorFor:null};
const SVED={lid:null,live:null,draft:null,hist:[],fut:[],last:null,lastT:0,mute:false};
const SVESEL=new Set();
const sveK=l=>({widgets:l.widgets,scene:l.scene,canvas:l.canvas,cw:l.cw,ch:l.ch});
const sveJ=l=>JSON.stringify(sveK(l));
const sveClone=o=>JSON.parse(JSON.stringify(o));
const sveActive=()=>SVE_ON&&S.page==="studio"&&SVED.draft&&L()===SVED.draft;
const sveDirty=()=>!!(SVED.draft&&SVED.live&&sveJ(SVED.draft)!==sveJ(SVED.live));
const sveSelW=()=>L().widgets.filter(w=>SVESEL.has(w.id));
const svePrim=()=>L().widgets.find(w=>w.id===S.sel)||null;
const sveR=v=>Math.round(v*10000)/10000;

/* ---------- المسودة: فصلها عن البث ---------- */
/** دمج ثلاثي آمن: تعديلات المحرر فوق آخر نسخة منشورة، مع الإبقاء على ما تغيّر في الصفحات الأخرى */
function sveMerge(base,live,draft){ const J=JSON.stringify, out=sveClone(live);
 for(const k of ["scene","canvas","cw","ch"]) if(J(draft[k])!==J(base[k])) out[k]=sveClone(draft[k]);
 const B=new Map((base.widgets||[]).map(w=>[w.id,w])), Lv=new Map((live.widgets||[]).map(w=>[w.id,w])), D=new Map((draft.widgets||[]).map(w=>[w.id,w])), res=[];
 for(const w of live.widgets||[]){ const b=B.get(w.id), d=D.get(w.id);
  if(!b){ res.push(sveClone(w)); continue } if(!d){ if(J(w)===J(b)) continue; res.push(sveClone(w)); continue }
  const m=sveClone(w); for(const k of new Set([...Object.keys(b),...Object.keys(d)])) if(J(d[k])!==J(b[k])){ if(d[k]===undefined) delete m[k]; else m[k]=sveClone(d[k]) } res.push(m) }
 for(const d of draft.widgets||[]) if(!B.has(d.id)&&!Lv.has(d.id)) res.push(sveClone(d));
 out.widgets=res; return out }
function sveStored(id){ try{ return JSON.parse(localStorage.getItem("b6s_sve_"+id)||"null") }catch(_){ return null } }
function sveEnter(){ const l=L(); if(!l) return; if(SVED.draft&&SVED.lid===l.id&&l===SVED.draft) return;
 if(SVED.draft&&SVED.lid!==l.id) sveExit();
 const i=S.layouts.indexOf(l); let draft=sveClone(l), restored=false; const a=sveStored(l.id);
 if(a&&a.d){ const base=a.b||sveK(l); const m=sveMerge(base,sveK(l),a.d); if(JSON.stringify(sveK(m))!==sveJ(l)){ Object.assign(draft,sveClone(sveK(m))); restored=true } }
 SVED.lid=l.id; SVED.live=l; SVED.draft=draft; SVED.base=sveK(sveClone(l)); SVED.hist=[]; SVED.fut=[]; SVED.last=sveJ(draft); SVED.lastT=0; S.layouts[i]=draft;
 if(restored) setTimeout(()=>toast("📝 رجعت مسودتك غير المنشورة (مدموجة مع آخر التغييرات) — «تطبيق على البث» لنشرها أو «تجاهل»"),400) }
function sveExit(){ if(!SVED.draft) return; const dirty=sveDirty(); if(dirty) sveAutosave(); const lid=SVED.lid; const i=S.layouts.indexOf(SVED.draft); if(dirty) setTimeout(()=>sveLeaveNote(lid),350); if(i>=0){ SVED.live.name=SVED.draft.name; S.layouts[i]=SVED.live } SVED.draft=null; SVED.live=null; SVED.lid=null; SVESEL.clear() }
function sveLeaveNote(lid){ document.querySelectorAll(".sve-note-f").forEach(x=>x.remove()); if(S.page==="studio") return; const n=document.createElement("div"); n.className="sve-note-f";
 n.style.cssText="position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;gap:10px;align-items:center;background:#121620;border:1px solid #3a3320;color:#f5e3bd;font:500 13px 'IBM Plex Sans Arabic';padding:10px 14px;border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.5);direction:rtl;max-width:92vw;flex-wrap:wrap";
 n.innerHTML=`<span>📝 عندك تعديلات على شاشة البث ما وصلت للبث بعد (محفوظة كمسودة)</span><button style="background:#3a78ec;color:#fff;border:0;border-radius:9px;padding:6px 12px;font:600 12.5px inherit;cursor:pointer" data-svenote="apply">تطبيق على البث</button><button style="background:#1c2332;color:#e8ecf4;border:1px solid #2c3445;border-radius:9px;padding:6px 12px;font:inherit;cursor:pointer" data-svenote="back">رجوع للمحرر</button><button style="background:none;border:0;color:#8b94a7;cursor:pointer;font-size:16px" data-svenote="x">×</button>`;
 (document.getElementById("root")||document.body).appendChild(n); n.addEventListener("click",e=>{ const b=e.target.closest("[data-svenote]"); if(!b) return; const k=b.dataset.svenote; n.remove(); if(k==="apply") sveApplyStored(lid); if(k==="back"){ if(S.active!==lid&&S.layouts.some(l=>l.id===lid)) S.active=lid; go("studio") } }); setTimeout(()=>n.remove(),15000) }
/** تطبيق مسودة محفوظة من خارج المحرر (نفس الدمج الآمن) */
function sveApplyStored(lid){ const live=S.layouts.find(l=>l.id===lid), a=sveStored(lid); if(!live||!a||!a.d) return; const m=sveMerge(a.b||sveK(live),sveK(live),a.d);
 try{ const V=sveVersions(lid); V.unshift({at:Date.now(),d:sveK(sveClone(live)),n:live.widgets.length}); localStorage.setItem("b6s_svev_"+lid,JSON.stringify(V.slice(0,15))) }catch(_){}
 for(const k of ["widgets","scene","canvas","cw","ch"]){ if(m[k]===undefined) delete live[k]; else live[k]=m[k] } try{ localStorage.removeItem("b6s_sve_"+lid) }catch(_){}
 const act=S.active; S.active=lid; try{ pushLayout() } finally { S.active=act } save(); toast("✅ تم تطبيق تعديلات شاشة البث — نفس الرابط تحدّث"); if(S.page!=="studio") renderPage(true) }
function sveMapLayouts(arr){ return (arr||[]).map(l=>SVED.draft&&l===SVED.draft?{...SVED.live,name:l.name}:l) }
if(SVE_ON){
 if(CFG&&typeof CFG.persist==="function"){ const p0=CFG.persist.bind(CFG); CFG.persist=p=>p0(p&&p.layouts?{...p,layouts:sveMapLayouts(p.layouts)}:p) }
 const ls0=ls; ls=function(k,v){ if(k==="arsh.app"&&v&&v.layouts) v={...v,layouts:sveMapLayouts(v.layouts)}; return ls0(k,v) };
 const push0=pushLayout; pushLayout=function(){ if(sveActive()){ sveTrack(); sveAutosave(); sveStatus(); return } return push0.apply(this,arguments) };
 window.__svePush0=push0;
 const go0=go; go=function(p,...a){ if(S.page==="studio"&&p!=="studio"&&SVED.draft){ sveExit() } return go0(p,...a) };
}
function sveAutosave(){ const d=SVED.draft; if(!d) return; try{ if(sveDirty()) localStorage.setItem("b6s_sve_"+d.id,JSON.stringify({at:Date.now(),b:SVED.base||sveK(SVED.live),d:sveK(d)})); else localStorage.removeItem("b6s_sve_"+d.id) }catch(_){} }
function sveTrack(){ if(SVED.mute||!SVED.draft) return; const cur=sveJ(SVED.draft); if(cur===SVED.last) return; const now=Date.now();
 if(now-SVED.lastT>500||!SVED.hist.length){ SVED.hist.push(SVED.last); if(SVED.hist.length>100) SVED.hist.shift() } SVED.last=cur; SVED.lastT=now; SVED.fut=[]; sveToolsState() }
function sveRestore(st){ const o=JSON.parse(st), d=SVED.draft; ["widgets","scene","canvas","cw","ch"].forEach(k=>{ if(o[k]===undefined) delete d[k]; else d[k]=o[k] }); SVED.last=st; SVED.lastT=0;
 [...SVESEL].forEach(id=>{ if(!d.widgets.some(w=>w.id===id)) SVESEL.delete(id) }); if(!d.widgets.some(w=>w.id===S.sel)) S.sel=null; SVED.mute=true; try{ save(); pushLayout() }finally{ SVED.mute=false } sveAutosave(); renderPage(true) }
function sveUndo(){ const p=SVED.hist.pop(); if(!p) return; SVED.fut.push(SVED.last); sveRestore(p) }
function sveRedo(){ const n=SVED.fut.pop(); if(!n) return; SVED.hist.push(SVED.last); sveRestore(n) }
function sveVersions(id){ try{ return JSON.parse(localStorage.getItem("b6s_svev_"+id)||"[]") }catch(_){ return [] } }
function sveApply(){ const d=SVED.draft, live=SVED.live; if(!d||!live) return; if(!sveDirty()) return toast("كل شي منشور — ما فيه تعديلات جديدة");
 try{ const V=sveVersions(live.id); V.unshift({at:Date.now(),d:sveK(sveClone(live)),n:live.widgets.length}); localStorage.setItem("b6s_svev_"+live.id,JSON.stringify(V.slice(0,15))) }catch(_){}
 const id=live.id; Object.keys(live).forEach(k=>delete live[k]); Object.assign(live,sveClone(d),{id});
 const i=S.layouts.indexOf(d); S.layouts[i]=live; try{ window.__svePush0() } finally { S.layouts[i]=d } SVED.base=sveK(sveClone(live)); save(); sveAutosave(); sveStatus(); toast("✅ تم تطبيق التعديلات على البث — نفس الرابط تحدّث") }
function sveDiscard(){ if(!SVED.draft||!sveDirty()) return; const m=modal(`<h3>تجاهل التعديلات غير المنشورة؟</h3><p class="mut">بترجع الشاشة لآخر نسخة منشورة في البث. (تقدر تتراجع بعدها بـ Ctrl+Z)</p><div class="row" style="justify-content:flex-end;gap:8px"><button class="btn" data-close>إلغاء</button><button class="btn dng" data-svediscok>تجاهل التعديلات</button></div>`);
 m.querySelector("[data-svediscok]").onclick=()=>{ m.remove(); SVED.hist.push(SVED.last); sveRestore(sveJ(SVED.live)) } }

/* ---------- الأيقونات (خط موحد) ---------- */
const SVE_IC={layers:'<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',eyeoff:'<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-3.2 4.2M6.6 6.6A18 18 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 4.4-1"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',unlock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',bounds:'<rect x="4" y="4" width="16" height="16" rx="1" stroke-dasharray="3 3"/>',safe:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/>',play:'<path d="M7 5l12 7-12 7z"/>',test:'<path d="M9 3h6M10 3v6L5 19a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/>',link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',panelR:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',panelL:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',wand:'<path d="M5 19L17 7M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 11l.7 1.3L21 13l-1.3.7L19 15l-.7-1.3L17 13l1.3-.7z"/>',brand:'<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="15.5" cy="10" r="1.3"/><path d="M12 21a3 3 0 0 1 0-6h1.5a2 2 0 0 0 0-4"/>',rot:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',check:'<path d="M5 12l5 5L20 7"/>',dots:'<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',star:'<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',grip:'<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',alL:'<path d="M4 3v18M8 7h12v4H8zM8 14h7v4H8z"/>',alC:'<path d="M12 3v18M6 7h12v4H6zM8 14h8v4H8z"/>',alR:'<path d="M20 3v18M4 7h12v4H4zM9 14h7v4H9z"/>',alT:'<path d="M3 4h18M7 8v12h4V8zM14 8v7h4V8z"/>',alM:'<path d="M3 12h18M7 6v12h4V6zM14 8v8h4V8z"/>',alB:'<path d="M3 20h18M7 4v12h4V4zM14 9v7h4V9z"/>',disH:'<path d="M4 4v16M20 4v16M9 8h6v8H9z"/>',disV:'<path d="M4 4h16M4 20h16M8 9h8v6H8z"/>',group:'<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><path d="M11 7h4a2 2 0 0 1 2 2v4"/>',front:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>',back:'<rect x="4" y="4" width="12" height="12" rx="2" stroke-dasharray="3 2"/><rect x="8" y="8" width="12" height="12" rx="2"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><circle cx="12" cy="17.2" r=".6"/>',arrange:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="4" rx="1"/><rect x="14" y="10" width="7" height="11" rx="1"/><rect x="3" y="13" width="7" height="8" rx="1"/>'};
const sveI=(k,c)=>`<svg class="svi ${c||""}" viewBox="0 0 24 24" aria-hidden="true">${SVE_IC[k]||""}</svg>`;

/* ---------- تصنيف التصاميم بصور ---------- */
const SVE_CATS=[["basic","Basic","بسيط وشفاف"],["luxury","Luxury","فاخر"],["gaming","Gaming","قيمنق"],["glass","Glass","زجاجي"],["chrome","Chrome","كرومي"],["minimal","Minimal","احترافي وهادئ"],["neon","Neon","نيون"],["cinematic","Cinematic","سينمائي"]];
const SVE_CAT_RX=[["neon",/neon|glow|cyber|nyan|laser|نيون|توهج|electric|synth|vapor|rgb/i],["luxury",/gold|royal|lux|crown|king|queen|vip|diamond|ذهب|ملك|فاخر|امبراط|sultan|emperor|premium|velvet|halo|majest/i],["glass",/glass|crystal|frost|ice|زجاج|كريست|clear|aqua|bubble|cloud/i],["chrome",/chrome|metal|silver|steel|platinum|titan|كروم|فض|معدن|mirror|carbon/i],["gaming",/game|gaming|esport|pixel|arcade|fire|battle|war|cod|pubg|قيمنق|لعب|نار|hud|fps|strike|racer|rank|arena/i],["cinematic",/cine|film|movie|epic|drama|سينما|ticker|ribbon|lower|banner|story|scroll|night|sky|space/i],["basic",/basic|simple|plain|clean|transparent|alpha|text|بسيط|شفاف|lite|light|default|classic|mini\b|tiny/i],["minimal",/minimal|line|flat|soft|calm|pro\b|modern|هادئ|sleek|slim|elegant|outline|card/i]];
function sveCatOf(d){ const s=[d.id,d.name,d.n,d.ar,d.desc,d.cat,d.grp,d.style].filter(Boolean).join(" "); for(const [k,rx] of SVE_CAT_RX) if(rx.test(s)) return k; return "minimal" }
function sveDesigns(w){ try{ const t=TYPES[w.type]||{}; if(t.lbar&&typeof LB_DESIGNS6!=="undefined") return LB_DESIGNS6.map(d=>({id:d.id,name:d.name,cat:d.cat})); if(t.ath&&typeof ATH_DESIGNS!=="undefined") return ATH_DESIGNS.map(d=>({id:d.id,name:d.name||d.ar||d.id})); const sp={nowplay:typeof NP_DESIGNS!=="undefined"&&NP_DESIGNS,uchat:typeof UC_DESIGNS!=="undefined"&&UC_DESIGNS,duration:typeof DU_DESIGNS!=="undefined"&&DU_DESIGNS}[w.type]; if(sp) return sp.map(d=>({id:d.id,name:d.name||d.ar||d.id,desc:d.ar})); if(dKind(w)==="board"&&!t.board) return []; const L0=designsOf(w)||[]; return L0.map(d=>({id:d.id,name:d.name||d.n||d.id,n:d.n,desc:d.desc,cat:d.cat,grp:d.grp})) }catch(_){ return [] } }
const sveDKey=w=>(TYPES[w.type]||{}).lbar?"lbDesign":(TYPES[w.type]||{}).ath?"athDesign":"design";

/* ---------- الألوان: مؤخراً، المفضلة، الاقتراح التلقائي ---------- */
const sveLS=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||"null")||d }catch(_){ return d } };
const sveLSet=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)) }catch(_){} };
function sveRecent(c){ if(!/^#[0-9a-f]{6}$/i.test(c||"")) return; const r=sveLS("b6s_sve_recent",[]).filter(x=>x.toLowerCase()!==c.toLowerCase()); r.unshift(c); sveLSet("b6s_sve_recent",r.slice(0,14)) }
function sveHsl(hex){ const n=parseInt(String(hex).slice(1),16); let r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255; const mx=Math.max(r,g,b),mn=Math.min(r,g,b); let h=0,s=0,l=(mx+mn)/2; if(mx!==mn){ const d=mx-mn; s=l>.5?d/(2-mx-mn):d/(mx+mn); h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4; h*=60 } return [h,s,l] }
function sveHex(h,s,l){ h=((h%360)+360)%360; s=Math.max(0,Math.min(1,s)); l=Math.max(0,Math.min(1,l)); const k=n=>(n+h/30)%12, a=s*Math.min(l,1-l), f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1))); return "#"+[f(0),f(8),f(4)].map(x=>Math.round(x*255).toString(16).padStart(2,"0")).join("") }
function sveSuggest(hex){ if(!/^#[0-9a-f]{6}$/i.test(hex||"")) hex="#4c8dff"; const [h,s,l]=sveHsl(hex); return [sveHex(h+180,s,l),sveHex(h+30,s,l),sveHex(h-30,s,l),sveHex(h+120,s,l),sveHex(h,s,Math.min(.92,l+.22)),sveHex(h,s,Math.max(.1,l-.22)),sveHex(h,s*.25,.94),sveHex(h,s*.4,.1)] }
const sveRgb=h=>{ const n=parseInt(String(h).slice(1),16); return [n>>16&255,n>>8&255,n&255] };
const sveToHex=(r,g,b)=>"#"+[r,g,b].map(x=>Math.max(0,Math.min(255,Math.round(+x||0))).toString(16).padStart(2,"0")).join("");
function sveParseColor(v){ v=String(v||"").trim(); if(/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase(); if(/^#[0-9a-f]{3}$/i.test(v)) return "#"+v.slice(1).split("").map(c=>c+c).join("").toLowerCase(); const m=/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(v); if(m) return sveToHex(m[1],m[2],m[3]); return null }

/* ---------- هوية البث الموحدة ---------- */
function sveBrand(){ return S.settings.sveBrand||(S.settings.sveBrand={p:"#4c8dff",s:"#c9a24a",t:"#ffffff",b:"#0b0f17"}) }
function sveBrandApply(ws,B){ let n=0; for(const w of ws){ const t=TYPES[w.type]||{}; w.acc=B.p; w.tx=B.t;
  if(w.type==="lb"){ w.rankColors=[B.p,B.s,sveHex(sveHsl(B.s)[0],sveHsl(B.s)[1],Math.max(.2,sveHsl(B.s)[2]-.15)),B.t,B.t] }
  if(w.type==="subathon"){ w.stNum=B.p; w.stFr=B.s; w.stLn=B.p; if(w.stBg) w.stBg=B.b }
  if(t.lbar){ Object.assign(w,{lbAccent:B.p,lbAmtC:B.p,lbIconC:B.p,lbNameC:B.t,lbTitleC:B.t,lbBg:B.b,lbBorderC:B.s,lbGlowC:B.p}) }
  if(t.ath){ w.athAcc=B.p; w.athTx=B.t }
  if(w.sveBg) w.sveBg=B.b; if(w.sveBd) w.sveBd=B.s; if(w.sveGlow) w.sveGlow=B.p; n++ } return n }

/* ---------- الواجهة ---------- */
const SVE_CSS=`
.sve{--e0:#07090d;--e1:#0d1016;--e2:#12161e;--e3:#181d27;--el:#222836;--el2:#2c3445;--et:#e8ecf4;--em:#8b94a7;--ea:#4c8dff;--ea2:#2f6fe8;--eg:#e3bd72;--ok:#34d399;--warn:#f2b34b;font-family:'IBM Plex Sans Arabic',system-ui,sans-serif;color:var(--et);display:flex;flex-direction:column;gap:10px;min-width:0}
.sve .svi{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}
.sve-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--e1);border:1px solid var(--el);border-radius:14px;padding:7px 8px}
.sve-top .sp{flex:1}.sve-sep{width:1px;height:22px;background:var(--el);margin:0 2px}
.sve-ib{width:34px;height:34px;display:inline-grid;place-items:center;border-radius:9px;border:1px solid transparent;background:none;color:var(--em);cursor:pointer;position:relative}.sve-ib:hover{background:var(--e3);color:var(--et)}.sve-ib.on{background:#16233d;color:#9cc0ff;border-color:#24406f}.sve-ib:disabled{opacity:.3;cursor:default;background:none}
.sve-ib[data-tip]:hover::after{content:attr(data-tip);position:absolute;top:calc(100% + 6px);left:50%;transform:translateX(-50%);white-space:nowrap;font-size:11px;background:#000;color:#fff;padding:4px 8px;border-radius:6px;z-index:40;pointer-events:none}
.sve-seg{display:inline-flex;padding:3px;border-radius:10px;background:var(--e0);border:1px solid var(--el)}.sve-seg button{border:0;background:none;color:var(--em);padding:5px 10px;border-radius:7px;font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap}.sve-seg button.on{background:var(--e3);color:var(--et);box-shadow:0 1px 0 rgba(255,255,255,.04) inset}
.sve-sel{background:var(--e0);border:1px solid var(--el);color:var(--et);border-radius:9px;padding:6px 8px;font:inherit;font-size:13px;max-width:180px}
.sve-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:10px;border:1px solid var(--el);background:var(--e2);color:var(--et);font:inherit;font-size:13px;cursor:pointer;white-space:nowrap}.sve-btn:hover{border-color:var(--el2);background:var(--e3)}
.sve-btn.pri{background:linear-gradient(180deg,#5596ff,#3a78ec);border-color:#3a78ec;color:#fff;font-weight:600}.sve-btn.pri:disabled{opacity:.45;cursor:default;filter:saturate(.4)}.sve-btn.ghost{background:none}.sve-btn.dng{color:#fca5a5}.sve-btn.sm{padding:5px 9px;font-size:12px}
.sve-st{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--em);padding:0 6px}.sve-st i{width:7px;height:7px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 3px rgba(52,211,153,.15)}.sve-st.dirty i{background:var(--warn);box-shadow:0 0 0 3px rgba(242,179,75,.18)}.sve-st.dirty{color:#f5d29a}
.sve-body{display:grid;grid-template-areas:"lay mid set";grid-template-columns:272px minmax(0,1fr) 348px;gap:10px;align-items:start;min-height:0}
.sve.hideR .sve-body{grid-template-columns:0 minmax(0,1fr) 348px}.sve.hideL .sve-body{grid-template-columns:272px minmax(0,1fr) 0}.sve.hideL.hideR .sve-body{grid-template-columns:0 minmax(0,1fr) 0}
.sve.hideR .sve-lay,.sve.hideL .sve-set{display:none}
.sve-lay{grid-area:lay}.sve-mid{grid-area:mid}.sve-set{grid-area:set}.sve-pan{background:var(--e1);border:1px solid var(--el);border-radius:14px;display:flex;flex-direction:column;min-width:0;max-height:calc(100vh - 150px);position:sticky;top:8px;overflow:hidden}
.sve-ph,.sve-tabs,.sve-srch,.sve-add{flex:none}.sve-dim{font:600 11.5px 'Changa';color:var(--em);padding:0 4px}.sve-ph{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--el);font-weight:600;font-size:13.5px}.sve-ph .sp{flex:1}.sve-ph small{color:var(--em);font-weight:500}
.sve-pb{overflow:auto;padding:10px 12px;flex:1;min-height:0}
.sve-srch{display:flex;align-items:center;gap:6px;background:var(--e0);border:1px solid var(--el);border-radius:9px;padding:0 8px;margin:8px 10px 4px;color:var(--em)}.sve-srch input{flex:1;background:none;border:0;color:var(--et);font:inherit;font-size:13px;padding:7px 0;outline:none;min-width:0}
.sve-lys{padding:4px 6px 10px;overflow:auto;flex:1;min-height:0}
.sve-ly{display:flex;align-items:center;gap:7px;padding:5px 6px;border-radius:9px;cursor:pointer;border:1px solid transparent;user-select:none}.sve-ly:hover{background:var(--e2)}.sve-ly.on{background:#132139;border-color:#22406f}.sve-ly.drop{box-shadow:0 -2px 0 var(--ea) inset}.sve-ly.off .sve-lyn{opacity:.45}
.sve-ly .grip{color:#4a5368;cursor:grab;display:grid}.sve-ly .grip .svi{width:14px;height:14px}
.sve-th{width:46px;height:30px;border-radius:6px;background:#0a0c11 repeating-conic-gradient(#10131a 0 25%,#0a0c11 0 50%) 0 0/8px 8px;flex:none;position:relative;overflow:hidden;border:1px solid var(--el)}.sve-th *{animation-play-state:paused!important}
.sve-lyn{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}.sve-lyn b{font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sve-lyn small{font-size:10.5px;color:var(--em);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sve-ly .ic{width:26px;height:26px;display:grid;place-items:center;border-radius:7px;color:#5f687c;border:0;background:none;cursor:pointer;opacity:0}.sve-ly:hover .ic,.sve-ly .ic.act{opacity:1}.sve-ly .ic.act{color:#f2b34b}.sve-ly .ic:hover{background:var(--e3);color:var(--et)}.sve-ly .ic .svi{width:15px;height:15px}
.sve-fd{margin:4px 0}.sve-fdh{display:flex;align-items:center;gap:6px;padding:6px;border-radius:9px;font-size:12px;color:#b7c0d2;cursor:pointer}.sve-fdh:hover{background:var(--e2)}.sve-fdh .svi{width:15px;height:15px;color:#c9a24a}.sve-fdh .car{transition:.15s;color:var(--em)}.sve-fd.closed .car{rotate:90deg}.sve-fd.closed .sve-fdb{display:none}.sve-fdb{padding-right:12px;border-right:1px dashed var(--el);margin-right:12px}
.sve-add{margin:6px 10px 10px;display:flex;gap:6px}.sve-add select{flex:1;max-width:none}
.sve-mid{display:flex;flex-direction:column;gap:8px;min-width:0}
.sve-stw{position:relative;border-radius:16px;border:1px solid var(--el);background:#05070a;overflow:hidden;display:grid;place-items:center;min-height:420px}
.sve-stw.bg-black{background:#000}.sve-stw.bg-alpha{background:#0a0c11 repeating-conic-gradient(#12151d 0 25%,#0a0c11 0 50%) 0 0/22px 22px}
.sve-stw.bg-black .s14-mock,.sve-stw.bg-alpha .s14-mock{display:none}
.sve-outer{position:relative}
.sve-stage{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;background:none!important;box-shadow:0 0 0 1px rgba(255,255,255,.06)}
.sve-stage .wd.sel{outline:none}.sve-stage .rh,.sve-stage .lockb{display:none!important}.sve-stage .wd{cursor:move}.sve-stage .wd.locked{cursor:default}
.sve-stage .wd.hid{opacity:.25!important;outline:2px dashed rgba(255,255,255,.35)}
.sve-stw.bounds .sve-stage .wd{outline:calc(1.5px * var(--inv,1)) dashed rgba(124,170,255,.55);outline-offset:0}
.sve-selb{position:absolute;pointer-events:none;z-index:9000;outline:calc(2px * var(--inv,1)) solid var(--ea);box-shadow:0 0 0 calc(4px * var(--inv,1)) rgba(76,141,255,.18)}
.sve-selb.multi{outline-style:dashed}
.sve-h{position:absolute;width:calc(13px * var(--inv,1));height:calc(13px * var(--inv,1));background:#fff;border:calc(2px * var(--inv,1)) solid var(--ea);border-radius:calc(4px * var(--inv,1));pointer-events:auto;transform:translate(-50%,-50%)}
.sve-h[data-h=nw]{left:0;top:0;cursor:nwse-resize}.sve-h[data-h=ne]{left:100%;top:0;cursor:nesw-resize}.sve-h[data-h=sw]{left:0;top:100%;cursor:nesw-resize}.sve-h[data-h=se]{left:100%;top:100%;cursor:nwse-resize}
.sve-h[data-h=n]{left:50%;top:0;cursor:ns-resize}.sve-h[data-h=s]{left:50%;top:100%;cursor:ns-resize}.sve-h[data-h=w]{left:0;top:50%;cursor:ew-resize}.sve-h[data-h=e]{left:100%;top:50%;cursor:ew-resize}
.sve-h[data-h=rot]{left:50%;top:calc(-34px * var(--inv,1));border-radius:50%;cursor:grab;background:var(--ea);border-color:#fff}
.sve-rotl{position:absolute;left:50%;top:calc(-28px * var(--inv,1));width:calc(2px * var(--inv,1));height:calc(28px * var(--inv,1));background:var(--ea);transform:translateX(-50%)}
.sve-tag{position:absolute;top:100%;left:50%;transform:translate(-50%,calc(8px * var(--inv,1))) scale(var(--inv,1));transform-origin:top center;background:var(--ea);color:#fff;font:600 11px 'Changa';padding:2px 7px;border-radius:6px;white-space:nowrap;direction:ltr}
.sve-gd{position:absolute;z-index:8999;pointer-events:none;background:#ff4fa3}.sve-gd.v{width:calc(1.5px * var(--inv,1));top:0;bottom:0}.sve-gd.h{height:calc(1.5px * var(--inv,1));left:0;right:0}
.sve-gap{position:absolute;z-index:8999;pointer-events:none;background:rgba(255,79,163,.18);border:calc(1px * var(--inv,1)) dashed #ff4fa3}
.sve-mq{position:absolute;z-index:9001;border:calc(1.5px * var(--inv,1)) solid var(--ea);background:rgba(76,141,255,.12);pointer-events:none}
.sve-sbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--em)}.sve-sbar .sp{flex:1}
.sve-test{display:flex;gap:6px;flex-wrap:wrap;align-items:center;background:linear-gradient(180deg,#141a10,#0f140c);border:1px solid #2c3b1f;border-radius:12px;padding:8px}.sve-test b{font-size:12px;color:#bfe49a;margin-left:4px}.sve-test .sve-btn{background:#182312;border-color:#2d421f}
.sve-real{background:var(--e1);border:1px solid var(--el);border-radius:12px;padding:6px 10px;font-size:12px;color:var(--em)}.sve-real summary{cursor:pointer;padding:4px 0}.sve-real .testbar{margin-top:6px;background:none;border:0;padding:0}.sve-real .btn{font-size:11.5px}
.sve-s14 .btn{background:var(--e2)!important;border:1px solid var(--el)!important;color:var(--et)!important;box-shadow:none!important;background-image:none!important;font-size:11.5px!important}.sve-s14 .btn.on,.sve-s14 .btn.pri{background:#16233d!important;border-color:#24406f!important;color:#a9c8ff!important}.sve-s14{background:none!important;border:0!important;padding:0!important;box-shadow:none!important}.sve-s14 .s14-tabs{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px}.sve-s14 .note,.sve-s14 .s14-rr{background:var(--e0);border-color:var(--el)}
.sve-tabs{display:flex;gap:2px;padding:6px 8px 0;border-bottom:1px solid var(--el);overflow-x:auto}.sve-tabs button{flex:none;border:0;background:none;color:var(--em);font:inherit;font-size:12.5px;padding:8px 9px;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px}.sve-tabs button.on{color:var(--et);border-bottom-color:var(--ea)}
.sve-sec{padding:10px 0;border-top:1px solid #1a1f2a}.sve-sec:first-child{border-top:0;padding-top:2px}.sve-sec>h4{margin:0 0 8px;font-size:12.5px;font-weight:600;color:#cfd6e4;display:flex;align-items:center;gap:6px}.sve-sec>h4 .sp{flex:1}.sve-sec>h4 small{color:var(--em);font-weight:500}
.sve-row{display:grid;grid-template-columns:96px minmax(0,1fr) auto;gap:8px;align-items:center;margin:6px 0;font-size:12.5px;color:#b9c1d1}
.sve-row input[type=range]{width:100%;accent-color:var(--ea)}.sve-row b{font:600 11.5px 'Changa';color:var(--et);min-width:40px;text-align:center}
.sve-num{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.sve-num label{display:flex;align-items:center;gap:6px;background:var(--e0);border:1px solid var(--el);border-radius:9px;padding:0 8px;font-size:11px;color:var(--em)}.sve-num input{flex:1;min-width:0;background:none;border:0;color:var(--et);font:600 12.5px 'Changa';padding:7px 0;outline:none;direction:ltr;text-align:left}
.sve-sw{display:flex;align-items:center;gap:8px;margin:6px 0;font-size:12.5px;color:#b9c1d1}.sve-sw .sp{flex:1}
.sve-chip{width:30px;height:24px;border-radius:7px;border:1px solid rgba(255,255,255,.14);cursor:pointer;background-clip:padding-box;position:relative;padding:0}.sve-chip.none{background:repeating-linear-gradient(45deg,#2a3140 0 4px,#171b24 4px 8px)}
.sve-tg{position:relative;width:34px;height:20px;flex:none}.sve-tg input{opacity:0;position:absolute;inset:0;margin:0;cursor:pointer;z-index:1}.sve-tg i{position:absolute;inset:0;border-radius:99px;background:#2b3343;transition:.18s;pointer-events:none}.sve-tg i::after{content:"";position:absolute;top:3px;right:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:.18s}.sve-tg input:checked+i{background:var(--ea)}.sve-tg input:checked+i::after{right:17px}
.sve-cats{display:flex;gap:5px;overflow-x:auto;padding-bottom:6px;margin-bottom:6px}.sve-cats button{flex:none;padding:4px 9px;border-radius:99px;border:1px solid var(--el);background:var(--e0);color:var(--em);font:inherit;font-size:11.5px;cursor:pointer}.sve-cats button.on{color:#fff;border-color:var(--ea);background:#13213f}
.sve-dg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.sve-dc{border-radius:11px;border:1px solid var(--el);background:var(--e0);overflow:hidden;cursor:pointer;position:relative}.sve-dc.on{border-color:var(--ea);box-shadow:0 0 0 1px var(--ea)}.sve-dc:hover{border-color:var(--el2)}
.sve-dc .pv{position:relative;aspect-ratio:1.45;background:#080a0f repeating-conic-gradient(#0d1016 0 25%,#080a0f 0 50%) 0 0/12px 12px;overflow:hidden}
.sve-dc .nm{padding:5px 7px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#c5ccda}.sve-dc .ct{position:absolute;top:5px;right:5px;font:600 9px 'Changa';padding:1px 6px;border-radius:5px;background:rgba(0,0,0,.6);color:#cbd5e1;z-index:2;letter-spacing:.3px}
.sve-mo{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.sve-mo button{padding:7px 4px;border-radius:9px;border:1px solid var(--el);background:var(--e0);color:var(--et);font:inherit;font-size:11.5px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:5px}.sve-mo button.on{border-color:var(--ea);background:#13213f}
.sve-mo .dm{width:44px;height:16px;border-radius:5px;background:#1a2234;position:relative;overflow:hidden}.sve-mo .dm i{position:absolute;inset:3px 7px;border-radius:3px;background:#8ab4ff}
.sve-mo button:hover .dm i{animation:.95s cubic-bezier(.2,.8,.2,1) both}
.sve-mo [data-v=fade]:hover .dm i{animation-name:svmFade}.sve-mo [data-v=up]:hover .dm i{animation-name:svmUp}.sve-mo [data-v=down]:hover .dm i{animation-name:svmDown}.sve-mo [data-v=slideR]:hover .dm i{animation-name:svmR}.sve-mo [data-v=slideL]:hover .dm i{animation-name:svmL}.sve-mo [data-v=zoom]:hover .dm i{animation-name:svmZoom}.sve-mo [data-v=pop]:hover .dm i{animation-name:svmPop}.sve-mo [data-v=blur]:hover .dm i{animation-name:svmBlur}.sve-mo [data-v=flip]:hover .dm i{animation-name:svmFlip}
.sve-mo [data-svemo=sveOut]:hover .dm i{animation-direction:reverse}
.sve-mo [data-svemo=sveLoop][data-v=float]:hover .dm i{animation:svmFloat 1.4s ease-in-out infinite}.sve-mo [data-svemo=sveLoop][data-v=pulse]:hover .dm i{animation:svmPulse 1s ease-in-out infinite}.sve-mo [data-svemo=sveLoop][data-v=breathe]:hover .dm i{animation:svmBreathe 1.4s ease-in-out infinite}.sve-mo [data-svemo=sveLoop][data-v=shake]:hover .dm i{animation:svmShake .8s ease-in-out infinite}.sve-mo [data-svemo=sveLoop][data-v=beat]:hover .dm i{animation:svmBeat 1s ease-in-out infinite}
@keyframes svmFade{from{opacity:0}}@keyframes svmUp{from{opacity:0;translate:0 120%}}@keyframes svmDown{from{opacity:0;translate:0 -120%}}@keyframes svmR{from{opacity:0;translate:120% 0}}@keyframes svmL{from{opacity:0;translate:-120% 0}}@keyframes svmZoom{from{opacity:0;scale:.3}}@keyframes svmPop{0%{opacity:0;scale:.2}70%{opacity:1;scale:1.15}}@keyframes svmBlur{from{opacity:0;filter:blur(5px)}}@keyframes svmFlip{from{opacity:0;transform:perspective(60px) rotateX(80deg)}}
@keyframes svmFloat{50%{translate:0 -3px}}@keyframes svmPulse{50%{scale:1.15}}@keyframes svmBreathe{50%{filter:brightness(1.7)}}@keyframes svmShake{25%{translate:-2px 0}75%{translate:2px 0}}@keyframes svmBeat{15%{scale:1.2}30%{scale:.95}45%{scale:1.12}}
.sve-leg .btn{background:var(--e2)!important;border:1px solid var(--el)!important;color:var(--et)!important;box-shadow:none!important;font-size:12px!important;padding:6px 10px!important;border-radius:9px!important;background-image:none!important}.sve-leg .btn.pri,.sve-leg .btn.on{background:#16233d!important;border-color:#24406f!important;color:#a9c8ff!important}
.sve-leg .card,.sve-leg [class*=card]{background:var(--e0)!important;border-color:var(--el)!important;box-shadow:none!important}.sve-leg h3,.sve-leg h4{color:#cfd6e4}.sve-leg .note{background:var(--e0);border-color:var(--el)}
.sve-pos{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;width:110px}.sve-pos button{aspect-ratio:1.4;border-radius:6px;border:1px solid var(--el);background:var(--e0);cursor:pointer;position:relative}.sve-pos button::after{content:"";position:absolute;width:8px;height:8px;border-radius:2px;background:#5b6478;left:50%;top:50%;transform:translate(-50%,-50%)}.sve-pos button.on::after{background:var(--ea)}
.sve-al{display:flex;gap:3px;flex-wrap:wrap}
.sve-empty{text-align:center;padding:26px 14px;color:var(--em);font-size:13px;line-height:1.9}
.sve-note{font-size:11.5px;color:var(--em);line-height:1.8;margin:6px 0}
.sve-leg .fld{margin-bottom:10px}.sve-leg .fld label{font-size:12px;color:#b9c1d1}.sve-leg .inp{background:var(--e0);border-color:var(--el);font-size:13px}.sve-leg h3,.sve-leg h4{font-size:12.5px}.sve-leg .btn{font-size:12px}
.sve-ctx{position:fixed;z-index:10000;background:#121620;border:1px solid var(--el2,#2c3445);border-radius:12px;padding:5px;min-width:200px;box-shadow:0 18px 50px rgba(0,0,0,.55);font-family:'IBM Plex Sans Arabic';direction:rtl}.sve-ctx button{display:flex;align-items:center;gap:9px;width:100%;border:0;background:none;color:#e8ecf4;font:inherit;font-size:13px;padding:7px 10px;border-radius:8px;cursor:pointer;text-align:right}.sve-ctx button:hover{background:#1c2332}.sve-ctx button .svi{width:15px;height:15px;color:#8b94a7}.sve-ctx hr{border:0;border-top:1px solid #222836;margin:4px 2px}.sve-ctx kbd{margin-right:auto;font:11px 'Changa';color:#6b7385}
.sve-cp{position:fixed;z-index:10001;width:270px;background:#121620;border:1px solid #2c3445;border-radius:14px;padding:12px;box-shadow:0 18px 50px rgba(0,0,0,.6);font-family:'IBM Plex Sans Arabic';direction:rtl;color:#e8ecf4}
.sve-cp h5{margin:0 0 8px;font-size:12.5px;display:flex;align-items:center}.sve-cp h5 .sp{flex:1}.sve-cp input[type=color]{width:100%;height:86px;border:0;border-radius:10px;padding:0;background:none;cursor:pointer}
.sve-cp .r{display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr;gap:5px;margin:8px 0}.sve-cp .r input{min-width:0;background:#07090d;border:1px solid #222836;border-radius:7px;color:#e8ecf4;font:600 11.5px 'Changa';padding:6px;direction:ltr;text-align:center}
.sve-cp .ss{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 8px}.sve-cp .ss button{width:22px;height:22px;border-radius:6px;border:1px solid rgba(255,255,255,.15);cursor:pointer;padding:0}.sve-cp small{color:#8b94a7;font-size:11px}
.sve-brand{display:flex;gap:6px;margin:6px 0}.sve-brand label{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10.5px;color:var(--em)}.sve-brand .sve-chip{width:100%;height:30px}
.sve-pals{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin:6px 0}.sve-pals button{aspect-ratio:1;border-radius:8px;border:1px solid rgba(255,255,255,.12);cursor:pointer;padding:0;position:relative;overflow:hidden}.sve-pals button i,.sve-pals button b{position:absolute;inset:0}.sve-pals button b{clip-path:polygon(100% 0,100% 100%,0 100%)}
.sve-vers{display:flex;flex-direction:column;gap:6px}.sve-vers div{display:flex;align-items:center;gap:8px;padding:8px;border-radius:9px;background:var(--e0);border:1px solid var(--el);font-size:12.5px}.sve-vers div .sp{flex:1}
.sve:fullscreen,.sve-stw:fullscreen{background:#000}.sve-stw:fullscreen{border:0;border-radius:0}
body:has(#sve) .v27-fab{display:none!important}.sve-inl{position:absolute;z-index:9100;background:#0d1016;border:2px solid var(--ea);color:#fff;font:600 16px 'IBM Plex Sans Arabic';padding:6px 10px;border-radius:8px;outline:none;min-width:160px}
@media(max-width:1280px){.sve-body{grid-template-columns:240px minmax(0,1fr) 316px}}
@media(max-width:980px){.sve-body,.sve.hideL .sve-body,.sve.hideR .sve-body{grid-template-columns:minmax(0,1fr)!important;grid-template-areas:"mid" "lay" "set"!important}.sve-pan{position:static;max-height:none}.sve-lys{max-height:320px}.sve-stw{min-height:300px}.sve-top .sve-hidemob{display:none}}
`;
function sveCss(){ if(document.getElementById("svecss")) return; const s=document.createElement("style"); s.id="svecss"; s.textContent=SVE_CSS; document.head.appendChild(s) }

function sveTypeLabel(w){ const t=TYPES[w.type]||{}; return t.label||w.type }
function sveHTML(){ const l=L(), cv=CV(), dirty=sveDirty(), sc=typeof s14Scene==="function"?s14Scene(l):{};
 const cvKey=String(l.canvas||"vertical"), canv=[["vertical","طولي","1080×1920"],["horizontal","عرضي","1920×1080"],["square","مربع","1080×1080"]];
 const addSel=(()=>{ try{ const m=/<select class="inp" data-act="addW"[^>]*>([\s\S]*?)<\/select>/.exec(s14ToolsHTML()); return m?m[1]:"" }catch(_){ return "" } })()||`<option value="">+ إضافة عنصر…</option>${Object.entries(TYPES).filter(([k,t])=>t.label&&!t.hidden).map(([k,t])=>`<option value="${k}">${esc(t.label)}</option>`).join("")}`;
 const top=`<div class="sve-top">
  <button class="sve-ib ${SVE.hideR?"":"on"}" data-sve="hideR" data-tip="العناصر والطبقات">${sveI("panelR")}</button>
  ${layoutPicker().replace('class="inp"','class="sve-sel"')}<button class="sve-ib sve-hidemob" data-sve="sceneMenu" data-tip="خيارات المشهد">${sveI("dots")}</button>
  <span class="sve-sep"></span>
  <div class="sve-seg">${canv.map(([k,n,dim])=>`<button class="${cvKey===k?"on":""}" data-canvas="${k}" title="${dim}">${n}</button>`).join("")}<button class="${cvKey.startsWith("custom")||!canv.some(c=>c[0]===cvKey)?"on":""}" data-canvas="custom" title="مقاس مخصص">${cvKey.startsWith("custom")?"\u2066"+cv.w+"×"+cv.h+"\u2069":"مخصص"}</button></div><span class="sve-dim">\u2066${cv.w}×${cv.h}\u2069</span><div style="display:none"></div>
  <span class="sve-sep"></span>
  <button class="sve-ib" data-sve="undo" data-tip="تراجع Ctrl+Z" ${SVED.hist.length?"":"disabled"}>${sveI("undo")}</button><button class="sve-ib" data-sve="redo" data-tip="إعادة Ctrl+Y" ${SVED.fut.length?"":"disabled"}>${sveI("redo")}</button>
  <button class="sve-ib ${SVE.bounds?"on":""}" data-sve="bounds" data-tip="إظهار حدود العناصر">${sveI("bounds")}</button>
  <button class="sve-ib ${sc.safe!==false?"on":""}" data-sve="safe" data-tip="المناطق الآمنة (لا تظهر في البث)">${sveI("safe")}</button>
  <button class="sve-ib ${SVE.anim?"on":""}" data-sve="anim" data-tip="معاينة التحريكات والمؤثرات">${sveI("play")}</button>
  <button class="sve-ib" data-sve="arrange" data-tip="رتّب شاشتي تلقائياً">${sveI("wand")}</button>
  <button class="sve-ib" data-sve="full" data-tip="معاينة بملء الشاشة">${sveI("full")}</button>
  <span class="sp"></span>
  <span class="sve-st ${dirty?"dirty":""}" id="sve-st"><i></i><span>${dirty?"تعديلات غير منشورة":"منشور في البث"}</span></span>
  ${document.querySelector(".v27-fab")?`<button class="sve-ib" data-sve="help" data-tip="مساعد بطوط">${sveI("help")}</button>`:""}<button class="sve-ib" data-sve="history" data-tip="سجل النسخ المنشورة">${sveI("history")}</button>
  <button class="sve-btn ghost sm" data-sve="discard" id="sve-disc" ${dirty?"":"style=\"display:none\""}>تجاهل</button>
  <button class="sve-btn pri" data-sve="apply" id="sve-apply" ${dirty?"":"disabled"}>${sveI("check")} تطبيق على البث</button>
  <button class="sve-btn" data-sve="link" title="نسخ الرابط الموحد — نفس الرابط دائماً">${sveI("link")} الرابط</button>
  <button class="sve-ib ${SVE.hideL?"":"on"}" data-sve="hideL" data-tip="لوحة الإعدادات">${sveI("panelL")}</button></div>`;
 const lay=`<aside class="sve-pan sve-lay"><div class="sve-ph">${sveI("layers")} العناصر <small>${l.widgets.length}</small><span class="sp"></span><button class="sve-ib" data-sve="folder" data-tip="مجلد جديد من المحدد">${sveI("folder")}</button></div>
  <div class="sve-srch">${sveI("search")}<input data-sveq placeholder="ابحث عن عنصر…" value="${esc(SVE.q)}"></div><div class="sve-lys" id="sve-lys"></div>
  <div class="sve-add"><select class="sve-sel" data-act="addW">${addSel}</select></div></aside>`;
 const sb=typeof S14!=="undefined"&&S14.sb;
 const mid=`<section class="sve-mid"><div class="sve-stw bg-${SVE.bg} ${SVE.bounds?"bounds":""}" id="sve-stw"><div class="sve-outer" id="stageouter"><div class="stage sve-stage s14-stage" id="stage"></div></div></div>
  <div class="sve-sbar"><span>الخلفية:</span><div class="sve-seg">${[["game","فوق لعبة"],["black","أسود"],["alpha","شفاف"]].map(([k,n])=>`<button class="${SVE.bg===k?"on":""}" data-svebg="${k}">${n}</button>`).join("")}</div>
   <div class="sve-seg">${[["-","−"],["0",SVE.zoom?Math.round(SVE.zoom*100)+"%":"ملاءمة"],["+","+"]].map(([k,n])=>`<button data-svez="${k}">${n}</button>`).join("")}</div><span class="sp"></span>
   <span id="sve-info"></span><button class="sve-btn sm" data-preview="" title="معاينة الرابط الموحد داخل الصفحة">${sveI("eye")} معاينة الرابط</button><button class="sve-btn sm ${sb?"pri":""}" data-sve="test">${sveI("test")} ${sb?"إيقاف الاختبار":"اختبار تصميم البث"}</button></div>
  ${sb?`<div class="sve-test"><b>أحداث تجريبية — داخل المعاينة فقط ولا تأثر على الإحصائيات:</b>${[["donation","💵 دونيشن"],["gift","🎁 هدية تيك توك"],["like","❤️ تكبيسات"],["follow","➕ متابع جديد"],["chat","💬 رسالة شات"],["sub","⏳ +5 دقائق"],["subm","⌛ −5 دقائق"],["goal","🎯 تحقيق هدف"],["top","👑 تغيّر الترتيب"],["auto","▶ عرض تلقائي"]].map(([k,n])=>`<button class="sve-btn sm" data-svedemo="${k}">${n}</button>`).join("")}</div>`:""}<details class="sve-real" ${SVE.real?"open":""}><summary>اختبار الرابط الحقيقي — أحداث تجريبية معلّمة تصل لبرنامج البث (لتجربة الأصوات والأليرتات داخل OBS وTikTok LIVE Studio)</summary>${typeof testBar==="function"?testBar():""}</details></section>`;
 const set=`<aside class="sve-pan sve-set" id="sve-set"></aside>`;
 return `<div class="sve ${SVE.hideL?"hideL":""} ${SVE.hideR?"hideR":""}" id="sve">${top}<div class="sve-body">${mid}${lay}${set}</div></div>` }

/* ---------- المعاينة ---------- */
let sveScale=1;
function sveMountStage(){ const stage=document.getElementById("stage"); if(!stage) return; const cv=CV(); stage.style.width=cv.w+"px"; stage.style.height=cv.h+"px";
 views.clear(); for(const w of L().widgets){ const v=new View(w,cv,{refW:cv.w,editor:!SVE.anim,sel:S.sel,globalFx:S.settings.fx,data:s14Src,mute:true}); views.set(w.id,v); stage.appendChild(v.el) }
 if(typeof S14!=="undefined"&&S14.sb) deliver([...views.values()],{t:"snapshot"},s14SbSrc());
 try{ if(SVE.bg==="game") s14Mount(); else { const sc=s14Scene(); if(sc.safe!==false){ s14Mount(); stage.querySelectorAll(":scope>.s14-mock").forEach(x=>x.remove()) } } }catch(_){}
 sveFit(); sveSelBox() }
function sveFit(){ const wrap=document.getElementById("sve-stw"), outer=document.getElementById("stageouter"), stage=document.getElementById("stage"); if(!wrap||!stage) return;
 const cv=CV(), full=document.fullscreenElement===wrap, aw=Math.max(200,wrap.clientWidth-(full?0:28)), ah=full?innerHeight:Math.max(380,innerHeight-(innerWidth<980?300:230));
 const fitS=Math.min(aw/cv.w,ah/cv.h); sveScale=SVE.zoom||fitS; stageScale=sveScale; stage.style.transform=`scale(${sveScale})`; stage.style.setProperty("--inv",String(1/sveScale)); wrap.style.setProperty("--inv",String(1/sveScale));
 outer.style.width=cv.w*sveScale+"px"; outer.style.height=cv.h*sveScale+"px"; wrap.style.minHeight=Math.min(ah,cv.h*sveScale)+(full?0:28)+"px"; wrap.style.overflow=SVE.zoom&&SVE.zoom>fitS?"auto":"hidden" }
addEventListener("resize",()=>{ if(SVE_ON&&S.page==="studio") sveFit() });
document.addEventListener("fullscreenchange",()=>{ if(SVE_ON&&S.page==="studio") setTimeout(sveFit,60) });
function sveBBox(ws){ return {x:Math.min(...ws.map(w=>w.x)),y:Math.min(...ws.map(w=>w.y)),X:Math.max(...ws.map(w=>w.x+w.w)),Y:Math.max(...ws.map(w=>w.y+w.h))} }
function sveSelBox(){ const stage=document.getElementById("stage"); if(!stage) return; stage.querySelectorAll(".sve-selb").forEach(x=>x.remove()); const ws=sveSelW(); if(!ws.length) return sveInfo();
 const cv=CV(), one=ws.length===1, b=sveBBox(ws), el=document.createElement("div"); el.className="sve-selb"+(one?"":" multi");
 el.style.cssText=`left:${b.x*cv.w}px;top:${b.y*cv.h}px;width:${(b.X-b.x)*cv.w}px;height:${(b.Y-b.y)*cv.h}px;${one&&ws[0].rot?`rotate:${ws[0].rot}deg;`:""}`;
 const lk=ws.some(w=>w.locked); if(!lk) el.innerHTML=(one?'<i class="sve-rotl"></i><i class="sve-h" data-h="rot"></i>':"")+["nw","n","ne","e","se","s","sw","w"].map(h=>`<i class="sve-h" data-h="${h}"></i>`).join("");
 el.insertAdjacentHTML("beforeend",`<span class="sve-tag">${Math.round((b.X-b.x)*cv.w)} × ${Math.round((b.Y-b.y)*cv.h)}</span>`); stage.appendChild(el); sveInfo() }
function sveInfo(){ const el=document.getElementById("sve-info"); if(!el) return; const ws=sveSelW(), cv=CV(); if(!ws.length){ el.textContent=`\u2066${cv.w}×${cv.h}\u2069 · ${L().widgets.length} عنصر`; return } const b=sveBBox(ws); el.textContent=ws.length>1?`${ws.length} عناصر محددة`:`\u2066X ${Math.round(b.x*cv.w)} · Y ${Math.round(b.y*cv.h)} · ${Math.round((b.X-b.x)*cv.w)}×${Math.round((b.Y-b.y)*cv.h)}${ws[0].rot?` · ${Math.round(ws[0].rot)}°`:""}` }
function sveRefresh(w){ const v=views.get(w.id); if(v){ v.opts.sel=S.sel; v.apply(w) } }
function sveSelect(ids,add){ if(!add) SVESEL.clear(); for(const id of ids){ if(add&&SVESEL.has(id)&&ids.length===1) SVESEL.delete(id); else SVESEL.add(id) } S.sel=SVESEL.size?[...SVESEL][SVESEL.size-1]:null; if(typeof S14!=="undefined") S14.multi=new Set(SVESEL); sveSelBox(); sveLayers(); sveSettings() }
function sveStatus(){ const st=document.getElementById("sve-st"), d=sveDirty(); if(st){ st.classList.toggle("dirty",d); st.querySelector("span").textContent=d?"تعديلات غير منشورة":"منشور في البث" } const a=document.getElementById("sve-apply"); if(a) a.disabled=!d; const x=document.getElementById("sve-disc"); if(x) x.style.display=d?"":"none" }
function sveToolsState(){ const u=document.querySelector('[data-sve="undo"]'), r=document.querySelector('[data-sve="redo"]'); if(u) u.disabled=!SVED.hist.length; if(r) r.disabled=!SVED.fut.length }

/* ---------- الطبقات ---------- */
function sveLayers(){ const el=document.getElementById("sve-lys"); if(!el) return; const q=SVE.q.trim().toLowerCase(); let WR=new Set(); try{ WR=new Set(s14Warnings(L().widgets,s14Plat(L())).map(x=>x.id)) }catch(_){}
 const ws=[...L().widgets].sort((a,b)=>b.z-a.z).filter(w=>!q||(w.name+" "+sveTypeLabel(w)).toLowerCase().includes(q));
 const row=w=>`<div class="sve-ly ${SVESEL.has(w.id)?"on":""} ${w.visible===false?"off":""}" data-svely="${w.id}" draggable="true"><span class="grip">${sveI("grip")}</span><span class="sve-th" data-sveth="${w.id}"></span><span class="sve-lyn"><b data-sveren="${w.id}">${WR.has(w.id)?`<span title="قد تغطيه واجهة المنصة" style="color:#f2b34b">⚠ </span>`:""}${esc(w.name||sveTypeLabel(w))}</b><small>${esc(sveTypeLabel(w))}</small></span>
  <button class="ic ${w.visible===false?"act":""}" data-svevis="${w.id}" title="إظهار/إخفاء">${sveI(w.visible===false?"eyeoff":"eye")}</button><button class="ic ${w.locked?"act":""}" data-svelock="${w.id}" title="قفل الموقع">${sveI(w.locked?"lock":"unlock")}</button></div>`;
 const groups={}, out=[]; for(const w of ws){ if(w.group){ if(!groups[w.group]){ groups[w.group]=[]; out.push({g:w.group}) } groups[w.group].push(w) } else out.push({w}) }
 el.innerHTML=out.map(o=>o.w?row(o.w):`<div class="sve-fd ${SVE.fold[o.g]?"closed":""}"><div class="sve-fdh" data-svefold="${esc(o.g)}"><span class="car">▾</span>${sveI("folder")}<b data-svegren="${esc(o.g)}">${esc(o.g)}</b><small style="color:var(--em)">${groups[o.g].length}</small><span style="flex:1"></span><button class="sve-ib" style="width:24px;height:24px" data-svegsel="${esc(o.g)}" title="تحديد الكل">${sveI("check")}</button></div><div class="sve-fdb">${groups[o.g].map(row).join("")}</div></div>`).join("")||`<div class="sve-empty">${q?"ما فيه عنصر بهذا الاسم":"ما فيه عناصر بعد — أضف أول عنصر من تحت"}</div>`;
 const cv=CV(); dpvObserve("sveth","[data-sveth]",b=>{ const w=L().widgets.find(x=>x.id===b.dataset.sveth); if(!w) return; const W=Math.max(60,Math.round(w.w*cv.w)), H=Math.max(40,Math.round(w.h*cv.h)); const stg=document.createElement("div"); stg.className="stage"; stg.style.cssText=`background:none;width:${W}px;height:${H}px;position:absolute;left:0;top:0;transform-origin:0 0`; b.innerHTML=""; b.appendChild(stg); dpvFit(b,stg,W,H);
  const pw={...sveClone(w),id:"pv_th_"+w.id,x:0,y:0,w:1,h:1,visible:true,locked:true,rot:0,sveLoop:"",sveIn:""}; const v=new View(pw,{w:W,h:H},{mute:true,editor:true,data:SRC}); stg.appendChild(v.el); try{ v.refresh(SRC(),true) }catch(_){} b.__v=v },b=>{ b.innerHTML=""; b.__v=null }) }

/* ---------- الإعدادات (يسار) ---------- */
const SVE_TABS=[["design","التصميم"],["size","الحجم والموقع"],["content","المحتوى"],["motion","التحريك"],["adv","متقدم"]];
const sveTg=(k,on,lab,attr)=>`<label class="sve-sw"><span>${lab}</span><span class="sp"></span><span class="sve-tg"><input type="checkbox" ${attr||`data-svef="${k}"`} ${on?"checked":""}><i></i></span></label>`;
const sveRng=(k,lab,min,max,st,val,fmt)=>`<div class="sve-row"><span>${lab}</span><input type="range" min="${min}" max="${max}" step="${st}" value="${val}" data-sver="${k}"><b data-sverv="${k}">${fmt?fmt(val):val}</b></div>`;
const sveChip=(k,lab,val,o)=>`<div class="sve-sw"><span>${lab}</span><span class="sp"></span>${val&&o&&o.clear?`<button class="sve-ib" style="width:24px;height:24px" data-svecx="${k}" title="إزالة">${sveI("x")}</button>`:""}<button class="sve-chip ${val?"":"none"}" style="${val?`background:${esc(val)}`:""}" data-svec="${k}" title="${esc(val||"بدون")}"></button></div>`;
function sveSettings(){ const el=document.getElementById("sve-set"); if(!el) return; const ws=sveSelW();
 if(!ws.length){ el.innerHTML=sveScreenPanel(); return }
 if(ws.length>1){ el.innerHTML=sveMultiPanel(ws); return }
 const w=ws[0], t=TYPES[w.type]||{}; const tab=SVE.lastTab[w.type]||SVE.tab;
 el.innerHTML=`<div class="sve-ph"><span style="font-size:16px">${t.icon||"▣"}</span><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(w.name||sveTypeLabel(w))}</span><small>${esc(sveTypeLabel(w))}</small><span class="sp"></span><button class="sve-ib" data-svectx="${w.id}" title="خيارات">${sveI("dots")}</button></div>
  <div class="sve-tabs">${SVE_TABS.map(([k,n])=>`<button class="${tab===k?"on":""}" data-svetab="${k}">${n}</button>`).join("")}</div><div class="sve-pb" id="sve-pb"></div>`;
 const pb=document.getElementById("sve-pb");
 if(tab==="design") pb.innerHTML=sveDesignTab(w);
 else if(tab==="size") pb.innerHTML=sveSizeTab(w);
 else if(tab==="motion") pb.innerHTML=sveMotionTab(w);
 else if(tab==="adv") pb.innerHTML=sveAdvTab(w);
 else sveContentTab(w,pb);
 if(tab==="design") sveDesignCards(w) }
function sveDesignTab(w){ const t=TYPES[w.type]||{}, ds=sveDesigns(w), dk=sveDKey(w), cur=w[dk];
 const cats=SVE_CATS.filter(([k])=>ds.some(d=>sveCatOf(d)===k)), C=SVE.cat&&cats.some(c=>c[0]===SVE.cat)?SVE.cat:"", list=ds.filter(d=>!C||sveCatOf(d)===C).slice(0,60);
 const fk=w.udeFont||"";
 const extra=[]; if(w.type==="lb"){ const rc=w.rankColors||[]; extra.push(sveChip("rank0","المركز الأول",rc[0]||""),sveChip("rank1","المركز الثاني",rc[1]||""),sveChip("rank2","المركز الثالث",rc[2]||"")) }
 if(w.type==="subathon") extra.push(sveChip("stNum","لون الأرقام",w.stNum||""),sveChip("stFr","لون الإطار",w.stFr||""),sveChip("stBg","خلفية المؤقت",w.stBg||""));
 if(t.lbar) extra.push(sveChip("lbNameC","لون الاسم",w.lbNameC||""),sveChip("lbAmtC","لون المبلغ",w.lbAmtC||""),sveChip("lbBg","خلفية البار",w.lbBg||""));
 return `${ds.length?`<div class="sve-sec"><h4>مكتبة التصاميم <small>${ds.length}</small></h4><div class="sve-cats"><button class="${!C?"on":""}" data-svecat="">الكل</button>${cats.map(([k,n,ar])=>`<button class="${C===k?"on":""}" data-svecat="${k}" title="${ar}">${n}</button>`).join("")}</div>
  <div class="sve-dg">${list.map(d=>`<div class="sve-dc ${d.id===cur?"on":""}" data-sved="${esc(d.id)}" title="${esc(d.name)}"><span class="ct">${(SVE_CATS.find(c=>c[0]===sveCatOf(d))||[])[1]||""}</span><div class="pv" data-svedpv="${esc(d.id)}"></div><div class="nm">${esc(d.name)}</div></div>`).join("")}</div>${ds.length>60&&!C?`<p class="sve-note">يظهر أول 60 — اختر تصنيفاً لرؤية البقية.</p>`:""}</div>`:""}
  <div class="sve-sec"><h4>الخط</h4><select class="sve-sel" style="max-width:none;width:100%" data-svesel="udeFont"><option value="">خط التصميم الأصلي</option>${Object.entries(UDE_FONTS).map(([k,f])=>`<option value="${k}" ${fk===k?"selected":""}>${esc(f.ar)}</option>`).join("")}</select>
   ${sveRng("fontScale","حجم النص",.5,2,.05,w.fontScale||1,v=>Math.round(v*100)+"%")}</div>
  <div class="sve-sec"><h4>الألوان<span class="sp"></span><button class="sve-btn sm ghost" data-sve="brandOne">${sveI("brand")} هوية البث</button></h4>${sveChip("acc","اللون المميز",w.acc||"")}${sveChip("tx","لون الكتابة",w.tx||"")}${extra.join("")}
   ${sveRng("opacity","الشفافية",.1,1,.05,w.opacity==null?1:w.opacity,v=>Math.round(v*100)+"%")}</div>
  <div class="sve-sec"><h4>خلفية العنصر <small>تظهر خلف التصميم — أوضح مع التصاميم الشفافة</small></h4>${sveChip("sveBg","لون الخلفية",w.sveBg||"",{clear:1})}${w.sveBg?`${sveChip("sveBg2","تدرج لوني (لون ثاني)",w.sveBg2||"",{clear:1})}${w.sveBg2?sveRng("sveGa","زاوية التدرج",0,360,5,w.sveGa||135,v=>v+"°"):""}${sveRng("sveBgA","شفافية الخلفية",0,1,.05,w.sveBgA==null?1:w.sveBgA,v=>Math.round(v*100)+"%")}${sveRng("sveRad","استدارة الزوايا",0,80,1,w.sveRad==null?18:w.sveRad,v=>v+"px")}`:""}</div>
  <div class="sve-sec"><h4>الحدود والظل والتوهج</h4>${sveChip("sveBd","لون الحدود",w.sveBd||"",{clear:1})}${w.sveBd?sveRng("sveBdW","سماكة الحدود",0,12,1,w.sveBdW==null?2:w.sveBdW,v=>v+"px"):""}
   ${sveRng("sveSh","الظل",0,1,.05,w.sveSh||0,v=>Math.round(v*100)+"%")}${sveChip("sveGlow","التوهج / النيون",w.sveGlow||"",{clear:1})}${w.sveGlow?sveRng("sveGlowS","قوة التوهج",0,60,1,w.sveGlowS==null?20:w.sveGlowS,v=>v+"px"):""}</div>` }
function sveDesignCards(w){ const dk=sveDKey(w), cv={w:520,h:360};
 dpvObserve("svedc","[data-svedpv]",b=>{ const id=b.dataset.svedpv; const stg=document.createElement("div"); stg.className="stage"; stg.style.cssText=`background:none;width:${cv.w}px;height:${cv.h}px;position:absolute;left:0;top:0;transform-origin:0 0`; b.innerHTML=""; b.appendChild(stg); dpvFit(b,stg,cv.w,cv.h);
  const ar=(w.w*CV().w)/(w.h*CV().h); let pw_=.9, ph_=pw_*cv.w/ar/cv.h; if(ph_>.9){ ph_=.9; pw_=ph_*cv.h*ar/cv.w }
  const pw={...sveClone(w),id:"pv_sved_"+id,[dk]:id,x:(1-pw_)/2,y:(1-ph_)/2,w:pw_,h:ph_,visible:true,locked:true,rot:0};
  const v=new View(pw,cv,{mute:true,data:SRC,globalFx:S.settings.fx}); stg.appendChild(v.el); try{ if(w.type==="lb"||TYPES[w.type]?.board) v.refresh({preview:sample(w.source==="likes"?"likes":"gifts"),D:emptyData()},true); else v.refresh(SRC(),true) }catch(_){} b.__v=v },b=>{ b.innerHTML=""; b.__v=null },{hover:true}) }
function sveSizeTab(w){ const cv=CV(), P={x:Math.round(w.x*cv.w),y:Math.round(w.y*cv.h),w:Math.round(w.w*cv.w),h:Math.round(w.h*cv.h)};
 const al=[["l","alR","يمين"],["c","alC","وسط أفقي"],["r","alL","يسار"],["t","alT","أعلى"],["m","alM","منتصف"],["b","alB","أسفل"]];
 return `<div class="sve-sec"><h4>المقاس<span class="sp"></span><label class="sve-sw" style="margin:0;font-size:11.5px">تثبيت التناسب <span class="sve-tg" style="margin-right:6px"><input type="checkbox" data-svear ${SVE.lockAR?"checked":""}><i></i></span></label></h4>
  <div class="sve-num"><label>العرض<input type="number" data-svepx="w" value="${P.w}"></label><label>الارتفاع<input type="number" data-svepx="h" value="${P.h}"></label></div></div>
  <div class="sve-sec"><h4>الموقع</h4><div class="sve-num"><label>X<input type="number" data-svepx="x" value="${P.x}"></label><label>Y<input type="number" data-svepx="y" value="${P.y}"></label></div>
   <div style="display:flex;gap:12px;align-items:center;margin-top:10px"><div class="sve-pos">${["tr","tc","tl","mr","mc","ml","br","bc","bl"].map(p=>`<button class="${w.pos===p?"on":""}" data-svepos="${p}" title="${esc((POS.find(x=>x[0]===p)||[0,"المنتصف"])[1])}"></button>`).join("")}</div><p class="sve-note" style="margin:0">مواقع سريعة — أو اسحب العنصر في المعاينة، وتظهر خطوط المحاذاة تلقائياً.</p></div></div>
  <div class="sve-sec"><h4>المحاذاة داخل الشاشة</h4><div class="sve-al">${al.map(([k,i,n])=>`<button class="sve-ib" data-sveal="${k}" data-tip="${n}">${sveI(i)}</button>`).join("")}</div></div>
  <div class="sve-sec"><h4>التدوير</h4>${sveRng("rot","الزاوية",-180,180,1,w.rot||0,v=>v+"°")}<div style="display:flex;gap:6px"><button class="sve-btn sm" data-sverot="-90">−90°</button><button class="sve-btn sm" data-sverot="0">إعادة 0°</button><button class="sve-btn sm" data-sverot="90">+90°</button></div></div>
  ${w.gap!=null?`<div class="sve-sec"><h4>المسافات بين العناصر الداخلية</h4>${sveRng("gap","المسافة",0,40,1,w.gap||0)}</div>`:""}` }
const SVE_DM={none:"",fade:"opacity:0",up:"transform:translateY(100%)",down:"transform:translateY(-100%)",slideR:"transform:translateX(100%)",slideL:"transform:translateX(-100%)",zoom:"transform:scale(.3)",pop:"transform:scale(.2)",blur:"filter:blur(6px);opacity:0",flip:"transform:rotateX(90deg)"};
function sveMotionTab(w){ const mo=(k,obj,cur)=>`<div class="sve-mo">${Object.entries(obj).map(([v,n])=>`<button class="${(cur||"none")===v?"on":""}" data-svemo="${k}" data-v="${v}"><span class="dm"><i></i></span>${esc(n)}</button>`).join("")}</div>`;
 return `<div class="sve-sec">${sveTg("",!w.sveNoFx,"تشغيل المؤثرات والتحريكات",'data-svenofx')}<p class="sve-note">عند إيقافه تتوقف كل حركات ومؤثرات هذا العنصر في البث (أخف على الجهاز).</p></div>
  ${w.sveNoFx?"":`<div class="sve-sec"><h4>حركة الدخول <small>تظهر عند ظهور العنصر في البث</small></h4>${mo("sveIn",SVE_IN,w.sveIn)}</div>
  <div class="sve-sec"><h4>حركة الخروج <small>عند إخفاء العنصر</small></h4>${mo("sveOut",SVE_OUT,w.sveOut)}</div>
  <div class="sve-sec"><h4>الحركة المستمرة</h4>${mo("sveLoop",SVE_LOOP,w.sveLoop)}</div>
  <div class="sve-sec"><h4>السرعة والمدة</h4>${sveRng("sveSpd","سرعة التحريك",.3,3,.1,w.sveSpd||1,v=>(+v).toFixed(1)+"×")}${sveRng("sveDur","مدة الحركة",200,2000,50,w.sveDur||650,v=>v+"ms")}
   <button class="sve-btn sm" data-sve="playOne">${sveI("play")} معاينة الحركة على الشاشة</button></div>
  <div class="sve-sec"><h4>مؤثرات التصميم الأصلية</h4>${sveTg("effects",w.effects!==false,"مؤثرات التصميم (لمعة، جزيئات…)")}${w.anim!=null?`<div class="sve-row"><span>حركة التحديث</span><select class="sve-sel" data-svesel="anim">${[["slide","انزلاق"],["fade","تلاشي"],["zoom","تكبير"],["none","بدون"]].map(([v,n])=>`<option value="${v}" ${w.anim===v?"selected":""}>${n}</option>`).join("")}</select><span></span></div>`:""}</div>`}` }
function sveAdvTab(w){ const groups=[...new Set(L().widgets.map(x=>x.group).filter(Boolean))];
 return `<div class="sve-sec"><h4>الطبقة</h4><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="sve-btn sm" data-svez2="front">${sveI("front")} للأمام</button><button class="sve-btn sm" data-svez2="back">${sveI("back")} للخلف</button><button class="sve-btn sm" data-svez2="top">الأعلى</button><button class="sve-btn sm" data-svez2="bottom">الأسفل</button></div></div>
  <div class="sve-sec"><h4>المجلد</h4><select class="sve-sel" style="max-width:none;width:100%" data-svegroup><option value="">بدون مجلد</option>${groups.map(g=>`<option ${w.group===g?"selected":""}>${esc(g)}</option>`).join("")}<option value="@new">+ مجلد جديد…</option></select></div>
  <div class="sve-sec">${sveTg("visible",w.visible!==false,"ظاهر في البث")}${sveTg("locked",!!w.locked,"قفل الموقع")}</div>
  <div class="sve-sec"><h4>إجراءات</h4><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="sve-btn sm" data-svedo="dup">${sveI("copy")} تكرار</button><button class="sve-btn sm" data-svedo="ren">${sveI("edit")} إعادة تسمية</button><button class="sve-btn sm" data-svedo="wlink">${sveI("link")} رابط العنصر وحده</button><button class="sve-btn sm dng" data-svedo="del">${sveI("trash")} حذف</button></div></div>
  <div class="sve-sec"><h4>معلومات</h4><p class="sve-note">المعرّف: <code>${esc(w.id)}</code> — النوع: ${esc(sveTypeLabel(w))}</p><p class="sve-note">رابط العنصر وحده يعرض آخر نسخة منشورة؛ أي تعديل جديد يظهر فيه بعد «تطبيق على البث».</p></div>` }
/** المحتوى: إعدادات النوع الحالية (نفس الحقول والمعالجات) بدون تكرار المقاس/الموقع/الألوان العامة */
function sveContentTab(w,pb){ const t=TYPES[w.type]||{}; const hold=document.createElement("div"); hold.id="props"; hold.style.cssText="position:absolute;left:-9999px;top:0;width:320px"; document.body.appendChild(hold);
 try{ (window.__sveProps0||renderProps)() }catch(e){ console.warn(e) }
 const drop=new Set(["w","h","opacity","rot","gap","acc","tx","anim","effects","fontScale","name","title"]); if(sveDesigns(w).length) drop.add("design");
 hold.querySelectorAll("[data-wf]").forEach(i=>{ if(drop.has(i.dataset.wf)){ const f=i.closest(".fld"); if(f) f.remove(); else i.remove() } });
 hold.querySelectorAll(".posgrid,[data-z],[data-wgroup],[data-dupw],[data-delw],.ly-el,.s14-pxr").forEach(x=>{ const f=x.closest(".fld")||x.closest(".row")||x; f.remove() });
 hold.querySelectorAll("[data-tog]").forEach(x=>{ const r=x.closest(".row"); (r||x).remove() });
 hold.querySelectorAll(".grid").forEach(g=>{ if(!g.children.length) g.remove() }); const h3=hold.querySelector(":scope>h3"); if(h3) h3.remove();
 pb.innerHTML=`<div class="sve-sec"><h4>النص</h4>${w.title!=null&&w.type!=="timer"?`<div class="fld"><input class="sve-sel" style="max-width:none;width:100%" data-svetext="title" value="${esc(w.title||"")}" placeholder="العنوان الظاهر"></div><p class="sve-note">أو اضغط مرتين على العنصر في المعاينة لتعديل العنوان مباشرة.</p>`:`<p class="sve-note">هذا العنصر ما له عنوان قابل للتعديل.</p>`}</div><div class="sve-sec sve-leg"><h4>إعدادات ${esc(sveTypeLabel(w))}</h4></div>`;
 const leg=pb.querySelector(".sve-leg"); while(hold.firstChild) leg.appendChild(hold.firstChild); hold.remove();
 if(!leg.querySelector("input,select,textarea,button")) leg.insertAdjacentHTML("beforeend",`<p class="sve-note">كل إعدادات هذا العنصر موجودة في تبويب التصميم والحجم والتحريك.</p>`) }
function sveScreenPanel(){ const l=L(), cv=CV(), sc=s14Scene(l), B=sveBrand();
 return `<div class="sve-ph">${sveI("arrange")} الشاشة<small>${cv.w}×${cv.h}</small></div><div class="sve-pb">
  <div class="sve-empty" style="padding:6px 0 4px">اختر أي عنصر من المعاينة أو من قائمة العناصر لتعديله — تظهر هنا إعداداته فقط.</div>
  <div class="sve-sec"><h4>${sveI("brand")} هوية البث الموحدة</h4><p class="sve-note">اختر ألوانك الأساسية وطبقها على كل العناصر بضغطة — وتقدر بعدها تعدل لون أي عنصر لحاله.</p>${sveBrandHTML(B)}
   <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="sve-btn sm pri" data-sve="brandAll">تطبيق على كل العناصر</button></div></div>
  <div class="sve-sec"><h4>${sveI("wand")} رتّب شاشتي تلقائياً</h4><p class="sve-note">يرتب العناصر الظاهرة بدون ما تغطي وجهك في الكاميرا أو منتصف اللعبة أو أزرار وتعليقات تيك توك. النتيجة تظهر في المعاينة وتقدر تتراجع.</p><button class="sve-btn sm" data-sve="arrange">${sveI("wand")} رتّب الحين</button></div>
  <div class="sve-sec"><h4>المعاينة</h4>${sveTg("",sc.safe!==false,"إظهار المناطق الآمنة لتيك توك والمنصات",'data-svesafe')}${sveTg("",sc.mock!==false,"صور الكاميرا واللعبة التجريبية",'data-svemock')}<p class="sve-note">المناطق الآمنة وصور الكاميرا واللعبة للمعاينة فقط — ما تظهر أبداً في مخرج البث النهائي.</p></div>
  <div class="sve-sec"><h4>المنصة والمناطق الآمنة</h4><select class="sve-sel" style="max-width:none;width:100%" data-s14plat>${s14PlatOpts(s14Plat(l))}</select><p class="sve-note">تتغير المناطق الآمنة حسب المنصة (تيك توك، يوتيوب، Kick، Twitch، OBS).</p>${sveWarnHTML()}</div>
  <div class="sve-sec"><h4>الكاميرا واللعبة والتخطيطات وإعدادات البرنامج</h4><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><button class="sve-btn sm ${S14.mockEdit?"pri":""}" data-s14t="mock">🎥 ${S14.mockEdit?"إنهاء ترتيب الكاميرا واللعبة":"ترتيب الكاميرا واللعبة"}</button><button class="sve-btn sm" data-s14t="swap">⇅ عكس الترتيب</button></div><div class="card s14-lib sve-s14">${s14LibHTML(l,cv,sc,s14Plat(l))}</div></div></div>` }
function sveWarnHTML(){ try{ const W=s14Warnings(L().widgets,s14Plat(L())); if(!W.length) return `<p class="sve-note" style="color:#7fd8a8">✓ ما فيه عنصر تغطيه واجهة المنصة</p>`; return `<div class="sve-note" style="color:#f5d29a">⚠ عناصر قد تغطيها واجهة المنصة:<br>${W.map(x=>`• ${esc(x.name)} — ${esc(x.zones.join("، "))}`).join("<br>")}</div>` }catch(_){ return "" } }
function sveBrandHTML(B){ return `<div class="sve-brand">${[["p","أساسي"],["s","ثانوي"],["t","الكتابة"],["b","الخلفية"]].map(([k,n])=>`<label><button class="sve-chip" style="background:${B[k]}" data-svec="brand.${k}"></button>${n}</label>`).join("")}</div>
  <div class="sve-pals">${(typeof UDE_PAL!=="undefined"?UDE_PAL:[]).filter(p=>p.id!=="transparent").slice(0,14).map(p=>`<button data-svebpal="${p.id}" title="${esc(p.ar)}"><i style="background:${p.bg}"></i><b style="background:${p.accent}"></b></button>`).join("")}</div>` }
function sveMultiPanel(ws){ const B=sveBrand();
 return `<div class="sve-ph">${sveI("group")} ${ws.length} عناصر محددة</div><div class="sve-pb">
  <div class="sve-sec"><h4>المحاذاة</h4><div class="sve-al">${[["l","alR","يمين"],["c","alC","وسط"],["r","alL","يسار"],["t","alT","أعلى"],["m","alM","منتصف"],["b","alB","أسفل"]].map(([k,i,n])=>`<button class="sve-ib" data-sveal="${k}" data-tip="${n}">${sveI(i)}</button>`).join("")}${ws.length>2?`<button class="sve-ib" data-sveal="dh" data-tip="توزيع أفقي متساوي">${sveI("disH")}</button><button class="sve-ib" data-sveal="dv" data-tip="توزيع عمودي متساوي">${sveI("disV")}</button>`:""}</div></div>
  <div class="sve-sec"><h4>تجميع</h4><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="sve-btn sm" data-sve="folder">${sveI("folder")} ضعها في مجلد</button><button class="sve-btn sm" data-sve="ungroup">إخراج من المجلد</button></div></div>
  <div class="sve-sec"><h4>هوية البث</h4>${sveBrandHTML(B)}<button class="sve-btn sm pri" data-sve="brandSel">تطبيق على المحددة</button></div>
  <div class="sve-sec"><h4>إجراءات</h4><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="sve-btn sm" data-svedo="dup">${sveI("copy")} تكرار</button><button class="sve-btn sm" data-svedo="hide">إخفاء</button><button class="sve-btn sm" data-svedo="show">إظهار</button><button class="sve-btn sm" data-svedo="lock">قفل</button><button class="sve-btn sm" data-svedo="unlock">فك القفل</button><button class="sve-btn sm dng" data-svedo="del">${sveI("trash")} حذف</button></div></div></div>` }

/* ---------- تعديل الحقول ---------- */
function sveCommit(ws,full){ save(); pushLayout(); for(const w of ws) sveRefresh(w); sveSelBox(); if(full){ sveSettings(); sveLayers() } }
function sveSetField(w,k,v){ if(/^rank\d$/.test(k)){ const r=(w.rankColors||lbDesignOf(w.design).colors||[]).slice(); while(r.length<5) r.push(""); r[+k[4]]=v; w.rankColors=r; return } if(v===""||v==null) delete w[k]; else w[k]=v }
function sveGetField(w,k){ if(/^rank\d$/.test(k)) return (w.rankColors||[])[+k[4]]||""; if(k.startsWith("brand.")) return sveBrand()[k.slice(6)]; return w[k]||"" }

/* ---------- منتقي الألوان الموحد ---------- */
function sveColorClose(){ document.querySelectorAll(".sve-cp").forEach(x=>x.remove()); SVE.colorFor=null }
function sveColorOpen(btn,k){ sveColorClose(); const w=svePrim(); const brand=k.startsWith("brand."); let cur=brand?sveBrand()[k.slice(6)]:(w?sveGetField(w,k):""); if(!/^#[0-9a-f]{6}$/i.test(cur||"")) cur="#4c8dff";
 const rc=sveLS("b6s_sve_recent",[]), fav=sveLS("b6s_sve_fav",[]), sug=sveSuggest(cur), [r,g,b]=sveRgb(cur);
 const p=document.createElement("div"); p.className="sve-cp"; SVE.colorFor={k,btn};
 p.innerHTML=`<h5>اختيار اللون<span class="sp"></span><button class="sve-ib" style="width:26px;height:26px" data-cpx>${sveI("x")}</button></h5><input type="color" value="${cur}" data-cpc>
  <div class="r"><input data-cph value="${cur.toUpperCase()}" maxlength="22" title="HEX أو rgb()"><input data-cpr="0" value="${r}" title="R"><input data-cpr="1" value="${g}" title="G"><input data-cpr="2" value="${b}" title="B"></div>
  ${k==="sveBg"?`<div class="sve-row" style="grid-template-columns:70px 1fr 40px"><span>الشفافية</span><input type="range" min="0" max="1" step=".05" value="${w&&w.sveBgA!=null?w.sveBgA:1}" data-cpa><b>${Math.round((w&&w.sveBgA!=null?w.sveBgA:1)*100)}%</b></div>`:""}
  <small>ألوان متناسقة مقترحة</small><div class="ss">${sug.map(c=>`<button style="background:${c}" data-cpv="${c}"></button>`).join("")}</div>
  ${rc.length?`<small>المستخدمة مؤخراً</small><div class="ss">${rc.map(c=>`<button style="background:${c}" data-cpv="${c}"></button>`).join("")}</div>`:""}
  <small>المفضلة</small><div class="ss">${fav.map(c=>`<button style="background:${c}" data-cpv="${c}"></button>`).join("")}<button style="background:none;color:#e3bd72;display:grid;place-items:center" data-cpfav title="حفظ اللون الحالي في المفضلة">${sveI("star")}</button></div>
  ${brand?"":`<div style="display:flex;gap:6px;margin-top:6px"><button class="sve-btn sm" data-cpb style="flex:1">من هوية البث</button><button class="sve-btn sm ghost" data-cpreset>اللون الأصلي</button></div>`}`;
 document.body.appendChild(p); const R=btn.getBoundingClientRect(); const top=Math.min(innerHeight-p.offsetHeight-10,Math.max(10,R.top-40)); p.style.top=top+"px"; p.style.left=Math.max(10,Math.min(innerWidth-290,R.left-290))+"px";
 const set=(c,live)=>{ c=sveParseColor(c); if(!c) return; p.querySelector("[data-cpc]").value=c; p.querySelector("[data-cph]").value=c.toUpperCase(); sveRgb(c).forEach((x,i)=>p.querySelector(`[data-cpr="${i}"]`).value=x); sveColorSet(k,c,live) };
 p.addEventListener("input",e=>{ const t=e.target; if(t.dataset.cpc!==undefined) set(t.value,true); else if(t.dataset.cpr!==undefined){ const v=[0,1,2].map(i=>p.querySelector(`[data-cpr="${i}"]`).value); set(sveToHex(...v),true) } else if(t.dataset.cpa!==undefined){ const w2=svePrim(); if(w2){ w2.sveBgA=+t.value; t.nextElementSibling.textContent=Math.round(t.value*100)+"%"; sveRefresh(w2); pushLayout() } } });
 p.addEventListener("keydown",e=>{ if(e.key==="Escape"){ e.stopPropagation(); sveColorClose() } });
 p.addEventListener("change",e=>{ const t=e.target; if(t.dataset.cph!==undefined){ const c=sveParseColor(t.value); if(!c) return toast("اكتب اللون مثل #F5C542 أو rgb(245,197,66)"); set(c) } if(t.dataset.cpc!==undefined){ sveRecent(t.value); save() } });
 p.addEventListener("click",e=>{ const t=e.target.closest("button"); if(!t) return; const d=t.dataset; if(d.cpx!==undefined) return sveColorClose(); if(d.cpv){ set(d.cpv); sveRecent(d.cpv) }
  if(d.cpfav!==undefined){ const f=sveLS("b6s_sve_fav",[]); const c=p.querySelector("[data-cpc]").value; if(!f.includes(c)){ f.unshift(c); sveLSet("b6s_sve_fav",f.slice(0,14)) } sveColorOpen(btn,k) }
  if(d.cpb!==undefined){ const B=sveBrand(); set(/tx|Name|Title/.test(k)?B.t:/Bg|stBg|lbBg/.test(k)?B.b:/Fr|Bd|Border/.test(k)?B.s:B.p) }
  if(d.cpreset!==undefined){ const w2=svePrim(); if(w2){ sveSetField(w2,k,""); if(/^rank/.test(k)&&w2.rankColors&&w2.rankColors.every(x=>!x)) w2.rankColors=null; sveCommit([w2],true) } sveColorClose() } }) }
function sveColorSet(k,c,live){ if(k.startsWith("brand.")){ sveBrand()[k.slice(6)]=c; const b=SVE.colorFor&&SVE.colorFor.btn; if(b) b.style.background=c; save(); return }
 const w=svePrim(); if(!w) return; sveSetField(w,k,c); if(k==="sveBg"&&w.sveBgA==null) w.sveBgA=.85; if(k==="sveBd"&&w.sveBdW==null) w.sveBdW=2; if(k==="sveGlow"&&w.sveGlowS==null) w.sveGlowS=20;
 const b=SVE.colorFor&&SVE.colorFor.btn; if(b){ b.style.background=c; b.classList.remove("none") } sveRefresh(w); pushLayout(); if(!live) sveSettings() }

/* ---------- التحريك والمحاذاة الذكية ---------- */
function sveSnap(ws,b,cv,thr){ const sel=new Set(ws.map(w=>w.id)); const others=L().widgets.filter(o=>!sel.has(o.id)&&o.visible!==false);
 const xs=[0,.5,1], ys=[0,.5,1]; for(const o of others){ xs.push(o.x,o.x+o.w/2,o.x+o.w); ys.push(o.y,o.y+o.h/2,o.y+o.h) }
 const bw=b.X-b.x, bh=b.Y-b.y; const best=(pos,size,c)=>{ let r=null; for(const off of [0,size/2,size]) for(const v of c){ const d=v-(pos+off); if(Math.abs(d)<=thr&&(!r||Math.abs(d)<Math.abs(r.d))) r={d,line:v} } return r };
 let gx=best(b.x,bw,xs), gy=best(b.y,bh,ys), gaps=[];
 // مسافات متساوية: إذا كان العنصر بين جارين على نفس المستوى → توسيطه بينهما
 const eq=(axis)=>{ const P=axis==="x"; const ov=o=>P?(o.y<b.Y&&o.y+o.h>b.y):(o.x<b.X&&o.x+o.w>b.x); const row=others.filter(ov); const a=row.filter(o=>(P?o.x+o.w:o.y+o.h)<=(P?b.x:b.y)+thr*2).sort((m,n)=>(P?n.x+n.w-m.x-m.w:n.y+n.h-m.y-m.h))[0], z=row.filter(o=>(P?o.x:o.y)>=(P?b.X:b.Y)-thr*2).sort((m,n)=>(P?m.x-n.x:m.y-n.y))[0];
  if(!a||!z) return null; const lo=P?a.x+a.w:a.y+a.h, hi=P?z.x:z.y, size=P?bw:bh, want=lo+((hi-lo)-size)/2, cur=P?b.x:b.y; if(Math.abs(want-cur)<=thr&&hi-lo>size) return {d:want-cur,lo,hi,size,want}; return null };
 if(!gx){ const e=eq("x"); if(e){ gx={d:e.d,line:null}; gaps.push({axis:"x",...e}) } } if(!gy){ const e=eq("y"); if(e){ gy={d:e.d,line:null}; gaps.push({axis:"y",...e}) } }
 return {dx:gx?gx.d:0,dy:gy?gy.d:0,gx:gx&&gx.line!=null?gx.line:null,gy:gy&&gy.line!=null?gy.line:null,gaps} }
function sveGuides(g,b){ const st=document.getElementById("stage"); if(!st) return; st.querySelectorAll(".sve-gd,.sve-gap").forEach(x=>x.remove()); if(!g) return; const cv=CV();
 if(g.gx!=null){ const e=document.createElement("i"); e.className="sve-gd v"; e.style.left=g.gx*cv.w+"px"; st.appendChild(e) } if(g.gy!=null){ const e=document.createElement("i"); e.className="sve-gd h"; e.style.top=g.gy*cv.h+"px"; st.appendChild(e) }
 for(const q of g.gaps||[]){ for(const [s,e2] of [[q.lo,q.want],[q.want+q.size,q.hi]]){ const r=document.createElement("i"); r.className="sve-gap"; if(q.axis==="x") r.style.cssText=`left:${s*cv.w}px;width:${(e2-s)*cv.w}px;top:${(b.y+(b.Y-b.y)/2)*cv.h-8}px;height:16px`; else r.style.cssText=`top:${s*cv.h}px;height:${(e2-s)*cv.h}px;left:${(b.x+(b.X-b.x)/2)*cv.w-8}px;width:16px`; st.appendChild(r) } } }
function sveStageDown(e){ if(e.button===2) return; sveColorClose(); sveCtxClose(); const st=document.getElementById("stage"); const cv=CV(); const pt=ev=>{ const r=st.getBoundingClientRect(); return {x:(ev.clientX-r.left)/sveScale/cv.w,y:(ev.clientY-r.top)/sveScale/cv.h} };
 const h=e.target.closest(".sve-h"); const wd=e.target.closest(".wd");
 if(h){ e.preventDefault(); e.stopPropagation(); const ws=sveSelW().filter(w=>!w.locked); if(!ws.length) return; const kind=h.dataset.h, b0=sveBBox(ws), O=ws.map(w=>({w,x:w.x,y:w.y,ww:w.w,hh:w.h,rot:w.rot||0})), p0=pt(e);
  if(kind==="rot"){ const w=ws[0], c={x:(w.x+w.w/2)*cv.w,y:(w.y+w.h/2)*cv.h}; const mv=ev=>{ const p=pt(ev); let a=Math.atan2(p.y*cv.h-c.y,p.x*cv.w-c.x)*180/Math.PI+90; if(a>180) a-=360; if(ev.shiftKey) a=Math.round(a/15)*15; else for(const s of [0,90,-90,180,-180,45,-45]) if(Math.abs(a-s)<4) a=s; w.rot=Math.round(a); sveRefresh(w); sveSelBox() };
   const up=()=>{ removeEventListener("pointermove",mv); removeEventListener("pointerup",up); if(w.rot===0) delete w.rot; sveCommit([w]); if(SVE.tab==="size") sveSettings() }; addEventListener("pointermove",mv); addEventListener("pointerup",up); return }
  const ar=(b0.X-b0.x)*cv.w/((b0.Y-b0.y)*cv.h);
  const mv=ev=>{ const p=pt(ev); let dx=p.x-p0.x, dy=p.y-p0.y; let {x,y,X,Y}=b0; if(kind.includes("w")) x=Math.min(X-.02,b0.x+dx); if(kind.includes("e")) X=Math.max(x+.02,b0.X+dx); if(kind.includes("n")) y=Math.min(Y-.01,b0.y+dy); if(kind.includes("s")) Y=Math.max(y+.01,b0.Y+dy);
   if((SVE.lockAR||ev.shiftKey||ws.length>1)&&kind.length===2){ const W=(X-x)*cv.w, Hh=(Y-y)*cv.h; if(W/Hh>ar){ const nh=W/ar/cv.h; if(kind.includes("n")) y=Y-nh; else Y=y+nh } else { const nw=Hh*ar/cv.w; if(kind.includes("w")) x=X-nw; else X=x+nw } }
   x=Math.max(0,x); y=Math.max(0,y); X=Math.min(1,X); Y=Math.min(1,Y); const sx=(X-x)/(b0.X-b0.x), sy=(Y-y)/(b0.Y-b0.y);
   for(const o of O){ o.w.x=sveR(x+(o.x-b0.x)*sx); o.w.y=sveR(y+(o.y-b0.y)*sy); o.w.w=sveR(Math.max(.02,o.ww*sx)); o.w.h=sveR(Math.max(.01,o.hh*sy)); o.w.pos="custom"; sveRefresh(o.w) } sveSelBox() };
  const up=()=>{ removeEventListener("pointermove",mv); removeEventListener("pointerup",up); sveCommit(ws); if(SVE.tab==="size") sveSettings(); sveLayersThumb(ws) }; addEventListener("pointermove",mv); addEventListener("pointerup",up); return }
 if(wd){ const id=wd.dataset.id, w=L().widgets.find(x=>x.id===id); if(!w) return; const add=e.shiftKey||e.ctrlKey||e.metaKey;
  if(add){ sveSelect([id],true); return } if(!SVESEL.has(id)) sveSelect(w.group&&!e.altKey?L().widgets.filter(x=>x.group===w.group).map(x=>x.id):[id]);
  const ws=sveSelW().filter(x=>!x.locked); if(!ws.length) return; e.preventDefault(); const p0=pt(e), b0=sveBBox(ws), O=ws.map(x=>({w:x,x:x.x,y:x.y})); let moved=false;
  const mv=ev=>{ const p=pt(ev); let dx=p.x-p0.x, dy=p.y-p0.y; if(!moved&&Math.abs(dx*cv.w)+Math.abs(dy*cv.h)<3/sveScale) return; moved=true;
   dx=Math.max(-b0.x,Math.min(1-b0.X,dx)); dy=Math.max(-b0.y,Math.min(1-b0.Y,dy)); let b={x:b0.x+dx,y:b0.y+dy,X:b0.X+dx,Y:b0.Y+dy}, g=null;
   if(S.settings.snap!==false&&!ev.altKey){ g=sveSnap(ws,b,cv,8/sveScale/Math.min(cv.w,cv.h)*1.0); dx+=g.dx; dy+=g.dy; b={x:b0.x+dx,y:b0.y+dy,X:b0.X+dx,Y:b0.Y+dy} }
   for(const o of O){ o.w.x=sveR(o.x+dx); o.w.y=sveR(o.y+dy); o.w.pos="custom"; sveRefresh(o.w) } sveGuides(g,b); sveSelBox() };
  const up=()=>{ removeEventListener("pointermove",mv); removeEventListener("pointerup",up); sveGuides(null); if(moved){ sveCommit(ws); if(SVE.tab==="size"&&ws.length===1) sveSettings() } }; addEventListener("pointermove",mv); addEventListener("pointerup",up); return }
 // تحديد بالسحب على مساحة فارغة
 const p0=pt(e), mq=document.createElement("div"); mq.className="sve-mq"; let on=false; const add=e.shiftKey||e.ctrlKey;
 const mv=ev=>{ const p=pt(ev); const x=Math.min(p.x,p0.x), y=Math.min(p.y,p0.y), X=Math.max(p.x,p0.x), Y=Math.max(p.y,p0.y); if(!on&&(X-x)*cv.w+(Y-y)*cv.h<6/sveScale) return; if(!on){ on=true; st.appendChild(mq) } mq.style.cssText=`left:${x*cv.w}px;top:${y*cv.h}px;width:${(X-x)*cv.w}px;height:${(Y-y)*cv.h}px`; mq.__r={x,y,X,Y} };
 const up=()=>{ removeEventListener("pointermove",mv); removeEventListener("pointerup",up); mq.remove(); if(!on){ if(!add) sveSelect([]); return } const r=mq.__r; const ids=L().widgets.filter(w=>w.x<r.X&&w.x+w.w>r.x&&w.y<r.Y&&w.y+w.h>r.y).map(w=>w.id); if(!add) SVESEL.clear(); sveSelect(ids,true) };
 addEventListener("pointermove",mv); addEventListener("pointerup",up) }
function sveLayersThumb(ws){ for(const w of ws){ const b=document.querySelector(`[data-sveth="${w.id}"]`); if(b){ b.innerHTML=""; b.__v=null } } sveLayers() }
function sveAlign(k){ const ws=sveSelW().filter(w=>!w.locked); if(!ws.length) return; const one=ws.length===1, b=one?{x:0,y:0,X:1,Y:1}:sveBBox(ws);
 if(k==="dh"||k==="dv"){ const P=k==="dh", a=[...ws].sort((m,n)=>P?m.x-n.x:m.y-n.y), tot=a.reduce((s,w)=>s+(P?w.w:w.h),0), span=P?b.X-b.x:b.Y-b.y, gap=(span-tot)/(a.length-1); let c=P?b.x:b.y; for(const w of a){ if(P) w.x=sveR(c); else w.y=sveR(c); c+=(P?w.w:w.h)+gap } }
 else for(const w of ws){ if(k==="l") w.x=sveR(b.X-w.w); if(k==="r") w.x=sveR(b.x); if(k==="c") w.x=sveR(b.x+(b.X-b.x-w.w)/2); if(k==="t") w.y=sveR(b.y); if(k==="b") w.y=sveR(b.Y-w.h); if(k==="m") w.y=sveR(b.y+(b.Y-b.y-w.h)/2); w.pos="custom" }
 sveCommit(ws); if(SVE.tab==="size") sveSettings() }
/** رتّب شاشتي تلقائياً: يتجنب وجه الكاميرا ومنتصف اللعبة وواجهة المنصة، ويحافظ على المقاسات (يصغّر عند الحاجة فقط) */
function sveArrange(){ const l=L(), cv=CV(), sc=s14Scene(l); const pick=sveSelW().length>1?sveSelW():l.widgets.filter(w=>w.visible!==false&&!w.locked&&!w.s14bg); if(!pick.length) return toast("ما فيه عناصر ظاهرة للترتيب");
 const bad=[]; const shrink=(r,f)=>r&&{x:r.x+r.w*(1-f)/2,y:r.y+r.h*(1-f)/2,w:r.w*f,h:r.h*f}; if(sc.cam) bad.push({r:shrink(sc.cam,.55),wt:3}); if(sc.cam2) bad.push({r:shrink(sc.cam2,.55),wt:3}); if(sc.game) bad.push({r:shrink(sc.game,.45),wt:2});
 try{ for(const z of s14SafeFor(s14Plat(l))) bad.push({r:z.r,wt:4}) }catch(_){}
 const ov=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 const placed=l.widgets.filter(w=>w.visible!==false&&!pick.includes(w)).map(w=>({x:w.x,y:w.y,w:w.w,h:w.h}));
 const items=[...pick].sort((a,b)=>b.w*b.h-a.w*a.h); const m=.02;
 for(const w of items){ let best=null; for(const f of [1,.85,.7]){ const W=w.w*f, H=w.h*f; if(W>1-2*m||H>1-2*m) continue; const N=24;
   for(let i=0;i<=N;i++) for(let j=0;j<=N;j++){ const r={x:m+(1-2*m-W)*i/N,y:m+(1-2*m-H)*j/N,w:W,h:H}; let cost=0; for(const b of bad) cost+=ov(r,b.r)/(W*H)*b.wt; for(const p of placed) cost+=ov(r,{x:p.x-.01,y:p.y-.01,w:p.w+.02,h:p.h+.02})/(W*H)*6;
    const ex=Math.min(r.x,1-r.x-W), ey=Math.min(r.y,1-r.y-H); cost+=Math.min(ex,ey)*.6+(1-f)*.8+Math.hypot(r.x-w.x,r.y-w.y)*.15; if(!best||cost<best.c) best={c:cost,r} } if(best&&best.c<.25) break }
  if(best){ Object.assign(w,{x:sveR(best.r.x),y:sveR(best.r.y),w:sveR(best.r.w),h:sveR(best.r.h),pos:"custom"}); placed.push({...best.r}) } }
 save(); pushLayout(); renderPage(true); toast(`✨ ترتّبت ${items.length} عناصر — تقدر تتراجع بـ Ctrl+Z أو زر التراجع`) }

/* ---------- القائمة بالزر الأيمن ---------- */
function sveCtxClose(){ document.querySelectorAll(".sve-ctx").forEach(x=>x.remove()) }
function sveCtx(x,y){ sveCtxClose(); const ws=sveSelW(); if(!ws.length) return; const one=ws.length===1, w=ws[0]; const m=document.createElement("div"); m.className="sve-ctx";
 m.innerHTML=`${one?`<button data-svedo="ren">${sveI("edit")} إعادة تسمية</button><button data-svedo="text">${sveI("edit")} تعديل النص</button>`:""}<button data-svedo="dup">${sveI("copy")} تكرار<kbd>Ctrl+D</kbd></button><hr>
  <button data-svez2="front">${sveI("front")} للأمام<kbd>]</kbd></button><button data-svez2="back">${sveI("back")} للخلف<kbd>[</kbd></button><hr>
  <button data-svedo="${w.visible===false?"show":"hide"}">${sveI(w.visible===false?"eye":"eyeoff")} ${w.visible===false?"إظهار":"إخفاء"}</button><button data-svedo="${w.locked?"unlock":"lock"}">${sveI(w.locked?"unlock":"lock")} ${w.locked?"فك القفل":"قفل الموقع"}</button>
  ${one?"":`<button data-sve="folder">${sveI("folder")} وضع في مجلد<kbd>Ctrl+G</kbd></button>`}${one?`<button data-svedo="wlink">${sveI("link")} نسخ رابط العنصر</button>`:""}<hr><button data-svedo="del" style="color:#fca5a5">${sveI("trash")} حذف<kbd>Del</kbd></button>`;
 (document.getElementById("root")||document.body).appendChild(m); m.style.left=Math.min(innerWidth-m.offsetWidth-8,x)+"px"; m.style.top=Math.min(innerHeight-m.offsetHeight-8,y)+"px" }

/* ---------- إجراءات ---------- */
function sveDo(k){ const ws=sveSelW(); const l=L();
 if(k==="del"){ if(!ws.length) return; l.widgets=l.widgets.filter(w=>!SVESEL.has(w.id)); SVESEL.clear(); S.sel=null; save(); pushLayout(); toast(`🗑 حُذف ${ws.length>1?ws.length+" عناصر":"العنصر"} — تقدر تتراجع بـ Ctrl+Z`); return renderPage(true) }
 if(k==="dup"){ const ids=[]; let z=Math.max(0,...l.widgets.map(x=>x.z)); for(const w of ws){ const n=sveClone(w); n.id="w_"+uid(); n.name=(w.name||"")+" (نسخة)"; n.x=sveR(Math.min(1-n.w,w.x+.02)); n.y=sveR(Math.min(1-n.h,w.y+.02)); n.z=++z; l.widgets.push(n); ids.push(n.id) } save(); pushLayout(); SVESEL.clear(); ids.forEach(i=>SVESEL.add(i)); S.sel=ids[ids.length-1]; return renderPage(true) }
 if(["hide","show","lock","unlock"].includes(k)){ for(const w of ws){ if(k==="hide") w.visible=false; if(k==="show") w.visible=true; if(k==="lock") w.locked=true; if(k==="unlock") w.locked=false } return sveCommit(ws,true) }
 if(k==="ren"){ const w=ws[0]; if(!w) return; return ask("اسم العنصر",w.name||"").then(n=>{ if(!n) return; w.name=n.slice(0,60); sveCommit([w],true) }) }
 if(k==="text"){ const w=ws[0]; if(w) sveInlineEdit(w); return }
 if(k==="wlink"){ const w=ws[0]; if(!w) return; const u=overlayURL(SVED.live||l,w.id); try{ navigator.clipboard.writeText(u) }catch(_){} toast(sveDirty()?"🔗 نُسخ رابط العنصر — يعرض آخر نسخة منشورة":"🔗 نُسخ رابط العنصر وحده"); return } }
function sveZ(k){ const ws=sveSelW(); if(!ws.length) return; const all=[...L().widgets].sort((a,b)=>a.z-b.z);
 for(const w of (k==="front"||k==="top")?[...ws].reverse():ws){ const i=all.indexOf(w); all.splice(i,1); if(k==="top") all.push(w); else if(k==="bottom") all.unshift(w); else if(k==="front") all.splice(Math.min(all.length,i+1),0,w); else all.splice(Math.max(0,i-1),0,w) }
 all.forEach((w,i)=>w.z=i+1); save(); pushLayout(); renderPage(true) }
function sveInlineEdit(w){ if(w.title==null) return toast("هذا العنصر ما له عنوان قابل للتعديل"); const st=document.getElementById("stage"); const cv=CV(); const inp=document.createElement("input"); inp.className="sve-inl"; inp.value=w.title||"";
 const r=st.getBoundingClientRect(); inp.style.cssText=`position:fixed;left:${r.left+(w.x+w.w/2)*cv.w*sveScale}px;top:${r.top+w.y*cv.h*sveScale}px;transform:translate(-50%,-110%)`; document.body.appendChild(inp); inp.focus(); inp.select();
 const done=ok=>{ if(ok){ w.title=inp.value.slice(0,80); sveCommit([w]); if(SVE.tab==="content") sveSettings() } inp.remove() }; inp.addEventListener("keydown",e=>{ e.stopPropagation(); if(e.key==="Enter") done(true); if(e.key==="Escape") done(false) }); inp.addEventListener("blur",()=>done(true)) }
function sveFolder(){ const ws=sveSelW(); if(!ws.length) return toast("حدّد عنصرين أو أكثر أولاً"); ask("اسم المجلد","مجلد "+([...new Set(L().widgets.map(x=>x.group).filter(Boolean))].length+1)).then(n=>{ if(!n) return; ws.forEach(w=>w.group=n.slice(0,30)); sveCommit(ws,true) }) }
function sveHistory(){ const l=SVED.live||L(); const V=sveVersions(l.id); const m=modal(`<div style="font-family:'IBM Plex Sans Arabic'"><h3 style="margin-top:0">سجل النسخ المنشورة — ${esc(l.name)}</h3><p class="mut small">كل مرة تضغط «تطبيق على البث» نحفظ النسخة اللي قبلها هنا (آخر 15 نسخة، في هذا المتصفح). الاستعادة تحطها كمسودة — وتنشرها بعد ما تراجعها.</p>
  <div class="sve-vers" style="--e0:#07090d;--el:#222836">${V.map((v,i)=>`<div><span>${new Date(v.at).toLocaleString("ar-SA",{dateStyle:"medium",timeStyle:"short"})}</span><small class="mut">${v.n} عنصر</small><span class="sp"></span><button class="btn sm" data-svever="${i}">استعادة كمسودة</button></div>`).join("")||'<p class="mut">ما فيه نسخ سابقة بعد — تنحفظ أول نسخة عند أول «تطبيق على البث».</p>'}</div><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-close>إغلاق</button></div></div>`);
 m.addEventListener("click",e=>{ const b=e.target.closest("[data-svever]"); if(!b) return; const v=V[+b.dataset.svever]; if(!v) return; m.remove(); SVED.hist.push(SVED.last); sveRestore(JSON.stringify(v.d)); toast("↩ رجعت النسخة كمسودة — راجعها ثم «تطبيق على البث»") }) }
function sveDemo(k){ if(!S14.sb) return; const now=Date.now(), i=Math.floor(Math.random()*10), vs=[...views.values()], src=s14SbSrc(), u=s14User(i);
 if(k==="donation") s14SbEv({type:"donation",name:u.name,user:u,amount:[5,10,25,50,100][i%5],currency:(S.donCfg&&S.donCfg.currency)||"USD",message:"دعم تجريبي من المحرر 💙"});
 else if(k==="subm"){ const logs=subathonOp(S14.sb.C.subathon,{op:"add",ms:-5*60e3,source:"manual",reason:"تجربة"},now)||[]; deliver(vs,{t:"clock",C:S14.sb.C,now,logs},src) }
 else if(k==="goal"){ s14SbEv({type:"like",user:u,count:20000}); s14SbEv({type:"donation",name:u.name,user:u,amount:1000,currency:(S.donCfg&&S.donCfg.currency)||"USD",message:"تحقق الهدف 🎯"}) }
 else s14Demo(k) }

/* ---------- الربط بالصفحة ---------- */
if(SVE_ON){
 window.__sveProps0=renderProps; window.__sveLayers0=renderLayers;
 renderProps=function(){ if(sveActive()&&document.getElementById("sve-set")) return sveSettings(); return window.__sveProps0.apply(this,arguments) };
 renderLayers=function(){ if(sveActive()&&document.getElementById("sve-lys")) return sveLayers(); return window.__sveLayers0.apply(this,arguments) };
 const rp0=renderPage; renderPage=function(soft){ if(S.page!=="studio"){ if(SVED.draft) sveExit(); return rp0(soft) }
  sveEnter(); if(SVED.draft&&!S.layouts.includes(SVED.draft)){ SVED.draft=null; SVED.live=null; SVED.lid=null; sveEnter() }
  const known=SVE.known||new Set(); if(S.sel&&SVE.known&&!known.has(S.sel)){ const nw=L().widgets.find(w=>w.id===S.sel); if(nw) SVE.lastTab[nw.type]=sveDesigns(nw).length>3?"design":"content" } SVE.known=new Set(L().widgets.map(w=>w.id));
  if(S.sel&&!SVESEL.has(S.sel)){ SVESEL.clear(); SVESEL.add(S.sel) } [...SVESEL].forEach(id=>{ if(!L().widgets.some(w=>w.id===id)) SVESEL.delete(id) });
  sveCss(); views.clear(); const pg=document.getElementById("pg"); pg.innerHTML=sveHTML(); sveMountStage(); sveLayers(); sveSettings();
  const st=document.getElementById("stage"); st.addEventListener("pointerdown",sveStageDown); st.addEventListener("dblclick",e=>{ const wd=e.target.closest(".wd"); if(!wd) return; const w=L().widgets.find(x=>x.id===wd.dataset.id); if(w) sveInlineEdit(w) });
  st.addEventListener("contextmenu",e=>{ const wd=e.target.closest(".wd"); if(!wd) return; e.preventDefault(); if(!SVESEL.has(wd.dataset.id)) sveSelect([wd.dataset.id]); sveCtx(e.clientX,e.clientY) });
  document.querySelectorAll("[data-go]").forEach(b=>b.classList.toggle("on",b.dataset.go===S.page)); if(typeof v27Nav==="function"&&(typeof V71_ON==="undefined"||V71_ON)&&document.getElementById("nav")) v27Nav() };
 document.addEventListener("click",e=>{ if(S.page!=="studio") return; if(!e.target.closest(".sve-ctx")) sveCtxClose(); if(!e.target.closest(".sve-cp,[data-svec]")) sveColorClose(); const t=e.target.closest("[data-sve],[data-svebg],[data-svez],[data-svedemo],[data-svely],[data-svevis],[data-svelock],[data-svefold],[data-svegsel],[data-svetab],[data-svecat],[data-sved],[data-svec],[data-svecx],[data-svemo],[data-svepos],[data-sveal],[data-sverot],[data-svez2],[data-svedo],[data-svectx],[data-svebpal]"); if(!t) return; const d=t.dataset;
  if(d.svely&&!e.target.closest(".ic")){ return sveSelect([d.svely],e.shiftKey||e.ctrlKey||e.metaKey) }
  if(d.svevis){ const w=L().widgets.find(x=>x.id===d.svevis); if(w){ w.visible=w.visible===false; sveCommit([w],false); sveLayers() } return }
  if(d.svelock){ const w=L().widgets.find(x=>x.id===d.svelock); if(w){ w.locked=!w.locked; sveCommit([w],false); sveLayers() } return }
  if(d.svegsel){ e.stopPropagation(); return sveSelect(L().widgets.filter(w=>w.group===d.svegsel).map(w=>w.id)) }
  if(d.svefold!==undefined){ SVE.fold[d.svefold]=!SVE.fold[d.svefold]; return sveLayers() }
  if(d.svetab){ const w=svePrim(); SVE.tab=d.svetab; if(w) SVE.lastTab[w.type]=d.svetab; return sveSettings() }
  if(d.svecat!==undefined){ SVE.cat=d.svecat; return sveSettings() }
  if(d.sved){ const w=svePrim(); if(!w) return; w[sveDKey(w)]=d.sved; document.querySelectorAll(".sve-dc").forEach(x=>x.classList.toggle("on",x.dataset.sved===d.sved)); save(); pushLayout(); const v=views.get(w.id); const cv=CV(), nv=new View(w,cv,{refW:cv.w,editor:!SVE.anim,sel:S.sel,globalFx:S.settings.fx,data:s14Src,mute:true}); const st=document.getElementById("stage"); if(v&&v.el.parentNode){ v.el.replaceWith(nv.el) } else st.insertBefore(nv.el,st.querySelector(".s14-safe,.sve-selb")); views.set(w.id,nv); try{ nv.refresh(s14Src(),true) }catch(_){} sveSelBox(); sveLayersThumb([w]); return }
  if(d.svec){ e.stopPropagation(); return sveColorOpen(t,d.svec) }
  if(d.svecx){ const w=svePrim(); if(!w) return; delete w[d.svecx]; if(d.svecx==="sveBg"){ delete w.sveBg2 } return sveCommit([w],true) }
  if(d.svemo){ const w=svePrim(); if(!w) return; if(d.v==="none") delete w[d.svemo]; else w[d.svemo]=d.v; save(); pushLayout(); sveRefresh(w); t.parentElement.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b===t)); const v=views.get(w.id); if(v&&d.svemo!=="sveLoop") svePlay(v.el,w,d.svemo==="sveOut",()=>{}); return }
  if(d.svepos){ const w=svePrim(); if(!w) return; if(d.svepos==="mc"){ w.x=sveR((1-w.w)/2); w.y=sveR((1-w.h)/2); w.pos="custom" } else { applyPreset(w,d.svepos,CV()) } return sveCommit([w],true) }
  if(d.sveal) return sveAlign(d.sveal);
  if(d.sverot!==undefined){ const w=svePrim(); if(!w) return; const v=+d.sverot; w.rot=v===0?0:(((w.rot||0)+v+540)%360)-180; if(!w.rot) delete w.rot; return sveCommit([w],true) }
  if(d.svez2){ sveCtxClose(); return sveZ(d.svez2) }
  if(d.svedo){ sveCtxClose(); return sveDo(d.svedo) }
  if(d.svectx){ const r=t.getBoundingClientRect(); e.stopPropagation(); return sveCtx(r.left,r.bottom+4) }
  if(d.svebpal){ const p=UDE_PAL.find(x=>x.id===d.svebpal); if(p){ Object.assign(sveBrand(),{p:p.accent,s:p.line,t:p.text,b:p.bg}); save(); sveSettings() } return }
  if(d.svebg){ SVE.bg=d.svebg; return renderPage(true) }
  if(d.svez){ const fitS=sveScale; SVE.zoom=d.svez==="0"?0:Math.max(.08,Math.min(2,(SVE.zoom||fitS)*(d.svez==="+"?1.25:.8))); return renderPage(true) }
  if(d.svedemo) return sveDemo(d.svedemo);
  const k=d.sve; if(!k) return;
  if(k==="hideL"||k==="hideR"){ SVE[k]=!SVE[k]; document.getElementById("sve").classList.toggle(k,SVE[k]); t.classList.toggle("on",!SVE[k]); return setTimeout(sveFit,30) }
  if(k==="undo") return sveUndo(); if(k==="redo") return sveRedo();
  if(k==="bounds"){ SVE.bounds=!SVE.bounds; t.classList.toggle("on",SVE.bounds); document.getElementById("sve-stw").classList.toggle("bounds",SVE.bounds); return }
  if(k==="safe"){ const sc=s14Scene(); sc.safe=sc.safe===false; save(); pushLayout(); return renderPage(true) }
  if(k==="anim"){ SVE.anim=!SVE.anim; toast(SVE.anim?"▶ معاينة التحريكات مثل البث — التحديد ما زال يعمل":"⏸ رجعنا لوضع التعديل"); return renderPage(true) }
  if(k==="arrange") return sveArrange();
  if(k==="full"){ const el=document.getElementById("sve-stw"); if(document.fullscreenElement) document.exitFullscreen(); else if(el.requestFullscreen) el.requestFullscreen().catch(()=>toast("المتصفح منع ملء الشاشة")); return }
  if(k==="oldEditor"){ if(sveDirty()) sveAutosave(); try{ localStorage.setItem("b6s_sve","0") }catch(_){} sveExit(); location.reload(); return }
  if(k==="help"){ const f=document.querySelector(".v27-fab"); if(f) f.click(); return }
  if(k==="apply") return sveApply(); if(k==="discard") return sveDiscard(); if(k==="history") return sveHistory();
  if(k==="link"){ try{ navigator.clipboard.writeText(overlayURL(SVED.live||L())) }catch(_){} return toast(sveDirty()?"🔗 نُسخ الرابط الموحد — عندك تعديلات ما وصلت للبث، اضغط «تطبيق على البث»":"🔗 نُسخ الرابط الموحد (نفس الرابط دائماً)") }
  if(k==="test"){ if(S14.sb) return s14SbStop(); return s14SbStart() }
  if(k==="folder") return sveFolder(); if(k==="ungroup"){ const ws=sveSelW(); ws.forEach(w=>delete w.group); return sveCommit(ws,true) }
  if(k==="brandAll"){ const n=sveBrandApply(L().widgets,sveBrand()); save(); pushLayout(); renderPage(true); return toast(`🎨 تطبّقت هوية البث على ${n} عنصر — في المسودة`) }
  if(k==="brandSel"||k==="brandOne"){ const ws=sveSelW(); const n=sveBrandApply(ws,sveBrand()); save(); pushLayout(); renderPage(true); return toast(`🎨 تطبّقت هوية البث على ${n===1?"العنصر":n+" عناصر"}`) }
  if(k==="sceneMenu"){ const r=t.getBoundingClientRect(); sveCtxClose(); const m=document.createElement("div"); m.className="sve-ctx"; (document.getElementById("root")||document.body).appendChild(m); m.innerHTML=`<button data-lay="new">${sveI("plus")} مشهد جديد</button><button data-lay="dup">${sveI("copy")} نسخ المشهد</button><button data-lay="ren">${sveI("edit")} إعادة تسمية</button><hr><button data-lay="del" style="color:#fca5a5">${sveI("trash")} حذف المشهد</button><hr><button data-lyimp>📥 استيراد تصميم</button><button data-lyshare>📤 مشاركة التصميم</button>${LYS().undo?`<button data-lyundo>↩ تراجع عن الاستيراد</button>`:""}<button data-go="layouts">🎨 مكتبة التصاميم</button><hr><button data-sve="oldEditor">${sveI("history")} فتح المحرر القديم</button>`; m.style.left=r.left+"px"; m.style.top=r.bottom+6+"px"; m.addEventListener("click",()=>setTimeout(sveCtxClose,0)); return }
  if(k==="playOne"){ const w=svePrim(), v=w&&views.get(w.id); if(v) svePlay(v.el,w,false); return } },true);
 document.addEventListener("input",e=>{ if(S.page!=="studio"||!sveActive()) return; const t=e.target, d=t.dataset;
  if(d.sveq!==undefined){ SVE.q=t.value; return sveLayers() }
  if(d.sver){ const w=svePrim(); if(!w) return; const v=+t.value, k=d.sver; w[k]=v; if(k==="rot"&&!v) delete w.rot; const lab=document.querySelector(`[data-sverv="${k}"]`); if(lab) lab.textContent=/fontScale|opacity|BgA/.test(k)?Math.round(v*100)+"%":k==="sveSh"?Math.round(v*100)+"%":k==="rot"||k==="sveGa"?v+"°":k==="sveSpd"?v.toFixed(1)+"×":k==="sveDur"?v+"ms":/Rad|BdW|GlowS/.test(k)?v+"px":v; sveRefresh(w); sveSelBox(); clearTimeout(SVE.rt); SVE.rt=setTimeout(()=>{ save(); pushLayout() },250) } });
 document.addEventListener("change",e=>{ if(S.page!=="studio"||!sveActive()) return; const t=e.target, d=t.dataset;
  if(d.svef){ const w=svePrim(); if(!w) return; w[d.svef]=t.checked; return sveCommit([w],d.svef==="visible"||d.svef==="locked") }
  if(d.svenofx!==undefined){ const w=svePrim(); if(!w) return; if(t.checked) delete w.sveNoFx; else w.sveNoFx=true; return sveCommit([w],true) }
  if(d.svesel){ const w=svePrim(); if(!w) return; if(t.value) w[d.svesel]=t.value; else delete w[d.svesel]; return sveCommit([w]) }
  if(d.svetext){ const w=svePrim(); if(!w) return; w[d.svetext]=t.value.slice(0,80); return sveCommit([w]) }
  if(d.svear!==undefined){ SVE.lockAR=t.checked; return }
  if(d.svepx){ const w=svePrim(); if(!w) return; const cv=CV(), v=Math.round(+t.value||0), k=d.svepx; const ar=w.w*cv.w/(w.h*cv.h);
   if(k==="x") w.x=sveR(Math.max(0,Math.min(1-w.w,v/cv.w))); if(k==="y") w.y=sveR(Math.max(0,Math.min(1-w.h,v/cv.h)));
   if(k==="w"){ w.w=sveR(Math.max(.02,Math.min(1-w.x,v/cv.w))); if(SVE.lockAR) w.h=sveR(Math.min(1-w.y,w.w*cv.w/ar/cv.h)) } if(k==="h"){ w.h=sveR(Math.max(.01,Math.min(1-w.y,v/cv.h))); if(SVE.lockAR) w.w=sveR(Math.min(1-w.x,w.h*cv.h*ar/cv.w)) }
   w.pos="custom"; return sveCommit([w],true) }
  if(d.svegroup!==undefined){ const w=svePrim(); if(!w) return; if(t.value==="@new") return ask("اسم المجلد","مجلد جديد").then(n=>{ if(n){ w.group=n.slice(0,30); sveCommit([w],true) } else sveSettings() }); if(t.value) w.group=t.value; else delete w.group; return sveCommit([w],true) }
  if(d.svesafe!==undefined||d.svemock!==undefined){ const sc=s14Scene(); if(d.svesafe!==undefined) sc.safe=t.checked; else sc.mock=t.checked; save(); pushLayout(); return renderPage(true) } });
 // ترتيب الطبقات بالسحب
 document.addEventListener("dragstart",e=>{ const r=e.target.closest&&e.target.closest("[data-svely]"); if(!r||S.page!=="studio") return; SVE.drag=r.dataset.svely; e.dataTransfer.effectAllowed="move"; try{ e.dataTransfer.setData("text/plain",SVE.drag) }catch(_){} });
 document.addEventListener("dragover",e=>{ const r=e.target.closest&&e.target.closest("[data-svely]"); if(!r||!SVE.drag) return; e.preventDefault(); document.querySelectorAll(".sve-ly.drop").forEach(x=>x.classList.remove("drop")); r.classList.add("drop") });
 document.addEventListener("drop",e=>{ const r=e.target.closest&&e.target.closest("[data-svely]"); if(!r||!SVE.drag) return; e.preventDefault(); const from=L().widgets.find(w=>w.id===SVE.drag), to=L().widgets.find(w=>w.id===r.dataset.svely); SVE.drag=null; if(!from||!to||from===to) return;
  const all=[...L().widgets].sort((a,b)=>b.z-a.z); all.splice(all.indexOf(from),1); all.splice(all.indexOf(to),0,from); if(to.group) from.group=to.group; else delete from.group; all.forEach((w,i)=>w.z=all.length-i); save(); pushLayout(); renderPage(true) });
 document.addEventListener("dragend",()=>{ SVE.drag=null; document.querySelectorAll(".sve-ly.drop").forEach(x=>x.classList.remove("drop")) });
 document.addEventListener("dblclick",e=>{ if(S.page!=="studio") return; const b=e.target.closest("[data-sveren]"); if(b){ SVESEL.clear(); SVESEL.add(b.dataset.sveren); S.sel=b.dataset.sveren; sveDo("ren") } const g=e.target.closest("[data-svegren]"); if(g){ const old=g.dataset.svegren; ask("اسم المجلد",old).then(n=>{ if(!n) return; L().widgets.forEach(w=>{ if(w.group===old) w.group=n.slice(0,30) }); SVE.fold[n]=SVE.fold[old]; save(); pushLayout(); sveLayers() }) } });
 document.addEventListener("contextmenu",e=>{ if(S.page!=="studio") return; const r=e.target.closest("[data-svely]"); if(!r) return; e.preventDefault(); if(!SVESEL.has(r.dataset.svely)) sveSelect([r.dataset.svely]); sveCtx(e.clientX,e.clientY) });
 window.addEventListener("keydown",e=>{ if(S.page!=="studio"||!sveActive()) return; const a=document.activeElement; if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)) return; const c=e.ctrlKey||e.metaKey, k=e.key; let h=true;
  if(c&&(k==="z"||k==="Z")&&!e.shiftKey) sveUndo(); else if(c&&(k==="y"||(k.toLowerCase()==="z"&&e.shiftKey))) sveRedo();
  else if(c&&k.toLowerCase()==="d") sveDo("dup"); else if(c&&k.toLowerCase()==="a") sveSelect(L().widgets.map(w=>w.id)); else if(c&&k.toLowerCase()==="g") sveFolder();
  else if(k==="Delete"||k==="Backspace"){ if(SVESEL.size) sveDo("del"); else h=false } else if(k==="Escape"){ sveCtxClose(); sveColorClose(); sveSelect([]) } else if(k==="]") sveZ("front"); else if(k==="[") sveZ("back");
  else if(k.startsWith("Arrow")&&SVESEL.size){ const cv=CV(), st=e.shiftKey?10:1, m={ArrowLeft:[-st,0],ArrowRight:[st,0],ArrowUp:[0,-st],ArrowDown:[0,st]}[k]; const ws=sveSelW().filter(w=>!w.locked); for(const w of ws){ w.x=sveR(Math.max(0,Math.min(1-w.w,w.x+m[0]/cv.w))); w.y=sveR(Math.max(0,Math.min(1-w.h,w.y+m[1]/cv.h))); w.pos="custom"; sveRefresh(w) } sveSelBox(); clearTimeout(SVE.kt); SVE.kt=setTimeout(()=>{ save(); pushLayout(); if(SVE.tab==="size") sveSettings() },300) }
  else h=false; if(h){ e.preventDefault(); e.stopImmediatePropagation() } },true);
 addEventListener("beforeunload",()=>{ try{ sveAutosave() }catch(_){} });
 document.addEventListener("toggle",e=>{ if(e.target&&e.target.classList&&e.target.classList.contains("sve-real")) SVE.real=e.target.open },true);
}
/* الرجوع للمحرر الجديد من الواجهة القديمة */
if(!SVE_ON&&typeof s14HTML==="function"){ const o=s14HTML; s14HTML=function(){ return o().replace('<button class="btn sm" data-lyimp>','<button class="btn sm pri" data-svenew>✨ المحرر الجديد</button><button class="btn sm" data-lyimp>') };
 document.addEventListener("click",e=>{ if(e.target.closest&&e.target.closest("[data-svenew]")){ try{ localStorage.removeItem("b6s_sve") }catch(_){} location.reload() } }) }
