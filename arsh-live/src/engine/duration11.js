// ====== V11 — Fantastic Live Duration Collection: الدفعة الأولى (10 تصاميم) + الأيام المستقلة + مراحل الاحتفال ======
// الاحتساب لا يتغير هنا: هذا الملف عرض فقط. الوقت من durOf (جلسة البث على الخادم) — تغيير التصميم أو طريقة العرض لا يمس الوقت.
import { View } from "./view.js";
import { esc } from "./defs.js";
import { durSplit, duParts, durOpts, durDaysText, DU_MILESTONES } from "./duration.js";
import { WOW_LAYERS, ensureWowCSS, wowSound } from "./wow.js";
import { SND_LIB_BASE } from "./sounds.js";

export const DV_GROUPS = { royal: "الملكية", clear: "الشفافة", cinema: "السينمائية", gaming: "القيمنق", soft: "الناعمة والفاخرة" };
export const DV_DESIGNS = [
  { id: "dv_royalBlue", n: 21, v11: 1, g: "royal", name: "Royal Blue", desc: "إطار معدني أزرق وفضي بانعكاس يدور حوله، خلفية كحلية وأرقام فضية عريضة" },
  { id: "dv_royalGold", n: 22, v11: 1, g: "royal", name: "Royal Gold", desc: "إطار ذهبي مزدوج متحرك وزخارف زوايا ولمعة تعبر الأرقام" },
  { id: "dv_blackDiamond", n: 23, v11: 1, g: "royal", name: "Black Diamond", desc: "أوبسيديان لامع بإطار فضي رفيع وألماسات تومض على الحواف" },
  { id: "dv_goldenUnderline", n: 24, v11: 1, g: "clear", name: "Golden Underline", desc: "بدون خلفية: أرقام بيضاء بحدود سوداء وخط ذهبي متحرك أسفل الوقت" },
  { id: "dv_crystalText", n: 25, v11: 1, g: "clear", name: "Crystal Text", desc: "بدون خلفية: أرقام كريستالية متدرجة ولمعات ألماسية على الأرقام" },
  { id: "dv_ghostTimer", n: 26, v11: 1, g: "clear", name: "Ghost Timer", desc: "شفاف بالكامل: حافة زجاجية خفيفة وضوء ناعم يمر خلف الأرقام" },
  { id: "dv_liquidGold", n: 27, v11: 1, g: "cinema", name: "Liquid Gold", desc: "ذهب سائل يتموج داخل الأرقام وانعكاس أسفلها وجزيئات ذهبية" },
  { id: "dv_metallic", n: 28, v11: 1, g: "cinema", name: "Metallic Reflection", desc: "معدن مفرّش وإطار كروم ولمعان معدني واقعي يعبر اللوحة" },
  { id: "dv_esports", n: 29, v11: 1, g: "gaming", name: "Esports Elite", desc: "لوحة مائلة بنيون سماوي وشريط أحمر وشارة LIVE وأقواس HUD" },
  { id: "dv_butterfly", n: 30, v11: 1, g: "soft", name: "Butterfly Crystal", desc: "لؤلؤ وحرير متحرك وفراشتان كريستاليتان ترفرفان على الحواف" },
];
export const DV_DAYPOS = [["inline", "مع الوقت (حسب طريقة العرض)"], ["above", "فوق المؤقت"], ["below", "أسفل المؤقت"], ["beside", "بجانب المؤقت"], ["capsule", "داخل كبسولة صغيرة"], ["big", "الأيام بخط كبير والساعات صغيرة"], ["only", "الأيام فقط"]];
export const DV_PRESETS = {
  basic: ["Basic", "أرقام وعنوان فقط", { duFrameOff: true, duBgOff: true, duDecOff: true, duUl: "none" }],
  transparent: ["Transparent", "شفاف بتفاصيل خفيفة", { duFrameOff: false, duBgOff: true, duDecOff: false }],
  luxury: ["Luxury", "إطار وخامات فاخرة", { duFrameOff: false, duBgOff: false, duDecOff: false, effects: true, duSpd: 1 }],
  cinematic: ["Cinematic", "مؤثرات سينمائية", { duFrameOff: false, duBgOff: false, duDecOff: false, effects: true, duSpd: 1.3, duGlow: 1 }],
  days: ["Days Only", "عدد الأيام فقط", { duMode: "days_only", duDayPos: "inline" }],
  custom: ["Custom", "تخصيص كامل", {}],
};
export const DV_SOUNDS = [["none", "بدون صوت"], ["chime", "رنين فاخر (مدمج)"], ["fanfare", "فانفار (مدمج)"], ["boom", "ضربة سينمائية (مدمج)"],
  ...["achieve-01", "achieve-03", "bigcelebrate-01", "bigcelebrate-02", "celebrate-01", "crown-01", "crown-03", "victory-01", "victory-03", "legendary-01", "royal-01", "royal-02", "choir-01", "hero-swell", "level-gong", "tada", "applause", "jackpot-01", "universe-01"].map((s) => ["lib:" + s, "مكتبة الأصوات: " + s])];
/** مراحل الاحتفال من إعدادات العنصر */
export function dvMilestones(w) {
  if (Array.isArray(w.duMs) && w.duMs.length) return w.duMs.filter((m) => m && +m.h > 0).slice(0, 20);
  return DU_MILESTONES.map(([h, l]) => ({ h, l, on: [24, 48, 72, 168].includes(h), fx: h >= 168 ? "wings" : h >= 48 ? "crown" : "flare", snd: "chime", sec: 6 }));
}
const dvSparkle = (cls, x, y, s, d) => `<svg class="dv-sp ${cls}" style="left:${x};top:${y};width:${s}em;height:${s}em;animation-delay:${d}s" viewBox="-10 -10 20 20"><path d="M0-10L1.6-1.6 10 0 1.6 1.6 0 10-1.6 1.6-10 0-1.6-1.6z" fill="#fff"/></svg>`;
const dvCorner = (pos) => `<svg class="dv-cn dv-cn-${pos}" viewBox="0 0 40 40"><defs><linearGradient id="dvcg${pos}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#e2b13c"/><stop offset="1" stop-color="#8a5a06"/></linearGradient></defs><path d="M3 30C3 14 14 3 30 3M9 30C9 18 18 9 30 9" fill="none" stroke="url(#dvcg${pos})" stroke-width="1.6"/><path d="M3 30c4-2 6-6 5-10-3 2-5 6-5 10zM30 3c-2 4-6 6-10 5 2-3 6-5 10-5z" fill="url(#dvcg${pos})"/><circle cx="15" cy="15" r="2.2" fill="url(#dvcg${pos})"/><path d="M15 11l1.4 4-1.4 4-1.4-4z" fill="#fff8dc"/></svg>`;
const dvBfly = (cls) => `<div class="dv-bf ${cls}"><i class="dv-bfl"><svg viewBox="0 0 12 16"><path d="M12 8C9 1 2-1 1 3c-1 3 3 4 6 5-4 0-6 3-5 5 2 3 7-1 10-5z" fill="url(#dvbw)" stroke="#fff" stroke-width=".5"/></svg></i><i class="dv-bfr"><svg viewBox="0 0 12 16"><path d="M0 8c3-7 10-9 11-5 1 3-3 4-6 5 4 0 6 3 5 5-2 3-7-1-10-5z" fill="url(#dvbw)" stroke="#fff" stroke-width=".5"/></svg></i></div>`;
/** طبقات زخرفية لكل تصميم — بأحجام ثابتة بوحدة em حتى لا تتشوه مع تغيّر عرض الوقت */
const DV_DECOR = {
  dv_royalBlue: () => dvSparkle("", "-0.18em", "-0.18em", 0.42, 0) + dvSparkle("", "calc(100% - .24em)", "calc(100% - .24em)", 0.36, 1.6),
  dv_royalGold: () => ["tl", "tr", "bl", "br"].map(dvCorner).join(""),
  dv_blackDiamond: () => ["0%", "50%", "100%"].map((x, i) => `<i class="dv-dia" style="left:${x};top:0;animation-delay:${i * 0.5}s"></i><i class="dv-dia" style="left:${x};top:100%;animation-delay:${i * 0.5 + 0.25}s"></i>`).join(""),
  dv_goldenUnderline: () => "",
  dv_crystalText: () => [["8%", "18%", 0.34, 0], ["46%", "4%", 0.26, 0.9], ["78%", "30%", 0.32, 1.7], ["30%", "70%", 0.24, 2.4]].map(([x, y, s, d]) => dvSparkle("dv-spc", x, y, s, d)).join(""),
  dv_ghostTimer: () => `<i class="dv-beam"></i>`,
  dv_liquidGold: () => Array.from({ length: 9 }, (_, k) => `<i class="dv-pt" style="left:${8 + k * 10.5}%;animation-delay:${-(k * 0.83).toFixed(2)}s;--dx:${k % 2 ? 6 : -5}px"></i>`).join(""),
  dv_metallic: () => `<i class="dv-spec"></i>`,
  dv_esports: () => `<i class="dv-live">LIVE</i><i class="dv-br dv-br-tl"></i><i class="dv-br dv-br-br"></i><i class="dv-scan"></i>`,
  dv_butterfly: () => `<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="dvbw" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#f5c6e4"/><stop offset="1" stop-color="#b57bff"/></linearGradient></defs></svg><i class="dv-silk"></i>` + dvBfly("dv-bf-a") + dvBfly("dv-bf-b"),
};
const DV_CSS = `
@property --dvA{syntax:"<angle>";inherits:false;initial-value:0deg}
.dv-days{display:none;font-weight:800;line-height:1;color:var(--duDay,var(--duNum,#fff));font-size:calc(.62em*var(--duDayS,1));font-family:var(--duDayFont,"Readex Pro","Changa",sans-serif);white-space:nowrap}
.du-box[class*="dpos-"]:not(.dpos-inline) .dv-days{display:block}
.du-box.dpos-above .dv-days{order:-1}.du-box.dpos-above .du-ttl{order:-2}
.du-box.dpos-below .dv-days{order:5}
.du-box.dpos-capsule .dv-days{order:-1;padding:.18em .6em;border-radius:99px;background:color-mix(in srgb,var(--duFrame,#4d8dff) 30%,rgba(0,0,0,.5));border:.04em solid color-mix(in srgb,var(--duFrame,#4d8dff) 80%,#fff);font-size:calc(.42em*var(--duDayS,1))}
.du-box.dpos-beside,.du-box.dpos-big{display:inline-grid!important;grid-template-columns:auto auto;grid-template-areas:"t t" "d v";column-gap:.4em;align-items:center}
.du-box.dpos-beside .du-ttl,.du-box.dpos-big .du-ttl{grid-area:t;justify-self:center}.du-box.dpos-beside .dv-days,.du-box.dpos-big .dv-days{grid-area:d}.du-box.dpos-beside .du-val,.du-box.dpos-big .du-val{grid-area:v}
.du-box.dpos-big .dv-days{font-size:calc(1.25em*var(--duDayS,1))}.du-box.dpos-big .du-val{font-size:.55em}
.du-box.dpos-only .du-val{display:none}.du-box.dpos-only .dv-days{font-size:calc(1em*var(--duDayS,1))}
.dv-nobg .du-box{background:transparent!important;box-shadow:none!important;backdrop-filter:none!important}
.dv-noframe .du-box{border-color:transparent!important}.dv-noframe .du-box::before,.dv-noframe .du-box::after{display:none!important}
.dv-nodec .dv-orn,.dv-nodec .du-dec{display:none!important}
.du-box.dv-stk .du-val,.du-box.dv-stk .dv-days{-webkit-text-stroke:var(--duStk) #000;paint-order:stroke fill}
.du-box .du-val{filter:drop-shadow(0 calc(.04em*var(--duSh,0)) calc(.05em*var(--duSh,0)) rgba(0,0,0,calc(.65*var(--duSh,0))))}
.dv-orn{position:absolute;inset:0;pointer-events:none;border-radius:inherit;z-index:0}
.du-box>.du-ttl,.du-box>.du-val,.du-box>.dv-days,.du-box>.dv-ul{position:relative;z-index:1}
.du-box.dv11.neon .du-val,.du-box.dv11 .du-val{text-shadow:var(--dvTs,none)}
.dv-n-tick{animation:dvTick .45s cubic-bezier(.2,.8,.2,1)}
@keyframes dvTick{from{opacity:.35;transform:translateY(-.08em)}to{opacity:1;transform:none}}
.du-box.dv11 .du-n{display:inline-block}
.dv-ul{display:none;height:.06em;width:100%;margin-top:.08em;border-radius:99px;background:linear-gradient(90deg,transparent,var(--duUlC,#f2c443) 20%,#fff6d6 50%,var(--duUlC,#f2c443) 80%,transparent) 0 0/200% 100%}
.du-box.ul-one .dv-ul,.du-box.ul-two .dv-ul,.du-box.ul-dots .dv-ul{display:block}
.du-box.ul-two .dv-ul{height:.16em;background:linear-gradient(var(--duUlC,#f2c443),var(--duUlC,#f2c443)) 0 0/100% .04em no-repeat,linear-gradient(var(--duUlC,#f2c443),var(--duUlC,#f2c443)) 0 100%/100% .04em no-repeat;opacity:.9}
.du-box.ul-dots .dv-ul{height:.08em;background:radial-gradient(circle,var(--duUlC,#f2c443) 45%,transparent 50%) 0 0/.22em 100% repeat-x}
.wd:not(.no-fx) .du-box.ul-one .dv-ul{animation:dvUl calc(3s/var(--duSp,1)) linear infinite}
@keyframes dvUl{to{background-position:-200% 0}}
@keyframes dvRot{to{--dvA:360deg}}
@keyframes dvTw{0%,100%{opacity:.25;transform:scale(.5) rotate(0)}50%{opacity:1;transform:scale(1) rotate(45deg)}}
.dv-sp{position:absolute;transform-origin:center;filter:drop-shadow(0 0 .08em #fff);margin:-.1em}
.wd:not(.no-fx) .dv-sp{animation:dvTw calc(3.2s/var(--duSp,1)) ease-in-out infinite}
/* 21 Royal Blue — المرجع */
.du-dv_royalBlue .du-box{padding:.34em .8em .38em;border-radius:.42em;background:var(--duBg,radial-gradient(120% 140% at 50% 0%,#14306e 0%,#0a1a44 45%,#050c24 100%));box-shadow:inset 0 0 .5em rgba(80,140,255,.35),0 .12em .5em rgba(0,0,0,.55),0 0 calc(.6em*var(--duGlow,.6)) rgba(60,130,255,.35)}
.du-dv_royalBlue .du-box::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:.07em;background:conic-gradient(from var(--dvA),#dfe9ff,#5a8dff 12%,#1d3f99 25%,#c7d3e8 38%,#ffffff 44%,#7ea3ff 55%,#1c3a8c 70%,#d5def0 85%,#dfe9ff);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;filter:drop-shadow(0 0 .06em rgba(140,180,255,.8))}
.du-dv_royalBlue .du-box::after{content:"";position:absolute;inset:.13em;border-radius:.32em;border:.02em solid rgba(190,210,255,.35);pointer-events:none}
.wd:not(.no-fx) .du-dv_royalBlue .du-box::before{animation:dvRot calc(7s/var(--duSp,1)) linear infinite}
.du-dv_royalBlue .du-ttl{color:var(--duTitle,#cfdcff);letter-spacing:.12em;text-shadow:0 0 .2em rgba(110,160,255,.7)}
.du-dv_royalBlue .du-val{font-family:var(--duFont,"Orbitron","Readex Pro",sans-serif);font-weight:900;background:linear-gradient(180deg,#ffffff 0%,#f1f5ff 40%,#aeb9cf 62%,#e9eef8 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 .05em 0 #0b1a44) drop-shadow(0 .08em .1em rgba(0,0,0,.6)) drop-shadow(0 0 calc(.18em*var(--duGlow,.6)) rgba(120,170,255,.55))}
.du-dv_royalBlue.has-c .du-val,.du-dv_royalBlue .has-c .du-val{-webkit-text-fill-color:currentColor;background:none}
/* 22 Royal Gold */
.du-dv_royalGold .du-box{padding:.4em .95em;border-radius:.3em;background:var(--duBg,linear-gradient(180deg,#1a1206,#0b0803));box-shadow:inset 0 0 0 .05em #f2c443,inset 0 0 0 .1em #2a1d06,inset 0 0 0 .13em #b8862a,0 .1em .45em rgba(0,0,0,.6),0 0 calc(.5em*var(--duGlow,.6)) rgba(242,196,67,.3)}
.du-dv_royalGold .du-box::before{content:"";position:absolute;inset:-.07em;border-radius:.36em;padding:.05em;background:linear-gradient(var(--dvA),#8a5a06,#fff3c4 20%,#e2b13c 35%,#8a5a06 50%,#fff3c4 70%,#e2b13c 85%,#8a5a06);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
.wd:not(.no-fx) .du-dv_royalGold .du-box::before{animation:dvRot calc(9s/var(--duSp,1)) linear infinite}
.du-dv_royalGold .dv-cn{position:absolute;width:.42em;height:.42em;z-index:2;filter:drop-shadow(0 0 .05em rgba(242,196,67,.7))}
.du-dv_royalGold .dv-cn-tl{left:.06em;top:.06em}.du-dv_royalGold .dv-cn-tr{right:.06em;top:.06em;transform:scaleX(-1)}.du-dv_royalGold .dv-cn-bl{left:.06em;bottom:.06em;transform:scaleY(-1)}.du-dv_royalGold .dv-cn-br{right:.06em;bottom:.06em;transform:scale(-1)}
.du-dv_royalGold .du-ttl{color:var(--duTitle,#f2c443);letter-spacing:.25em;font-weight:600}
.du-dv_royalGold .du-val{font-family:var(--duFont,"Cinzel","Amiri","Readex Pro",serif);font-weight:800;background:linear-gradient(100deg,#b8862a 15%,#fff3c4 40%,#f2c443 50%,#b8862a 75%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 .05em .05em #000)}
.wd:not(.no-fx) .du-dv_royalGold .du-val{animation:dvShine calc(5s/var(--duSp,1)) linear infinite}
@keyframes dvShine{to{background-position:-250% 0}}
.du-dv_royalGold.has-c .du-val{-webkit-text-fill-color:currentColor;background:none}
/* 23 Black Diamond */
.du-dv_blackDiamond .du-box{padding:.34em .85em;border-radius:.18em;background:var(--duBg,linear-gradient(160deg,#16161c 0%,#050507 55%,#121218 100%));border:.035em solid #c9ced8;box-shadow:inset 0 .06em .2em rgba(255,255,255,.12),inset 0 -.2em .4em rgba(0,0,0,.8),0 .1em .4em rgba(0,0,0,.6)}
.du-dv_blackDiamond .du-box::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.12) 45%,transparent 55%) 0 0/300% 100%;pointer-events:none}
.wd:not(.no-fx) .du-dv_blackDiamond .du-box::after{animation:dvShine calc(6s/var(--duSp,1)) linear infinite}
.du-dv_blackDiamond .dv-dia{position:absolute;width:.22em;height:.22em;margin:-.11em;background:linear-gradient(135deg,#fff,#cfd6e6 50%,#7d879e);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);filter:drop-shadow(0 0 .05em #fff)}
.wd:not(.no-fx) .du-dv_blackDiamond .dv-dia{animation:dvTw calc(3s/var(--duSp,1)) ease-in-out infinite}
.du-dv_blackDiamond .du-ttl{color:var(--duTitle,#c9ced8);letter-spacing:.35em;font-weight:500;font-size:calc(.28em*var(--duTitleS,1))}
.du-dv_blackDiamond .du-val{font-family:var(--duFont,"Orbitron","Readex Pro",sans-serif);font-weight:800;background:linear-gradient(180deg,#ffffff,#d9dee8 50%,#8e97ab);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 .04em 0 #000)}
.du-dv_blackDiamond.has-c .du-val{-webkit-text-fill-color:currentColor;background:none}
/* 24 Golden Underline — شفاف */
.du-dv_goldenUnderline .du-box{background:var(--duBg,transparent);padding:.1em .3em}
.du-dv_goldenUnderline .du-val{color:var(--duNum,#fff);font-weight:900;-webkit-text-stroke:.07em #000;paint-order:stroke fill;filter:drop-shadow(0 .05em .06em rgba(0,0,0,.6))}
.du-dv_goldenUnderline .du-ttl{color:var(--duTitle,#fff);-webkit-text-stroke:.05em #000;paint-order:stroke fill}
.du-dv_goldenUnderline .du-box .dv-ul{display:block;height:.07em;--duUlC:#f2c443;box-shadow:0 0 calc(.15em*var(--duGlow,.6)) #f2c443}
.wd:not(.no-fx) .du-dv_goldenUnderline .dv-ul{animation:dvUl calc(3.2s/var(--duSp,1)) linear infinite}
.du-dv_goldenUnderline .du-box::after{content:"";position:absolute;left:50%;bottom:.02em;width:.18em;height:.18em;margin-left:-.09em;background:linear-gradient(135deg,#fff3c4,#f2c443 50%,#8a5a06);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);z-index:2}
/* 25 Crystal Text — شفاف */
.du-dv_crystalText .du-box{background:var(--duBg,transparent);padding:.12em .3em}
.du-dv_crystalText .du-val{font-weight:900;background:linear-gradient(120deg,#ffffff 0%,#c8ecff 18%,#8fd3ff 30%,#ffffff 42%,#e3d4ff 56%,#9ad8ff 70%,#ffffff 85%) 0 0/300% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;-webkit-text-stroke:.025em rgba(255,255,255,.9);filter:drop-shadow(0 0 .04em #fff) drop-shadow(0 .05em .08em rgba(10,40,80,.75))}
.wd:not(.no-fx) .du-dv_crystalText .du-val{animation:dvShine calc(7s/var(--duSp,1)) linear infinite}
.du-dv_crystalText .du-ttl{color:var(--duTitle,#e6f6ff);text-shadow:0 0 .2em #8fd3ff,0 .04em .08em #000}
.du-dv_crystalText.has-c .du-val{-webkit-text-fill-color:currentColor;background:none}
/* 26 Ghost Timer — شفاف بالكامل */
.du-dv_ghostTimer .du-box{background:var(--duBg,rgba(255,255,255,.04));border:.025em solid rgba(255,255,255,.45);border-radius:.6em;padding:.26em .7em;box-shadow:inset 0 .05em .12em rgba(255,255,255,.25);overflow:hidden}
.du-dv_ghostTimer .du-box{--dvTs:0 0 .3em rgba(255,255,255,.35),0 .04em .08em rgba(0,0,0,.65)}.du-dv_ghostTimer .du-val{color:var(--duNum,#fff);font-weight:800}
.du-dv_ghostTimer .du-ttl{color:var(--duTitle,rgba(255,255,255,.85));font-weight:500;letter-spacing:.15em;text-shadow:0 .03em .06em #000}
.du-dv_ghostTimer .dv-beam{position:absolute;top:30%;bottom:10%;width:40%;left:-45%;background:radial-gradient(ellipse at center,rgba(255,255,255,.35),transparent 70%);filter:blur(.08em)}
.wd:not(.no-fx) .du-dv_ghostTimer .dv-beam{animation:dvBeam calc(5s/var(--duSp,1)) ease-in-out infinite}
@keyframes dvBeam{0%{left:-45%;opacity:0}20%{opacity:1}80%{opacity:1}100%{left:105%;opacity:0}}
/* 27 Liquid Gold — سينمائي */
.du-dv_liquidGold .du-box{padding:.3em .8em .45em;border-radius:.3em;background:var(--duBg,radial-gradient(100% 120% at 50% 110%,#3a2606,#0b0703 65%));box-shadow:0 .12em .5em rgba(0,0,0,.6),inset 0 0 0 .03em rgba(242,196,67,.5)}
.du-dv_liquidGold .du-val{font-weight:900;background:linear-gradient(180deg,#fff7d6 0%,#ffe08a 22%,#d29a1c 48%,#8a5a06 52%,#e8b740 70%,#fff3c4 100%) 0 0/100% 200%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;-webkit-box-reflect:below -.12em linear-gradient(transparent 55%,rgba(255,255,255,.25));filter:drop-shadow(0 0 calc(.12em*var(--duGlow,.6)) rgba(242,196,67,.6))}
.wd:not(.no-fx) .du-dv_liquidGold .du-val{animation:dvLiquid calc(4.5s/var(--duSp,1)) ease-in-out infinite alternate}
@keyframes dvLiquid{from{background-position:0 0}to{background-position:0 100%}}
.du-dv_liquidGold .du-ttl{color:var(--duTitle,#ffe08a);letter-spacing:.2em}
.du-dv_liquidGold .dv-pt{position:absolute;bottom:.1em;width:.06em;height:.06em;border-radius:50%;background:#ffe08a;box-shadow:0 0 .08em #f2c443;opacity:0}
.wd:not(.no-fx) .du-dv_liquidGold .dv-pt{animation:dvRise calc(7.5s/var(--duSp,1)) linear infinite}
@keyframes dvRise{0%{transform:translate(0,0);opacity:0}15%{opacity:.9}100%{transform:translate(var(--dx),-2.2em);opacity:0}}
.du-dv_liquidGold.has-c .du-val{-webkit-text-fill-color:currentColor;background:none}
/* 28 Metallic Reflection */
.du-dv_metallic .du-box{padding:.32em .85em;border-radius:.22em;background:var(--duBg,repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 .02em,transparent .02em .05em),linear-gradient(180deg,#3a3f4a,#1a1d24 50%,#2b2f38));border:.05em solid transparent;background-clip:padding-box;box-shadow:0 0 0 .05em #aab2c2,inset 0 .05em 0 rgba(255,255,255,.25),0 .1em .45em rgba(0,0,0,.6);overflow:hidden}
.du-dv_metallic .dv-spec{position:absolute;top:0;bottom:0;width:30%;left:-40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.22) 45%,rgba(255,255,255,.4) 50%,rgba(255,255,255,.22) 55%,transparent);transform:skewX(-18deg)}
.wd:not(.no-fx) .du-dv_metallic .dv-spec{animation:dvBeam calc(6.5s/var(--duSp,1)) cubic-bezier(.5,0,.5,1) infinite}
.du-dv_metallic .du-val{font-weight:900;background:linear-gradient(180deg,#ffffff 0%,#e3e8f0 35%,#7c8597 50%,#cfd6e2 65%,#f7f9fc 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 .04em 0 #0c0e12) drop-shadow(0 -.02em 0 rgba(255,255,255,.3))}
.du-dv_metallic .du-ttl{color:var(--duTitle,#cfd6e2);letter-spacing:.2em}
.du-dv_metallic.has-c .du-val{-webkit-text-fill-color:currentColor;background:none}
/* 29 Esports Elite */
.du-dv_esports .du-box{padding:.3em .9em .3em 1em;border-radius:0;background:var(--duBg,linear-gradient(180deg,rgba(13,17,23,.95),rgba(7,9,12,.95)));clip-path:polygon(.45em 0,100% 0,100% calc(100% - .45em),calc(100% - .45em) 100%,0 100%,0 .45em);box-shadow:inset 0 -.06em 0 #00e5ff,inset .06em 0 0 #ff2e63}
.du-dv_esports .du-box{--dvTs:0 0 calc(.2em*var(--duGlow,.6)) #00e5ff,0 .04em 0 #003a42}.du-dv_esports .du-val{font-style:italic;font-weight:900;color:var(--duNum,#fff)}
.du-dv_esports .du-ttl{color:var(--duTitle,#00e5ff);font-style:italic;letter-spacing:.18em}
.du-dv_esports .dv-live{position:absolute;top:.12em;left:.5em;font:800 .2em/1 "Poppins",sans-serif;font-style:normal;color:#fff;background:#ff2e63;padding:.25em .5em;border-radius:.2em;letter-spacing:.1em}
.wd:not(.no-fx) .du-dv_esports .dv-live{animation:dvPulse calc(1.6s/var(--duSp,1)) ease-in-out infinite}
@keyframes dvPulse{50%{opacity:.45}}
.du-dv_esports .dv-br{position:absolute;width:.35em;height:.35em;border:.04em solid #00e5ff}
.du-dv_esports .dv-br-tl{right:.12em;top:.12em;border-left:0;border-bottom:0}.du-dv_esports .dv-br-br{left:.12em;bottom:.12em;border-right:0;border-top:0;border-color:#ff2e63}
.du-dv_esports .dv-scan{position:absolute;top:0;bottom:0;width:.4em;left:0;background:linear-gradient(90deg,transparent,rgba(0,229,255,.25),transparent)}
.wd:not(.no-fx) .du-dv_esports .dv-scan{animation:dvScan calc(2.8s/var(--duSp,1)) linear infinite}
@keyframes dvScan{from{left:-.4em}to{left:100%}}
/* 30 Butterfly Crystal */
.du-dv_butterfly .du-box{padding:.34em .9em;border-radius:.8em;background:var(--duBg,linear-gradient(135deg,rgba(60,24,72,.82),rgba(31,11,39,.82) 55%,rgba(90,40,100,.82)));box-shadow:inset 0 0 0 .04em rgba(255,214,236,.8),inset 0 0 .4em rgba(245,198,228,.3),0 .1em .45em rgba(0,0,0,.5);overflow:visible}
.du-dv_butterfly .dv-silk{position:absolute;inset:0;border-radius:inherit;overflow:hidden;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.14) 45%,transparent 60%) 0 0/250% 100%}
.wd:not(.no-fx) .du-dv_butterfly .dv-silk{animation:dvShine calc(6s/var(--duSp,1)) ease-in-out infinite}
.du-dv_butterfly .du-box{--dvTs:0 0 calc(.2em*var(--duGlow,.6)) #f5c6e4,0 .04em .06em rgba(0,0,0,.5)}.du-dv_butterfly .du-val{color:var(--duNum,#fff);font-weight:800}
.du-dv_butterfly .du-ttl{color:var(--duTitle,#ffd6ec);letter-spacing:.1em}
.du-dv_butterfly .dv-bf{position:absolute;width:.36em;height:.26em;perspective:.6em;filter:drop-shadow(0 0 .05em rgba(255,182,220,.8))}
.du-dv_butterfly .dv-bf i{position:absolute;top:0;width:50%;height:100%}.du-dv_butterfly .dv-bf svg{width:100%;height:100%;display:block}
.du-dv_butterfly .dv-bfl{left:0;transform-origin:100% 50%}.du-dv_butterfly .dv-bfr{left:50%;transform-origin:0 50%}
.wd:not(.no-fx) .du-dv_butterfly .dv-bfl{animation:dvWl .3s ease-in-out infinite alternate}.wd:not(.no-fx) .du-dv_butterfly .dv-bfr{animation:dvWr .3s ease-in-out infinite alternate}
@keyframes dvWl{to{transform:rotateY(65deg)}}@keyframes dvWr{to{transform:rotateY(-65deg)}}
.du-dv_butterfly .dv-bf-a{left:-.12em;top:-.16em;transform:rotate(-18deg)}.du-dv_butterfly .dv-bf-b{right:-.1em;bottom:-.12em;transform:rotate(160deg) scale(.8)}
.wd:not(.no-fx) .du-dv_butterfly .dv-bf-a{animation:dvHover calc(4s/var(--duSp,1)) ease-in-out infinite}
@keyframes dvHover{0%,100%{transform:rotate(-18deg) translateY(0)}50%{transform:rotate(-10deg) translateY(-.06em)}}
/* احتفال المراحل */
.dv-cel{position:absolute;left:50%;top:50%;width:max(160%,320px);aspect-ratio:2/1;transform:translate(-50%,-50%);container-type:size;pointer-events:none;z-index:20;display:flex;align-items:center;justify-content:center}
.dv-cel .wow-card{gap:2cqh}.dv-cel .wow-badge{font-size:16cqh;line-height:1;filter:drop-shadow(0 0 2cqh var(--wc))}
`;
let dvCssOn = false;
export function ensureDvCSS() { if (dvCssOn || typeof document === "undefined") return; dvCssOn = true; const s = document.createElement("style"); s.id = "b6o6-dv11"; s.textContent = DV_CSS; document.head.appendChild(s); }

Object.assign(View.prototype, {
  /** يضيف طبقات V11 وخانة الأيام المستقلة والخط السفلي — لكل التصاميم (القديمة والجديدة) */
  dvDecorate(w, d) {
    ensureDvCSS(); const U = this.du, e = this.el, box = U.box;
    const set = (k, v) => { if (v == null || v === "") e.style.removeProperty(k); else e.style.setProperty(k, v); };
    const to = !!w.duTextOnly; e.classList.toggle("dv-nobg", to || !!w.duBgOff); e.classList.toggle("dv-noframe", to || !!w.duFrameOff); e.classList.toggle("dv-nodec", to || !!w.duDecOff);
    set("--duSp", w.duSpd ? String(Math.max(0.2, Math.min(3, +w.duSpd))) : null); set("--duStk", +w.duStk > 0 ? (+w.duStk) * 0.02 + "em" : null); set("--duSh", w.duShadow != null && w.duShadow !== "" ? String(+w.duShadow) : null);
    set("--duDayFont", w.duDayFont ? `"${String(w.duDayFont).replace(/["<>;]/g, "")}",sans-serif` : null); set("--duUlC", w.duUlC || null);
    box.classList.toggle("dv-stk", +w.duStk > 0);
    const pos = DV_DAYPOS.some(([k]) => k === w.duDayPos) ? w.duDayPos : "inline"; box.classList.add("dpos-" + pos);
    if (w.duUl && w.duUl !== "none") box.classList.add("ul-" + w.duUl);
    if (DV_DECOR[d.id]) box.insertAdjacentHTML("afterbegin", `<div class="dv-orn">${DV_DECOR[d.id]()}</div>`);
    U.val.insertAdjacentHTML("beforebegin", `<div class="dv-days"></div>`); U.val.insertAdjacentHTML("afterend", `<i class="dv-ul"></i>`);
    U.days11 = box.querySelector(".dv-days"); U.pos = pos;
  },
  /** أجزاء العرض بعد فصل الأيام (عند اختيار موضع مستقل للأيام) */
  dvParts(ms, w) {
    const o = durOpts(w), pos = (this.du && this.du.pos) || (DV_DAYPOS.some(([k]) => k === w.duDayPos) ? w.duDayPos : "inline");
    if (!pos || pos === "inline") return { parts: duParts(ms, o), days: "" };
    const S = durSplit(ms), days = durDaysText(ms, { lang: o.lang, tpl: w.duDayTpl });
    if (pos === "only") return { parts: [], days };
    // الساعات ضمن اليوم عند ظهور الأيام بشكل مستقل — بلا تصفير ولا ضياع وقت
    const rest = S.d > 0 || o.daysAlways ? ms - S.d * 86400e3 : ms;
    return { parts: duParts(rest, { ...o, mode: "hours", showD: false }), days: S.d > 0 || o.daysAlways || w.duDayTpl ? days : "" };
  },
  /** مراحل الاحتفال: تعمل فقط عند عبور المرحلة أثناء العرض — التحديث وإعادة الاتصال لا يكررانها */
  dvMilestone(R, demo) {
    const w = this.w, U = this._dvm || (this._dvm = {});
    const prev = U.prevMs; U.prevMs = R.ms;
    if (demo || prev == null || !R.running || R.ms <= prev || R.ms - prev > 6 * 3600e3) return;
    const key = (h) => `b6du:${w.id}:${R.start || 0}:${h}`, done = (h) => { try { return localStorage.getItem(key(h)) === "1"; } catch (_) { return false; } }, mark = (h) => { try { localStorage.setItem(key(h), "1"); } catch (_) {} };
    if (w.duMsOn) for (const m of dvMilestones(w)) { const T = +m.h * 3600e3; if (m.on && prev < T && R.ms >= T && !done(m.h)) { mark(m.h); this.dvCelebrate(m, +m.h); } }
    if (w.duDayFx && Math.floor(prev / 86400e3) < Math.floor(R.ms / 86400e3)) { const dd = Math.floor(R.ms / 86400e3); if (!done("d" + dd)) { mark("d" + dd); this.dvCelebrate({ fx: "flare", snd: w.duDaySnd || "chime", sec: 5 }, dd * 24, true); } }
  },
  /** مؤثر احتفالي قصير داخل مكان العنصر (من مكتبة WOW) */
  dvCelebrate(m, h, day) {
    ensureWowCSS(); const box = this.el.querySelector(".du") || this.el.querySelector(".st-in"); if (!box) return;
    const en = this.w.duLang === "en", d = Math.floor(h / 24), hh = h % 24;
    const title = day ? (en ? `🌙 Day ${d + 1} begins` : `🌙 بدأ اليوم ${d + 1} من البث`) : en ? "🎉 Stream milestone!" : "🎉 مرحلة جديدة في مدة البث!";
    const val = d ? (en ? `${d} ${d === 1 ? "Day" : "Days"}${hh ? " " + hh + "h" : ""}` : `${d === 1 ? "يوم واحد" : d === 2 ? "يومان" : d + (d <= 10 ? " أيام" : " يوماً")}${hh ? " و" + hh + " ساعة" : ""}`) : (en ? `${h} Hours` : `${h} ساعة`);
    const c = /^#[0-9a-f]{3,8}$/i.test(this.w.duMsC || "") ? this.w.duMsC : "#f2c443", sec = Math.max(2, Math.min(20, +m.sec || 6));
    box.querySelectorAll(".dv-cel").forEach((x) => x.remove());
    const el = document.createElement("div"); el.className = "dv-cel";
    el.innerHTML = `<div class="wow-fx wow-${m.fx || "crown"}" style="--wc:${c};--wd:${sec}s">${(WOW_LAYERS[m.fx] || WOW_LAYERS.crown)()}<div class="wow-card"><span class="wow-badge">${day ? "🌙" : "🏆"}</span><b class="wow-t">${esc(title)}</b><b class="wow-n">${esc(val)}</b></div></div>`;
    box.appendChild(el); setTimeout(() => el.remove(), sec * 1000 + 200);
    if (this.opts.mute || this.opts.editor) return;
    const s = m.snd || "chime";
    if (String(s).startsWith("lib:")) { try { const a = new Audio(SND_LIB_BASE + String(s).slice(4).replace(/[^a-z0-9-]/gi, "") + ".mp3"); a.volume = Math.max(0, Math.min(1, +this.w.duMsVol || 0.8)); a.play().catch(() => {}); } catch (_) {} }
    else wowSound(s, +this.w.duMsVol || 0.8);
  },
});
