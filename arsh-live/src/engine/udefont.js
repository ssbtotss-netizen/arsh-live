// ====== نظام الخطوط الموحد — B6O6 V36 (يعمل على كل العناصر بدون تغيير تصاميمها) ======
// w.udeFont = مفتاح الخط (فارغ = خط التصميم الأصلي). يُحمّل الخط عند الحاجة فقط، ولا يغيّر شيئاً إذا لم يُختر.
import { View } from "./view.js";

export const UDE_FONTS={
 plex:{ar:"IBM Plex Arabic",f:"'IBM Plex Sans Arabic'",g:"",lang:"ar"},
 changa:{ar:"Changa",f:"'Changa'",g:"",lang:"ar"},
 readex:{ar:"Readex Pro",f:"'Readex Pro'",g:"",lang:"ar"},
 alex:{ar:"Alexandria",f:"'Alexandria'",g:"",lang:"ar"},
 cairo:{ar:"Cairo",f:"'Cairo'",g:"Cairo:wght@400;600;800",lang:"ar"},
 tajawal:{ar:"Tajawal",f:"'Tajawal'",g:"Tajawal:wght@400;500;700;800",lang:"ar"},
 kufi:{ar:"Noto Kufi Arabic",f:"'Noto Kufi Arabic'",g:"Noto+Kufi+Arabic:wght@400;600;800",lang:"ar"},
 messiri:{ar:"El Messiri",f:"'El Messiri'",g:"El+Messiri:wght@500;700",lang:"ar"},
 amiri:{ar:"Amiri",f:"'Amiri'",g:"",lang:"ar"},
 montserrat:{ar:"Montserrat",f:"'Montserrat','IBM Plex Sans Arabic'",g:"Montserrat:wght@500;700;800",lang:"en"},
 poppins:{ar:"Poppins",f:"'Poppins','IBM Plex Sans Arabic'",g:"Poppins:wght@500;600;700",lang:"en"},
 oswald:{ar:"Oswald",f:"'Oswald','Changa'",g:"",lang:"en"},
 orbitron:{ar:"Orbitron",f:"'Orbitron','Changa'",g:"",lang:"en"},
 cinzel:{ar:"Cinzel",f:"'Cinzel','Amiri'",g:"",lang:"en"}
};
const udeFontDone=new Set();
export function udeLoadFont(k){ const F=UDE_FONTS[k]; if(!F||!F.g||udeFontDone.has(k)||typeof document==="undefined") return; udeFontDone.add(k); const l=document.createElement("link"); l.rel="stylesheet"; l.href="https://fonts.googleapis.com/css2?family="+F.g+"&display=swap"; document.head.appendChild(l) }
let udeCss=false;
function udeEnsureCss(){ if(udeCss||typeof document==="undefined") return; udeCss=true; const s=document.createElement("style"); s.id="b6o6-ude";
 s.textContent=`.wd.uf-on,.wd.uf-on *:not(svg):not(path):not(i){font-family:var(--uff)!important;letter-spacing:var(--ufl,inherit)}`; document.head.appendChild(s) }

if(!View.prototype.__udeWrapped){ View.prototype.__udeWrapped=true; const orig=View.prototype.apply;
 View.prototype.apply=function(w,...a){ const r=orig.call(this,w,...a); try{ const F=w&&UDE_FONTS[w.udeFont]; if(F){ udeEnsureCss(); udeLoadFont(w.udeFont); this.el.classList.add("uf-on"); this.el.style.setProperty("--uff",F.f+",'IBM Plex Sans Arabic',sans-serif"); if(w.udeLs!=null&&w.udeLs!=="") this.el.style.setProperty("--ufl",(+w.udeLs*.02)+"em"); else this.el.style.removeProperty("--ufl") } else if(this.el.classList.contains("uf-on")){ this.el.classList.remove("uf-on"); this.el.style.removeProperty("--uff") } }catch(e){} return r } }
