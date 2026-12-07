/* V28.2 — FULL DESIGN FREEDOM: التحكم بكل عنصر داخل التصميم (إظهار/إخفاء، لون، حجم، شفافية، تدوير، ميلان، تحريك، ترتيب).
   • يعمل على كل التصاميم الحالية بدون تعديلها: ورقة أنماط خاصة بكل عنصر (data-id) تُولَّد من w.parts وتُطبّق في المعاينة ورابط البث والرابط الموحد بنفس الكود.
   • الإخفاء = display:none ⇒ يختفي العنصر بالكامل ولا يترك مساحة.
   • المؤقتات: عائلتا ST وTT (كل الـ120 تصميماً) لها خريطة عناصر دقيقة. بقية العناصر: خريطة عامة حسب أسماء أجزاء التصميم، والمحرر يعرض فقط العناصر الموجودة فعلاً في التصميم. */
import { View } from "./view.js";

/* [المفتاح, الاسم, النوع, محددات CSS] — النوع: text نص | num أرقام | el عنصر | fx سلوك عام */
const PT_TIMER = [
  ["title", "عنوان السابثون", "text", ".st-t,.tt-t,.du-ttl"],
  ["num", "أرقام المؤقت", "num", ".st-num,.tt-num,.du-val"],
  ["d", "الأيام", "num", ".st-days,.st-u-d,.tt-days,.dv-days"],
  ["h", "الساعات", "num", ".st-u-h,.tt-g.k-h,.du-n.c-h"],
  ["m", "الدقائق", "num", ".st-u-m,.tt-g.k-m,.du-n.c-m"],
  ["s", "الثواني", "num", ".st-u-s,.tt-g.k-s,.du-n.c-s"],
  ["labels", "أسماء الوحدات (س/د/ث)", "text", ".st-l,.tt-u,.du-u"],
  ["sep", "الفواصل بين الأرقام", "text", ".st-sep,.tt-sep,.du-c"],
  ["frame", "الإطار الخارجي", "el", ".st-frame,.st-hudsvg,.st-ringsvg,.st-pring,.st-ering,.st-dial,.st-cb,.st-batt,.st-cap"],
  ["bg", "الخلفية", "el", ".st-bg,.st-prismbg,.st-nightbg,.st-frostbg,.st-aurbg,.st-dunes,.st-radar-grid,.st-pat"],
  ["crown", "التاج", "el", ".st-crownsvg,[class*=\"crown\"]"],
  ["flame", "شعلة النار", "el", ".st-flame,[class*=\"flame\"]"],
  ["hg", "الساعة الرملية", "el", ".st-hg,.st-sandT,.st-sandB,.st-stream,.tt-hg,.tt-sandT,.tt-sandB,.tt-stream,.tt-pile,.tt-hgsheen"],
  ["line", "الخط السفلي", "el", ".st-ln,.st-floor,.st-track,.st-bar,.dv-ul"],
  ["deco", "الزخارف", "el", ".st-deco,.st-sigsvg,.st-orb,.st-dorb,.st-gems,.st-stars,.st-lights,.st-gear,.st-bolts,.st-rx,.st-core,.st-moon,.st-sun,.st-dot,.st-inf,.st-radar,.st-hand,.tt-deco,.tt-sweep,.tt-screw,.tt-brush,.tt-wave,.tt-air,.tt-str,.tt-flare,.tt-lb,.tt-refr,.du-dec"],
  ["progress", "شريط تقدم الوقت", "el", ".st-goal,.prg,.prg2,.trk,.st-fill,.st-cells,.st-tank,.st-wave,.st-ecgsvg,.st-ecg"],
  ["notes", "إشعار تغيّر الوقت (+/−)", "el", ".st-notes,.tt-x"],
  ["shield", "أيقونة حماية الوقت", "el", ".shb"],
  ["fx", "المؤثرات المتحركة", "fx", ".st-fx"],
  ["glow", "التوهج والإضاءة", "fx", ""],
  ["shadow", "الظلال", "fx", ".st-shadowfloor"],
];
/* بقية العناصر (القوائم، آخر داعم/متابع، الأهداف، العدادات، القوانين): أسماء أجزاء شائعة في كل عائلات التصاميم */
const PT_GEN = [
  ["title", "العنوان", "text", ".wt,.ck-t,[class*=\"title\"],[class*=\"-hd\"],[class*=\"-ttl\"],[class*=\"head\"],.rb-t,.st-t"],
  ["avatar", "الصور", "el", ".av,img,[class*=\"-av\"],[class*=\"avatar\"],[class*=\"photo\"],[class*=\"pfp\"]"],
  ["name", "الأسماء", "text", ".nm,[class*=\"-nm\"],[class*=\"-name\"],[class*=\"uname\"]"],
  ["value", "الأرقام والمبالغ", "num", ".vl,.ck-time,[class*=\"-val\"],[class*=\"-num\"],[class*=\"score\"],[class*=\"-amt\"],[class*=\"amount\"],[class*=\"-cnt\"],[class*=\"count\"]"],
  ["crown", "التيجان", "el", "[class*=\"crown\"],[class*=\"taj\"]"],
  ["rank", "أرقام الترتيب والأوسمة", "el", ".rk,[class*=\"rank\"],[class*=\"-rk\"],[class*=\"medal\"],[class*=\"badge\"],[class*=\"-pos\"]"],
  ["icon", "الأيقونات", "el", "[class*=\"-ic\"],[class*=\"icon\"],[class*=\"emo\"]"],
  ["frame", "الإطار", "el", "[class*=\"frame\"],[class*=\"border\"],[class*=\"ring\"]"],
  ["bg", "الخلفية", "el", "[class*=\"-bg\"],[class*=\"bgimg\"],[class*=\"backdrop\"]"],
  ["progress", "شريط التقدم", "el", ".prg,.trk,.ck-bar,[class*=\"prog\"],[class*=\"-bar\"],[class*=\"fill\"],[class*=\"track\"]"],
  ["deco", "الزخارف", "el", "[class*=\"deco\"],[class*=\"orn\"],[class*=\"spark\"],[class*=\"star\"],[class*=\"glit\"]"],
  ["fx", "المؤثرات المتحركة", "fx", ""],
  ["glow", "التوهج والإضاءة", "fx", ""],
  ["shadow", "الظلال", "fx", ""],
];
export const PART_TIMER_TYPES = new Set(["subathon", "duration", "timer"]);
export function partDefs(w) { return (PART_TIMER_TYPES.has(w && w.type) ? PT_TIMER : PT_GEN).map(([k, l, t, sel]) => ({ k, l, t, sel })) }
/* الأساسيات أولاً، والبقية تحت «تخصيص متقدم» */
export const PART_BASIC = ["title", "bg", "frame", "fx"];
/* الأوضاع الجاهزة للمؤقت */
export const PART_PRESETS = [
  ["numbers", "الأرقام فقط", { title: { hide: 1 }, frame: { hide: 1 }, bg: { hide: 1 }, crown: { hide: 1 }, flame: { hide: 1 }, hg: { hide: 1 }, line: { hide: 1 }, deco: { hide: 1 }, progress: { hide: 1 }, labels: { hide: 1 }, shadow: { hide: 1 } }],
  ["titled", "الأرقام والعنوان", { frame: { hide: 1 }, bg: { hide: 1 }, crown: { hide: 1 }, flame: { hide: 1 }, hg: { hide: 1 }, line: { hide: 1 }, deco: { hide: 1 }, progress: { hide: 1 }, shadow: { hide: 1 } }],
  ["flame", "الأرقام والشعلة", { title: { hide: 1 }, frame: { hide: 1 }, bg: { hide: 1 }, crown: { hide: 1 }, hg: { hide: 1 }, line: { hide: 1 }, deco: { hide: 1 }, progress: { hide: 1 }, _flame: 1 }],
  ["clear", "التصميم الشفاف", { bg: { hide: 1 }, frame: { hide: 1 } }],
  ["luxury", "التصميم الفاخر", {}],
];
const PT_NUMK = new Set(["num", "d", "h", "m", "s", "value"]);
const ptId = id => String(id).replace(/["\\\]\n]/g, "");
const ptCol = c => /^#[0-9a-f]{3,8}$/i.test(c || "") ? c : "";
const ptN = (v, a, b) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : null };
const PT_FONTS = { readex: '"Readex Pro"', alex: "Alexandria", cairo: "Cairo", tajawal: "Tajawal", changa: "Changa", amiri: "Amiri", lalezar: "Lalezar", reem: '"Reem Kufi"', orbitron: "Orbitron", mono: '"JetBrains Mono",ui-monospace', bebas: '"Bebas Neue"', playfair: '"Playfair Display"' };
export const PART_FONTS = [["", "خط التصميم"], ["readex", "Readex Pro"], ["alex", "Alexandria"], ["cairo", "Cairo"], ["tajawal", "Tajawal"], ["changa", "Changa"], ["amiri", "أميري"], ["lalezar", "لاله‌زار"], ["reem", "ريم كوفي"], ["orbitron", "Orbitron"], ["mono", "أرقام ثابتة (Mono)"], ["bebas", "Bebas Neue"], ["playfair", "Playfair"]];
export const PART_TITLE_POS = [["", "مكانه في التصميم"], ["top", "فوق المؤقت في المنتصف"], ["h", "فوق الساعات"], ["m", "فوق الدقائق"], ["s", "فوق الثواني"], ["right", "يمين المؤقت"], ["left", "يسار المؤقت"], ["bottom", "أسفل المؤقت"], ["tilt", "بشكل مائل"], ["custom", "موقع مخصص (اسحبه)"]];

/** تنظيف الإعدادات */
export function partsNorm(p) {
  const out = {}; if (!p || typeof p !== "object") return out;
  for (const [k, v] of Object.entries(p)) {
    if (!/^[a-z_]{1,12}$/.test(k) || !v || typeof v !== "object") continue; const o = {};
    if (v.hide) o.hide = 1; if (ptCol(v.color)) o.color = v.color; if (ptCol(v.stroke)) o.stroke = v.stroke;
    for (const [f, a, b] of [["size", .2, 4], ["op", 0, 1], ["rot", -180, 180], ["skew", -40, 40], ["x", -1, 1], ["y", -1, 1], ["z", -20, 50], ["sp", -.3, 1.5], ["sw", 0, 12], ["sh", 0, 40]]) { const x = ptN(v[f], a, b); if (x != null && v[f] !== "" && v[f] != null) o[f] = x }
    if (PT_FONTS[v.font]) o.font = v.font; if (v.lock) o.lock = 1; if (v.still) o.still = 1;
    if (k === "title" && PART_TITLE_POS.some(([x]) => x && x === v.pos)) o.pos = v.pos;
    if (Object.keys(o).length) out[k] = o;
  }
  return out;
}
/** ورقة الأنماط لعنصر واحد (W×H بالبكسل للتحريك) */
export function partsCSS(w, W, H) {
  const P = partsNorm(w && w.parts), keys = Object.keys(P); if (!keys.length) return "";
  const R = `[data-pw="${ptId(w.id)}"]`, defs = partDefs(w), out = [`${R} .st-v,${R} .tt-c,${R} .du-n{font-variant-numeric:tabular-nums}`];
  for (const d of defs) {
    const o = P[d.k]; if (!o) continue; const S = d.sel ? d.sel.split(",").map(s => `${R} ${s.trim()}`).join(",") : "";
    if (d.t === "fx") { // سلوكيات عامة
      if (!o.hide) continue;
      if (d.k === "fx") out.push(`${R} *,${R} *::before,${R} *::after{animation:none!important;transition:none!important}` + (S ? `${S}{display:none!important}` : ""));
      if (d.k === "glow") out.push(`${R},${R} *{text-shadow:none!important}${R} *{filter:none!important}`);
      if (d.k === "shadow") out.push(`${R},${R} *{box-shadow:none!important}` + (S ? `${S}{display:none!important}` : ""));
      continue;
    }
    if (!S) continue;
    if (o.hide) { out.push(`${S}{display:none!important}`); if (d.k === "bg") out.push(`${R}{background:none!important}${R} .tt-box,${R} .st-in,${R} .du-box{background:none!important}`); if (d.k === "frame") out.push(`${R},${R} .tt-box,${R} .st-in,${R} .du-box{border-color:transparent!important;outline:none!important}`); continue }
    const r = [];
    if (o.color) { r.push(`color:${o.color}!important`, `-webkit-text-fill-color:${o.color}!important`, `--st-c:${o.color}`, `--tt-c:${o.color}`); if (d.t === "el") r.push(`fill:${o.color}`, `stroke:${o.color}`) }
    if (o.op != null) r.push(`opacity:${o.op}!important`);
    if (o.size != null) r.push(d.t === "el" ? `scale:${o.size}` : `font-size:${o.size}em!important`);
    if (o.rot != null || o.skew != null) r.push(`rotate:${o.rot || 0}deg`);
    if (o.skew) r.push(`font-style:normal;transform:skewX(${-o.skew}deg)`, "display:inline-block");
    if (o.x != null || o.y != null) r.push(`translate:${Math.round((o.x || 0) * W)}px ${Math.round((o.y || 0) * H)}px`);
    if (o.z != null) r.push(`z-index:${Math.round(o.z)}!important`, "position:relative");
    if (o.font) r.push(`font-family:${PT_FONTS[o.font]},sans-serif!important`);
    if (o.sp != null) r.push(`letter-spacing:${o.sp}em`);
    if (o.stroke || o.sw) r.push(`-webkit-text-stroke:${(o.sw || 1) * .02}em ${o.stroke || "#000"}`);
    if (o.sh != null) r.push(o.sh ? `text-shadow:0 ${o.sh * .01}em ${o.sh * .04}em rgba(0,0,0,.75)!important` : "text-shadow:none!important");
    if (o.still) r.push("animation:none!important");
    if (r.length) out.push(`${S}{${r.join(";")}}`);
    if (PT_NUMK.has(d.k) && o.color) out.push(`${R} ${d.sel.split(",")[0]} .st-v{color:${o.color}!important;-webkit-text-fill-color:${o.color}!important}`);
  }
  // العنوان بالسحب أو مائل: يتحرك فوق التصميم بدون أن يدفع الأرقام
  const t = P.title; if (t && !t.hide && t.pos === "tilt") out.push(`${R} .st-t,${R} .tt-t{rotate:${t.rot != null ? t.rot : -8}deg}`);
  return out.join("\n");
}
/* ---------- التطبيق على View (معاينة + بث + رابط موحد) ---------- */
function partsStyle(id) { if (typeof document === "undefined") return null; const sid = "wp-" + ptId(id); let st = document.getElementById(sid); if (!st) { st = document.createElement("style"); st.id = sid; document.head.appendChild(st) } return st }
const PV = View.prototype, pvApply = PV.apply, pvRefresh = PV.refresh;
PV.applyParts = function (w) {
  w = w || this.w; if (!w || !w.id || typeof document === "undefined") return;
  this.el.dataset.pw = w.id;
  const W = parseFloat(this.el.style.width) || 400, H = parseFloat(this.el.style.height) || 200, css = partsCSS(w, W, H), sid = "wp-" + ptId(w.id);
  if (!css) { const st = document.getElementById(sid); if (st) st.remove(); this.ptSig = ""; return this.partsTitle(w, true) }
  const st = partsStyle(w.id); if (st.textContent !== css) st.textContent = css; this.partsTitle(w, true);
};
/** مواقع العنوان الجاهزة: تُحسب من مكان الأرقام الفعلي (فوق الساعات/الدقائق/الثواني، يمين، يسار، أسفل) */
PV.partsTitle = function (w, force) {
  w = w || this.w; const P = (w && w.parts) || {}, t = P.title || {}, el = this.el; const T = el && el.querySelector(".st-t,.tt-t,.du-ttl"); if (!T) return;
  const pos = t.hide ? "" : t.pos || ""; if (!pos || pos === "tilt") { if (T.dataset.pp) { T.style.position = T.style.left = T.style.top = T.style.transform = T.style.width = ""; delete T.dataset.pp } return }
  const host = T.offsetParent || el, hb = host.getBoundingClientRect(), num = el.querySelector(".st-num,.tt-num,.du-val"); if (!num || !hb.width) return;
  const tg = pos === "h" || pos === "m" || pos === "s" ? el.querySelector(`.st-u-${pos},.tt-g.k-${pos},.du-n.c-${pos}`) || num : num, r = tg.getBoundingClientRect();
  const sig = [pos, r.left, r.top, r.width, r.height, hb.left, hb.top, t.x, t.y].map(v => Math.round(+v || 0)).join(","); if (!force && sig === T.dataset.pp) return; T.dataset.pp = sig;
  const cx = r.left - hb.left + r.width / 2, top = r.top - hb.top, W = hb.width, H = hb.height; let x = cx, y = top, tf = "translate(-50%,-100%)";
  if (pos === "bottom") { y = top + r.height; tf = "translate(-50%,0)" } else if (pos === "right") { x = r.right - hb.left + 6; y = top + r.height / 2; tf = "translate(0,-50%)" } else if (pos === "left") { x = r.left - hb.left - 6; y = top + r.height / 2; tf = "translate(-100%,-50%)" } else if (pos === "custom") { x = W / 2 + (t.x || 0) * W; y = H / 2 + (t.y || 0) * H; tf = "translate(-50%,-50%)" }
  if (t.skew) tf += ` skewX(${-t.skew}deg)`; if (t.rot) tf += ` rotate(${t.rot}deg)`;
  Object.assign(T.style, { position: "absolute", left: x + "px", top: y + "px", transform: tf, width: "max-content", margin: "0", zIndex: "5" });
};
PV.apply = function (w, a) { const r = pvApply.call(this, w, a); try { this.applyParts(w) } catch (e) { } return r };
PV.refresh = function (src, silent) { const r = pvRefresh.call(this, src, silent); try { const p = this.w && this.w.parts; if (p && p.title && p.title.pos && p.title.pos !== "tilt") this.partsTitle(this.w) } catch (e) { } return r };
