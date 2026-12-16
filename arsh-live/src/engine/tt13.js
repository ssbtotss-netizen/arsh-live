// ====== V13 — Fantastic Luxury Typography & Timer Collection: الدفعة الأولى (10 نماذج) ======
// التركيز على الأرقام نفسها: كل رقم في خانة ثابتة العرض (لا اهتزاز ولا تغيّر حجم مع كل ثانية)،
// خامات حقيقية للأرقام (فضة مصقولة/ذهب/كريستال/زجاج...)، حركة أرقام مستقلة عن حركة الإطار،
// وساعتان رمليتان واقعيتان مرتبطتان بالوقت فعلياً. يعمل للسابثون (تنازلي) ومدة البث (تصاعدي) والمؤقتات.
import { View } from "./view.js";
import { esc } from "./defs.js";
import { remaining, timerValue, HOUR, MIN } from "./clock.js";
import { stFitSoon } from "./subtimer.js";
import { durOf } from "./duration.js";

export const TT_DESIGNS = [
  { id: "tt_silver", n: 51, name: "Silver Prestige", desc: "أرقام فضية مصقولة بعمق معدني وانعكاس يعبرها بهدوء", kind: "type" },
  { id: "tt_gold", n: 52, name: "Royal Numbers", desc: "أرقام ذهبية معدنية بانعكاس واقعي وحافة محفورة", kind: "type" },
  { id: "tt_crystal", n: 53, name: "Crystal Time", desc: "أرقام كريستالية شفافة بحواف ضوئية وانكسار متغير", kind: "type" },
  { id: "tt_white", n: 54, name: "White Signature", desc: "شفاف بالكامل: أرقام بيضاء عريضة بحدود سوداء دقيقة", kind: "type" },
  { id: "tt_swiss", n: 55, name: "Swiss Luxury", desc: "مستوحى من الساعات السويسرية: أرقام رفيعة ولوحة فولاذ مفرّش", kind: "type" },
  { id: "tt_ocean", n: 56, name: "Ocean Numbers", desc: "موجة ماء شفافة تمر خلف الأرقام", kind: "motion" },
  { id: "tt_wind", n: 57, name: "Wind Time", desc: "تيارات هواء رفيعة تنساب حول المؤقت", kind: "motion" },
  { id: "tt_cinema", n: 58, name: "Cinematic Time", desc: "أرقام عريضة سينمائية ووهج عدسة يعبرها", kind: "type" },
  { id: "tt_hgGold", n: 59, name: "Golden Hourglass", desc: "ساعة رملية ذهبية واقعية: الرمل ينزل حسب الوقت فعلياً", kind: "hourglass" },
  { id: "tt_hgCrystal", n: 60, name: "Crystal Hourglass", desc: "ساعة رملية كريستالية بإطار بلاتيني ورمل لؤلؤي", kind: "hourglass" },
];
export const TT_BY_ID = Object.fromEntries(TT_DESIGNS.map((d) => [d.id, d]));
export const TT_ANIMS = [["roll", "دوران عمودي ناعم"], ["flip", "قلب الأرقام Flip"], ["fade", "انتقال ناعم"], ["none", "بدون"]];
export const TT_SEPS = [[":", "نقطتان :"], ["·", "نقطة ·"], ["|", "خط |"], [" ", "مسافة"]];
export const TT_PRESETS = { numbers: "Numbers Only", pure: "Pure Transparent", luxury: "Luxury", metallic: "Metallic", crystal: "Crystal", cinematic: "Cinematic", interactive: "Interactive", custom: "Custom" };
export const TT_RANGES = [["full", "كامل المدة"], ["60", "آخر ساعة"], ["30", "آخر 30 دقيقة"], ["120", "آخر ساعتين"]];

const AR_DIG = "٠١٢٣٤٥٦٧٨٩";
const ttDig = (s, ar) => (ar ? String(s).replace(/\d/g, (d) => AR_DIG[+d]) : String(s));
const ttP2 = (n) => String(n).padStart(2, "0");
/** ساعة رملية متجهية بطبقات: زجاج + انعكاسات + رمل علوي/سفلي + خيط رمل + إطار معدني */
function ttHourglass(u, frame) {
  const F = frame === "silver" ? ["#ffffff", "#c9d0de", "#6b7590"] : ["#fff3c4", "#e2b13c", "#7a520b"];
  return `<svg class="tt-hg" viewBox="0 0 64 100" width="64" height="100"><defs>
  <linearGradient id="${u}fr" x1="0" x2="1"><stop offset="0" stop-color="${F[2]}"/><stop offset=".35" stop-color="${F[0]}"/><stop offset=".6" stop-color="${F[1]}"/><stop offset="1" stop-color="${F[2]}"/></linearGradient>
  <linearGradient id="${u}gl" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".25" stop-color="#fff" stop-opacity=".05"/><stop offset=".8" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#fff" stop-opacity=".2"/></linearGradient>
  <linearGradient id="${u}sd" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--tt-sand2,#ffe3a1)"/><stop offset="1" style="stop-color:var(--tt-sand,#d9a441)"/></linearGradient>
  <clipPath id="${u}top"><path d="M16 14h32c0 14-8 22-14 30h-4c-6-8-14-16-14-30z"/></clipPath>
  <clipPath id="${u}bot"><path d="M30 56h4c6 8 14 16 14 30H16c0-14 8-22 14-30z"/></clipPath></defs>
  <g clip-path="url(#${u}top)"><rect class="tt-sandT" x="10" y="14" width="44" height="34" fill="url(#${u}sd)"/></g>
  <g clip-path="url(#${u}bot)"><rect class="tt-sandB" x="10" y="52" width="44" height="34" fill="url(#${u}sd)"/><path class="tt-pile" d="M16 86c4-6 10-9 16-9s12 3 16 9z" fill="url(#${u}sd)" opacity=".85"/></g>
  <rect class="tt-stream" x="31.4" y="44" width="1.2" height="40" fill="url(#${u}sd)"/>
  <path d="M16 14h32c0 14-8 22-14 30v12c6 8 14 16 14 30H16c0-14 8-22 14-30V44c-6-8-14-16-14-30z" fill="url(#${u}gl)" style="fill-opacity:var(--tt-glass,1)" stroke="var(--tt-glassC,#dfe9ff)" stroke-opacity=".55" stroke-width=".8"/>
  <path d="M19.5 17c1 8 4 13 8 18" stroke="#fff" stroke-opacity=".6" stroke-width="1.1" fill="none" stroke-linecap="round"/><path d="M19.5 83c1-6 3.4-10 7-14" stroke="#fff" stroke-opacity=".35" stroke-width="1" fill="none" stroke-linecap="round"/>
  <rect x="8" y="6" width="48" height="8" rx="2" fill="url(#${u}fr)" stroke="${F[2]}" stroke-width=".6"/><rect x="8" y="86" width="48" height="8" rx="2" fill="url(#${u}fr)" stroke="${F[2]}" stroke-width=".6"/>
  <rect x="10" y="7.2" width="44" height="1.4" rx=".7" fill="#fff" opacity=".7"/><rect x="10" y="87.2" width="44" height="1.4" rx=".7" fill="#fff" opacity=".55"/>
  ${[11, 50].map((x) => `<rect x="${x}" y="13" width="3" height="74" rx="1.5" fill="url(#${u}fr)"/><circle cx="${x + 1.5}" cy="50" r="2.4" fill="url(#${u}fr)" stroke="${F[2]}" stroke-width=".4"/>`).join("")}
  <rect class="tt-hgsheen" x="8" y="6" width="10" height="88" fill="#fff" opacity="0"/></svg>`;
}
const TT_DECOR = {
  tt_silver: () => `<i class="tt-sweep"></i>`,
  tt_gold: () => `<i class="tt-sweep tt-sweep-g"></i>`,
  tt_crystal: () => `<i class="tt-refr"></i>`,
  tt_white: () => "",
  tt_swiss: () => `<i class="tt-brush"></i><i class="tt-screw tt-screw-a"></i><i class="tt-screw tt-screw-b"></i>`,
  tt_ocean: (u) => `<svg class="tt-wave" viewBox="0 0 400 60" preserveAspectRatio="none"><defs><linearGradient id="${u}wv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9fe3ff" stop-opacity=".55"/><stop offset="1" stop-color="#2b7fff" stop-opacity="0"/></linearGradient></defs><g class="tt-wvA"><path d="M0 30c25-10 50-10 75 0s50 10 75 0 50-10 75 0 50 10 75 0 50-10 75 0 50 10 75 0 50-10 75 0 50 10 75 0V60H0z" fill="url(#${u}wv)"/></g><g class="tt-wvB"><path d="M0 34c25-8 50-8 75 0s50 8 75 0 50-8 75 0 50 8 75 0 50-8 75 0 50 8 75 0 50-8 75 0 50 8 75 0" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.4"/></g></svg>`,
  tt_wind: () => `<svg class="tt-air" viewBox="0 0 400 100" preserveAspectRatio="none">${[[18, 0, 6], [40, 1.4, 7.5], [62, 2.8, 5.4], [84, 0.7, 8.2]].map(([y, d, s]) => `<path class="tt-str" style="animation-delay:-${d}s;animation-duration:calc(${s}s/var(--tt-sp,1))" d="M-20 ${y}C80 ${y - 14} 160 ${y + 12} 240 ${y - 4}S360 ${y - 10} 420 ${y + 2}" pathLength="100" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>`).join("")}</svg>`,
  tt_cinema: () => `<i class="tt-lb tt-lb-t"></i><i class="tt-lb tt-lb-b"></i><i class="tt-flare"></i>`,
  tt_hgGold: (u) => ttHourglass(u, "gold"),
  tt_hgCrystal: (u) => ttHourglass(u, "silver"),
};
const TT_CSS = `
.ttw{display:flex;align-items:center;justify-content:center;container-type:size;overflow:visible}
.tt{position:relative;display:inline-flex;align-items:center;gap:.35em;font-size:var(--tt-fs,60px);line-height:1;color:var(--tt-c,#fff);direction:ltr}
.tt.tt-side-l{flex-direction:row-reverse}
.tt-box{position:relative;display:inline-flex;flex-direction:column;align-items:center;gap:.12em;padding:.22em .5em;border-radius:.35em}
.tt-t{font:600 calc(.26em*var(--tt-ts,1))/1 "Readex Pro","Alexandria",sans-serif;letter-spacing:.14em;color:var(--tt-tc,currentColor);opacity:.9;white-space:nowrap;direction:rtl}
.tt-num{position:relative;display:inline-flex;align-items:baseline;font-family:var(--tt-font,"Orbitron","Readex Pro",sans-serif);font-weight:var(--tt-w,800);letter-spacing:0;white-space:nowrap;z-index:1}
.tt-c{display:inline-block;position:relative;width:var(--tt-cw,.66em);text-align:center;overflow:hidden;height:1.06em;line-height:1.06em;vertical-align:bottom}
.tt-c>b{display:block;font-weight:inherit;will-change:transform}
.tt-sep{display:inline-block;width:auto;margin:0 calc(.06em + var(--tt-gap,0em));font-size:calc(1em*var(--tt-seps,.8));opacity:.85;transform:translateY(-.06em)}
.tt-u{font:600 .3em/1 "Readex Pro","Alexandria",sans-serif;margin:0 .35em 0 .12em;opacity:.85;direction:rtl;white-space:nowrap}
.tt-g{display:inline-flex;align-items:baseline}.tt-g.k-s{font-size:calc(1em*var(--tt-ss,1))}
.tt-g.k-h{color:var(--tt-hc,inherit)}.tt-g.k-m{color:var(--tt-mc,inherit)}.tt-g.k-s{color:var(--tt-sc,inherit)}.tt-g.k-d{color:var(--tt-dc,inherit)}
.tt-days{font:700 .36em/1 "Readex Pro","Alexandria",sans-serif;direction:rtl;opacity:.9;color:var(--tt-dc,inherit)}
.tt-stk .tt-num{-webkit-text-stroke:var(--tt-sw,.04em) var(--tt-skc,#000);paint-order:stroke fill}
.tt-num{filter:drop-shadow(0 calc(.03em*var(--tt-sh,1)) calc(.05em*var(--tt-sh,1)) rgba(0,0,0,calc(.55*var(--tt-sh,1))))}
.tt-deco{position:absolute;inset:0;border-radius:inherit;pointer-events:none;overflow:hidden;z-index:0}
.tt-nobg .tt-box{background:none!important;box-shadow:none!important;border-color:transparent!important}.tt-nodeco .tt-deco,.tt-nodeco .tt-hg{display:none}.tt-notitle .tt-t{display:none}.tt-nohg .tt-hg{display:none}
.tt-still *{animation-play-state:paused!important}
/* المادة على الأرقام — مستقلة عن لون التخصيص (has-c يلغيها) */
.tt-mat .tt-num .tt-c b{background:var(--tt-mat);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.tt-mat .tt-num .tt-sep{background:var(--tt-mat);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.tt.has-c .tt-num .tt-sep,.tt.has-c .tt-num .tt-c b{-webkit-text-fill-color:currentColor;background:none}
/* 51 Silver Prestige */
.tt_silver .tt-box{background:linear-gradient(180deg,rgba(28,31,40,.88),rgba(10,12,18,.88));box-shadow:inset 0 0 0 .025em rgba(220,228,240,.55),inset 0 .04em .06em rgba(255,255,255,.15),0 .08em .3em rgba(0,0,0,.5)}
.tt_silver .tt-num{--tt-mat:linear-gradient(180deg,#ffffff 0%,#eef2f8 30%,#9aa3b5 52%,#dfe5ee 64%,#ffffff 100%);filter:drop-shadow(0 .03em 0 #0c0e13) drop-shadow(0 -.012em 0 rgba(255,255,255,.4)) drop-shadow(0 .06em .06em rgba(0,0,0,.5))}
.tt_silver .tt-t{color:var(--tt-tc,#cfd6e2)}
.tt-sweep{position:absolute;top:0;bottom:0;left:-30%;width:22%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.28),transparent);transform:skewX(-18deg);animation:ttSweep calc(7s/var(--tt-sp,1)) cubic-bezier(.5,0,.5,1) infinite}
.tt-sweep-g{background:linear-gradient(100deg,transparent,rgba(255,240,200,.35),transparent)}
@keyframes ttSweep{0%,30%{left:-30%}70%,100%{left:120%}}
/* 52 Royal Numbers */
.tt_gold .tt-box{background:linear-gradient(180deg,rgba(26,18,6,.9),rgba(10,7,2,.9));box-shadow:inset 0 0 0 .03em #d9a93a,inset 0 0 0 .07em rgba(0,0,0,.6),inset 0 0 0 .09em rgba(242,196,67,.4),0 .08em .3em rgba(0,0,0,.55)}
.tt_gold .tt-num{font-family:var(--tt-font,"Cinzel","Amiri",serif);--tt-mat:linear-gradient(180deg,#fff6d6 0%,#f6d27a 28%,#b8862a 50%,#7a520b 54%,#e8b947 72%,#fff3c4 100%);filter:drop-shadow(0 .035em 0 #3a2604) drop-shadow(0 .07em .06em rgba(0,0,0,.55))}
.tt_gold .tt-t{color:var(--tt-tc,#f2c443);letter-spacing:.3em}
/* 53 Crystal Time */
.tt_crystal .tt-box{background:none}
.tt_crystal .tt-num{--tt-mat:linear-gradient(115deg,rgba(255,255,255,.95) 0%,rgba(190,232,255,.55) 30%,rgba(255,255,255,.25) 45%,rgba(220,205,255,.6) 60%,rgba(255,255,255,.95) 80%) 0 0/250% 100%;-webkit-text-stroke:.022em rgba(255,255,255,.95);filter:drop-shadow(0 0 .05em rgba(160,220,255,.9)) drop-shadow(0 .05em .08em rgba(10,40,80,.6))}
.tt_crystal .tt-num .tt-c b{animation:ttCryst calc(6s/var(--tt-sp,1)) linear infinite}
@keyframes ttCryst{to{background-position:-250% 0}}
.tt_crystal .tt-t{color:var(--tt-tc,#e6f6ff);text-shadow:0 0 .2em #8fd3ff}
.tt-refr{position:absolute;inset:-10%;background:radial-gradient(40% 60% at var(--rx,30%) 50%,rgba(160,220,255,.16),transparent 70%);animation:ttRefr calc(8s/var(--tt-sp,1)) ease-in-out infinite alternate}
@keyframes ttRefr{from{--rx:20%;opacity:.5}to{--rx:80%;opacity:1}}
/* 54 White Signature */
.tt_white .tt-box{background:none}.tt_white .tt-num{color:var(--tt-c,#fff);-webkit-text-stroke:.065em #000;paint-order:stroke fill;font-weight:900;filter:drop-shadow(0 .05em .04em rgba(0,0,0,.55))}
.tt_white .tt-t{-webkit-text-stroke:.05em #000;paint-order:stroke fill;color:var(--tt-tc,#fff)}
/* 55 Swiss Luxury */
.tt_swiss .tt-box{padding:.26em .7em;border-radius:.5em;background:repeating-linear-gradient(90deg,rgba(255,255,255,.035) 0 .01em,transparent .01em .03em),linear-gradient(180deg,#e9edf3,#b7bfcc 55%,#d6dbe4);box-shadow:inset 0 0 0 .02em #6b7380,inset 0 .03em 0 #fff,0 .08em .25em rgba(0,0,0,.45)}
.tt_swiss .tt-num{font-family:var(--tt-font,"Jost","Readex Pro",sans-serif);font-weight:var(--tt-w,300);color:var(--tt-c,#1b2230);letter-spacing:.04em;filter:none}
.tt_swiss .tt-g.k-s{color:var(--tt-sc,#b3261e)}
.tt_swiss .tt-t{color:var(--tt-tc,#3a4252);font-size:.18em;letter-spacing:.5em;font-weight:500}
.tt-screw{position:absolute;top:50%;width:.12em;height:.12em;margin-top:-.06em;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#8b93a1);box-shadow:inset 0 0 0 .01em #5a616d}
.tt-screw-a{left:.16em}.tt-screw-b{right:.16em}
/* 56 Ocean Numbers */
.tt_ocean .tt-box{background:none}.tt_ocean .tt-num{color:var(--tt-c,#fff);text-shadow:0 0 .18em rgba(80,180,255,.55);filter:drop-shadow(0 .04em .05em rgba(0,30,60,.6))}
.tt-wave{position:absolute;left:-10%;right:-10%;bottom:-.06em;height:62%;width:120%;z-index:0}
.tt-wvA{animation:ttWv calc(6s/var(--tt-sp,1)) linear infinite}.tt-wvB{animation:ttWv calc(4s/var(--tt-sp,1)) linear infinite reverse}
@keyframes ttWv{from{transform:translateX(0)}to{transform:translateX(-150px)}}
.tt_ocean .tt-t{color:var(--tt-tc,#bfe9ff)}
/* 57 Wind Time */
.tt_wind .tt-box{background:none}.tt_wind .tt-num{color:var(--tt-c,#fff);font-weight:var(--tt-w,600);filter:drop-shadow(0 .04em .05em rgba(0,0,0,.6))}
.tt-air{position:absolute;inset:-20% -15%;width:130%;height:140%;z-index:0;opacity:.75}
.tt-str{stroke-dasharray:28 72;animation:ttAir 6s linear infinite}
@keyframes ttAir{from{stroke-dashoffset:100;opacity:0}15%{opacity:.85}85%{opacity:.85}to{stroke-dashoffset:-100;opacity:0}}
/* 58 Cinematic */
.tt_cinema .tt-box{padding:.3em .8em;background:radial-gradient(120% 140% at 50% 50%,rgba(14,18,30,.9),rgba(2,3,6,.92));border-radius:.12em;overflow:hidden}
.tt_cinema .tt-num{font-family:var(--tt-font,"Oswald","Changa",sans-serif);font-weight:var(--tt-w,700);letter-spacing:.04em;--tt-mat:linear-gradient(180deg,#ffffff,#dfe6f2 60%,#9fb0cc);transform:scaleX(1.08)}
.tt-lb{position:absolute;left:0;right:0;height:.08em;background:#000}.tt-lb-t{top:0}.tt-lb-b{bottom:0}
.tt-flare{position:absolute;top:50%;left:-40%;width:40%;height:.04em;background:linear-gradient(90deg,transparent,#bfe0ff,#fff,#bfe0ff,transparent);box-shadow:0 0 .2em #4d8dff;animation:ttFlare calc(6.5s/var(--tt-sp,1)) cubic-bezier(.45,.05,.4,1) infinite}
@keyframes ttFlare{0%,25%{left:-40%;opacity:0}35%{opacity:1}75%{opacity:1}90%,100%{left:110%;opacity:0}}
/* الساعات الرملية */
.tt-hg{height:2.6em;width:auto;flex:none;filter:drop-shadow(0 .05em .08em rgba(0,0,0,.5))}
.tt-sandT,.tt-sandB{transition:transform 1.2s cubic-bezier(.3,.7,.3,1)}
.tt-stream{stroke-dasharray:2 3;animation:ttFall .5s linear infinite}
@keyframes ttFall{from{transform:translateY(-6px)}to{transform:translateY(0)}}
.tt-empty .tt-stream,.tt-paused .tt-stream{opacity:0}
.tt-hgsheen{animation:ttHgS calc(5s/var(--tt-sp,1)) ease-in-out infinite}
@keyframes ttHgS{0%,60%{opacity:0;transform:translateX(0)}70%{opacity:.35}100%{opacity:0;transform:translateX(44px)}}
.ttw.tt_hgGold .tt,.ttw.tt_hgCrystal .tt{gap:.08em}.tt_hgGold .tt-box,.tt_hgCrystal .tt-box{padding:.2em .25em}
.tt_hgGold .tt-box{background:none}.tt_hgGold .tt-num{font-family:var(--tt-font,"Cinzel","Amiri",serif);--tt-mat:linear-gradient(180deg,#fff6d6,#f6d27a 35%,#b8862a 55%,#f2c443 75%,#fff3c4);filter:drop-shadow(0 .035em 0 #3a2604) drop-shadow(0 .06em .06em rgba(0,0,0,.5))}
.tt_hgGold .tt-t{color:var(--tt-tc,#f2c443)}
.tt_hgCrystal .tt-box{background:none}.tt_hgCrystal{--tt-sand:#d7dcea;--tt-sand2:#ffffff}.tt_hgCrystal .tt-num{--tt-mat:linear-gradient(180deg,#ffffff,#dfe6f2 45%,#8e97ab 55%,#eef2f8);-webkit-text-stroke:.015em rgba(255,255,255,.8);filter:drop-shadow(0 0 .05em rgba(180,220,255,.7)) drop-shadow(0 .05em .06em rgba(0,0,0,.5))}
/* حركة الأرقام */
.tt-roll-in{animation:ttRollIn .42s cubic-bezier(.2,.8,.2,1) both}.tt-roll-out{position:absolute;inset:0;animation:ttRollOut .42s cubic-bezier(.2,.8,.2,1) both}
@keyframes ttRollIn{from{transform:translateY(-100%)}to{transform:none}}@keyframes ttRollOut{to{transform:translateY(100%);opacity:.2}}
.tt-flip-in{animation:ttFlip .38s cubic-bezier(.3,1.3,.5,1) both;transform-origin:50% 50%}@keyframes ttFlip{from{transform:perspective(2em) rotateX(-85deg);opacity:.3}to{transform:none;opacity:1}}
.tt-fade-in{animation:ttFadeIn .35s ease both}@keyframes ttFadeIn{from{opacity:0;filter:blur(.04em)}to{opacity:1;filter:none}}
/* مراحل اقتراب النهاية (اختيارية) */
.tt-n60 .tt-sweep{animation-duration:calc(4s/var(--tt-sp,1))}
.tt-n30 .tt-num{--tt-c:var(--tt-n30c,#ffd27a)}.tt-n30.has-c .tt-num,.tt-n30 .tt-num{transition:color 2s ease}
.tt-n10 .tt-box{box-shadow:0 0 0 .02em rgba(255,120,90,.7),0 0 .3em rgba(255,90,60,.25)}
.tt-n1 .tt-num{animation:ttPulse 1.6s ease-in-out infinite}@keyframes ttPulse{50%{filter:brightness(1.35) drop-shadow(0 0 .12em rgba(255,200,120,.8))}}
.tt-end .tt-num{animation:ttEnd 1.4s ease both}@keyframes ttEnd{0%{transform:scale(1)}40%{transform:scale(1.08);filter:brightness(1.6)}100%{transform:scale(1);opacity:.85}}
/* زيادة/نقصان الوقت */
.tt-delta{position:absolute;left:50%;top:100%;margin-top:.12em;font:800 .34em/1 "Orbitron","Readex Pro",sans-serif;white-space:nowrap;direction:ltr;color:var(--tt-addc,#7dffb0);text-shadow:0 0 .3em currentColor,0 .05em .08em #000;animation:ttDelta var(--tt-dd,2.6s) ease-out forwards;pointer-events:none}
.tt-delta.neg{color:var(--tt-subc,#ff8a8a)}
@keyframes ttDelta{0%{opacity:0;transform:translate(-50%,-.3em) scale(.8)}15%{opacity:1;transform:translate(-50%,0) scale(1)}80%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,.25em)}}
`;
let ttCss = false; let TT_UID = 0;
function ensureTtCSS() { if (ttCss || typeof document === "undefined") return; ttCss = true; const s = document.createElement("style"); s.id = "b6o6-tt13"; s.textContent = TT_CSS; document.head.appendChild(s); }
const MAT = new Set(["tt_silver", "tt_gold", "tt_crystal", "tt_cinema", "tt_hgGold", "tt_hgCrystal"]);

Object.assign(View.prototype, {
  applyTT(w, W, H) {
    ensureTtCSS(); const d = TT_BY_ID[w.design], e = this.el, ed = this.opts.editor, u = "tt" + ++TT_UID + "_";
    const col = (c) => (/^#[0-9a-f]{3,8}$/i.test(c || "") ? c : "");
    const textOnly = !!(w.stTextOnly || w.duTextOnly);
    e.className = `wd ttw ${d.id}${ed ? " " + (w.locked ? "locked" : "") + (w.visible ? "" : " hid") + (this.opts.sel === w.id ? " sel" : "") : ""}`;
    if (!ed) e.style.display = w.visible === false ? "none" : "";
    const hg = d.kind === "hourglass";
    const base = Math.min(H * (hg ? 0.45 : 0.5), W * (hg ? 0.125 : 0.14)) * (+w.fontScale || 1);
    const S = e.style, set = (k, v) => (v != null && v !== "" ? S.setProperty(k, v) : S.removeProperty(k));
    set("--tt-fs", base + "px"); set("--tt-sp", String(+w.animSpeed || +w.duSpd || 1));
    set("--tt-c", col(w.stNum || w.ttC)); set("--tt-hc", col(w.ttHC)); set("--tt-mc", col(w.ttMC)); set("--tt-sc", col(w.ttSC)); set("--tt-dc", col(w.ttDC || w.duDayC)); set("--tt-tc", col(w.ttTC || w.duTitleC));
    set("--tt-gap", w.ttGap != null && w.ttGap !== "" ? +w.ttGap + "em" : ""); set("--tt-seps", w.ttSepS ? String(+w.ttSepS) : ""); set("--tt-ss", w.ttSecS ? String(+w.ttSecS) : "");
    set("--tt-sw", +w.ttStk > 0 ? +w.ttStk * 0.01 + "em" : ""); set("--tt-skc", col(w.ttStkC)); set("--tt-sh", w.ttSh != null && w.ttSh !== "" ? String(+w.ttSh) : "");
    set("--tt-w", w.ttW ? String(+w.ttW) : ""); set("--tt-font", w.ttFont ? `"${String(w.ttFont).replace(/["<>;]/g, "")}",sans-serif` : "");
    set("--tt-addc", col(w.ttAddC)); set("--tt-subc", col(w.ttSubC)); set("--tt-dd", w.ttDeltaS ? +w.ttDeltaS + "s" : "");
    set("--tt-sand", col(w.ttSand)); set("--tt-sand2", col(w.ttSand2)); set("--tt-glassC", col(w.ttGlassC)); set("--tt-cw", w.ttCw ? +w.ttCw + "em" : "");
    const cls = ["tt", MAT.has(d.id) ? "tt-mat" : "", w.stNum || w.ttC ? "has-c" : "", w.ttSide === "left" ? "tt-side-l" : "", +w.ttStk > 0 ? "tt-stk" : "", textOnly || w.stNoBg || w.duBgOff ? "tt-nobg" : "", textOnly || w.stNoDeco || w.duDecOff ? "tt-nodeco" : "", w.stNoTitle || w.duShowTitle === false ? "tt-notitle" : "", w.ttNoHg ? "tt-nohg" : "", w.animOn === false || w.effects === false ? "tt-still" : ""].filter(Boolean).join(" ");
    const deco = (TT_DECOR[d.id] || (() => ""))(u);
    e.innerHTML = `<div class="${cls}">${hg ? deco : ""}<div class="tt-box"><div class="tt-deco">${hg ? "" : deco}</div><div class="tt-t"></div><div class="tt-num"></div><div class="tt-days"></div></div></div>${ed ? '<div class="rh"></div><div class="lockb">🔒</div>' : ""}`;
    this.tt = { d, root: e.querySelector(".tt"), num: e.querySelector(".tt-num"), t: e.querySelector(".tt-t"), days: e.querySelector(".tt-days"), box: e.querySelector(".tt-box"), sT: e.querySelector(".tt-sandT"), sB: e.querySelector(".tt-sandB"), pile: e.querySelector(".tt-pile"), sig: "", cells: [], near: "", maxMs: 0 };
    this.st = null;
    if (this.opts.data) this.refreshTT(this.opts.data());
  },
  /** يرسم مجموعات الأرقام في خانات ثابتة — groups: [{k, v, unit?, pre?}] */
  ttPaint(groups) {
    const T = this.tt, w = this.w, ar = !!w.ttArabic, anim = w.ttAnim || "roll", sep = w.ttSep != null && w.ttSep !== "" ? w.ttSep : ":";
    const sig = groups.map((g) => g.k + g.v.length + (g.unit || "") + (g.pre || "")).join("|") + sep + ar;
    if (sig !== T.sig) {
      T.sig = sig;
      T.num.innerHTML = groups.map((g, i) => `${g.pre != null ? (g.pre ? `<span class="tt-u">${esc(g.pre)}</span>` : "") : i ? `<span class="tt-sep">${esc(sep)}</span>` : ""}<span class="tt-g k-${g.k}">${[...g.v].map((c) => /\d/.test(c) ? `<span class="tt-c"><b>${ttDig(c, ar)}</b></span>` : `<span class="tt-x">${esc(c)}</span>`).join("")}${g.unit ? `<span class="tt-u">${esc(g.unit)}</span>` : ""}</span>`).join("");
      T.cells = [...T.num.querySelectorAll(".tt-c")]; T.vals = groups.map((g) => g.v).join("").replace(/\D/g, ""); T.fitOk = stFitSoon(T.num, this.el); return;
    }
    const v = groups.map((g) => g.v).join("").replace(/\D/g, ""), still = this.el.querySelector(".tt-still");
    for (let i = 0; i < T.cells.length; i++) {
      const nc = v[i], oc = T.vals[i]; if (nc === oc) continue;
      const cell = T.cells[i], b = cell.querySelector("b:not(.tt-roll-out)");
      if (still || anim === "none" || !b) { if (b) b.textContent = ttDig(nc, ar); continue; }
      if (anim === "roll") { cell.querySelectorAll(".tt-roll-out").forEach((x) => x.remove()); b.className = "tt-roll-out"; const n = document.createElement("b"); n.className = "tt-roll-in"; n.textContent = ttDig(nc, ar); cell.appendChild(n); setTimeout(() => b.remove(), 450); }
      else { b.textContent = ttDig(nc, ar); b.className = ""; void b.offsetWidth; b.className = anim === "flip" ? "tt-flip-in" : "tt-fade-in"; }
    }
    T.vals = v; if (!T.fitOk) T.fitOk = stFitSoon(T.num, this.el);
  },
  refreshTT(src) {
    const T = this.tt, w = this.w; if (!T || !src) return;
    const now = Date.now() + (+src.skew || 0); let ms = 0, title = "", running = true, total = 0, groups, daysTxt = "", sub = false;
    if (w.type === "duration") {
      const demo = w.duDemoMs != null && (this.opts.editor || String(w.id).startsWith("pv_"));
      const R = demo ? { ms: +w.duDemoMs, running: true } : durOf(src.C, now); ms = R.ms; running = R.running; this.dvMilestone && this.dvMilestone(R, demo);
      const X = this.dvParts(ms, w); groups = ttGroupsFromParts(X.parts, w.duLang); daysTxt = X.days || "";
      title = w.duShowTitle === false ? "" : w.duTitle || (w.duLang === "en" ? "LIVE TIME" : "مدة البث");
    } else if (w.type === "timer") {
      const C = src.C; if (!C) return; const tm = (C.timers || []).find((x) => x.id === w.timerId) || (C.timers || [])[0]; if (!tm) return;
      ms = timerValue(tm, now); running = tm.status === "running"; total = tm.durationMs || 0; title = w.title || tm.prefix || tm.name || "";
      // تصاعدي (مدة البث): الأيام دائماً + الساعات 00–23
      if (tm.dir === "up") { const S = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(S / 86400); groups = [{ k: "h", v: ttP2(Math.floor(S / 3600) % 24) }, { k: "m", v: ttP2(Math.floor(S / 60) % 60) }, { k: "s", v: ttP2(S % 60) }]; daysTxt = d + " يوم"; }
    } else {
      const s = (this.opts.stPreview && this.opts.stPreview.s) || (src.C && src.C.subathon); if (!s) return;
      ms = remaining(s, now) + (this.opts.stPreview ? this.opts.stPreview.off || 0 : 0); running = s.status === "running"; sub = true;
      total = Math.max(1, (s.initialMs || 0) + (s.totalAddedMs || 0)); title = w.title || s.name || "السابثون";
      this.el.classList.toggle("tt-ended", s.status === "ended");
    }
    if (!groups) {
      const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60, f = w.stFmt || "hms";
      if (f === "dhms" && d) { groups = [{ k: "h", v: ttP2(h % 24) }, { k: "m", v: ttP2(m) }, { k: "s", v: ttP2(x) }]; daysTxt = d === 1 ? "يوم" : d === 2 ? "يومان" : d + (d <= 10 ? " أيام" : " يوماً"); }
      else groups = [...(w.stShowH !== false && (h || f !== "ms") ? [{ k: "h", v: ttP2(h) }] : []), ...(w.stShowM !== false ? [{ k: "m", v: ttP2(m) }] : []), ...(w.stShowS !== false ? [{ k: "s", v: ttP2(x) }] : [])];
    }
    this.ttPaint(groups);
    if (T.days.textContent !== daysTxt) T.days.textContent = daysTxt;
    if (T.t.textContent !== title) T.t.textContent = title;
    T.root.classList.toggle("tt-paused", !running);
    // الساعة الرملية: نطاق التعبئة قابل للتخصيص (كامل المدة/آخر ساعة/آخر 30 دقيقة) — تصاعدي = تقدم الساعة الحالية
    if (T.sT) {
      const rg = w.ttRange && w.ttRange !== "full" ? +w.ttRange * MIN : 0;
      let pr = w.type === "duration" ? 1 - (ms % HOUR) / HOUR : rg ? Math.min(1, ms / rg) : Math.min(1, ms / Math.max(1, total || ms || 1));
      if (!isFinite(pr)) pr = 0; pr = Math.max(0, Math.min(1, pr));
      T.sT.style.transform = `translateY(${((1 - pr) * 30).toFixed(2)}px)`; T.sB.style.transform = `translateY(${(pr * 32).toFixed(2)}px)`;
      if (T.pile) T.pile.style.opacity = String(0.25 + (1 - pr) * 0.75);
      T.root.classList.toggle("tt-empty", pr <= 0.001);
    }
    // مراحل اقتراب النهاية (اختيارية، للسابثون)
    if (sub && w.ttNear !== false) {
      const n = ms <= 0 ? "end" : ms <= MIN ? "1" : ms <= 10 * MIN ? "10" : ms <= 30 * MIN ? "30" : ms <= HOUR ? "60" : "";
      const off = (w.ttNearOff || {})[n];
      const cur = off ? "" : n;
      if (cur !== T.near) {
        this.el.classList.remove("tt-n60", "tt-n30", "tt-n10", "tt-n1", "tt-end"); if (cur) this.el.classList.add(cur === "end" ? "tt-end" : "tt-n" + cur);
        if (T.near !== "" || cur) { const snd = (w.ttNearSnd || {})[cur]; if (cur && snd && T.inited && !this.opts.mute && !this.opts.editor && !this.opts.stPreview) this.ttSound(snd); }
        T.near = cur;
      }
    }
    T.inited = true;
  },
  ttSound(s) { try { if (String(s).startsWith("lib:")) { const a = new Audio("/sounds/lib/" + String(s).slice(4).replace(/[^a-z0-9-]/gi, "") + ".mp3"); a.volume = 0.8; a.play().catch(() => {}); } } catch (_) {} },
  /** زيادة/نقصان الوقت: «+ 00:05:00» بجانب المؤقت ثم يختفي — الوقت نفسه من الخادم مباشرة */
  ttDelta(log) {
    const T = this.tt, w = this.w; if (!T || !log || !log.deltaMs || w.stNote === false) return;
    const a = Math.abs(log.deltaMs), s = Math.round(a / 1000), txt = `${log.deltaMs < 0 ? "−" : "+"} ${ttP2(Math.floor(s / 3600))}:${ttP2(Math.floor(s / 60) % 60)}:${ttP2(s % 60)}`;
    T.box.querySelectorAll(".tt-delta").forEach((x) => x.remove());
    const el = document.createElement("b"); el.className = "tt-delta" + (log.deltaMs < 0 ? " neg" : ""); el.textContent = ttDig(txt, !!w.ttArabic); T.box.appendChild(el);
    setTimeout(() => el.remove(), (+w.ttDeltaS || 2.6) * 1000 + 100);
    if (T.sT) { T.sT.style.transitionDuration = "1.6s"; }
  },
});
/** أجزاء مدة البث → مجموعات أرقام للطباعة الفاخرة */
function ttGroupsFromParts(parts, lang) {
  const out = []; let pre = ""; let first = true;
  for (const p of parts) {
    if (p.k === "n") { out.push({ k: p.c || "s", v: p.t, pre: first ? null : pre || null }); pre = ""; first = false; }
    else if (p.k === "u") { if (out.length && out[out.length - 1].unit == null && !pre) out[out.length - 1].unit = p.t.trim(); else pre += p.t; }
    else if (p.k === ":") { /* الفاصل الافتراضي */ }
    else pre += p.t;
  }
  if (!out.length) out.push({ k: "d", v: "", unit: (pre || "").trim() });
  // النقطتان بين أرقام الساعة تُرسم كفاصل التصميم
  return out.map((g) => (g.pre && /^\s*$/.test(g.pre) ? { ...g, pre: null } : g));
}
