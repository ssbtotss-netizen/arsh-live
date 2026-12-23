// ====== الأذكار الذكية — العرض في البث (نفس الكود في الروابط والمعاينات وبطوط ستوديو) ======
// خفيف: التحديث كل 250ms حساب أرقام فقط، والـDOM يتغير فقط عند ظهور/اختفاء ذكر. العنصر display:none وهو مخفي (بدون أي تحريك).
import { View } from "./view.js";
import { esc } from "./defs.js";
import { athState, athSoundFor, ATH_DEFAULTS } from "./athkar.js";

/* ================= الخطوط (تُحمّل عند الحاجة فقط) ================= */
export const ATH_FONTS={
 amiri:{ar:"أميري — نسخ كلاسيكي",css:"'Amiri',serif",g:"Amiri:wght@400;700"},
 ruqaa:{ar:"عارف رقعة — خط يدوي",css:"'Aref Ruqaa',serif",g:"Aref+Ruqaa:wght@400;700"},
 kufam:{ar:"كوفام — كوفي هندسي",css:"'Kufam',sans-serif",g:"Kufam:wght@500;700;800"},
 notoNaskh:{ar:"نوتو نسخ",css:"'Noto Naskh Arabic',serif",g:"Noto+Naskh+Arabic:wght@500;700"},
 notoKufi:{ar:"نوتو كوفي",css:"'Noto Kufi Arabic',sans-serif",g:"Noto+Kufi+Arabic:wght@400;600;800"},
 scheher:{ar:"شهرزاد — نسخ تراثي",css:"'Scheherazade New',serif",g:"Scheherazade+New:wght@400;700"},
 markazi:{ar:"مركزي — نسخ أنيق",css:"'Markazi Text',serif",g:"Markazi+Text:wght@500;700"},
 messiri:{ar:"المسيري — عصري",css:"'El Messiri',sans-serif",g:"El+Messiri:wght@500;700"},
 lateef:{ar:"لطيف — نسخ ناعم",css:"'Lateef',serif",g:"Lateef:wght@400;700"},
 cairo:{ar:"القاهرة — واضح",css:"'Cairo',sans-serif",g:"Cairo:wght@400;600;800"},
 tajawal:{ar:"تجوال — بسيط",css:"'Tajawal',sans-serif",g:"Tajawal:wght@300;500;800"},
 plex:{ar:"IBM Plex — هادئ",css:"'IBM Plex Sans Arabic',sans-serif",g:"IBM+Plex+Sans+Arabic:wght@300;500;700"},
 lalezar:{ar:"لاله زار — عريض",css:"'Lalezar',sans-serif",g:"Lalezar"},
 rakkas:{ar:"رقّاص — عناوين",css:"'Rakkas',serif",g:"Rakkas"}
};
const athFontLoaded=new Set();
function athFont(id){ const f=ATH_FONTS[id]; if(!f||typeof document==="undefined"||athFontLoaded.has(id)) return; athFontLoaded.add(id);
 const l=document.createElement("link"); l.rel="stylesheet"; l.href="https://fonts.googleapis.com/css2?family="+f.g+"&display=swap"; document.head.appendChild(l) }

/* ================= زخارف SVG (مرسومة يدوياً — خفيفة) ================= */
const ATH_SV={
 star8:'<svg viewBox="0 0 100 100"><path fill="currentColor" d="M50 2l11 26 28-8-8 28 26 11-26 11 8 28-28-8-11 26-11-26-28 8 8-28L2 61l26-11-8-28 28 8z"/><circle cx="50" cy="50" r="13" fill="none" stroke="currentColor" stroke-width="3" opacity=".55"/></svg>',
 diamond:'<svg viewBox="0 0 40 40"><path fill="currentColor" d="M20 2l8 18-8 18-8-18z"/></svg>',
 medal:'<svg viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3"><circle cx="50" cy="50" r="40"/><circle cx="50" cy="50" r="30" stroke-dasharray="3 5"/></g><path fill="currentColor" d="M50 26l6 16 17 1-13 11 4 17-14-9-14 9 4-17-13-11 17-1z"/></svg>',
 leaf:'<svg viewBox="0 0 60 30"><path fill="currentColor" d="M2 15C14 2 34 0 58 15 34 30 14 28 2 15z" opacity=".9"/><path d="M4 15h50" stroke="rgba(0,0,0,.35)" stroke-width="1.4"/></svg>',
 moon:'<svg viewBox="0 0 100 100"><path fill="currentColor" d="M62 10a42 42 0 1 0 28 62A36 36 0 1 1 62 10z"/></svg>',
 sun:'<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="currentColor"/></svg>',
 lantern:'<svg viewBox="0 0 60 120"><path d="M30 0v14" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M18 14h24l-4 8H22z"/><path fill="currentColor" opacity=".35" d="M14 24h32c4 18 4 40 0 58H14c-4-18-4-40 0-58z"/><path fill="none" stroke="currentColor" stroke-width="2.2" d="M14 24h32c4 18 4 40 0 58H14c-4-18-4-40 0-58zM30 24v58M20 24c-3 18-3 40 0 58M40 24c3 18 3 40 0 58"/><path fill="currentColor" d="M18 82h24l-6 10H24zM30 92v14"/><circle cx="30" cy="110" r="4" fill="currentColor"/></svg>',
 dome:'<svg viewBox="0 0 200 80" preserveAspectRatio="xMidYMax meet"><g fill="currentColor"><path d="M70 80V52c0-18 14-30 30-38 16 8 30 20 30 38v28z"/><path d="M98 2h4v12h-4z"/><path d="M30 80V40h10v40zM160 80V40h10v40z"/><path d="M27 40l8-18 8 18zM157 40l8-18 8 18z"/><rect x="0" y="66" width="200" height="14"/></g></svg>',
 mihrab:'<svg viewBox="0 0 400 120" preserveAspectRatio="none"><path fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke" d="M8 118V52C8 30 60 18 140 14 170 13 186 4 200 2c14 2 30 11 60 12 80 4 132 16 132 38v66"/><path fill="none" stroke="currentColor" stroke-width="1.2" opacity=".55" vector-effect="non-scaling-stroke" d="M18 118V56c0-18 50-28 124-32 28-1 44-9 58-12 14 3 30 11 58 12 74 4 124 14 124 32v62"/></svg>',
 swash:'<svg viewBox="0 0 400 40" preserveAspectRatio="none"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke" d="M6 26C80 6 150 34 200 18 250 2 320 34 394 14"/><circle cx="200" cy="18" r="3.5" fill="currentColor"/></svg>',
 beads:'<svg viewBox="0 0 330 24"><g fill="currentColor">'+Array.from({length:15},(_,i)=>`<circle cx="${12+i*22}" cy="${12+Math.sin(i/14*Math.PI)*-4}" r="${i===7?8:6}" opacity="${i===7?1:.85}"/>`).join("")+'</g></svg>',
 corner:'<svg viewBox="0 0 30 30"><path fill="none" stroke="currentColor" stroke-width="2.4" d="M2 28V2h26M8 28V8h20"/><rect x="2" y="2" width="6" height="6" fill="currentColor"/></svg>',
 pattern:'<svg width="56" height="56" viewBox="0 0 56 56"><g fill="none" stroke="currentColor" stroke-width="1.4" opacity=".75"><path d="M28 4l7 17 17 7-17 7-7 17-7-17-17-7 17-7z"/><path d="M0 0l14 14M56 0L42 14M0 56l14-14M56 56L42 42"/><circle cx="28" cy="28" r="6"/></g></svg>',
 mosque:'🕌', star:'✦'
};
const ATH_PAT_URL=(c)=>`url("data:image/svg+xml;utf8,${encodeURIComponent(ATH_SV.pattern.replace(/currentColor/g,c))}")`;

/* ================= 30 تصميماً (كل تصميم بنية وزخرفة مختلفة — ليس تغيير لون فقط) ================= */
// k: نوع البنية · f: الخط الافتراضي · bg: له لوحة خلفية بالتصميم
export const ATH_DESIGNS=[
 {id:"goldLux",ar:"ذهبي فاخر",tag:"فاخر",f:"amiri",k:"lines"},
 {id:"whiteGlass",ar:"أبيض شفاف",tag:"هادئ",f:"plex",k:"plain"},
 {id:"classicNaskh",ar:"نسخ كلاسيكي",tag:"خط عربي",f:"amiri",k:"medal"},
 {id:"modernKufi",ar:"كوفي عصري",tag:"عصري",f:"notoKufi",k:"bar"},
 {id:"simpleIslamic",ar:"إسلامي بسيط",tag:"بسيط",f:"notoNaskh",k:"stars"},
 {id:"blackGold",ar:"أسود وذهبي",tag:"فاخر",f:"amiri",k:"pill",bg:1},
 {id:"silver",ar:"فضي معدني",tag:"معدني",f:"markazi",k:"rule"},
 {id:"calmGreen",ar:"أخضر هادئ",tag:"هادئ",f:"messiri",k:"leafCard",bg:1},
 {id:"softGlow",ar:"إضاءة ناعمة",tag:"إضاءة",f:"lateef",k:"glow"},
 {id:"thuluth",ar:"زخرفي بطابع الثلث",tag:"خط عربي",f:"ruqaa",k:"swash"},
 {id:"naskh",ar:"نسخ على رق",tag:"خط عربي",f:"notoNaskh",k:"parch",bg:1},
 {id:"kufi",ar:"كوفي هندسي",tag:"خط عربي",f:"kufam",k:"square",bg:1},
 {id:"ramadan",ar:"رمضاني",tag:"رمضان",f:"amiri",k:"lantern",bg:1},
 {id:"friday",ar:"يوم الجمعة",tag:"الجمعة",f:"messiri",k:"dome",bg:1},
 {id:"basic",ar:"Basic بدون إضافات",tag:"Basic",f:"cairo",k:"basic"},
 {id:"nightSky",ar:"سماء الليل",tag:"بطاقة",f:"messiri",k:"night",bg:1},
 {id:"dawn",ar:"شروق الصباح",tag:"بطاقة",f:"messiri",k:"dawn",bg:1},
 {id:"dusk",ar:"غروب المساء",tag:"بطاقة",f:"messiri",k:"dusk",bg:1},
 {id:"mihrab",ar:"المحراب",tag:"إسلامي",f:"scheher",k:"mihrab"},
 {id:"scroll",ar:"المخطوطة",tag:"تراثي",f:"scheher",k:"scroll",bg:1},
 {id:"ribbon",ar:"الشريط",tag:"عصري",f:"tajawal",k:"ribbon",bg:1},
 {id:"neonMint",ar:"نيون نعناعي",tag:"إضاءة",f:"notoKufi",k:"outline"},
 {id:"lowerThird",ar:"شريط سفلي",tag:"بث",f:"tajawal",k:"lower",bg:1},
 {id:"minimalLine",ar:"خط جانبي",tag:"بسيط",f:"plex",k:"side"},
 {id:"marble",ar:"رخامي",tag:"فاخر",f:"markazi",k:"marble",bg:1},
 {id:"emeraldGold",ar:"زمردي وذهبي",tag:"فاخر",f:"amiri",k:"double",bg:1},
 {id:"calligraphy",ar:"خط يدوي كبير",tag:"خط عربي",f:"ruqaa",k:"big"},
 {id:"beads",ar:"المسبحة",tag:"إسلامي",f:"notoKufi",k:"beads"},
 {id:"glassPill",ar:"كبسولة زجاجية",tag:"زجاجي",f:"plex",k:"glass",bg:1},
 {id:"starPattern",ar:"نقش النجمة",tag:"إسلامي",f:"amiri",k:"pattern",bg:1}
];
export const ATH_DESIGN=Object.fromEntries(ATH_DESIGNS.map(d=>[d.id,d]));

/** الزخارف حول النص لكل بنية */
function athOrnaments(k){ switch(k){
 case "lines": return {pre:`<i class="ao ao-ln"><b></b>${ATH_SV.diamond}<b></b></i>`,post:`<i class="ao ao-ln"><b></b>${ATH_SV.diamond}<b></b></i>`};
 case "medal": return {l:ATH_SV.medal,r:ATH_SV.medal};
 case "bar": return {post:'<i class="ao ao-bar"></i>'};
 case "stars": return {l:ATH_SV.star8,r:ATH_SV.star8};
 case "rule": return {post:'<i class="ao ao-rule"><b></b><s></s><b></b></i>'};
 case "leafCard": return {pre:`<i class="ao ao-leaf">${ATH_SV.leaf}</i>`};
 case "swash": return {post:`<i class="ao ao-sw">${ATH_SV.swash}</i>`};
 case "square": return {c:true};
 case "lantern": return {l:ATH_SV.lantern,r:ATH_SV.moon};
 case "dome": return {bgSvg:ATH_SV.dome};
 case "night": return {bgSvg:ATH_SV.moon,stars:true};
 case "dawn": return {bgSvg:ATH_SV.sun,hills:true};
 case "dusk": return {bgSvg:ATH_SV.sun,hills:true};
 case "mihrab": return {frame:ATH_SV.mihrab};
 case "beads": return {post:`<i class="ao ao-beads">${ATH_SV.beads}</i>`};
 case "side": return {};
 default: return {} } }

/* ================= الأنماط ================= */
const ATH_CSS=`
.wd.athw{display:flex;align-items:center;justify-content:center;pointer-events:none;overflow:visible;contain:layout style}
.athw .ath-st{position:relative;max-width:100%;max-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.18em;font-size:var(--afs);color:var(--ac,#fff);opacity:var(--aop,1);direction:rtl;text-align:var(--aal,center);will-change:opacity,transform}
.athw.ath-off .ath-st{display:none}
.athw .ath-row{display:flex;align-items:center;gap:.45em;max-width:100%}
.athw .ath-t{min-width:0;flex:0 1 auto;font-family:var(--aff);font-weight:var(--afw,700);line-height:1.55;word-spacing:var(--awg,0);letter-spacing:var(--alg,0);-webkit-text-stroke:var(--asw,0) var(--asc,transparent);paint-order:stroke fill;text-shadow:var(--ash,none);white-space:normal;overflow-wrap:anywhere}
.athw.ath-one .ath-t{white-space:nowrap}
.athw .ath-sub{font:600 .36em/1.4 'IBM Plex Sans Arabic','Changa',sans-serif;opacity:.72;letter-spacing:0;-webkit-text-stroke:0;text-shadow:0 1px 4px rgba(0,0,0,.6)}
.athw .ath-cat{font:700 .32em/1 'IBM Plex Sans Arabic',sans-serif;opacity:.8;padding:.3em .7em;border-radius:99px;background:rgba(255,255,255,.1)}
.athw .ao{display:block;flex:none;color:var(--aoc,currentColor)} .athw .ao svg{display:block;width:100%;height:100%}
.athw .ao-l,.athw .ao-r{width:.95em;height:.95em}
.athw.ath-noorn .ao,.athw.ath-noorn .ath-orn{display:none!important}
/* خلفية مخصصة */
.athw .ath-st.ab-solid{background:var(--abg);padding:.45em 1em;border-radius:.5em}
.athw .ath-st.ab-glass{background:var(--abg);padding:.45em 1em;border-radius:.7em;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.14)}
.athw .ath-st.ab-none{background:none!important;border:0!important;box-shadow:none!important;padding:0!important}
.athw .ath-st.ab-none::before,.athw .ath-st.ab-none::after,.athw .ath-st.ab-none .ath-bgs{display:none!important}
/* التحريكات */
.athw .ath-st.an-in{animation:var(--aanim) var(--ain) cubic-bezier(.22,.8,.3,1) both}
.athw .ath-st.an-out{animation:athOut var(--aout) ease-in both}
.athw .ath-st.an-out.ao-right{animation-name:athOutR}.athw .ath-st.an-out.ao-left{animation-name:athOutL}.athw .ath-st.an-out.ao-up{animation-name:athOutU}
@keyframes athFade{from{opacity:0}to{opacity:var(--aop,1)}}
@keyframes athRight{from{opacity:0;transform:translateX(-14%)}to{opacity:var(--aop,1);transform:none}}
@keyframes athLeft{from{opacity:0;transform:translateX(14%)}to{opacity:var(--aop,1);transform:none}}
@keyframes athUp{from{opacity:0;transform:translateY(40%)}to{opacity:var(--aop,1);transform:none}}
@keyframes athGlow{0%{opacity:0;filter:brightness(2.2) blur(6px)}60%{opacity:var(--aop,1);filter:brightness(1.25) blur(0)}100%{opacity:var(--aop,1);filter:none}}
@keyframes athCinema{0%{opacity:0;transform:scale(1.12);letter-spacing:.12em;filter:blur(8px)}100%{opacity:var(--aop,1);transform:none;filter:none}}
@keyframes athNone{from{opacity:var(--aop,1)}to{opacity:var(--aop,1)}}
@keyframes athOut{to{opacity:0;filter:blur(3px)}}
@keyframes athOutR{to{opacity:0;transform:translateX(12%)}}@keyframes athOutL{to{opacity:0;transform:translateX(-12%)}}@keyframes athOutU{to{opacity:0;transform:translateY(-30%)}}
.athw .ath-t .tc{opacity:0}.athw .ath-t .tc.on{opacity:1;transition:opacity .18s}
@media (prefers-reduced-motion:reduce){.athw .ath-st.an-in,.athw .ath-st.an-out{animation-duration:.01s!important}}
/* ========== البنى والتصاميم ========== */
.athw .ao-ln{display:flex;align-items:center;gap:.25em;width:min(9em,90%);color:var(--aoc,#e9c46a)}.athw .ao-ln b{flex:1;height:1px;background:linear-gradient(90deg,transparent,currentColor,transparent)}.athw .ao-ln svg{width:.32em;height:.32em;flex:none}
.ad-goldLux .ath-t{background:linear-gradient(180deg,#fff4c2 0%,#f1cf6b 38%,#c8962e 62%,#f6dd8e 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))}
.ad-goldLux{--aoc:#e8c46a}
.ad-whiteGlass .ath-t{color:rgba(255,255,255,.86);font-weight:500;text-shadow:0 1px 10px rgba(0,0,0,.45)}
.ad-classicNaskh .ath-t{color:#fbf3dc;text-shadow:0 2px 6px rgba(0,0,0,.6)}.ad-classicNaskh{--aoc:#d9b45a}
.athw .ao-bar{width:2.4em;height:.09em;border-radius:9px;background:var(--aoc,#4dd4ff);box-shadow:0 0 .4em var(--aoc,#4dd4ff)}
.ad-modernKufi .ath-t{color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.35)}.ad-modernKufi{--aoc:#4dd4ff}
.ad-simpleIslamic .ath-t{color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.6)}.ad-simpleIslamic{--aoc:#7fd8b0}.ad-simpleIslamic .ao-l,.ad-simpleIslamic .ao-r{width:.7em;height:.7em}
.ad-blackGold .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){background:linear-gradient(180deg,rgba(14,12,8,.92),rgba(6,5,3,.92));border:1.5px solid #c9a24a;border-radius:99px;padding:.38em 1.3em;box-shadow:0 0 0 .18em rgba(201,162,74,.18),0 .4em 1.2em rgba(0,0,0,.5)}
.ad-blackGold .ath-t{color:#f3d68a}
.athw .ao-rule{display:flex;align-items:center;gap:.3em;width:min(8em,80%)}.athw .ao-rule b{flex:1;height:1px;background:linear-gradient(90deg,transparent,#d9dde3,transparent)}.athw .ao-rule s{width:.22em;height:.22em;border:1px solid #d9dde3;transform:rotate(45deg)}
.ad-silver .ath-t{background:linear-gradient(180deg,#ffffff 0%,#c9ced6 45%,#8a919c 55%,#eef1f5 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 2px rgba(0,0,0,.6))}
.ad-calmGreen .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){background:linear-gradient(160deg,rgba(18,72,56,.82),rgba(10,44,36,.82));border-radius:.6em;padding:.5em 1.2em;border:1px solid rgba(160,230,200,.22)}
.ad-calmGreen .ath-t{color:#eafff6}.ad-calmGreen{--aoc:#8fe3bd}.athw .ao-leaf{width:1.2em;height:.6em}
.ad-softGlow .ath-t{font-size:1.3em;color:#fffdf5;text-shadow:0 0 .25em rgba(255,240,200,.9),0 0 .8em rgba(255,214,140,.55),0 0 1.6em rgba(255,190,100,.35)}
.ad-thuluth .ath-t{background:linear-gradient(180deg,#fff1c9,#e2b960 60%,#f5dc9a);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 4px rgba(0,0,0,.6));font-size:1.18em;line-height:1.7;text-shadow:0 3px 6px rgba(0,0,0,.6)}.ad-thuluth{--aoc:#d7b46a}.athw .ao-sw{width:min(10em,96%);height:.45em;margin-top:-.25em}
.ad-naskh .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){background:linear-gradient(180deg,#f3e6c4,#e6d3a4);border-radius:.25em;padding:.4em 1.3em;box-shadow:inset 0 0 1.2em rgba(120,80,20,.35),0 .3em .9em rgba(0,0,0,.45)}
.ad-naskh .ath-t{color:#3a2a12}
.ad-kufi .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){border:2px solid #d8c27a;outline:1px solid rgba(216,194,122,.5);outline-offset:.18em;padding:.45em 1.4em;background:rgba(10,10,14,.55)}
.ad-kufi .ath-t{color:#fff;font-weight:800}.athw .ath-cr{position:absolute;width:.55em;height:.55em;color:#d8c27a}.athw .ath-cr svg{width:100%;height:100%}
.athw .cr1{top:-.32em;right:-.32em}.athw .cr2{top:-.32em;left:-.32em;transform:scaleX(-1)}.athw .cr3{bottom:-.32em;right:-.32em;transform:scaleY(-1)}.athw .cr4{bottom:-.32em;left:-.32em;transform:scale(-1)}
.ad-ramadan .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){background:radial-gradient(120% 140% at 50% 0%,rgba(58,40,110,.92),rgba(18,14,44,.94));border-radius:.6em;padding:.45em 1.1em;border:1px solid rgba(240,200,110,.35)}
.ad-ramadan .ath-t{color:#ffe2a0}.ad-ramadan{--aoc:#f3c766}.ad-ramadan .ao-l{width:.7em;height:1.4em}.ad-ramadan .ao-r{width:.8em;height:.8em}
.ad-friday .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){background:linear-gradient(180deg,rgba(14,92,72,.92),rgba(6,52,42,.95));border-radius:.6em;padding:.55em 1.3em 1em;overflow:hidden}
.ad-friday .ath-t{color:#fff}.ad-friday .ath-bgs{position:absolute;left:0;right:0;bottom:0;height:45%;color:rgba(0,0,0,.28);pointer-events:none}.ad-friday .ath-bgs svg{width:100%;height:100%}
.ad-basic .ath-t{color:#fff;font-weight:600}
.ad-nightSky .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none),.ad-dawn .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none),.ad-dusk .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){border-radius:.55em;padding:1.5em 1.3em .9em;overflow:hidden;min-width:7em}
.ad-nightSky .ath-st:not(.ab-none){background:linear-gradient(180deg,#1b1a5a,#2a2b88 60%,#3a3398)}
.ad-dawn .ath-st:not(.ab-none){background:linear-gradient(180deg,#6d7fd8,#b6a5d8 45%,#f3b98b 78%,#f7c98a)}
.ad-dusk .ath-st:not(.ab-none){background:linear-gradient(180deg,#5a2a7a,#a8507a 50%,#f08a5a 85%)}
.athw .ath-bgs{position:absolute;pointer-events:none}
.ad-nightSky .ath-bgs{top:.25em;left:50%;width:1.1em;height:1.1em;margin-left:-.55em;color:#fff;filter:drop-shadow(0 0 .3em rgba(255,255,255,.8))}
.ad-dawn .ath-bgs{top:.2em;right:22%;width:1em;height:1em;color:#ffeaa0;filter:drop-shadow(0 0 .35em rgba(255,240,180,.9))}
.ad-dusk .ath-bgs{top:.18em;left:9%;width:.8em;height:.8em;color:#ffd27a;filter:drop-shadow(0 0 .35em rgba(255,200,120,.9))}
.athw .ath-stars{position:absolute;inset:0;background-image:radial-gradient(1.2px 1.2px at 12% 22%,#fff,transparent),radial-gradient(1px 1px at 30% 60%,#fff,transparent),radial-gradient(1.4px 1.4px at 78% 30%,#fff,transparent),radial-gradient(1px 1px at 88% 70%,#fff,transparent),radial-gradient(1px 1px at 55% 15%,#fff,transparent),radial-gradient(1.2px 1.2px at 65% 75%,#fff,transparent);opacity:.7;pointer-events:none}
.athw .ath-hills{position:absolute;left:0;right:0;bottom:-.2em;height:.9em;background:radial-gradient(60% 100% at 25% 100%,rgba(40,24,40,.55) 70%,transparent 71%),radial-gradient(70% 100% at 80% 100%,rgba(40,24,40,.7) 70%,transparent 71%);pointer-events:none}
.ad-nightSky .ath-t,.ad-dawn .ath-t,.ad-dusk .ath-t{color:#fff;position:relative;text-shadow:0 2px 6px rgba(0,0,0,.35)}
.athw .ath-fr{position:absolute;inset:-.55em -.9em -.25em;color:var(--aoc,#d8c27a);pointer-events:none}.athw .ath-fr svg{width:100%;height:100%}
.ad-mihrab .ath-st{padding:.9em 1.4em .3em}.ad-mihrab .ath-t{color:#fff6e0;text-shadow:0 2px 6px rgba(0,0,0,.6)}.ad-mihrab{--aoc:#d9b866}
.ad-scroll .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){background:linear-gradient(180deg,#efe0b8,#e3cf98);padding:.4em 1.6em;margin:0 .5em;box-shadow:0 .3em .8em rgba(0,0,0,.4)}
.ad-scroll .ath-st:not(.ab-none)::before,.ad-scroll .ath-st:not(.ab-none)::after{content:"";position:absolute;top:-.18em;bottom:-.18em;width:.5em;border-radius:.25em;background:linear-gradient(90deg,#a47b3a,#e9d29a 50%,#a47b3a)}
.ad-scroll .ath-st::before{right:-.4em}.ad-scroll .ath-st::after{left:-.4em}.ad-scroll .ath-t{color:#3b2810}
.ad-ribbon .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){background:linear-gradient(180deg,#1c6dd0,#13519e);padding:.3em 1.4em;clip-path:polygon(0 0,100% 0,96% 50%,100% 100%,0 100%,4% 50%)}
.ad-ribbon .ath-t{color:#fff}
.ad-neonMint .ath-t{color:transparent;-webkit-text-stroke:max(1px,.028em) #8fffe0;filter:drop-shadow(0 0 .12em #3cffc4) drop-shadow(0 0 .35em rgba(60,255,196,.55))}
.ad-lowerThird .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){flex-direction:row;background:rgba(8,12,20,.86);border-radius:.25em;padding:0 .9em 0 0;overflow:hidden;gap:.6em}
.ad-lowerThird .ath-t{color:#fff;padding:.25em 0}.athw .ath-lt{align-self:stretch;display:flex;align-items:center;padding:0 .6em;background:linear-gradient(180deg,#e0b44c,#b8862a);color:#1b1205;font:800 .45em 'Tajawal',sans-serif}
.ad-minimalLine .ath-st{align-items:flex-start;border-right:.08em solid var(--aoc,#fff);padding-right:.55em}.ad-minimalLine .ath-t{color:#fff;font-weight:500;text-shadow:0 1px 8px rgba(0,0,0,.6)}
.ad-marble .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){background:linear-gradient(135deg,#fafafa 0%,#e9e9ec 35%,#f7f7f9 55%,#dcdde2 100%);border-radius:.3em;padding:.4em 1.3em;box-shadow:0 .3em 1em rgba(0,0,0,.4);border:1px solid #c9a96a}
.ad-marble .ath-t{color:#2b2b31}
.ad-emeraldGold .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){background:linear-gradient(180deg,rgba(8,70,52,.94),rgba(3,40,30,.94));border:2px solid #d4b061;padding:.45em 1.3em;border-radius:.2em;box-shadow:inset 0 0 0 .15em rgba(3,40,30,1),inset 0 0 0 .22em rgba(212,176,97,.6)}
.ad-emeraldGold .ath-t{color:#f5dd9a}
.ad-calligraphy .ath-t{color:#fff;font-size:1.25em;line-height:1.45;text-shadow:0 .05em 0 rgba(0,0,0,.5),0 .1em .4em rgba(0,0,0,.55)}
.athw .ao-beads{width:min(7em,90%);height:.5em;color:var(--aoc,#c79a5b)}.ad-beads .ath-t{color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.6)}
.ad-glassPill .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);border-radius:99px;padding:.32em 1.2em;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:inset 0 1px 0 rgba(255,255,255,.25)}
.ad-glassPill .ath-t{color:#fff;font-weight:500}
.ad-starPattern .ath-st:not(.ab-solid):not(.ab-glass):not(.ab-none){background-color:rgba(12,22,40,.9);background-size:1.6em;border-radius:.5em;padding:.5em 1.3em;border:1px solid rgba(214,180,100,.4)}
.ad-starPattern .ath-t{color:#f4e4b8}
/* تنبيه الصلاة */
.athw.ath-pr .ath-t::before{content:"🕌 ";-webkit-text-fill-color:initial}
.athw.ath-pr .ath-st{animation-name:athGlow}
`;
let athCssIn=false;
function athEnsureCss(){ if(athCssIn||typeof document==="undefined") return; athCssIn=true; const s=document.createElement("style"); s.id="b6o6-ath"; s.textContent=ATH_CSS; document.head.appendChild(s) }

const ATH_ANIM_KF={fade:"athFade",type:"athFade",right:"athRight",left:"athLeft",up:"athUp",glow:"athGlow",cinema:"athCinema",none:"athNone"};
const athNum=(v,d)=>{ const n=+v; return isFinite(n)?n:d };
function athHexA(h,a){ const m=/^#?([0-9a-f]{6})$/i.exec(String(h||"")); if(!m) return h||"transparent"; const n=parseInt(m[1],16); return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})` }

/* صوت ناعم (بدون ملفات) أو مقطع المستخدم */
let athActx=null;
function athChime(vol){ try{ athActx=athActx||new (window.AudioContext||window.webkitAudioContext)(); const t=athActx.currentTime;
 [[523.25,0],[783.99,.12],[1046.5,.26]].forEach(([f,d])=>{ const o=athActx.createOscillator(), g=athActx.createGain(); o.type="sine"; o.frequency.value=f; g.gain.setValueAtTime(0,t+d); g.gain.linearRampToValueAtTime(.16*vol,t+d+.04); g.gain.exponentialRampToValueAtTime(.0005,t+d+1.6); o.connect(g).connect(athActx.destination); o.start(t+d); o.stop(t+d+1.7) }) }catch(e){} }
function athClip(url,vol){ try{ if(!/^(https:\/\/|data:audio\/|\/)/.test(String(url||""))) return; const a=new Audio(url); a.volume=Math.max(0,Math.min(1,vol)); a.play().catch(()=>{}) }catch(e){} }

Object.assign(View.prototype,{
 applyAth(w,W,H){ athEnsureCss(); const c={...ATH_DEFAULTS,...w}, d=ATH_DESIGN[c.athDesign]||ATH_DESIGN.goldLux, e=this.el, ed=this.opts.editor;
  const fid=c.athFont&&ATH_FONTS[c.athFont]?c.athFont:d.f; athFont(fid);
  e.className=`wd athw ad-${d.id} ak-${d.k}${c.athOrn===false?" ath-noorn":""}${c.athLines==="one"?" ath-one":""}${ed?(" "+(w.locked?"locked":"")+(w.visible?"":" hid")+(this.opts.sel===w.id?" sel":"")):""}`;
  if(!ed) e.style.display=w.visible===false?"none":"";
  const S=e.style, fs=Math.max(8,Math.min(H*.3,W*.058)*athNum(c.athFs,1));
  this.athFsBase=fs; S.setProperty("--afs",fs+"px"); S.setProperty("--aff",ATH_FONTS[fid].css+",'Amiri','IBM Plex Sans Arabic',serif");
  c.athColor?S.setProperty("--ac",c.athColor):S.removeProperty("--ac");
  S.setProperty("--aop",String(Math.max(.1,Math.min(1,athNum(c.athOpacity,1)))));
  S.setProperty("--aal",c.athAlign||"center");
  S.setProperty("--awg",athNum(c.athWordGap,0)*.1+"em"); S.setProperty("--alg",athNum(c.athLetterGap,0)*.02+"em");
  if(athNum(c.athStrokeW,-1)>=0){ S.setProperty("--asw",athNum(c.athStrokeW,0)*.012+"em"); S.setProperty("--asc",c.athStroke||"#000") } else { S.removeProperty("--asw"); S.removeProperty("--asc") }
  const sh=athNum(c.athShadow,-1), gl=athNum(c.athGlow,-1), shs=[];
  if(sh>0) shs.push(`0 ${.04*sh}em ${.12*sh}em rgba(0,0,0,${Math.min(.9,.35+sh*.1)})`); if(gl>0) shs.push(`0 0 ${.18*gl}em ${c.athColor||"#fff"}`,`0 0 ${.5*gl}em ${athHexA(c.athColor||"#ffffff",.5)}`);
  if(sh>=0||gl>=0) S.setProperty("--ash",shs.join(",")||"none"); else S.removeProperty("--ash");
  S.setProperty("--ain",(athNum(c.athFadeIn,1.2)/Math.max(.25,athNum(c.athSpeed,1)))+"s"); S.setProperty("--aout",(athNum(c.athFadeOut,1.6)/Math.max(.25,athNum(c.athSpeed,1)))+"s");
  S.setProperty("--aanim",ATH_ANIM_KF[c.athAnim]||"athFade");
  S.setProperty("--abg",athHexA(c.athBgColor||"#000000",athNum(c.athBgA,.45)));
  this.athC=c; this.athD=d;
  const sig=[d.id,c.athBg,c.athShowSrc,c.athShowCat,ed?1:0].join("|");
  if(sig!==this.athSig||!this.athSt){ this.athSig=sig; this.athBuild(); this.athKey=null }
  this.refreshAth(null,true) },

 athBuild(){ const d=this.athD, c=this.athC, o=athOrnaments(d.k), ed=this.opts.editor;
  const bgc=c.athBg&&c.athBg!=="design"?" ab-"+c.athBg:(d.bg?"":"");
  this.el.innerHTML=`<div class="ath-st${bgc}">${o.stars?'<i class="ath-stars ath-orn"></i>':""}${o.hills?'<i class="ath-hills ath-orn"></i>':""}${o.bgSvg?`<i class="ath-bgs ath-orn">${o.bgSvg}</i>`:""}${o.frame?`<i class="ath-fr ath-orn">${o.frame}</i>`:""}${o.c?[1,2,3,4].map(i=>`<i class="ath-cr cr${i} ath-orn">${ATH_SV.corner}</i>`).join(""):""}
   ${o.pre||""}<div class="ath-row">${d.k==="lower"?'<span class="ath-lt">ذكر</span>':""}${o.l?`<i class="ao ao-l">${o.l}</i>`:""}<div class="ath-t"></div>${o.r?`<i class="ao ao-r">${o.r}</i>`:""}</div>${o.post||""}<div class="ath-sub" hidden></div></div>${ed?'<div class="rh"></div><div class="lockb">🔒</div>':""}`;
  const st=this.athSt=this.el.querySelector(".ath-st"); this.athT=this.el.querySelector(".ath-t"); this.athSub=this.el.querySelector(".ath-sub");
  if(d.k==="pattern"&&!(c.athBg&&c.athBg!=="design")) st.style.backgroundImage=ATH_PAT_URL("#d6b464") },

 /** يُستدعى كل 250ms: أرقام فقط، والـDOM يتغير عند بداية/نهاية ذكر */
 refreshAth(src,force){ const c=this.athC; if(!c||!this.athSt) return; const now=Date.now()+(View.SKEW||0), ed=this.opts.editor;
  // معاينة ثابتة (مكتبة التصاميم/المحرر): نص محدد يظهر دائماً
  let s; if(c.athForce){ s={show:true,item:{id:"force",t:c.athForce,src:c.athForceSrc||"",cat:c.athForceCat||""},k:"force:"+c.athForce,start:0,end:Infinity} }
  else { s=athState(now,c); if(ed&&!s.show&&!c.athHideInEditor) s={show:true,item:s.item||{t:"سبحان الله وبحمده",src:""},k:"ed",start:0,end:Infinity,ed:true} }
  const st=this.athSt, outMs=athNum(c.athFadeOut,1.6)/Math.max(.25,athNum(c.athSpeed,1))*1000;
  if(s.show&&s.item){ if(this.athKey!==s.k){ this.athKey=s.k; this.athShow(s,now,force) } this.athHiding=false; return }
  // الإخفاء: تحريك الخروج ثم display:none (لا شيء يعمل وهو مخفي)
  if(this.athKey&&!this.athHiding){ this.athHiding=true; this.athKey=null; clearInterval(this.athTy); st.classList.remove("an-in"); st.classList.add("an-out"); const a=c.athAnim; ["ao-right","ao-left","ao-up"].forEach(x=>st.classList.remove(x)); if(a==="right"||a==="left"||a==="up") st.classList.add("ao-"+a);
   clearTimeout(this.athHideT); this.athHideT=setTimeout(()=>{ if(this.athHiding){ this.el.classList.add("ath-off"); st.classList.remove("an-out") } },outMs+50) }
  else if(!this.athKey&&!this.athHiding) this.el.classList.add("ath-off") },

 athShow(s,now,force){ const c=this.athC, st=this.athSt, t=this.athT, it=s.item; clearTimeout(this.athHideT); clearInterval(this.athTy);
  this.el.classList.remove("ath-off"); this.el.classList.toggle("ath-pr",!!s.prayer);
  const txt=String(it.t||""); t.style.fontSize="";
  if(c.athAnim==="type"&&!s.ed&&!c.athForce){ const chars=[...txt]; t.innerHTML=chars.map(ch=>`<span class="tc">${esc(ch)}</span>`).join(""); const sp=t.children; let i=0; const step=Math.max(18,Math.min(90,(athNum(c.athFadeIn,1.2)*1000*1.6/Math.max(.25,athNum(c.athSpeed,1)))/Math.max(1,chars.length)));
   this.athTy=setInterval(()=>{ if(i>=sp.length){ clearInterval(this.athTy); t.textContent=txt; return } sp[i++].classList.add("on") },step) }
  else t.textContent=txt;
  const sub=[]; if(c.athShowCat&&it.cat&&it.cat!=="prayer"){ const CAT={morning:"أذكار الصباح",evening:"أذكار المساء",friday:"يوم الجمعة",ramadan:"رمضان"}; if(CAT[it.cat]) sub.push(CAT[it.cat]) } if(c.athShowSrc&&it.src) sub.push(it.src);
  this.athSub.hidden=!sub.length; this.athSub.textContent=sub.join(" · ");
  // ملاءمة الحجم: تصغير الخط إذا النص أطول من المساحة (مرة واحدة لكل ذكر)
  const box=this.el, one=c.athLines==="one"; const fit=()=>{ let k=1; for(let n=0;n<14;n++){ const tooTall=Math.max(st.scrollHeight,st.offsetHeight)>box.clientHeight*1.04, tooWide=one?t.scrollWidth>t.clientWidth+2:st.offsetWidth>box.clientWidth*1.04; if(!tooTall&&!tooWide) break; k*=.9; st.style.fontSize=(this.athFsBase*k)+"px" } };
  st.style.fontSize=""; if(box.clientHeight) fit();
  st.classList.remove("an-out","an-in"); void st.offsetWidth; st.classList.add("an-in");
  // الصوت: مغلق افتراضياً — لا يعمل في المحرر ولا في المعاينات الصامتة
  if(!this.opts.editor&&!this.opts.mute&&!c.athForce&&athSoundFor(c,it,now)&&(force!==true||s.test)){ const clip=(c.athSoundClips||{})[it.id]; if(c.athSoundKind==="clip"&&clip) athClip(clip,athNum(c.athSoundVol,.35)); else athChime(athNum(c.athSoundVol,.35)) } }
});
