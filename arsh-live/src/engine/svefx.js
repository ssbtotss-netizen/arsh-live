// ====== B6O6 Stream Visual Editor — طبقة الستايل والتحريك الموحدة لكل العناصر ======
// تعمل في المحرر ورابط البث بنفس الكود ⇒ ما يظهر في المحرر = ما يظهر في البث.
// كل الخصائص اختيارية؛ إذا لم تُضبط لا يتغير أي تصميم موجود.
//  خلفية العنصر: sveBg (لون) + sveBgA (شفافية) + sveBg2/sveGa (تدرج) + sveRad (استدارة px)
//  الحدود: sveBd (لون) + sveBdW (px) — تُرسم فوق محتوى التصميم (outline داخلي) لتظهر دائماً — الظل: sveSh (0..1) — التوهج/النيون: sveGlow (لون) + sveGlowS (px)
//  التحريك: sveIn (دخول) sveOut (خروج) sveLoop (مستمر) sveSpd (سرعة) sveDur (مدة ms) — sveNoFx يوقف كل المؤثرات
import { View } from "./view.js";

export const SVE_IN={none:"بدون",fade:"تلاشي",up:"صعود",down:"نزول",slideR:"من اليمين",slideL:"من اليسار",zoom:"تكبير",pop:"قفزة",blur:"وضوح تدريجي",flip:"قلب"};
export const SVE_OUT={none:"بدون",fade:"تلاشي",up:"صعود",down:"نزول",slideR:"لليمين",slideL:"لليسار",zoom:"تصغير",blur:"ضبابية"};
export const SVE_LOOP={none:"بدون",float:"طفو هادئ",pulse:"نبض",breathe:"إضاءة تتنفس",shake:"اهتزاز خفيف",beat:"نبضة قلب"};
const SVE_KF={
 fade:[{opacity:0},{opacity:1}],
 up:[{opacity:0,translate:"0 18%"},{opacity:1,translate:"0 0"}],
 down:[{opacity:0,translate:"0 -18%"},{opacity:1,translate:"0 0"}],
 slideR:[{opacity:0,translate:"30% 0"},{opacity:1,translate:"0 0"}],
 slideL:[{opacity:0,translate:"-30% 0"},{opacity:1,translate:"0 0"}],
 zoom:[{opacity:0,scale:".7"},{opacity:1,scale:"1"}],
 pop:[{opacity:0,scale:".6"},{opacity:1,scale:"1.06",offset:.7},{opacity:1,scale:"1"}],
 blur:[{opacity:0,filter:"blur(14px)"},{opacity:1,filter:"blur(0)"}],
 flip:[{opacity:0,transform:"perspective(800px) rotateX(70deg)"},{opacity:1,transform:"perspective(800px) rotateX(0)"}]
};
export function sveKeyframes(k,out){ const f=SVE_KF[k]; if(!f) return null; return out?[...f].reverse().map(x=>({...x,offset:x.offset!=null?1-x.offset:undefined})).map(x=>{ if(x.offset===undefined) delete x.offset; return x }):f }
const sveFxHex=(h,a)=>{ const m=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(h||"").trim()); if(!m) return h||""; let s=m[1]; if(s.length===3) s=s.split("").map(c=>c+c).join(""); const n=parseInt(s,16); return `rgba(${n>>16&255},${n>>8&255},${n&255},${a==null?1:a})` };
let sveFxCss=false;
function sveEnsureCss(){ if(sveFxCss||typeof document==="undefined") return; sveFxCss=true; const s=document.createElement("style"); s.id="b6o6-svefx";
 s.textContent=`.wd.sve-nofx,.wd.sve-nofx *{animation:none!important;transition:none!important}
.wd.sve-l-float{animation:sveFloat calc(3.6s/var(--sve-spd,1)) ease-in-out infinite}
.wd.sve-l-pulse{animation:svePulse calc(2.2s/var(--sve-spd,1)) ease-in-out infinite}
.wd.sve-l-breathe{animation:sveBreathe calc(3s/var(--sve-spd,1)) ease-in-out infinite}
.wd.sve-l-shake{animation:sveShake calc(4s/var(--sve-spd,1)) ease-in-out infinite}
.wd.sve-l-beat{animation:sveBeat calc(1.6s/var(--sve-spd,1)) ease-in-out infinite}
@keyframes sveFloat{0%,100%{translate:0 0}50%{translate:0 -1.6%}}
@keyframes svePulse{0%,100%{scale:1}50%{scale:1.035}}
@keyframes sveBreathe{0%,100%{filter:var(--sve-f,none) brightness(1)}50%{filter:var(--sve-f,none) brightness(1.22)}}
@keyframes sveShake{0%,86%,100%{translate:0 0}88%{translate:-.6% 0}90%{translate:.6% 0}92%{translate:-.4% 0}94%{translate:.4% 0}}
@keyframes sveBeat{0%,40%,100%{scale:1}10%{scale:1.06}20%{scale:.99}30%{scale:1.04}}`;
 document.head.appendChild(s) }
const SVE_LOOPS=["float","pulse","breathe","shake","beat"];
/** يطبّق ستايل العنصر (يُستدعى بعد كل apply) — آمن: يمسح ما وضعه سابقاً إذا أُلغي الخيار */
export function sveStyle(el,w){ if(!el||!w) return; const st=el.style, on=!!(w.sveBg||w.sveBd||w.sveGlow||w.sveSh||w.sveLoop||w.sveNoFx||el.__sveOn);
 if(!on) return; sveEnsureCss(); el.__sveOn=true;
 const a=w.sveBgA==null||w.sveBgA===""?1:+w.sveBgA;
 st.background=w.sveBg?(w.sveBg2?`linear-gradient(${+w.sveGa||135}deg,${sveFxHex(w.sveBg,a)},${sveFxHex(w.sveBg2,a)})`:sveFxHex(w.sveBg,a)):"";
 st.borderRadius=(w.sveBg||w.sveBd)&&w.sveRad!=null&&w.sveRad!==""?(+w.sveRad)+"px":(w.sveBg||w.sveBd?"18px":"");
 const bw=w.sveBd&&+w.sveBdW>0?+w.sveBdW:0; st.outline=bw?`${bw}px solid ${w.sveBd}`:""; st.outlineOffset=bw?`-${bw}px`:"";
 const f=[]; if(w.sveGlow&&+w.sveGlowS>0) f.push(`drop-shadow(0 0 ${+w.sveGlowS}px ${w.sveGlow})`); if(+w.sveSh>0) f.push(`drop-shadow(0 ${Math.round(4+10*w.sveSh)}px ${Math.round(8+22*w.sveSh)}px rgba(0,0,0,${(+w.sveSh*.75).toFixed(2)}))`);
 st.filter=f.join(" "); if(f.length) st.setProperty("--sve-f",f.join(" ")); else st.removeProperty("--sve-f");
 for(const k of SVE_LOOPS) el.classList.toggle("sve-l-"+k,!w.sveNoFx&&w.sveLoop===k);
 el.classList.toggle("sve-nofx",!!w.sveNoFx);
 if(w.sveSpd) st.setProperty("--sve-spd",String(+w.sveSpd||1)); else st.removeProperty("--sve-spd") }
/** تشغيل حركة دخول/خروج (للمعاينة في المحرر أو عند الظهور/الاختفاء في البث) */
export function svePlay(el,w,out,done){ if(!el||!el.animate) return done&&done(); const k=out?w.sveOut:w.sveIn; const kf=sveKeyframes(k,out); if(!kf||w.sveNoFx) return done&&done();
 const spd=+w.sveSpd||1, dur=Math.max(120,(+w.sveDur||650)/spd); try{ const an=el.animate(kf,{duration:dur,easing:out?"cubic-bezier(.5,0,.75,0)":"cubic-bezier(.2,.8,.2,1)",fill:out?"forwards":"none"}); an.onfinish=()=>{ done&&done(); if(out) setTimeout(()=>{ try{ an.cancel() }catch(_){} },30) } }catch(_){ done&&done() } }

if(!View.prototype.__sveWrapped){ View.prototype.__sveWrapped=true; const orig=View.prototype.apply;
 View.prototype.apply=function(w,...a){ const wasVis=this.__sveVis; const r=orig.call(this,w,...a);
  try{ sveStyle(this.el,w); const vis=w.visible!==false;
   if(!this.opts.editor&&!this.opts.mute){
    if(vis&&wasVis===false&&w.sveIn&&w.sveIn!=="none") svePlay(this.el,w,false);
    else if(!vis&&wasVis===true&&w.sveOut&&w.sveOut!=="none"){ const el=this.el; el.style.display=""; svePlay(el,w,true,()=>{ if(this.w&&this.w.visible===false) el.style.display="none" }) }
    else if(vis&&wasVis===undefined&&w.sveIn&&w.sveIn!=="none") svePlay(this.el,w,false) }
   this.__sveVis=vis }catch(_){ }
  return r } }
