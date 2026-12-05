// ====== V24 — Fantastic Donation Goals: 30 تصميماً + صمّم بنفسك + أهداف متتالية + مؤثرات المراحل ======
// يعمل على عنصر «هدف الدعم المالي» (donGoal) عندما يكون تصميمه dg_*. البيانات: الدونيشن الحقيقي المؤكد فقط
// (goalProgress) — بدون الكوينز وبدون التجارب والعمليات المكررة، والعملات المختلفة تُحوَّل ولا تُجمع مباشرة.
import { View } from "./view.js";
import { esc } from "./defs.js";
import { fmtMoney, defaultDonCfg } from "./donations.js";
import { dgProgress } from "./dgoalcore.js";

const dgD = (id, name, desc, kind, x) => ({ id: "dg_" + id, key: id, name, desc, kind, ...(x || {}) });
export const DG24_DESIGNS = [
  dgD("glass", "شريط زجاجي شفاف", "زجاج مصنفر وتعبئة بيضاء ناعمة", "bar"), dgD("gold", "شريط ذهبي ملكي", "ذهب مصقول بإطار مزدوج ولمعة", "bar"), dgD("silver", "شريط فضي معدني", "فضة مصقولة بخطوط أفقية", "bar"),
  dgD("crystal", "شريط كريستالي", "تعبئة كريستالية بأوجه لامعة", "bar"), dgD("silk", "شريط حريري", "حرير داكن يتموّج مع التعبئة", "bar"), dgD("platinum", "شريط بلاتيني", "إطار بلاتيني بزوايا مقطوعة", "bar"),
  dgD("cinema", "تصميم سينمائي", "شريط عريض بحدّين سينمائيين وأرقام كبيرة", "bar"), dgD("twin", "شريط بخطين", "خطان رفيعان: الهدف والتقدم", "bar"), dgD("segments", "شريط مقسّم", "عشر خانات تمتلئ بالتتابع", "bar"),
  dgD("neonEdge", "حافة مضيئة", "خط رفيع مضيء أسفل الأرقام", "bar"), dgD("velvet", "مخمل ملكي", "مخمل عنابي بتطريز ذهبي", "bar"), dgD("emerald", "زمرد فاخر", "زمرد عميق بفاصل ذهبي", "bar"),
  dgD("pearl", "لؤلؤ أبيض", "خلفية فاتحة وأرقام داكنة واضحة", "bar"), dgD("roseGold", "روز قولد", "ذهب وردي دافئ", "bar"),
  dgD("water", "موج مائي يتعبأ", "خزان شفاف يرتفع فيه الماء بموجة هادئة", "shape", { shape: "tank", wave: 1 }), dgD("cup", "كأس يتعبأ", "كأس بطولة ذهبي يمتلئ مع الدعم", "shape", { shape: "cup" }),
  dgD("heart", "قلب يتعبأ", "قلب أنيق يمتلئ تدريجياً", "shape", { shape: "heart" }), dgD("diamond", "ماسة تتطور", "ماسة تزداد لمعاناً وأوجهاً مع كل مرحلة", "shape", { shape: "diamond", evolve: 1 }),
  dgD("moneybox", "صندوق فلوس يتعبأ", "صندوق أنيق تمتلئ فيه الأوراق", "shape", { shape: "box" }), dgD("ring", "دائرة تقدم متحركة", "حلقة تتقدم والمبلغ في الوسط", "ring"),
  dgD("ringGold", "حلقة ذهبية مزدوجة", "حلقتان ذهبيتان: الهدف والتقدم", "ring", { dbl: 1 }), dgD("text", "كتابة فقط بدون خلفية", "الأرقام فقط بظل ناعم — شفاف 100%", "text"),
  dgD("counter", "عداد مالي فاخر", "أرقام عداد كبيرة بخانات منفصلة", "counter"), dgD("ticketBar", "تذكرة ذهبية", "بطاقة بفتحات جانبية ورقم كبير", "bar"),
  dgD("thermo", "ميزان أنيق", "ميزان عمودي رفيع بتعبئة متدرجة", "shape", { shape: "thermo" }), dgD("battery", "بطارية فاخرة", "بطارية بخانات تمتلئ", "shape", { shape: "battery" }),
  dgD("photo", "صورة صانع المحتوى تتعبأ", "صورتك تتلوّن من الأبيض والأسود حسب النسبة", "image", { fill: "gray" }), dgD("photoUp", "صورة تمتلئ من الأسفل", "صورتك تظهر من الأسفل إلى الأعلى", "image", { fill: "up" }),
  dgD("diy", "صمّم بنفسك", "ارفع صورة سيارتك أو جهازك وتتعبأ حسب الدعم", "image", { fill: "up", diy: 1 }), dgD("signature", "توقيع بطوط ستريم", "هوية بطوط: بنفسجي ووردي", "bar"),
];
export const DG24_BY_ID = Object.fromEntries(DG24_DESIGNS.map((d) => [d.id, d]));
export const DG24_FILLS = [["up", "من الأسفل إلى الأعلى"], ["rtl", "من اليمين إلى اليسار"], ["ltr", "من اليسار إلى اليمين"], ["radial", "تعبئة دائرية"], ["wave", "تعبئة بالموج"], ["reveal", "ظهور تدريجي"], ["gray", "من الأبيض والأسود إلى الألوان"]];
export const DG24_PRESETS = [10, 20, 50, 100, 200, 300, 500, 1000, 2000, 5000];
/* ---------- العرض ---------- */
const DG_SVGS = {
  tank: '<rect x="10" y="6" width="80" height="88" rx="14"/>', cup: '<path d="M22 8h56v14c0 22-12 36-28 38c-16-2-28-16-28-38zM40 60h20v14h12v12H28V74h12z"/>',
  heart: '<path d="M50 90C18 66 6 48 6 30C6 16 17 6 30 6c9 0 16 5 20 12c4-7 11-12 20-12c13 0 24 10 24 24c0 18-12 36-44 60z"/>', diamond: '<path d="M50 94L6 38L24 10h52l18 28z"/>',
  box: '<path d="M10 30h80v62H10zM18 14h64l8 16H10z"/>', thermo: '<path d="M40 8a10 10 0 0 1 20 0v58a18 18 0 1 1-20 0z"/>', battery: '<rect x="8" y="16" width="78" height="68" rx="10"/><rect x="86" y="38" width="8" height="24" rx="3"/>',
};
const dgReduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const DGP = View.prototype, oGoal = DGP.refreshGoal;
Object.assign(DGP, {
  refreshGoal(src, silent) { const w = this.w; if (!/^dg_/.test(w.design || "")) return oGoal.call(this, src, silent); dgEnsureCSS(); const DC = src.DC || defaultDonCfg();
    const g = (DC.goals || []).find((x) => x.id === w.goalId) || (DC.goals || [])[0], d = DG24_BY_ID[w.design] || DG24_DESIGNS[0];
    const tm = src.C && src.C.timers && src.C.timers.find((t) => t.id === "stream"), ctx = { now: Date.now() + (src.skew || 0), tz: DC.tz, weekStart: DC.weekStart, streamStart: tm && (tm.startedAt || tm.startAt), epoch: src.DN && src.DN.gEpoch };
    let S = null, cur = "USD"; if (g) { S = dgProgress(g, src.DN, DC, ctx).st; cur = g.currency; } if (this.opts.dgDemo != null) { const t = S ? S.target : 1000; S = { i: 0, n: 1, cur: t * this.opts.dgDemo, target: t, pct: this.opts.dgDemo * 100, remaining: t * (1 - this.opts.dgDemo), reached: this.opts.dgDemo >= 1 }; }
    if (!S) S = { i: 0, n: 1, cur: 0, target: 100, pct: 0, remaining: 100 };
    const sig = [d.id, w.dgImg, w.dgFill, w.dgShowTitle, w.dgShowPct, w.dgShowCur, w.dgShowRem, w.dgCurC, w.dgTgtC, w.dgFillC, w.dgBg, w.dgFrame, w.dgFont, w.fontScale, w.dgOp, w.dgSpeed, !!g].join("|");
    if (sig !== this.dgSig) { this.dgSig = sig; this.dgBuild(d, g); this.dgLast = null; }
    this.dgPaint(S, g, cur, d, silent); },
  dgBuild(d, g) { const w = this.w, col = (c) => /^#[0-9a-f]{3,8}$/i.test(c || "") ? c : "";
    const st = [["--dg-cc", col(w.dgCurC)], ["--dg-tc", col(w.dgTgtC)], ["--dg-fc", col(w.dgFillC)], ["--dg-bg", col(w.dgBg)], ["--dg-fr", col(w.dgFrame)], ["--dg-fs", (+w.fontScale || 1) + ""], ["--dg-op", w.dgOp != null && w.dgOp !== "" ? String(Math.max(.1, Math.min(1, +w.dgOp))) : ""], ["--dg-sp", String(Math.max(.2, Math.min(4, +w.dgSpeed || 1)))], ["--dg-ff", w.dgFont ? `"${String(w.dgFont).replace(/"/g, "")}"` : ""]].filter((x) => x[1]).map(([k, v]) => `${k}:${v}`).join(";");
    const head = w.dgShowTitle === false ? "" : `<div class="dg-t"></div>`, nums = `<div class="dg-n"><b class="dg-c"></b><span class="dg-sl">/</span><span class="dg-g"></span></div><div class="dg-m"><span class="dg-p"></span><span class="dg-r"></span></div>`;
    let body = ""; const ed = this.opts.editor ? '<div class="rh"></div><div class="lockb">🔒</div>' : "";
    if (d.kind === "bar") body = `${head}<div class="dg-track">${d.key === "segments" ? '<div class="dg-segs">' + "<i></i>".repeat(10) + "</div>" : ""}<div class="dg-fill"></div></div>${nums}`;
    else if (d.kind === "text" || d.kind === "counter") body = `${head}<div class="dg-big"></div>${nums}`;
    else if (d.kind === "ring") body = `<div class="dg-ringw"><svg viewBox="0 0 100 100" class="dg-ring"><circle cx="50" cy="50" r="42" class="dg-rb"/>${d.dbl ? '<circle cx="50" cy="50" r="34" class="dg-rb2"/>' : ""}<circle cx="50" cy="50" r="42" pathLength="100" class="dg-rf"/></svg><div class="dg-in">${head}<b class="dg-c"></b><span class="dg-g"></span><span class="dg-p"></span></div></div><div class="dg-m"><span class="dg-r"></span></div>`;
    else if (d.kind === "shape") { const id = "dgc" + Math.random().toString(36).slice(2, 8); body = `<div class="dg-sw"><svg viewBox="0 0 100 100" class="dg-sv"><defs><clipPath id="${id}">${DG_SVGS[d.shape]}</clipPath></defs><g clip-path="url(#${id})"><rect x="0" y="0" width="100" height="100" class="dg-sbg"/><g class="dg-lvl"><rect x="-50" y="0" width="200" height="120" class="dg-sf"/>${d.wave ? '<path class="dg-wv" d="M-50 2 Q-37 -3 -25 2 T0 2 T25 2 T50 2 T75 2 T100 2 T125 2 T150 2 V8 H-50Z"/>' : ""}</g></g><g class="dg-so">${DG_SVGS[d.shape]}</g></svg><div class="dg-side">${head}${nums}</div></div>`; }
    else { const img = w.dgImg && /^(https:|data:image\/)/.test(w.dgImg) ? w.dgImg : ""; const fm = w.dgFill || d.fill || "up";
      body = `<div class="dg-iw">${img ? `<div class="dg-im fm-${fm}"><img class="dg-i0" src="${esc(img)}" alt=""><img class="dg-i1" src="${esc(img)}" alt=""></div>` : `<div class="dg-noimg">🖼️ ارفع صورتك من «صمّم بنفسك»</div>`}<div class="dg-side">${head}${nums}</div></div>`; }
    this.el.innerHTML = `<div class="dg dg-${d.kind} dg-d-${d.key}" style="${st}">${body}<div class="dg-fx"></div></div>${ed}`; this.el.classList.add("dg-host"); this.dq = { r: this.el.querySelector(".dg") }; },
  dgPaint(S, g, cur, d, silent) { const w = this.w, q = this.el, sc = w.dgShowCur !== false, m = (v) => sc ? fmtMoney(v, cur) : Number(Math.round(v * 100) / 100).toLocaleString("en-US"), pct = Math.max(0, Math.min(100, S.pct || 0)), k = pct.toFixed(2) + "|" + S.cur + "|" + S.target + "|" + S.i;
    const set = (sel, t) => { const e = q.querySelector(sel); if (e && e.textContent !== t) e.textContent = t; };
    const title = (w.title && w.title !== "هدف الدعم" ? w.title : g ? g.name : "هدف الدونيشن") + (S.n > 1 ? ` — ${S.i + 1}/${S.n}` : "");
    set(".dg-t", title); set(".dg-g", m(S.target)); set(".dg-p", w.dgShowPct === false ? "" : Math.floor(pct) + "%"); set(".dg-r", w.dgShowRem === false ? "" : S.remaining > 0 ? `المتبقي ${m(S.remaining)}` : "✓ تم تحقيق الهدف");
    const prev = this.dgLast, anim = prev != null && S.cur > prev.cur && !silent && !dgReduced() && !this.el.classList.contains("no-fx");
    const draw = (v) => { set(".dg-c", m(v)); if (d.kind === "counter") { const e = q.querySelector(".dg-big"); if (e) e.innerHTML = String(Math.floor(v)).padStart(String(Math.floor(S.target)).length, "0").split("").map((c) => `<i>${c}</i>`).join(""); } else set(".dg-big", m(v)); };
    if (anim) { cancelAnimationFrame(this.dgRaf); const a = prev.cur, b = S.cur, t0 = performance.now(), T = 1100 / Math.max(.2, +w.dgSpeed || 1); const step = (t) => { const x = Math.min(1, (t - t0) / T), e = 1 - Math.pow(1 - x, 3); draw(a + (b - a) * e); if (x < 1) this.dgRaf = requestAnimationFrame(step); }; this.dgRaf = requestAnimationFrame(step); q.querySelector(".dg") && q.querySelector(".dg").classList.add("dg-bump"); setTimeout(() => { const r = q.querySelector(".dg"); r && r.classList.remove("dg-bump"); }, 900); }
    else draw(S.cur);
    if (!prev || prev.k !== k) { const f = q.querySelector(".dg-fill"); if (f) f.style.width = pct + "%"; const segs = q.querySelectorAll(".dg-segs i"); segs.forEach((s, i) => s.classList.toggle("on", pct >= (i + 1) * 10 - .001));
      const rf = q.querySelector(".dg-rf"); if (rf) rf.style.strokeDasharray = `${pct} 100`; const lv = q.querySelector(".dg-lvl"); if (lv) lv.setAttribute("transform", `translate(0 ${(100 - pct).toFixed(2)})`);
      if (d.evolve) { const r = q.querySelector(".dg"); r && (r.dataset.ev = String(Math.min(4, Math.floor(pct / 25)))); }
      const im = q.querySelector(".dg-im"); if (im) im.style.setProperty("--p", (pct / 100).toFixed(4)); }
    q.querySelector(".dg") && q.querySelector(".dg").classList.toggle("dg-done", !!S.reached); this.dgLast = { cur: S.cur, k }; },
  /** مؤثر مرحلة (من الخادم): حركة احتفالية وعبارة — بدون إعادة احتساب */
  dgCelebrate(f) { const w = this.w; if (!/^dg_/.test(w.design || "") || (w.goalId && f.goalId !== w.goalId) || this.opts.editor) return; const fx = f.fx || {}; const box = this.el.querySelector(".dg-fx"); if (!box) return;
    if (fx.text !== false) { const t = document.createElement("div"); t.className = "dg-msg"; t.textContent = f.m >= 100 ? "🎉 تم تحقيق الهدف" : `✨ ${f.m}% من الهدف`; box.appendChild(t); setTimeout(() => t.remove(), 4200); }
    if (fx.celebrate !== false && !dgReduced()) { const r = this.el.querySelector(".dg"); r.classList.remove("dg-cel"); void r.offsetWidth; r.classList.add("dg-cel"); setTimeout(() => r.classList.remove("dg-cel"), 2600); } },
});
let dgCss = false;
function dgEnsureCSS() { if (dgCss || typeof document === "undefined") return; dgCss = true; const s = document.createElement("style"); s.id = "b6o6-dg"; s.textContent = dgCSS(); document.head.appendChild(s); }
export function dgCSS() { return `
.dg-host{background:none!important;border:0!important;box-shadow:none!important}.dg-host::before,.dg-host::after{display:none!important}
.dg{position:absolute;inset:0;direction:rtl;display:flex;flex-direction:column;justify-content:center;gap:4%;padding:3% 4%;font-family:var(--dg-ff,"Readex Pro"),"Changa",Tahoma,sans-serif;color:#fff;opacity:var(--dg-op,1);font-size:calc(min(4.2vh,18cqw,999px) * var(--dg-fs,1));container-type:size;--fc:var(--dg-fc,#22c55e)}
.dg-t{font-weight:700;font-size:.8em;opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dg-n{display:flex;align-items:baseline;gap:.35em;direction:ltr;justify-content:flex-end;font-variant-numeric:tabular-nums}.dg-c{font-size:1.25em;font-weight:900;color:var(--dg-cc,#fff)}.dg-g{color:var(--dg-tc,rgba(255,255,255,.7));font-weight:700}.dg-sl{opacity:.4}
.dg-m{display:flex;justify-content:space-between;font-size:.62em;opacity:.85}.dg-p{font-weight:800;color:var(--dg-cc,#fff)}
.dg-track{position:relative;height:28%;min-height:10px;border-radius:999px;overflow:hidden;background:var(--dg-bg,rgba(255,255,255,.14));border:1px solid var(--dg-fr,rgba(255,255,255,.25))}
.dg-fill{position:absolute;inset:0 0 0 auto;width:0;background:var(--fc);border-radius:inherit;transition:width calc(1.1s / var(--dg-sp,1)) cubic-bezier(.2,.8,.2,1)}
.dg-bump .dg-c{animation:dgBump .8s ease-out}@keyframes dgBump{40%{transform:scale(1.12)}}
.dg-cel{animation:dgCel 2.4s ease-out}@keyframes dgCel{10%{transform:scale(1.04)}30%{transform:scale(.99)}50%{transform:scale(1.02)}}
.dg-fx{position:absolute;inset:0;pointer-events:none;display:grid;place-items:center}.dg-msg{background:rgba(0,0,0,.72);color:#ffe7a0;font-weight:900;padding:.3em .9em;border-radius:999px;font-size:.9em;animation:dgMsg 4.2s ease both;border:1px solid rgba(232,196,106,.7)}@keyframes dgMsg{0%{opacity:0;transform:translateY(30%) scale(.9)}12%,85%{opacity:1;transform:none}100%{opacity:0}}
.dg-d-glass .dg-track{background:var(--dg-bg,rgba(255,255,255,.12));backdrop-filter:blur(8px)}.dg-d-glass{--fc:var(--dg-fc,linear-gradient(90deg,rgba(255,255,255,.95),rgba(255,255,255,.65)))}
.dg-d-gold .dg-track{background:var(--dg-bg,#1b1305);border:2px solid var(--dg-fr,#e8c46a);outline:1px solid rgba(232,196,106,.4);outline-offset:3px}.dg-d-gold{--fc:var(--dg-fc,linear-gradient(180deg,#fff1b8,#e8b947 45%,#9a6a12));--dg-cc:#ffe7a0}.dg-d-gold .dg-fill::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%);animation:dgSh 4s linear infinite}@keyframes dgSh{from{transform:translateX(120%)}to{transform:translateX(-120%)}}
.dg-d-silver .dg-track{background:var(--dg-bg,repeating-linear-gradient(180deg,#3a4150 0 2px,#2c323e 2px 4px));border-color:var(--dg-fr,#dfe5ee)}.dg-d-silver{--fc:var(--dg-fc,linear-gradient(180deg,#ffffff,#b7bec9 50%,#8e97ab))}
.dg-d-crystal{--fc:var(--dg-fc,repeating-linear-gradient(120deg,#bfe9ff 0 8%,#8fd3ff 8% 16%,#e6f7ff 16% 24%))}.dg-d-crystal .dg-track{box-shadow:0 0 14px rgba(140,210,255,.45)}.dg-d-crystal .dg-c{text-shadow:0 0 .3em rgba(160,220,255,.9)}
.dg-d-silk .dg-track{border-radius:1em .3em;background:var(--dg-bg,#0b0b0b)}.dg-d-silk{--fc:var(--dg-fc,linear-gradient(115deg,#3a2a14,#e9d8a6 40%,#6b5426 60%,#e9d8a6));}.dg-d-silk .dg-fill{background-size:220% 100%;animation:dgSilk 6s ease-in-out infinite alternate}@keyframes dgSilk{to{background-position:100% 0}}
.dg-d-platinum .dg-track{border-radius:0;clip-path:polygon(8px 0,calc(100% - 8px) 0,100% 50%,calc(100% - 8px) 100%,8px 100%,0 50%);border:0;background:var(--dg-bg,#262a33)}.dg-d-platinum{--fc:var(--dg-fc,linear-gradient(180deg,#f4f6fa,#aeb6c4))}
.dg-d-cinema .dg-track{border-radius:0;height:18%;border:0;border-top:3px solid var(--dg-fr,#111);border-bottom:3px solid var(--dg-fr,#111);background:var(--dg-bg,#0a0a0a)}.dg-d-cinema{--fc:var(--dg-fc,#ffd36b);letter-spacing:.03em}.dg-d-cinema .dg-c{font-size:1.6em}
.dg-d-twin .dg-track{height:6%;min-height:4px;border:0}.dg-d-twin .dg-track::after{content:"";position:absolute;left:0;right:0;bottom:-8px;height:2px;background:var(--dg-tc,rgba(255,255,255,.35))}
.dg-d-segments .dg-track{background:none;border:0;border-radius:0}.dg-d-segments .dg-fill{display:none}.dg-segs{position:absolute;inset:0;display:grid;grid-template-columns:repeat(10,1fr);gap:4%;direction:rtl}.dg-segs i{border-radius:3px;background:var(--dg-bg,rgba(255,255,255,.14));transition:background .4s}.dg-segs i.on{background:var(--fc)}
.dg-d-neonEdge .dg-track{height:4%;min-height:3px;border:0;background:rgba(255,255,255,.1)}.dg-d-neonEdge{--fc:var(--dg-fc,#22d3ee)}.dg-d-neonEdge .dg-fill{box-shadow:0 0 12px var(--dg-fc,#22d3ee)}
.dg-d-velvet .dg-track{background:var(--dg-bg,radial-gradient(120% 200% at 50% 0,#6b0f2e,#2a0512));border:1px dashed var(--dg-fr,rgba(232,196,106,.8))}.dg-d-velvet{--fc:var(--dg-fc,linear-gradient(180deg,#f3cf72,#a8741a))}
.dg-d-emerald .dg-track{background:var(--dg-bg,#022a1e);border-color:var(--dg-fr,#e8c46a)}.dg-d-emerald{--fc:var(--dg-fc,linear-gradient(180deg,#34d399,#047857));--dg-cc:#ffe39a}
.dg-d-pearl{color:#2a2016;--dg-cc:#2a2016;--dg-tc:#8a6a3a}.dg-d-pearl .dg-track{background:var(--dg-bg,radial-gradient(120% 140% at 30% 20%,#fff,#e9e1d6));border-color:var(--dg-fr,#fff)}.dg-d-pearl{--fc:var(--dg-fc,linear-gradient(90deg,#c9a24a,#e8c46a))}.dg-d-pearl .dg-n,.dg-d-pearl .dg-t{text-shadow:0 1px 0 rgba(255,255,255,.7)}
.dg-d-roseGold{--fc:var(--dg-fc,linear-gradient(135deg,#f6c7b6,#c98b7d 55%,#f3d1c4))}.dg-d-roseGold .dg-track{border-color:var(--dg-fr,#f3d1c4)}
.dg-d-ticketBar .dg-track{border-radius:6px;-webkit-mask:radial-gradient(circle at 0 50%,transparent 6px,#000 7px) left/51% 100% no-repeat,radial-gradient(circle at 100% 50%,transparent 6px,#000 7px) right/51% 100% no-repeat}.dg-d-ticketBar{--fc:var(--dg-fc,linear-gradient(180deg,#ffe7a0,#c79a2b))}
.dg-d-signature .dg-track{background:var(--dg-bg,#1b0f3a);border-color:var(--dg-fr,rgba(255,45,111,.6));box-shadow:0 0 16px rgba(124,92,255,.35)}.dg-d-signature{--fc:var(--dg-fc,linear-gradient(90deg,#7c5cff,#ff2d6f))}
.dg-text .dg-big,.dg-counter .dg-big{font-size:2.2em;font-weight:900;color:var(--dg-cc,#fff);text-shadow:0 3px 10px rgba(0,0,0,.6);direction:ltr;text-align:center;font-variant-numeric:tabular-nums}.dg-text .dg-n .dg-c,.dg-counter .dg-n .dg-c{display:none}.dg-text .dg-n,.dg-counter .dg-n{justify-content:center}
.dg-counter .dg-big{display:flex;justify-content:center;gap:.08em}.dg-counter .dg-big i{font-style:normal;background:var(--dg-bg,linear-gradient(180deg,#1a1a1a,#000));border:1px solid var(--dg-fr,#e8c46a);border-radius:.15em;padding:0 .12em;min-width:.62em;color:var(--dg-cc,#ffe7a0)}
.dg-ring{width:100%;height:100%}.dg-ringw{position:relative;flex:1;min-height:0;display:grid;place-items:center;aspect-ratio:1;max-height:100%;margin:0 auto}.dg-ring circle{fill:none;stroke-width:8}.dg-rb{stroke:var(--dg-bg,rgba(255,255,255,.14))}.dg-rb2{stroke:var(--dg-tc,rgba(232,196,106,.4));stroke-width:2}.dg-rf{stroke:var(--dg-fc,#22c55e);stroke-linecap:round;transform:rotate(-90deg) scaleX(-1);transform-origin:50% 50%;stroke-dasharray:0 100;transition:stroke-dasharray calc(1.1s / var(--dg-sp,1)) cubic-bezier(.2,.8,.2,1)}
.dg-d-ringGold .dg-rf{stroke:var(--dg-fc,#e8b947)}.dg-in{position:absolute;inset:18%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-size:.8em}.dg-in .dg-t{font-size:.7em}
.dg-sw,.dg-iw{display:flex;align-items:center;gap:5%;height:100%;min-height:0}.dg-sv{height:100%;max-width:45%;flex:none;overflow:visible}.dg-side{flex:1;display:flex;flex-direction:column;gap:6%;min-width:0}
.dg-sbg{fill:var(--dg-bg,rgba(255,255,255,.1))}.dg-sf{fill:var(--dg-fc,#22c55e)}.dg-lvl{transition:transform calc(1.2s / var(--dg-sp,1)) cubic-bezier(.2,.8,.2,1)}.dg-so{fill:none;stroke:var(--dg-fr,rgba(255,255,255,.75));stroke-width:2.5}
.dg-wv{fill:var(--dg-fc,#7dd3fc);animation:dgWv calc(3s / var(--dg-sp,1)) linear infinite}@keyframes dgWv{to{transform:translateX(-25px)}}.dg-d-water .dg-sf{fill:var(--dg-fc,#38bdf8)}
.dg-d-cup .dg-sf,.dg-d-cup .dg-so{}.dg-d-cup .dg-sf{fill:var(--dg-fc,#e8b947)}.dg-d-cup .dg-so{stroke:var(--dg-fr,#ffe7a0)}.dg-d-heart .dg-sf{fill:var(--dg-fc,#ff3d71)}
.dg-d-diamond .dg-sf{fill:var(--dg-fc,#8fd3ff)}.dg-d-diamond[data-ev="2"] .dg-so,.dg-d-diamond[data-ev="3"] .dg-so{filter:drop-shadow(0 0 4px #bfe9ff)}.dg-d-diamond[data-ev="4"] .dg-so{filter:drop-shadow(0 0 9px #e6f7ff);stroke:#fff}
.dg-d-moneybox .dg-sf{fill:var(--dg-fc,#22c55e)}.dg-d-thermo .dg-sf{fill:var(--dg-fc,#f97316)}.dg-d-battery .dg-sf{fill:var(--dg-fc,#84cc16)}
.dg-im{position:relative;height:100%;aspect-ratio:1;max-width:48%;flex:none;--p:0}.dg-im img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.dg-i0{filter:grayscale(1) brightness(.55);opacity:.85}
.fm-up .dg-i1{clip-path:inset(calc((1 - var(--p)) * 100%) 0 0 0)}.fm-rtl .dg-i1{clip-path:inset(0 0 0 calc((1 - var(--p)) * 100%))}.fm-ltr .dg-i1{clip-path:inset(0 calc((1 - var(--p)) * 100%) 0 0)}
.fm-radial .dg-i1{clip-path:circle(calc(var(--p) * 72%) at 50% 50%)}.fm-reveal .dg-i1{opacity:var(--p)}.fm-gray .dg-i0{display:none}.fm-gray .dg-i1{filter:grayscale(calc(1 - var(--p)))}
.fm-wave .dg-i1{-webkit-mask:linear-gradient(#000,#000) bottom/100% calc(var(--p) * 100%) no-repeat;mask:linear-gradient(#000,#000) bottom/100% calc(var(--p) * 100%) no-repeat}
.dg-im img{transition:clip-path calc(1.2s / var(--dg-sp,1)) ease,opacity 1.2s ease,filter 1.2s ease}.dg-noimg{flex:none;width:40%;display:grid;place-items:center;font-size:.6em;opacity:.7;border:1px dashed rgba(255,255,255,.4);border-radius:10px;height:90%;text-align:center;padding:4px}
.no-fx .dg *{animation:none!important;transition:none!important}
`; }
