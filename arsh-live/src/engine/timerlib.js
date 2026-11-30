// ====== Fantastic Unified Timer System: مكتبة تصاميم مركزية مشتركة بين كل المؤقتات ======
// تصاميم مؤقت السابثون (50) تعمل الآن لمدة البث (تصاعدي) ولعداد الأيام/الساعات وللمؤقت التنازلي ومؤقت الاستراحة.
// الرسم واحد (applySt) والوقت يأتي من مصدر كل مؤقت: مدة البث ← durOf (الخادم)، المؤقتات ← timerValue، السابثون ← remaining.
// أي تصميم جديد يضاف إلى ST_DESIGNS يصبح متاحاً تلقائياً لكل أنواع المؤقتات. إعدادات وبيانات كل مؤقت مستقلة.
import { View } from "./view.js";
import { esc } from "./defs.js";
import { timerValue, HOUR } from "./clock.js";
import { durOf } from "./duration.js";
import { ST_BY_ID, ST_DESIGNS, ST_GROUPS } from "./subtimer.js";

/** التصاميم المتاحة لكل نوع مؤقت (كلها حالياً متوافقة) */
export function timerDesignsFor(type) { return ST_DESIGNS.filter((d) => !d.only || d.only.includes(type)); }
export const TIMER_LIB = { designs: ST_DESIGNS, groups: ST_GROUPS, byId: ST_BY_ID };
export const isLibTimer = (w) => !!(w && ST_BY_ID[w.design] && (w.type === "duration" || w.type === "timer" || w.type === "subathon"));

/** إعدادات مدة البث/المؤقت → مفاتيح تصميم السابثون (حتى يعمل نفس نظام التخصيص) */
function stMap(w) {
  if (w.type === "subathon") return w;
  const du = w.type === "duration", textOnly = !!w.duTextOnly;
  return {
    ...w,
    stNoBg: textOnly || (du ? !!w.duBgOff : !!w.stNoBg), stNoFrame: textOnly || (du ? !!w.duFrameOff : !!w.stNoFrame), stNoDeco: textOnly || (du ? !!w.duDecOff : !!w.stNoDeco),
    stNoTitle: du ? w.duShowTitle === false : !!w.stNoTitle, stTextOnly: textOnly || !!w.stTextOnly,
    stNum: du ? w.duNumC || w.stNum : w.stNum, stFr: du ? w.duFrameC || w.stFr : w.stFr, stBg: du ? w.duBg || w.stBg : w.stBg,
    stForceLine: du ? !!(w.duUl && w.duUl !== "none") : w.stForceLine, stNoLine: du ? w.duUl === "none" && !!w.duNoLine : w.stNoLine,
    animOn: w.effects === false ? false : w.animOn, animSpeed: +w.duSpd || +w.animSpeed || 1, fontScale: (+w.fontScale || 1) * (+w.duNumS || 1),
  };
}
/** يحوّل أجزاء مدة البث (duParts) إلى خانات تصميم السابثون */
function unitsFromParts(parts, lang) {
  const L = lang === "en" ? { d: "D", h: "H", m: "M", s: "S" } : { d: "يوم", h: "ساعة", m: "دقيقة", s: "ثانية" };
  const out = []; let pend = null, txt = "";
  for (const p of parts) {
    if (p.k === "n") { if (pend) out.push(pend); pend = { k: p.c || "s", v: p.t, l: L[p.c] || "", pre: txt }; txt = ""; }
    else if (p.k === "u") { if (pend) { pend.l = p.t.trim(); out.push(pend); pend = null; } else txt += p.t; }
    else if (p.k === "x" || p.k === "|") { if (pend) { out.push(pend); pend = null; } txt += p.t; }
  }
  if (pend) out.push(pend);
  if (!out.length && txt) out.push({ k: "s", v: "", l: txt.trim(), pre: "" });
  return out;
}
const UNITS_HTML = (u) => u.map((x, i) => `${x.pre && i ? `<i class="st-sep st-sep-t">${esc(x.pre.trim() || "·")}</i>` : i ? '<i class="st-sep">:</i>' : ""}<span class="st-u st-u-${x.k}" data-k="${x.k}"><b class="st-v">${esc(x.v)}</b><em class="st-l">${esc(x.l)}</em></span>`).join("");

Object.assign(View.prototype, {
  /** رسم أي مؤقت بتصميم من المكتبة المركزية */
  applyLibTimer(w, W, H) {
    this.du = null; this.q = null; this.libT = w.type;
    this.applySt(stMap(w), W, H); this.w = w;
    this.el.classList.add("lt-" + w.type);
    if (w.type === "duration" && +w.duStk > 0) this.el.style.setProperty("--lt-stk", (+w.duStk) * 0.02 + "em");
    if (this.opts.data) this.refreshLibTimer(this.opts.data());
  },
  refreshLibTimer(src) {
    if (this.tt) return this.refreshTT(src);
    const q = this.st, w = this.w; if (!q || !src) return;
    const now = Date.now() + (+src.skew || 0);
    let ms = 0, title = "", running = true, R = null, parts = null;
    if (w.type === "duration") {
      const demo = w.duDemoMs != null && (this.opts.editor || String(w.id).startsWith("pv_"));
      R = demo ? { ms: +w.duDemoMs, running: true, ended: false, idle: false } : durOf(src.C, now); ms = R.ms; running = R.running;
      this.dvMilestone(R, demo);
      const X = this.dvParts(ms, w); parts = X.parts; q.days.textContent = X.days || "";
      title = w.duShowTitle === false ? "" : w.duTitle || (w.duLang === "en" ? "LIVE TIME" : "مدة البث");
    } else {
      const C = src.C; if (!C) return; const tm = (C.timers || []).find((x) => x.id === w.timerId) || (C.timers || [])[0]; if (!tm) return;
      ms = timerValue(tm, now); running = tm.status === "running"; title = w.title || tm.prefix || tm.name || "";
      parts = null;
    }
    let U;
    if (parts) U = unitsFromParts(parts, w.duLang);
    else { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60, p = (n) => String(n).padStart(2, "0"); U = [...(h || w.stShowH ? [{ k: "h", v: p(h), l: "ساعة" }] : []), { k: "m", v: p(m), l: "دقيقة" }, { k: "s", v: p(x), l: "ثانية" }]; }
    const key = U.map((x) => x.k + x.v + x.l + (x.pre || "")).join("|");
    if (key !== q.last) {
      const prev = q.last; q.last = key;
      const same = q.units && q.units.length === U.length && q.units.every((n, i) => n.dataset.k === U[i].k && (n.querySelector(".st-l") || {}).textContent === U[i].l);
      if (!same) { q.num.innerHTML = UNITS_HTML(U); q.units = [...q.num.querySelectorAll(".st-u")]; }
      U.forEach((x, i) => { const b = q.units[i] && q.units[i].querySelector(".st-v"); if (b && b.textContent !== x.v) { const old = b.textContent; b.textContent = x.v; if (prev && !this.el.classList.contains("st-still")) this.stDigitFx(q.units[i], old); } });
    }
    if (q.t.textContent !== title) q.t.textContent = title;
    this.el.classList.toggle("st-notitle", !title || this.el.classList.contains("st-notitle"));
    // التقدم في التصاميم ذات الحلقات/الأشرطة: تصاعدي = تقدم اليوم الحالي، تنازلي = المتبقي من المدة
    const pr = w.type === "duration" ? (ms % (24 * HOUR)) / (24 * HOUR) : ms % HOUR / HOUR;
    if (q.prg) q.prg.style.strokeDasharray = `${pr * 100} 100`;
    if (q.d.lay === "bar" || q.d.lay === "line") { const b = this.el.querySelector(".st-bar b"); if (b) b.style.transform = `scaleX(${pr})`; }
    if (q.fill) q.fill.style.height = 8 + pr * 84 + "%";
    q.cells.forEach((c, i) => c.classList.toggle("on", i < Math.ceil(pr * q.cells.length)));
    if (q.hand) q.hand.style.transform = `rotate(${((ms / 1000) % 60) * 6}deg)`;
    this.el.classList.toggle("st-paused", !running);
  },
});
