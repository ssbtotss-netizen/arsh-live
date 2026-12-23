// ====== بار لايف — B6O6 LIVE BAR (شريط واحد يجمع تفاعلات البث) ======
// - يستخدم نفس مصادر بيانات المنصة (آخر الأحداث، القوائم، الدونيشن، السابثون، مدة البث) — لا احتساب مكرر.
// - الدونيشن المالي منفصل عن كوينز تيك توك وعن بقية التفاعلات.
// - كل قسم يتحدث وحده عند تغيّر محتواه فقط (بدون إعادة رسم الشريط)، والتبديل التلقائي لكل قسم مستقل.
// - التجارب (lbTest) تُعرض مؤقتاً ولا تلمس الإحصائيات أو السابثون أو بيانات البث.
import { View } from "./view.js";
import { LB_DEFAULTS } from "./livebardefs.js";
import { esc, avatar } from "./defs.js";
import { lbEntries } from "./lb.js";
import { recentDonations, donorTotals, fmtMoney, displayName, goalProgress } from "./donations.js";
import { remaining, fmtClock } from "./clock.js";
import { durOf } from "./duration.js";
import { fcData } from "./followers.js";
import { statsState } from "./livestats.js";

/* ================= أيقونات خطية ================= */
const LBAR_I={
 follow:'<path d="M15 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1"/><circle cx="8.5" cy="7" r="3.5"/><path d="M19 8v6M22 11h-6"/>',
 money:'<rect x="2" y="6" width="20" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
 crown:'<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z"/>',
 gift:'<rect x="3" y="9" width="18" height="12" rx="1.5"/><path d="M12 9v12M3 13h18M12 9C9 9 7 7.5 7.5 5.5 8.2 3 11 4.5 12 9zm0 0c3 0 5-1.5 4.5-3.5C15.8 3 13 4.5 12 9z"/>',
 coin:'<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.2c0-1.2 1.1-1.9 2.5-1.9s2.5.7 2.5 1.8-1 1.6-2.5 2-2.6.9-2.6 2.1 1.1 1.9 2.6 1.9 2.5-.8 2.5-1.9"/>',
 heart:'<path d="M12 20s-7-4.4-9.2-8.7C1.3 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 5.4 3.1 1.8-1.9 3.3-3.1 5.4-3.1 3.6 0 5.3 3.7 3.8 6.8C19 15.6 12 20 12 20z"/>',
 tap:'<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v3.5c0 3.6-2.4 6.5-6 6.5h-.6c-2 0-3.3-.8-4.5-2.2L5 15.6a1.5 1.5 0 0 1 2.2-2L9 15.5"/>',
 chat:'<path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.1-4.4A8 8 0 1 1 21 12z"/>',
 door:'<path d="M14 3h5v18h-5M10 17l5-5-5-5M15 12H3"/>',
 share:'<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3"/>',
 users:'<path d="M17 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="10" cy="7.5" r="3.5"/><path d="M21 20v-1.5a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8"/>',
 eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
 text:'<path d="M5 6h14M12 6v13M9 19h6"/>',
 star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
 badge:'<path d="M12 2l2.4 2 3.1-.3.7 3 2.6 1.8-1.2 2.9 1.2 2.9-2.6 1.8-.7 3-3.1-.3L12 22l-2.4-2-3.1.3-.7-3L3.2 15.5l1.2-2.9-1.2-2.9 2.6-1.8.7-3 3.1.3z"/>'
};
export const lbarIcon=(k,cls)=>`<svg class="${cls||"lbri"}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LBAR_I[k]||LBI.star}</svg>`;

/* ================= أنواع المحتوى ================= */
// g: مجموعة العرض في اللوحة · money: قيمة مالية (دونيشن) · coins: كوينز تيك توك
export const LB_KINDS={
 follow:{ar:"آخر متابع",t:"آخر متابع",ic:"follow",g:"التفاعل"},
 like:{ar:"آخر مكبس",t:"آخر مكبس",ic:"tap",g:"التفاعل"},
 topLiker:{ar:"أعلى مكبس",t:"أعلى مكبس",ic:"tap",g:"التفاعل"},
 comment:{ar:"آخر معلق",t:"آخر تعليق",ic:"chat",g:"التفاعل"},
 join:{ar:"آخر شخص دخل البث",t:"آخر دخول",ic:"door",g:"التفاعل"},
 share:{ar:"آخر مشاركة",t:"آخر مشاركة",ic:"share",g:"التفاعل"},
 gift:{ar:"آخر مرسل هدية",t:"آخر هدية",ic:"gift",g:"هدايا تيك توك (كوينز)",coins:1},
 topGifter:{ar:"أعلى داعم بالكوينز",t:"أعلى داعم",ic:"crown",g:"هدايا تيك توك (كوينز)",coins:1},
 totalCoins:{ar:"إجمالي الكوينز",t:"إجمالي الكوينز",ic:"coin",g:"هدايا تيك توك (كوينز)",coins:1,stat:1},
 donation:{ar:"آخر داعم دونيشن",t:"آخر داعم",ic:"money",g:"الدونيشن المالي",money:1},
 topDonor:{ar:"أعلى داعم دونيشن",t:"أعلى داعم",ic:"crown",g:"الدونيشن المالي",money:1},
 totalMoney:{ar:"إجمالي الدعم المالي",t:"إجمالي الدعم",ic:"money",g:"الدونيشن المالي",money:1,stat:1},
 donGoal:{ar:"هدف الدونيشن",t:"هدف الدعم",ic:"target",g:"الدونيشن المالي",money:1,stat:1},
 followers:{ar:"عدد المتابعين",t:"المتابعين",ic:"users",g:"الأرقام",stat:1},
 viewers:{ar:"عدد المشاهدين الحالي",t:"المشاهدين",ic:"eye",g:"الأرقام",stat:1},
 totalLikes:{ar:"إجمالي التكبيس",t:"إجمالي التكبيس",ic:"heart",g:"الأرقام",stat:1},
 subathon:{ar:"مؤقت السابثون",t:"السابثون",ic:"timer",g:"الوقت",stat:1},
 duration:{ar:"مدة البث",t:"مدة البث",ic:"clock",g:"الوقت",stat:1},
 custom:{ar:"نص مخصص",t:"",ic:"text",g:"نصوص",stat:1},
 creator:{ar:"اسم صانع المحتوى",t:"صانع المحتوى",ic:"star",g:"نصوص",stat:1},
 sponsor:{ar:"شعار الراعي الرسمي",t:"الراعي الرسمي",ic:"badge",g:"نصوص",stat:1}
};
const lbarNf=(n)=>Number(n||0).toLocaleString("en-US");
const lbarShort=(n)=>{ n=+n||0; return n>=1e6?(n/1e6).toFixed(n>=1e7?0:1).replace(/\.0$/,"")+"M":n>=1e4?(n/1e3).toFixed(n>=1e5?0:1).replace(/\.0$/,"")+"K":lbarNf(n) };

/** قيمة نوع في هذه اللحظة من بيانات المنصة الحقيقية: {name, av, val, cur, sig} أو null */
export function lbValue(kind,src,sec,w,now){ if(!src) src={}; const C=src.C||{}, L=C.latest||{}, D=src.D||{}, DN=src.DN||{list:[]}, DC=src.DC||{};
 try{
  switch(kind){
   case "follow": case "join": case "share": { const e=L[kind]; return e?{name:e.name,av:e.av,sig:e.id}:null }
   case "like": { const e=L.like; return e?{name:e.name,av:e.av,val:lbarNf(e.count),sig:e.id+":"+e.count}:null }
   case "comment": { const e=L.comment; return e?{name:e.name,av:e.av,val:String(e.text||"").slice(0,40),txt:1,sig:e.id}:null }
   case "gift": { const e=L.gift; return e?{name:e.name,av:e.av,val:"×"+lbarNf(e.count||1),gift:e.gift,coins:(+e.value||0)*(+e.count||1),sig:e.id}:null }
   case "topLiker": case "topGifter": { const x=(lbEntries({source:kind==="topLiker"?"likes":"gifts",topN:1,period:"session"},src)||[])[0]; return x&&x.v>0?{name:x.name,av:x.av||"",val:lbarShort(x.v),sig:x.k+":"+x.v}:null }
   case "totalCoins": return {val:lbarShort(D.tot&&D.tot.gifts||0),sig:"tc"+(D.tot&&D.tot.gifts||0)};
   case "totalLikes": return {val:lbarShort(D.tot&&D.tot.likes||0),sig:"tl"+(D.tot&&D.tot.likes||0)};
   case "donation": { const d=(recentDonations(DN,DC,{limit:1})||[])[0]; return d?{name:displayName(d,DC),av:d.anonymous?"":d.avatar||"",val:fmtMoney(d.amount-(d.refunded||0),d.currency),money:1,amt:+d.amount,cur:d.currency,sig:d.id}:null }
   case "topDonor": { const x=(donorTotals(DN,DC,{period:"session"})||[])[0]; return x?{name:x.name,av:x.av||"",val:fmtMoney(x.v,DC.currency),money:1,sig:x.k+":"+x.v}:null }
   case "totalMoney": { const t=(donorTotals(DN,DC,{period:"session"})||[]).reduce((a,r)=>a+r.v,0); return {val:fmtMoney(t,DC.currency),money:1,sig:"tm"+t} }
   case "donGoal": { const g=(DC.goals||[]).find(x=>x&&x.active!==false)||(DC.goals||[])[0]; if(!g) return null; const p=goalProgress(g,DN,now,DC.rates)||{}; return {name:g.name,val:fmtMoney(p.cur||0,g.currency)+" / "+fmtMoney(g.target,g.currency),pct:p.pct,money:1,sig:"dg"+(p.cur||0)} }
   case "followers": { const f=fcData(C.followers,"tiktok"); return f?{val:lbarShort(f.value),sig:"fc"+f.value}:null }
   case "viewers": { const S=statsState(C), p=S.p&&S.p.tiktok; return p&&p.viewers!=null?{val:lbarShort(p.viewers),sig:"vw"+p.viewers}:null }
   case "subathon": { const s=C.subathon; if(!s||s.status==="idle") return null; return {val:fmtClock(remaining(s,now)),clock:1,sig:"sa"+Math.floor(remaining(s,now)/1000)} }
   case "duration": { const d=durOf(C,now); if(d.idle) return null; return {val:fmtClock(d.ms),clock:1,sig:"du"+Math.floor(d.ms/1000)} }
   case "custom": return {name:String(sec.text||"").slice(0,60),sig:"cu"+sec.text};
   case "creator": return {name:String(w.lbCreator||sec.text||"").slice(0,40),av:w.lbCreatorAv||"",sig:"cr"+(w.lbCreator||sec.text)};
   case "sponsor": return {name:String(sec.text||w.lbSponsor||"").slice(0,40),logo:/^(https:\/\/|data:image\/)/.test(w.lbSponsorLogo||"")?w.lbSponsorLogo:"",sig:"sp"+(sec.text||w.lbSponsor)+(w.lbSponsorLogo||"").length};
  }
 }catch(e){}
 return null }

/* ================= التصاميم (6 للاعتماد — كل تصميم بنية مختلفة) ================= */
export const LB_DESIGNS6=[
 {id:"basic",name:"Basic Transparent",ar:"كتابة شفافة",cat:"Basic",div:"dot",av:"circle"},
 {id:"midnight",name:"Midnight",ar:"أسود فاخر",cat:"Luxury",div:"line",av:"circle"},
 {id:"royalGold",name:"Royal Gold",ar:"أسود وذهبي",cat:"Luxury",div:"diamond",av:"circle"},
 {id:"crystal",name:"Crystal",ar:"زجاجي شفاف",cat:"Glass",div:"glass",av:"circle"},
 {id:"neonPurple",name:"Neon Purple",ar:"بنفسجي بإضاءة ناعمة",cat:"Neon",div:"glow",av:"circle"},
 {id:"signature",name:"B6O6 Signature",ar:"تصميم حصري لبطوط",cat:"B6O6 Exclusive",div:"slash",av:"hex"}
];
export const LB_DESIGN=Object.fromEntries(LB_DESIGNS6.map(d=>[d.id,d]));
export const LB_ANIMS={fade:"ظهور تدريجي",slide:"انزلاق الاسم",swap:"تبديل ناعم",avGlow:"إضاءة حول الصورة",gold:"مرور خط ذهبي",pulse:"نبضة ضوئية",crystal:"تأثير كريستالي",spin:"دوران خفيف للأيقونة",metal:"تأثير معدني",none:"بدون تحريك"};
export const LB_SIZES={vertical:[[1080,100],[1080,122],[1080,80],[1080,150],[1080,60]],horizontal:[[1920,80],[1920,100],[1920,122],[1920,150]]};
export const LB_FONTS={plex:["IBM Plex Sans Arabic","IBM Plex — هادئ"],changa:["Changa","Changa — رياضي"],readex:["Readex Pro","Readex — عصري"],alex:["Alexandria","Alexandria — أنيق"],cairo:["Cairo","Cairo — واضح"],tajawal:["Tajawal","Tajawal — بسيط"],kufi:["Noto Kufi Arabic","Noto Kufi — كوفي"]};
const LB_GF={cairo:"Cairo:wght@400;600;800",tajawal:"Tajawal:wght@400;500;700;800",kufi:"Noto+Kufi+Arabic:wght@400;600;800"};
const lbFontDone=new Set(); function lbLoadFont(k){ if(!LB_GF[k]||lbFontDone.has(k)||typeof document==="undefined") return; lbFontDone.add(k); const l=document.createElement("link"); l.rel="stylesheet"; l.href="https://fonts.googleapis.com/css2?family="+LB_GF[k]+"&display=swap"; document.head.appendChild(l) }



/* ================= الأنماط ================= */
const LB_CSS=`
.wd.lbrw{display:flex;align-items:stretch;overflow:visible;contain:layout style;font-family:var(--lbf,'IBM Plex Sans Arabic'),'IBM Plex Sans Arabic',sans-serif;direction:rtl}
.lbrw .lbr-bar{position:relative;flex:1;display:flex;align-items:stretch;min-width:0;border-radius:var(--lbr,0);background:var(--lbbg);border:var(--lbbw,0) solid var(--lbbc,transparent);box-shadow:var(--lbsh,none);overflow:hidden;isolation:isolate}
.lbrw .lbr-s{position:relative;flex:1 1 0;min-width:0;display:flex;align-items:center;padding:0 calc(var(--lbh)*.22);overflow:visible}
.lbrw .lbr-s{container-type:inline-size}
.lbrw .lbr-c{z-index:1}.lbrw .lbr-c.lbr-out{z-index:0;pointer-events:none}
.lbrw.still .lbr-c.lbr-out{display:none}
.lbrw .lbr-s+.lbr-s::before{content:"";position:absolute;z-index:2;right:0;top:22%;bottom:22%;width:1px;background:var(--lbdiv,rgba(255,255,255,.14))}
.lbrw.nodiv .lbr-s+.lbr-s::before{display:none}
.lbrw .lbr-c{position:absolute;inset:0;overflow:hidden;display:flex;align-items:center;gap:min(calc(var(--lbh)*.16*var(--lbg,1)),calc(5cqw*var(--lbg,1)));padding:0 calc(var(--lbh)*.22);min-width:0;will-change:transform,opacity}
.lbrw .lbr-av{flex:none;width:min(calc(var(--lbh)*.56*var(--lbavs,1)),calc(24cqw*var(--lbavs,1)));height:min(calc(var(--lbh)*.56*var(--lbavs,1)),calc(24cqw*var(--lbavs,1)));border-radius:50%;display:grid;place-items:center;position:relative;color:var(--lbic,#fff);background:var(--lbavbg,rgba(255,255,255,.08))}
.lbrw .lbr-av img{width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block}
.lbrw .lbr-av .lbri{width:calc(var(--lbh)*.26*var(--lbics,1));height:calc(var(--lbh)*.26*var(--lbics,1))}
.lbrw .lbr-av.sq{border-radius:22%}.lbrw .lbr-av.hex{border-radius:0;clip-path:polygon(25% 4%,75% 4%,100% 50%,75% 96%,25% 96%,0 50%)}
.lbrw .lbr-av .lbr-badge{position:absolute;bottom:-8%;left:-8%;width:46%;height:46%;border-radius:50%;display:grid;place-items:center;background:var(--lbac,#3d7bff);color:#fff;box-shadow:0 0 0 2px var(--lbbadgering,#0b0f17)}.lbrw .lbr-av .lbr-badge .lbri{width:62%;height:62%}
.lbrw .lbr-tx{min-width:0;flex:1 1 auto;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;line-height:1.15;gap:calc(var(--lbh)*.04)}
.lbrw .lbr-t{display:flex;justify-content:flex-start;max-width:100%;align-items:center;gap:.35em;font-size:min(calc(var(--lbh)*.16*var(--lbfs,1)),calc(6.2cqw*var(--lbfs,1)));font-weight:600;color:var(--lbtc,rgba(255,255,255,.55));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lbrw .lbr-t .lbri{width:1.05em;height:1.05em;flex:none}
.lbrw .lbr-n{display:flex;align-items:baseline;gap:.4em;max-width:100%;font-size:min(calc(var(--lbh)*.24*var(--lbfs,1)),calc(8.5cqw*var(--lbfs,1)));font-weight:var(--lbfw,700);color:var(--lbnc,#fff);white-space:nowrap;overflow:hidden;min-width:0}
.lbrw .lbr-n b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:inherit;min-width:min(4.2em,45%);flex:0 1 auto;unicode-bidi:plaintext}
.lbrw .lbr-v{flex:none;color:var(--lbvc,var(--lbac,#7dd3fc));font-weight:800;direction:ltr;unicode-bidi:isolate}
.lbrw .lbr-v.txt{direction:rtl;font-weight:500;color:var(--lbtc,rgba(255,255,255,.7));overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 0;min-width:0;unicode-bidi:plaintext}
.lbrw .lbr-v.clock{font-family:'Changa',var(--lbf);letter-spacing:.02em}
.lbrw .lbr-c.solo .lbr-n{font-size:min(calc(var(--lbh)*.26*var(--lbfs,1)),calc(10cqw*var(--lbfs,1)))}
.lbrw .lbr-c.center{justify-content:center}
.lbrw .lbr-logo{height:calc(var(--lbh)*.56);max-width:40%;object-fit:contain;flex:none}
.lbrw .lbr-empty{color:var(--lbtc,rgba(255,255,255,.4));font-weight:500}
.lbrw .lbr-test{font-size:.6em;padding:.1em .45em;border-radius:99px;background:rgba(255,255,255,.12);color:#fff;font-weight:600;direction:rtl}
.lbrw.noti .lbr-t{display:none}.lbrw.noav .lbr-av{display:none}.lbrw.noic .lbr-t .lbri,.lbrw.noic .lbr-av:not(.has-img){display:none}.lbrw.noname .lbr-n b{display:none}.lbrw.noamt .lbr-v{display:none}
.lbrw.nobg .lbr-bar{background:none!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}.lbrw.nobg .lbr-bar::before,.lbrw.nobg .lbr-bar::after{display:none!important}
.lbrw.nofr .lbr-bar{border-color:transparent!important;outline:0!important}
.lbrw.nofx .lbr-fx,.lbrw.nofx .lbr-bar::after{display:none!important}
/* تحريكات القسم — القسم المتغير فقط */
.lbrw .lbr-c.in-fade{animation:lbFade var(--lbms) ease both}.lbrw .lbr-c.out-fade{animation:lbFadeO calc(var(--lbms)*.6) ease both}
.lbrw .lbr-c.in-slide{animation:lbSlide var(--lbms) cubic-bezier(.2,.8,.3,1) both}.lbrw .lbr-c.out-slide{animation:lbSlideO calc(var(--lbms)*.6) ease-in both}
.lbrw .lbr-c.in-swap{animation:lbSwap var(--lbms) cubic-bezier(.2,.8,.3,1) both}.lbrw .lbr-c.out-swap{animation:lbSwapO calc(var(--lbms)*.55) ease-in both}
.lbrw .lbr-c.in-avGlow,.lbrw .lbr-c.in-gold,.lbrw .lbr-c.in-pulse,.lbrw .lbr-c.in-crystal,.lbrw .lbr-c.in-spin,.lbrw .lbr-c.in-metal{animation:lbFade calc(var(--lbms)*.8) ease both}
.lbrw .lbr-c[class*=out-]:not(.out-fade):not(.out-slide):not(.out-swap){animation:lbFadeO calc(var(--lbms)*.5) ease both}
.lbrw .lbr-c.in-avGlow .lbr-av{animation:lbAvGlow calc(var(--lbms)*2.4) ease-out both}
.lbrw .lbr-c.in-spin .lbr-av .lbri,.lbrw .lbr-c.in-spin .lbr-badge{animation:lbSpin calc(var(--lbms)*1.6) cubic-bezier(.3,.7,.3,1) both}
.lbrw .lbr-c.in-pulse .lbr-av{animation:lbPulse calc(var(--lbms)*2.2) ease-out both}
.lbrw .lbr-fx{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.lbrw .lbr-fx i{position:absolute;top:0;bottom:0;width:38%;left:-40%}
.lbrw .lbr-fx.gold i{background:linear-gradient(100deg,transparent,rgba(255,214,120,.0) 20%,rgba(255,214,120,.55) 50%,rgba(255,214,120,0) 80%,transparent);animation:lbSweep calc(var(--lbms)*2.2) ease-in-out both}
.lbrw .lbr-fx.metal i{background:linear-gradient(100deg,transparent,rgba(255,255,255,.45) 50%,transparent);animation:lbSweep calc(var(--lbms)*1.8) ease-in-out both}
.lbrw .lbr-fx.crystal i{width:100%;left:0;background:radial-gradient(circle at 20% 50%,rgba(255,255,255,.5) 0 1px,transparent 2px),radial-gradient(circle at 60% 30%,rgba(255,255,255,.6) 0 1px,transparent 2px),radial-gradient(circle at 80% 70%,rgba(200,230,255,.6) 0 1.4px,transparent 2.4px),radial-gradient(circle at 40% 75%,rgba(255,255,255,.5) 0 1px,transparent 2px);animation:lbTwinkle calc(var(--lbms)*2.6) ease both}
.lbrw .lbr-fx.pulse i{width:100%;left:0;background:radial-gradient(60% 120% at 50% 50%,var(--lbglow,rgba(125,211,252,.35)),transparent 70%);animation:lbPulseBg calc(var(--lbms)*2.2) ease-out both}
@keyframes lbFade{from{opacity:0}to{opacity:1}}@keyframes lbFadeO{to{opacity:0}}
@keyframes lbSlide{from{opacity:0;transform:translateY(55%)}to{opacity:1;transform:none}}@keyframes lbSlideO{to{opacity:0;transform:translateY(-55%)}}
@keyframes lbSwap{from{opacity:0;transform:translateX(-12%);filter:blur(4px)}to{opacity:1;transform:none;filter:none}}@keyframes lbSwapO{to{opacity:0;transform:translateX(12%);filter:blur(4px)}}
@keyframes lbAvGlow{0%{box-shadow:0 0 0 0 var(--lbglow,rgba(125,211,252,.0))}35%{box-shadow:0 0 0 .18em var(--lbglow,rgba(125,211,252,.55)),0 0 1.2em var(--lbglow,rgba(125,211,252,.5))}100%{box-shadow:0 0 0 0 transparent}}
@keyframes lbSpin{from{transform:rotate(-200deg) scale(.6);opacity:0}to{transform:none;opacity:1}}
@keyframes lbPulse{0%{transform:scale(.85)}30%{transform:scale(1.08)}100%{transform:none}}
@keyframes lbSweep{from{left:-40%}to{left:110%}}@keyframes lbTwinkle{0%{opacity:0}30%{opacity:1}100%{opacity:0}}@keyframes lbPulseBg{0%{opacity:0}30%{opacity:1}100%{opacity:0}}
/* الدعم الكبير: القسم يضيء ثم يرجع */
.lbrw .lbr-s.big{background:radial-gradient(70% 140% at 50% 50%,color-mix(in srgb,var(--lbbig,#f5c542) 30%,transparent),transparent 75%)}
.lbrw .lbr-s.big .lbr-v{color:var(--lbbig,#f5c542)!important;text-shadow:0 0 .6em color-mix(in srgb,var(--lbbig,#f5c542) 70%,transparent)}
.lbrw .lbr-s.big .lbr-av{box-shadow:0 0 0 .12em var(--lbbig,#f5c542),0 0 1em color-mix(in srgb,var(--lbbig,#f5c542) 60%,transparent)}
.lbrw .lbr-s.big::after{content:"";position:absolute;left:8%;right:8%;bottom:0;height:2px;background:linear-gradient(90deg,transparent,var(--lbbig,#f5c542),transparent);animation:lbFade .5s both}
.lbrw.still *,.lbrw.still *::before,.lbrw.still *::after{animation:none!important;transition:none!important}
@media (prefers-reduced-motion:reduce){.lbrw *{animation-duration:.01s!important}}
/* ===== 1. Basic Transparent ===== */
.lbrd-basic{--lbbg:transparent;--lbtc:rgba(255,255,255,.72);--lbac:#fff;--lbvc:#fff;--lbavbg:rgba(0,0,0,.25)}
.lbrd-basic .lbr-n,.lbrd-basic .lbr-t{text-shadow:0 1px 2px rgba(0,0,0,.85),0 0 8px rgba(0,0,0,.45)}
.lbrd-basic .lbr-s+.lbr-s::before{width:4px;height:4px;top:50%;bottom:auto;margin-top:-2px;right:-2px;border-radius:50%;background:var(--lbdiv,rgba(255,255,255,.7))}
/* ===== 2. Midnight ===== */
.lbrd-midnight{--lbbg:linear-gradient(180deg,rgba(18,20,28,.94),rgba(9,10,15,.94));--lbr:calc(var(--lbh)*.18);--lbbw:1px;--lbbc:rgba(255,255,255,.08);--lbac:#8ab4ff;--lbavbg:rgba(138,180,255,.1);--lbic:#a8c4ff;--lbsh:0 10px 30px -12px rgba(0,0,0,.8)}
.lbrd-midnight .lbr-bar::after{content:"";position:absolute;left:0;right:0;top:0;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.18),transparent)}
.lbrd-midnight .lbr-av{box-shadow:inset 0 0 0 1px rgba(138,180,255,.35)}
/* ===== 3. Royal Gold ===== */
.lbrd-royalGold{--lbbg:linear-gradient(180deg,#14110a,#080706);--lbac:#f2cf72;--lbtc:rgba(242,207,114,.7);--lbnc:#fff7e2;--lbvc:#f6d47c;--lbic:#f2cf72;--lbavbg:rgba(242,207,114,.08);--lbdiv:transparent;--lbsh:0 10px 28px -12px rgba(0,0,0,.85)}
.lbrd-royalGold .lbr-bar::before,.lbrd-royalGold .lbr-bar::after{content:"";position:absolute;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent 2%,#b8902f 20%,#f6dc8c 50%,#b8902f 80%,transparent 98%)}.lbrd-royalGold .lbr-bar::before{top:0}.lbrd-royalGold .lbr-bar::after{bottom:0}
.lbrd-royalGold .lbr-s+.lbr-s::before{width:calc(var(--lbh)*.09);height:calc(var(--lbh)*.09);top:50%;bottom:auto;transform:translate(50%,-50%) rotate(45deg);background:linear-gradient(135deg,#f6dc8c,#a87b22);right:0}
.lbrd-royalGold .lbr-av{box-shadow:0 0 0 1px rgba(242,207,114,.55)}
.lbrd-royalGold .lbr-n{letter-spacing:.01em}
/* ===== 4. Crystal ===== */
.lbrd-crystal{--lbbg:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,.07));--lbr:calc(var(--lbh)*.5);--lbbw:1px;--lbbc:rgba(255,255,255,.28);--lbac:#e0f2fe;--lbtc:rgba(255,255,255,.75);--lbvc:#fff;--lbavbg:rgba(255,255,255,.16);--lbdiv:rgba(255,255,255,.22);--lbsh:0 8px 30px -10px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.35)}
.lbrd-crystal .lbr-bar{backdrop-filter:blur(14px) saturate(1.3);-webkit-backdrop-filter:blur(14px) saturate(1.3)}
.lbrd-crystal .lbr-n,.lbrd-crystal .lbr-t{text-shadow:0 1px 3px rgba(0,0,0,.35)}
.lbrd-crystal .lbr-av{box-shadow:0 0 0 1.5px rgba(255,255,255,.55)}
/* ===== 5. Neon Purple ===== */
.lbrd-neonPurple{--lbbg:linear-gradient(180deg,rgba(22,12,38,.92),rgba(12,6,24,.92));--lbr:calc(var(--lbh)*.16);--lbbw:1px;--lbbc:rgba(196,140,255,.55);--lbac:#d8b4fe;--lbtc:rgba(216,180,254,.7);--lbvc:#e9d5ff;--lbic:#e9d5ff;--lbavbg:rgba(168,85,247,.16);--lbdiv:rgba(196,140,255,.28);--lbglow:rgba(168,85,247,.55);--lbsh:0 0 0 1px rgba(168,85,247,.15),0 0 22px -2px rgba(168,85,247,.5),inset 0 0 18px -6px rgba(168,85,247,.45)}
.lbrd-neonPurple .lbr-av{box-shadow:0 0 0 1px rgba(216,180,254,.6),0 0 12px rgba(168,85,247,.55)}
.lbrd-neonPurple .lbr-v{text-shadow:0 0 10px rgba(192,132,252,.7)}
/* ===== 6. B6O6 Signature ===== */
.lbrd-signature{--lbbg:linear-gradient(180deg,#0d1a33,#070e1d);--lbac:#4d8dff;--lbtc:rgba(152,190,255,.75);--lbvc:#7fb2ff;--lbic:#cfe0ff;--lbavbg:linear-gradient(160deg,#2d6bff,#1a3f9e);--lbdiv:transparent;--lbsh:0 12px 30px -14px rgba(20,70,200,.8)}
.lbrd-signature .lbr-bar{clip-path:polygon(calc(var(--lbh)*.32) 0,100% 0,calc(100% - calc(var(--lbh)*.32)) 100%,0 100%)}
.lbrd-signature .lbr-bar::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:linear-gradient(90deg,transparent,#2d6bff 25%,#8fc0ff 50%,#2d6bff 75%,transparent)}
.lbrd-signature .lbr-s+.lbr-s::before{width:2px;top:18%;bottom:18%;background:linear-gradient(180deg,transparent,rgba(127,178,255,.55),transparent);transform:skewX(-18deg)}
.lbrd-signature .lbr-av{color:#fff}
`;
let lbCssIn=false; function lbEnsureCss(){ if(lbCssIn||typeof document==="undefined") return; lbCssIn=true; const s=document.createElement("style"); s.id="b6o6-lbar"; s.textContent=LB_CSS; document.head.appendChild(s) }
const lbNum=(v,d)=>{ const n=+v; return isFinite(n)?n:d };
const lbCol=(c)=>/^#[0-9a-f]{3,8}$|^rgba?\(/i.test(String(c||""))?c:"";
function lbHexA(h,a){ const m=/^#?([0-9a-f]{6})$/i.exec(String(h||"")); if(!m) return h; const n=parseInt(m[1],16); return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})` }

/** القسم الظاهر الآن لكل قسم: التبديل التلقائي مستقل لكل قسم (حتمي من الساعة) */
export function lbActiveKind(sec,i,now){ const K=(sec&&sec.kinds||[]).filter(k=>LB_KINDS[k]); if(!K.length) return null; if(K.length===1) return K[0]; const d=Math.max(3,lbNum(sec.dur,10))*1000; return K[Math.floor((now+i*1700)/d)%K.length] }

Object.assign(View.prototype,{
 applyLb(w,W,H){ lbEnsureCss(); const c={...LB_DEFAULTS,...w}, d=LB_DESIGN[c.lbDesign]||LB_DESIGN.midnight, e=this.el, ed=this.opts.editor;
  lbLoadFont(c.lbFont);
  e.className=`wd lbrw lbrd-${d.id}${c.lbShowTitle?"":" noti"}${c.lbShowAv?"":" noav"}${c.lbShowIcon?"":" noic"}${c.lbShowName?"":" noname"}${c.lbShowAmt?"":" noamt"}${c.lbShowDiv?"":" nodiv"}${c.lbShowBg?"":" nobg"}${c.lbShowFrame?"":" nofr"}${c.lbFx?"":" nofx"}${c.lbAnimOn===false?" still":""}${ed?(" "+(w.locked?"locked":"")+(w.visible?"":" hid")+(this.opts.sel===w.id?" sel":"")):""}`;
  if(!ed) e.style.display=w.visible===false?"none":"";
  const S=e.style, set=(k,v)=>v!=null&&v!==""?S.setProperty(k,v):S.removeProperty(k);
  set("--lbh",H+"px"); set("--lbf",(LB_FONTS[c.lbFont]||LB_FONTS.plex)[0]); set("--lbfs",String(lbNum(c.lbFs,1))); set("--lbfw",String(lbNum(c.lbFw,700)));
  set("--lbics",String(lbNum(c.lbIconS,1))); set("--lbavs",String(lbNum(c.lbAvS,1))); set("--lbg",String(lbNum(c.lbGap,1))); set("--lbms",lbNum(c.lbAnimMs,650)+"ms");
  const bg=lbCol(c.lbBg); set("--lbbg",bg?(lbNum(c.lbBgA,-1)>=0?lbHexA(bg,lbNum(c.lbBgA,1)):bg):"");
  set("--lbtc",lbCol(c.lbTitleC)); set("--lbnc",lbCol(c.lbNameC)); set("--lbvc",lbCol(c.lbAmtC)); set("--lbic",lbCol(c.lbIconC)); set("--lbac",lbCol(c.lbAccent)); set("--lbbc",lbCol(c.lbBorderC)); set("--lbglow",lbCol(c.lbGlowC)?lbHexA(c.lbGlowC,.55):""); set("--lbbig",lbCol(c.lbBigC));
  if(!c.lbShadow) S.setProperty("--lbsh","none"); else if(!S.getPropertyValue("--lbsh")) S.removeProperty("--lbsh");
  this.lbC=c; this.lbD=d;
  const secs=(c.lbSecs||[]).slice(0,6).filter(Boolean), sig=[d.id,secs.length,ed?1:0].join("|");
  if(sig!==this.lbSig||!this.lbBar){ this.lbSig=sig; e.innerHTML=`<div class="lbr-bar">${secs.map((_,i)=>`<div class="lbr-s" data-i="${i}"></div>`).join("")||'<div class="lbr-s"></div>'}</div>${ed?'<div class="rh"></div><div class="lockb">🔒</div>':""}`; this.lbBar=e.querySelector(".lbr-bar"); this.lbS=[...e.querySelectorAll(".lbr-s")].map(el=>({el,key:null,big:0})) }
  this.lbSecs=secs; this.lbForce=true; this.refreshLb(this.opts.data?this.opts.data():null) },

 /** يُستدعى مع أحداث البث وكل 250ms (للمؤقتات والتبديل) — يحدّث القسم المتغير فقط */
 refreshLb(src){ const c=this.lbC; if(!c||!this.lbS) return; const now=Date.now()+((src&&src.skew)||0), force=this.lbForce; this.lbForce=false;
  const T=c.lbTest&&now-c.lbTest.at<7000?c.lbTest:null, demo=this.opts.lbDemo;
  this.lbSecs.forEach((sec,i)=>{ const S=this.lbS[i]; if(!S) return; let kind=lbActiveKind(sec,i,now), v=null, test=false;
   if(T&&(sec.kinds||[]).includes(T.kind)){ kind=T.kind; v=T.v; test=true }
   else if(T&&T.kind==="rotate"){ const K=(sec.kinds||[]).filter(k=>LB_KINDS[k]); kind=K[Math.floor((now-T.at)/1800+i)%Math.max(1,K.length)]||kind; v=demo&&demo(kind)||null; test=!!v }
   if(!v&&kind) v=demo?demo(kind,src):lbValue(kind,src,sec,c,now);
   const key=kind+"|"+(v?v.sig:"-")+(test?"|t":"");
   if(key===S.key&&!force) return;
   const kindChanged=!S.key||S.key.split("|")[0]!==kind, first=!S.key;
   // نفس النوع ونفس الشخص (مثل زيادة عدد التكبيسات أو الوقت) ⇒ تحديث الرقم في مكانه بدون حركة انتقال
   const samePerson=!kindChanged&&!force&&!test&&S.v&&v&&(S.v.name||"")===(v.name||"")&&!!S.v.av===!!v.av;
   if(samePerson&&S.vEl&&v.val!=null){ S.key=key; S.v=v; const t=v.money&&!c.lbShowCur?String(v.val).replace(/[^\d.,\s\/]/g,"").trim():v.val; if(S.vEl.textContent!==String(t)) S.vEl.textContent=t; return }
   // حد أدنى لعرض كل تفاعل قبل الانتقال للتالي (يمنع تكدّس النصوص مع التحديثات السريعة) — التحديث التالي يُعرض تلقائياً بعده
   const minShow=lbNum(c.lbAnimMs,650)+450; if(!first&&!force&&!test&&S.at&&now-S.at<minShow){ if(!S.retryT){ const src0=src; S.retryT=setTimeout(()=>{ S.retryT=0; try{ this.refreshLb(src0||(this.opts.data?this.opts.data():null)) }catch(_){} },minShow-(now-S.at)+30) } return }
   S.key=key; S.v=v; S.at=now;
   this.lbRender(S,sec,kind,v,first||force?"none":(kindChanged?"swap":(sec.anim||"slide")),test,now) }) },

 lbRender(S,sec,kind,v,anim,test,now){ const c=this.lbC, K=LB_KINDS[kind]||{}, d=this.lbD, title=sec.title||K.t||"";
  const shape=c.lbAvShape||d.av||"circle", av=v&&(v.av||v.logo)?`<span class="lbr-av has-img ${shape==="square"?"sq":shape==="hex"?"hex":""}"><img src="${esc(v.logo||v.av)}" alt="" onerror="this.remove()">${c.lbShowIcon?`<i class="lbr-badge">${lbarIcon(K.ic)}</i>`:""}</span>`:`<span class="lbr-av ${shape==="square"?"sq":shape==="hex"?"hex":""}">${lbarIcon(K.ic)}</span>`;
  const name=v&&v.name, val=v&&v.val, solo=!name&&val!=null;
  const vCls=v&&v.txt?"lbr-v txt":v&&v.clock?"lbr-v clock":"lbr-v";
  const valTxt=val!=null?(v.money&&!c.lbShowCur?String(val).replace(/[^\d.,\s\/]/g,"").trim():val):"";
  const html=`<div class="lbr-c${solo?" solo":""}">${kind==="custom"&&!K.t&&!sec.title?"":av}<div class="lbr-tx">${title&&kind!=="custom"?`<span class="lbr-t"><span>${esc(title)}</span>${test?'<span class="lbr-test">تجربة</span>':""}</span>`:""}
   <span class="lbr-n">${name?`<b>${esc(name)}</b>`:""}${val!=null?`<span class="${vCls}">${esc(valTxt)}</span>`:""}${!v?'<b class="lbr-empty">—</b>':""}</span></div></div>`;
  const el=S.el, ms=lbNum(c.lbAnimMs,650), hidden=typeof document!=="undefined"&&document.hidden, on=c.lbAnimOn!==false&&anim!=="none"&&!hidden;
  // أي نسخة خارجة سابقة تُحذف فوراً ⇒ لا يظهر في الخانة أكثر من عنصرين لحظة الانتقال فقط
  el.querySelectorAll(".lbr-c.lbr-out").forEach(x=>x.remove()); const olds=[...el.querySelectorAll(".lbr-c")]; const old=olds.pop(); olds.forEach(x=>x.remove());
  const tmp=document.createElement("div"); tmp.innerHTML=html; const nc=tmp.firstElementChild;
  if(old&&on){ const oa=anim==="swap"||anim==="fade"?anim:anim==="slide"?"slide":"fade"; old.classList.add("lbr-out","out-"+oa); let gone=false; const kill=()=>{ if(gone) return; gone=true; old.remove() };
   old.addEventListener("animationend",e=>{ if(e.target===old) kill() }); setTimeout(kill,ms*.6+80); nc.classList.add("in-"+anim) } else if(old) old.remove();
  el.appendChild(nc); S.vEl=nc.querySelector(".lbr-v");
  // مؤثرات الطبقة (خط ذهبي/معدني/كريستالي/نبضة) — تُنشأ وتُزال، ولا تعمل في الخلفية
  if(on&&c.lbFx&&["gold","metal","crystal","pulse"].includes(anim)){ const fx=document.createElement("div"); fx.className="lbr-fx "+anim; fx.innerHTML="<i></i>"; el.appendChild(fx); setTimeout(()=>fx.remove(),ms*2.8) }
  // الدعم الكبير: يضيء القسم للمدة المحددة ثم يرجع (المال والكوينز منفصلان)
  clearTimeout(S.bigT); el.classList.remove("big");
  if(c.lbBigOn&&v&&!this.opts.editor&&(anim!=="none"||test)){ const big=(v.money&&kind==="donation"&&v.amt>=lbNum(c.lbBigMoney,20))||(kind==="gift"&&v.coins>=lbNum(c.lbBigCoins,1000));
   if(big){ el.classList.add("big"); S.bigT=setTimeout(()=>el.classList.remove("big"),lbNum(c.lbBigSec,8)*1000) } } }
});

/** بيانات تجريبية للمعاينات والمكتبة فقط (لا تُستخدم في البث) */
export const LB_DEMO={follow:{name:"hessa_m",sig:"d1"},like:{name:"ziyad.k",val:"1,250",sig:"d2"},topLiker:{name:"reem.x",val:"18.4K",sig:"d3"},comment:{name:"saad_77",val:"يا هلا والله",txt:1,sig:"d4"},join:{name:"lulu",sig:"d5"},share:{name:"abdo.9",sig:"d6"},
 gift:{name:"turki.sa",val:"×12",gift:"Rose",coins:12,sig:"d7"},topGifter:{name:"turki.sa",val:"3,420",sig:"d8"},totalCoins:{val:"12.6K",sig:"d9"},donation:{name:"abdo.9",val:"$50",money:1,amt:50,sig:"d10"},topDonor:{name:"lulu",val:"$120",money:1,sig:"d11"},
 totalMoney:{val:"$385",money:1,sig:"d12"},donGoal:{name:"هدف المعدات",val:"$385 / $1,000",money:1,sig:"d13"},followers:{val:"24.8K",sig:"d14"},viewers:{val:"1.2K",sig:"d15"},totalLikes:{val:"331.8K",sig:"d16"},subathon:{val:"05:42:18",clock:1,sig:"d17"},duration:{val:"02:14:09",clock:1,sig:"d18"},
 custom:{name:"حياكم في بثي 💜",sig:"d19"},creator:{name:"بطوط",sig:"d20"},sponsor:{name:"الراعي الرسمي",sig:"d21"}};
export function lbDemo(kind){ return LB_DEMO[kind]||null }
