// ====== V23 — Fantastic Rotating Subathon Rules: القوانين المتبدلة تلقائياً ======
// وضع جديد في لوحة القوانين (mode="rrot"): قانون واحد/اثنان/ثلاثة في كل مرة ثم التالي، بلا توقف.
// القوانين والقيم = قواعد السابثون الفعلية (rulesForBoard) — لا قيم تجريبية في البث. التوقيت مشتق من ساعة الخادم
// فكل نسخ OBS/TikTok LIVE Studio تتبدل معاً. ميزة «إظهار القانون عند وصول الدعم» تعرض نتيجة الاحتساب الفعلية (deltaMs) فقط.
import { View } from "./view.js";
import { esc } from "./defs.js";
import { rbItems, RB_MODES } from "./rboard.js";

export const RR_DESIGNS = [
  ["glassBar", "شريط زجاجي شفاف", "زجاج مصنفر بحافة ضوئية رفيعة", "fade"],
  ["goldBar", "شريط ذهبي ملكي", "ذهب مصقول بإطار مزدوج ولمعة تعبر ببطء", "metal"],
  ["silverBar", "شريط فضي معدني", "فضة مصقولة بخطوط معدنية أفقية", "metal"],
  ["blueWave", "موج أزرق انسيابي", "موجة زرقاء تتحرك أسفل الكتابة", "wave"],
  ["blackSilk", "حرير أسود متحرك", "حرير داكن بانعكاس ناعم يتموّج", "silk"],
  ["crystalText", "كتابة كريستالية", "كتابة بحواف كريستالية وبدون شريط", "reveal"],
  ["underline", "كتابة شفافة بخط سفلي", "خلفية شفافة وخط سفلي يمتد مع كل قانون", "reveal"],
  ["diamond", "انعكاس ألماسي", "أوجه ألماسية تلمع على الأطراف", "metal"],
  ["platinum", "إطار بلاتيني", "إطار بلاتيني بزوايا مقطوعة", "flip"],
  ["butterflies", "فراشات ناعمة", "فراشتان صغيرتان تطيران حول الشريط", "fade"],
  ["pearl", "لؤلؤ أبيض", "لؤلؤ فاتح بكتابة داكنة واضحة", "slideUp"],
  ["roseGold", "روز قولد", "ذهب وردي دافئ بحواف ناعمة", "silk"],
  ["velvet", "مخمل ملكي", "مخمل عنابي بتطريز ذهبي", "slideRtl"],
  ["emerald", "زمرد فاخر", "زمرد عميق بفاصل ذهبي", "flip"],
  ["cinema", "شريط سينمائي", "شريط عريض بحدّين سينمائيين", "flip"],
  ["capsule", "كبسولة زجاجية", "كبسولة دائرية الطرفين وأيقونة داخل دائرة", "slideUp"],
  ["floating", "كتابة عائمة بدون خلفية", "كتابة فقط بظل ناعم تطفو بهدوء", "reveal"],
  ["twinLines", "شريط بخطين متحركين", "خطان رفيعان يتحركان أعلى وأسفل الكتابة", "slideRtl"],
  ["iconNum", "أيقونة ورقم فقط", "مختصر جداً: الأيقونة والوقت فقط", "digits"],
  ["signature", "توقيع بطوط ستريم", "هوية بطوط: بنفسجي ووردي بشعار صغير", "silk"],
].map(([id, name, desc, tr], i) => ({ id: "rr_" + id, key: id, n: i + 1, name, desc, tr }));
export const RR_BY_ID = Object.fromEntries(RR_DESIGNS.map((d) => [d.id, d]));
export const rrDesignOf = (id) => RR_BY_ID[id] || RR_DESIGNS[0];
export const RR_TRANS = [["fade", "تلاشي ناعم"], ["slideRtl", "انزلاق من اليمين إلى اليسار"], ["slideUp", "انزلاق من الأسفل إلى الأعلى"], ["flip", "تقليب سينمائي"], ["wave", "انتقال بالموج"], ["silk", "انتقال بالحرير"], ["metal", "انعكاس معدني"], ["digits", "تبديل الأرقام بانسيابية"], ["reveal", "ظهور تدريجي للكتابة"], ["none", "بدون مؤثرات"]];
export const RR_DURS = [3, 5, 10, 15, 30];
export const RR_COUNTS = [[1, "قانون واحد"], [2, "قانونان بالتبديل"], [3, "ثلاثة قوانين بالتتابع"]];
if (!RB_MODES.some((m) => m[0] === "rrot")) RB_MODES.splice(1, 0, ["rrot", "🔁 القوانين المتبدلة تلقائياً"]);

/** الوقت بالعربي: +5 ثوانٍ، +دقيقة، +3 دقائق، +دقيقتان و30 ثانية */
export function rrTime(ms, noSign) { const neg = ms < 0; let s = Math.round(Math.abs(ms) / 1000); const u = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`;
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60, P = [];
  if (h) P.push(u(h, "ساعة", "ساعتان", "ساعات", "ساعة")); if (m) P.push(u(m, "دقيقة", "دقيقتان", "دقائق", "دقيقة")); if (x || !P.length) P.push(u(x, "ثانية", "ثانيتان", "ثوانٍ", "ثانية"));
  return (noSign ? "" : neg ? "−" : "+") + P.join(" و"); }
/** ترتيب وتصفية القوانين: المختارة فقط وبترتيب السحب والإفلات */
export function rrList(w, s) { const all = rbItems({ ...w, maxRules: 0 }, s); const ids = Array.isArray(w.rrIds) ? w.rrIds.filter(Boolean) : []; if (!ids.length) return all;
  const by = new Map(all.map((x) => [x.id, x])); return ids.map((id) => by.get(id)).filter(Boolean); }
const rrRand = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
/** الجدول: صفحات من k قوانين، مدة كل صفحة = أطول مدة فيها. العشوائي ثابت لكل دورة (نفس الترتيب في كل نسخ البث) */
export function rrSchedule(w, items, now) { const k = Math.max(1, Math.min(3, +w.rrCount || 1)), pages = []; for (let i = 0; i < items.length; i += k) pages.push(items.slice(i, i + k));
  if (!pages.length) return null; const base = Math.max(1, Math.min(600, +w.rrDur || 5)), D = w.rrDurs && typeof w.rrDurs === "object" ? w.rrDurs : {};
  const dur = pages.map((p) => Math.max(...p.map((it) => Math.max(1, Math.min(600, +D[it.id] || base)))) * 1000), total = dur.reduce((a, b) => a + b, 0), cyc = Math.floor(now / total);
  let order = pages.map((_, i) => i); if (w.rrOrder === "random" && pages.length > 2) { const r = rrRand(cyc + 7); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } }
  let t = now % total, pos = 0; for (; pos < order.length; pos++) { const d = dur[order[pos]]; if (t < d) break; t -= d; } pos = Math.min(pos, order.length - 1);
  return { page: order[pos], items: pages[order[pos]], key: cyc + ":" + pos, left: dur[order[pos]] - t, pages: pages.length }; }
const RR_LOCK = '<svg viewBox="0 0 24 24" style="width:.85em;height:.85em;vertical-align:-.06em;margin-inline-end:.3em;display:inline-block"><path d="M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="currentColor"/></svg>';
const rrRow = (it, w, hit) => { const ic = w.showImg === false || w.noImg ? "" : `<span class="rr-ic">${it.img ? `<img src="${esc(it.img)}" alt="">` : `<b>${esc(it.icon || "")}</b>`}</span>`;
  const val = hit ? `${hit.ms < 0 ? "تم خصم" : "تمت إضافة"} ${rrTime(hit.ms, true)}${hit.n > 1 ? ` <small>×${hit.n}</small>` : ""}` : it.kind === "shield" || (it.locked && /متوقف/.test(it.text || "")) ? esc(it.text || "") : rrTime(it.ms);
  return `<div class="rr-row ${it.ms < 0 ? "neg" : "pos"}${hit ? " rr-hit" : ""}" data-rid="${esc(it.id)}">${ic}${w.rrDesign === "rr_iconNum" ? "" : `<span class="rr-what">${it.locked ? RR_LOCK : ""}${esc(it.what)}</span><span class="rr-eq">${hit ? "—" : "="}</span>`}<span class="rr-val">${val}</span></div>`; };
const rrSample = [{ id: "s1", icon: "🌹", what: "الوردة", ms: 5000 }, { id: "s2", icon: "❤️", what: "أحبني", ms: 30000 }, { id: "s3", icon: "👤", what: "الفولو", ms: 60000 }, { id: "s4", icon: "💵", what: "دونيشن 1 دولار", ms: 180000 }, { id: "s5", icon: "🪙", what: "100 كوين", ms: 300000 }, { id: "s6", icon: "👆", what: "1,000 تكبيسة", ms: 60000 }];
const rrReduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const RRP = View.prototype, oBuild = RRP.buildRules, oRefresh = RRP.refreshRules, oHit = RRP.ruleHit;
Object.assign(RRP, {
  buildRules(items, silent, force) { if ((this.w.mode || "") !== "rrot") return oBuild.call(this, items, silent, force); rrEnsureCSS(); this.rbLayout(1); this.el.classList.add("rr-host"); const w = this.w, d = rrDesignOf(w.rrDesign), ed = this.opts.editor ? '<div class="rh"></div><div class="lockb">🔒</div>' : "";
    const cls = ["rr", "rr-d-" + d.key, w.rrIconSide === "l" ? "rr-icl" : "", w.rrTextOnly ? "rr-txt" : "", w.rrDeco === false ? "rr-nodeco" : "", "rr-k" + Math.max(1, Math.min(3, +w.rrCount || 1))].filter(Boolean).join(" ");
    const col = (c) => /^#[0-9a-f]{3,8}$/i.test(c || "") ? c : "", st = [["--rr-nc", col(w.nameColor)], ["--rr-tc", col(w.timeColor)], ["--rr-bg", col(w.rrBg)], ["--rr-fr", col(w.rrFrame)], ["--rr-op", w.rrOp != null && w.rrOp !== "" ? String(Math.max(.1, Math.min(1, +w.rrOp))) : ""], ["--rr-fs", (+w.fontScale || 1) + ""], ["--rr-is", (+w.iconScale || 1) + ""], ["--rr-sp", String(Math.max(.3, Math.min(3, +w.rrSpeed || 1)))], ["--rr-ff", w.rrFont ? `"${String(w.rrFont).replace(/"/g, "")}"` : ""]].filter((x) => x[1]).map(([k, v]) => `${k}:${v}`).join(";");
    this.el.innerHTML = `<div class="${cls}" style="${st}"><div class="rr-stage">${items.length ? "" : `<div class="rr-pg"><div class="rr-row"><span class="rr-what">لا توجد قوانين مفعّلة</span></div></div>`}</div>${d.key === "butterflies" ? '<i class="rr-bf a"></i><i class="rr-bf b"></i>' : ""}${d.key === "signature" ? '<i class="rr-logo">B6O6</i>' : ""}</div>` + ed;
    this.rrKey = null; this.rrItems = items; },
  refreshRules(src, silent) { const w = this.w; if ((w.mode || "") !== "rrot") return oRefresh.call(this, src, silent); const s = src && src.C && src.C.subathon; if (!this.rbG) return;
    let items = s ? rrList(w, s) : []; if (!items.length && this.opts.rrSample) items = rrSample;
    const sig = JSON.stringify([items.map((x) => [x.id, x.what, x.ms, x.icon, x.img, x.locked || 0, x.text || ""]), w.rrDesign, w.rrCount, w.rrIconSide, w.rrTextOnly, w.rrDeco, w.nameColor, w.timeColor, w.rrBg, w.rrFrame, w.rrOp, w.fontScale, w.iconScale, w.rrSpeed, w.rrFont, w.showImg, w.noImg]);
    if (sig !== this.rbSig) { this.rbSig = sig; this.rbItems = items; this.buildRules(items, silent) } else this.rrItems = items;
    if (this.rrHitBusy || !items.length) return; const sc = rrSchedule(w, items, Date.now() + ((src && src.skew) || 0)); if (sc && sc.key !== this.rrKey) { this.rrKey = sc.key; this.rrShow(sc.items.map((it) => rrRow(it, w)).join(""), silent) } },
  /** تبديل بلا فراغ: الجديد يدخل فوق القديم في نفس اللحظة، ثم يُزال القديم بعد انتهاء الحركة */
  rrShow(html, silent) { const st = this.el.querySelector(".rr-stage"); if (!st) return; const w = this.w, tr = RR_TRANS.some((t) => t[0] === w.rrTr) ? w.rrTr : rrDesignOf(w.rrDesign).tr, still = silent || tr === "none" || rrReduced() || this.el.classList.contains("rb-still");
    const pg = document.createElement("div"); pg.className = "rr-pg"; pg.innerHTML = html; const old = [...st.children];
    if (still) { old.forEach((o) => o.remove()); st.appendChild(pg); return; }
    const ms = Math.round(700 / Math.max(.3, Math.min(3, +w.rrSpeed || 1))); pg.classList.add("rr-in", "rr-t-" + tr); st.appendChild(pg);
    old.forEach((o) => { o.classList.remove("rr-in"); o.classList.add("rr-out", "rr-t-" + tr); setTimeout(() => o.remove(), ms + 40); }); setTimeout(() => pg.classList.remove("rr-in", "rr-t-" + tr), ms + 40); },
  /** إظهار القانون عند وصول الدعم: يعرض نتيجة الاحتساب الفعلية فقط، ويجمع المتكرر، ولا تتداخل الحركات */
  ruleHit(l) { const w = this.w; if ((w.mode || "") !== "rrot") return oHit && oHit.call(this, l); if (w.rrHit === false || !l || !l.ruleId || !l.deltaMs) return;
    const id = l.kind === "donation" ? (l.ruleId + (l.deltaMs < 0 ? "_1" : "_0")) : l.ruleId, it = (this.rrItems || []).find((x) => x.id === id || x.rid === l.ruleId); if (!it) return;
    const C = this.rrCur; if (this.rrHitBusy && C && C.it.id === it.id) { C.n++; C.ms += +l.deltaMs || 0; const pg = this.el.querySelector(".rr-stage .rr-pg:last-child"); if (pg) pg.innerHTML = rrRow(C.it, this.w, C); clearTimeout(this.rrHT); this.rrHT = setTimeout(() => { if (this.el.isConnected) this.rrNextHit(); else this.rrHitBusy = false; }, Math.max(1500, (+this.w.rrHitSec || 4) * 1000)); return; }
    const Q = this.rrQ || (this.rrQ = []), q = Q.find((x) => x.it.id === it.id); if (q) { q.n++; q.ms += +l.deltaMs || 0; } else if (Q.length < 12) Q.push({ it, n: 1, ms: +l.deltaMs || 0 }); if (!this.rrHitBusy) this.rrNextHit(); },
  rrNextHit() { const Q = this.rrQ || [], h = Q.shift(); this.rrCur = h || null; if (!h) { this.rrHitBusy = false; this.rrKey = null; return; } this.rrHitBusy = true; this.rrShow(rrRow(h.it, this.w, h), false);
    clearTimeout(this.rrHT); this.rrHT = setTimeout(() => { if (this.el.isConnected) this.rrNextHit(); else this.rrHitBusy = false; }, Math.max(1500, (+this.w.rrHitSec || 4) * 1000)); },
});

let rrCss = false;
function rrEnsureCSS() { if (rrCss || typeof document === "undefined") return; rrCss = true; const st = document.createElement("style"); st.id = "b6o6-rr"; st.textContent = rrCSS(); document.head.appendChild(st); }
/** CSS: كل الحركات transform/opacity/clip-path فقط — خفيفة على الجهاز */
export function rrCSS() { return `
.rr{position:absolute;inset:0;direction:rtl;display:flex;align-items:center;justify-content:center;font-family:var(--rr-ff,"Readex Pro"),"Changa",Tahoma,sans-serif;opacity:var(--rr-op,1);--rr-d:calc(.7s / var(--rr-sp,1))}
.rr-stage{position:relative;width:100%;height:100%;overflow:hidden}
.rr-pg{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:6%;padding:0 4%}
.rr-row{position:relative;display:flex;align-items:center;gap:.5em;flex:0 1 auto;min-height:0;font-size:calc(var(--fs,24px) * var(--rr-fs,1));padding:.35em .9em;border-radius:.5em;color:#fff;white-space:nowrap;overflow:hidden}
.rr-k2 .rr-row{font-size:calc(min(var(--fs,24px), var(--rh,60px) * .22) * var(--rr-fs,1))}.rr-k3 .rr-row{font-size:calc(min(var(--fs,24px), var(--rh,60px) * .15) * var(--rr-fs,1))}
.rr-host{background:none!important;border:0!important;box-shadow:none!important;outline:0!important}.rr-host::before,.rr-host::after{display:none!important}
.rr-ic{flex:none;display:grid;place-items:center;width:calc(1.25em * var(--rr-is,1));height:calc(1.25em * var(--rr-is,1))}.rr-ic img{width:100%;height:100%;object-fit:contain}.rr-ic b{font-size:calc(1em * var(--rr-is,1));line-height:1}
.rr-icl .rr-row{flex-direction:row-reverse}
.rr-what{color:var(--rr-nc,currentColor);font-weight:700;overflow:hidden;text-overflow:ellipsis}.rr-eq{opacity:.55;font-weight:400}.rr-val{color:var(--rr-tc,#7CFFB2);font-weight:800;direction:rtl;unicode-bidi:isolate}.rr-row.neg .rr-val{color:var(--rr-tc,#ff8a8a)}.rr-val small{opacity:.8;font-size:.7em}
.rr-hit .rr-val{color:var(--rr-tc,#ffe27a)}
/* الانتقالات (دخول/خروج متزامنان — بلا شاشة فارغة) */
.rr-in,.rr-out{animation-duration:var(--rr-d);animation-fill-mode:both;animation-timing-function:cubic-bezier(.3,.8,.3,1)}
.rr-in.rr-t-fade{animation-name:rrFi}.rr-out.rr-t-fade{animation-name:rrFo}@keyframes rrFi{from{opacity:0}}@keyframes rrFo{to{opacity:0}}
.rr-in.rr-t-slideRtl{animation-name:rrRi}.rr-out.rr-t-slideRtl{animation-name:rrRo}@keyframes rrRi{from{transform:translateX(60%);opacity:0}}@keyframes rrRo{to{transform:translateX(-60%);opacity:0}}
.rr-in.rr-t-slideUp{animation-name:rrUi}.rr-out.rr-t-slideUp{animation-name:rrUo}@keyframes rrUi{from{transform:translateY(70%);opacity:0}}@keyframes rrUo{to{transform:translateY(-70%);opacity:0}}
.rr-in.rr-t-flip{animation-name:rrPi}.rr-out.rr-t-flip{animation-name:rrPo}@keyframes rrPi{from{transform:perspective(600px) rotateX(-80deg);opacity:0}}@keyframes rrPo{to{transform:perspective(600px) rotateX(80deg);opacity:0}}
.rr-in.rr-t-wave{animation-name:rrWi}.rr-out.rr-t-wave{animation-name:rrWo}@keyframes rrWi{from{clip-path:ellipse(0% 120% at 100% 50%)}to{clip-path:ellipse(160% 160% at 100% 50%)}}@keyframes rrWo{from{opacity:1}to{opacity:0;transform:translateY(-12%)}}
.rr-in.rr-t-silk{animation-name:rrSi}.rr-out.rr-t-silk{animation-name:rrSo}@keyframes rrSi{from{transform:skewX(-14deg) translateX(18%);opacity:0}}@keyframes rrSo{to{transform:skewX(14deg) translateX(-18%);opacity:0}}
.rr-in.rr-t-metal{animation-name:rrMi}.rr-out.rr-t-metal{animation-name:rrFo}@keyframes rrMi{from{opacity:0;transform:scale(.96)}}.rr-in.rr-t-metal .rr-row::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.55) 50%,transparent 70%);animation:rrMs var(--rr-d) ease-out both;pointer-events:none}@keyframes rrMs{from{transform:translateX(110%)}to{transform:translateX(-110%)}}
.rr-in.rr-t-digits{animation-name:rrFi}.rr-out.rr-t-digits{animation-name:rrFo}.rr-in.rr-t-digits .rr-val{animation:rrDg var(--rr-d) cubic-bezier(.2,.9,.3,1.2) both}@keyframes rrDg{from{transform:translateY(90%);opacity:0}}
.rr-in.rr-t-reveal{animation-name:rrVi}.rr-out.rr-t-reveal{animation-name:rrFo}@keyframes rrVi{from{clip-path:inset(0 0 0 100%)}to{clip-path:inset(0 0 0 0)}}
/* التصاميم العشرون — شكل وخامة وحركة مختلفة */
.rr-d-glassBar .rr-row{background:var(--rr-bg,rgba(255,255,255,.12));backdrop-filter:blur(10px);border:1px solid var(--rr-fr,rgba(255,255,255,.35));box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 6px 20px rgba(0,0,0,.25)}
.rr-d-goldBar .rr-row{background:var(--rr-bg,linear-gradient(180deg,#3a2a0c,#1b1305));border:2px solid var(--rr-fr,#e8c46a);outline:1px solid rgba(232,196,106,.45);outline-offset:3px;--rr-tc:#ffe7a0;--rr-nc:#fff6dc}
.rr-d-goldBar .rr-row::before{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 40%,rgba(255,236,170,.35) 50%,transparent 60%);animation:rrSheen 5.5s linear infinite}
@keyframes rrSheen{from{transform:translateX(120%)}to{transform:translateX(-120%)}}
.rr-d-silverBar .rr-row{background:var(--rr-bg,repeating-linear-gradient(180deg,#d9dee6 0 2px,#b7bec9 2px 4px));color:#1b2230;--rr-nc:#1b2230;--rr-tc:#0b5d2c;border:1px solid var(--rr-fr,#f4f6fa);box-shadow:0 2px 0 #7d8594,0 6px 16px rgba(0,0,0,.35)}
.rr-d-blueWave .rr-row{background:var(--rr-bg,linear-gradient(90deg,#062a52,#0a3f7a));border-radius:.4em .4em 1.2em 1.2em;--rr-tc:#8fe3ff}
.rr-d-blueWave .rr-row::after{content:"";position:absolute;left:-50%;right:-50%;bottom:-.2em;height:.55em;background:radial-gradient(circle at 10px -4px,transparent 9px,rgba(120,200,255,.55) 10px) 0 0/20px 12px repeat-x;animation:rrWave 3.2s linear infinite}
@keyframes rrWave{to{transform:translateX(20px)}}
.rr-d-blackSilk .rr-row{background:var(--rr-bg,linear-gradient(115deg,#050505,#232323 40%,#0b0b0b 60%,#2a2a2a));background-size:220% 100%;animation:rrSilk 7s ease-in-out infinite alternate;border-radius:1.2em .3em;--rr-tc:#e9d8a6}
@keyframes rrSilk{to{background-position:100% 0}}
.rr-d-crystalText .rr-row{background:none;--rr-tc:#bfe9ff;text-shadow:0 0 .35em rgba(160,220,255,.9),0 0 1px #fff}.rr-d-crystalText .rr-what{-webkit-text-stroke:.6px rgba(255,255,255,.8)}
.rr-d-underline .rr-row{background:none;border-radius:0;text-shadow:0 2px 6px rgba(0,0,0,.6)}.rr-d-underline .rr-row::after{content:"";position:absolute;right:.9em;left:.9em;bottom:.12em;height:2px;background:var(--rr-fr,linear-gradient(90deg,transparent,#fff,transparent));transform-origin:right;animation:rrLine var(--rr-d) ease-out both}
@keyframes rrLine{from{transform:scaleX(0)}}
.rr-d-diamond .rr-row{background:var(--rr-bg,linear-gradient(135deg,#0d1b2e,#1c3556));clip-path:polygon(4% 0,96% 0,100% 50%,96% 100%,4% 100%,0 50%);padding:.35em 1.4em;--rr-tc:#c8f1ff}
.rr-d-diamond .rr-row::before{content:"◆";position:absolute;right:.35em;color:#bdefff;text-shadow:0 0 8px #bdefff;animation:rrTw 2.4s ease-in-out infinite}.rr-d-diamond .rr-row::after{content:"◆";position:absolute;left:.35em;color:#bdefff;animation:rrTw 2.4s 1.2s ease-in-out infinite}
@keyframes rrTw{50%{opacity:.25;transform:scale(.7)}}
.rr-d-platinum .rr-row{background:var(--rr-bg,rgba(14,16,22,.82));border:2px solid var(--rr-fr,#cfd5df);clip-path:polygon(.6em 0,calc(100% - .6em) 0,100% .6em,100% calc(100% - .6em),calc(100% - .6em) 100%,.6em 100%,0 calc(100% - .6em),0 .6em);--rr-tc:#e6ecf5}
.rr-d-butterflies .rr-row{background:var(--rr-bg,linear-gradient(90deg,rgba(60,30,90,.75),rgba(110,60,150,.75)));border-radius:2em;--rr-tc:#ffd6f3}
.rr-bf{position:absolute;width:1.1em;height:1.1em;font-size:calc(var(--fs,24px)*.9);pointer-events:none}.rr-bf::before{content:"🦋";filter:hue-rotate(260deg) saturate(.7);opacity:.85}.rr-bf.a{top:4%;right:6%;animation:rrBf 6s ease-in-out infinite}.rr-bf.b{bottom:4%;left:8%;animation:rrBf 7s 1.5s ease-in-out infinite reverse}
@keyframes rrBf{50%{transform:translate(-18px,-8px) rotate(-12deg)}}
.rr-d-pearl .rr-row{background:var(--rr-bg,radial-gradient(120% 140% at 30% 20%,#ffffff,#efe7dc 60%,#d9cfc2));color:#2a2016;--rr-nc:#2a2016;--rr-tc:#8a5a12;border:1px solid var(--rr-fr,#fff);box-shadow:0 4px 14px rgba(0,0,0,.25);border-radius:2em}
.rr-d-roseGold .rr-row{background:var(--rr-bg,linear-gradient(135deg,#f6c7b6,#c98b7d 55%,#f3d1c4));color:#3d1d18;--rr-nc:#3d1d18;--rr-tc:#5e1a12;border-radius:.9em}
.rr-d-velvet .rr-row{background:var(--rr-bg,radial-gradient(120% 200% at 50% 0,#6b0f2e,#2a0512));border:1px dashed var(--rr-fr,rgba(232,196,106,.7));outline:2px solid rgba(232,196,106,.35);outline-offset:-6px;--rr-tc:#f3cf72}
.rr-d-emerald .rr-row{background:var(--rr-bg,linear-gradient(135deg,#043b2a,#0b6b4a));--rr-tc:#ffe39a}.rr-d-emerald .rr-eq{color:#e8c46a;opacity:1}.rr-d-emerald .rr-row::before{content:"";position:absolute;top:15%;bottom:15%;right:0;width:4px;background:#e8c46a;border-radius:2px}
.rr-d-cinema .rr-row{background:var(--rr-bg,#0a0a0a);border-radius:0;border-top:4px solid var(--rr-fr,#111);border-bottom:4px solid var(--rr-fr,#111);box-shadow:0 -3px 0 #3a3a3a,0 3px 0 #3a3a3a;letter-spacing:.04em;--rr-tc:#ffd36b}
.rr-d-capsule .rr-row{background:var(--rr-bg,rgba(255,255,255,.14));backdrop-filter:blur(8px);border-radius:999px;border:1px solid var(--rr-fr,rgba(255,255,255,.4));padding:.25em .9em .25em .3em}.rr-d-capsule .rr-ic{background:rgba(255,255,255,.22);border-radius:50%;padding:.12em}
.rr-d-floating .rr-row{background:none;text-shadow:0 3px 10px rgba(0,0,0,.75);animation:rrFl 4s ease-in-out infinite}@keyframes rrFl{50%{transform:translateY(-6%)}}
.rr-d-twinLines .rr-row{background:var(--rr-bg,rgba(0,0,0,.35));border-radius:0}.rr-d-twinLines .rr-row::before,.rr-d-twinLines .rr-row::after{content:"";position:absolute;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,var(--rr-fr,#9fd0ff),transparent);background-size:50% 100%;background-repeat:no-repeat;animation:rrTl 3s linear infinite}.rr-d-twinLines .rr-row::before{top:0}.rr-d-twinLines .rr-row::after{bottom:0;animation-direction:reverse}
@keyframes rrTl{from{background-position:-50% 0}to{background-position:150% 0}}
.rr-d-iconNum .rr-row{background:var(--rr-bg,rgba(0,0,0,.45));border-radius:.6em;gap:.35em;padding:.25em .6em}.rr-d-iconNum .rr-val{font-size:1.05em}
.rr-d-signature .rr-row{background:var(--rr-bg,linear-gradient(90deg,#1b0f3a,#3b1258));border:1px solid var(--rr-fr,rgba(255,45,111,.6));box-shadow:0 0 18px rgba(124,92,255,.35);--rr-tc:#ff9cc4}
.rr-logo{position:absolute;bottom:3%;left:3%;font:800 calc(var(--fs,24px)*.32)/1 "Oswald",sans-serif;letter-spacing:.1em;color:rgba(255,255,255,.45);font-style:normal}
.rr-txt .rr-row{background:none!important;border:0!important;outline:0!important;box-shadow:none!important;clip-path:none!important;backdrop-filter:none!important;text-shadow:0 2px 6px rgba(0,0,0,.7)}.rr-txt .rr-row::before,.rr-txt .rr-row::after,.rr-txt .rr-bf,.rr-nodeco .rr-row::before,.rr-nodeco .rr-row::after,.rr-nodeco .rr-bf,.rr-nodeco .rr-logo{display:none!important}
.rb-still .rr *{animation:none!important}
`; }
