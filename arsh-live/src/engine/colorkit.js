// ====== V16 — Universal Color Customization (نظام الألوان المركزي) ======
// تخصيص ألوان أي تصميم متوافق بدون فقدان الخامة:
//  • طبقة الخامة (الزجاج/المعدن/الكريستال) تُفصل تلقائياً عن العنصر في طبقة مستقلة (.ck-m) ثم تُلوَّن بـ «خريطة تدرج» SVG
//    تعتمد على إضاءة كل بكسل: الظلال تبقى ظلالاً، والانعكاسات البيضاء تبقى لامعة، والشفافية والحواف والحركة كما هي.
//  • النصوص والأرقام والأيقونات: لون واحد أو تدرج (لونان/ثلاثة) باتجاه وشفافية وتوهج.
//  • إطارات الصور والحلقات والتيجان والزخارف والخطوط والمؤثرات: خريطة التدرج نفسها على طبقاتها فقط (الصورة الشخصية لا تُلوَّن).
//  • لكل مركز (1..5) ألوانه الخاصة، أو لون موحد للجميع.
// الإعدادات في w.ck — التصاميم التي لا تملك w.ck تعمل كما هي تماماً (لا تغيير لروابط أو تصاميم المستخدمين).
import { View } from "./view.js";

export const CK_ROLES = [
  ["bg", "خلفية القائمة", "mat"], ["glass", "لون الزجاج والخامات", "mat"], ["name", "اسم المكبس أو الداعم", "text"],
  ["likeV", "عداد التكبيس", "text"], ["giftV", "عداد الدعم", "text"], ["avBorder", "إطار صورة المستخدم", "map"],
  ["ring", "الحلقة المتحركة حول الصورة", "map"], ["rank", "رقم المركز", "text"], ["crown", "التاج", "map"],
  ["deco", "الزخارف", "map"], ["line", "الخطوط السفلية", "map"], ["fx", "المؤثرات المتحركة", "accent"],
  ["glow", "الانعكاسات والتوهج", "glow"], ["edge", "الحدود الخارجية", "edge"], ["icon", "أيقونة التكبيس أو الدعم", "text"],
];
export const CK_ROLE_IDS = new Set(CK_ROLES.map((r) => r[0]));
/** مجموعات ألوان جاهزة: [اسم, لون رئيسي, تدرج ثانٍ, توهج] */
export const CK_PRESETS = {
  royalGold: ["الذهبي الملكي", "#e8b53c", "#fff1b8", "#ffd56a"], silver: ["الفضي", "#b9c2cf", "#ffffff", "#e6ecf5"],
  platinum: ["البلاتيني", "#d9dde3", "#f8fbff", "#cfe3ff"], black: ["الأسود الفاخر", "#1b1c22", "#4a4d58", "#c9a24a"],
  navy: ["الكحلي", "#1f3a7a", "#5b8cff", "#8fb4ff"], emerald: ["الزمردي", "#0f8a5f", "#5df2b6", "#58f0b0"],
  violet: ["البنفسجي", "#7a3cff", "#c9a6ff", "#b388ff"], rose: ["الوردي", "#ff4f9a", "#ffc2dc", "#ff8cc0"],
  clearWhite: ["الأبيض الشفاف", "#ffffff", "#e9f2ff", "#ffffff"],
};
export const CK_RANK_DEF = ["#e8b53c", "#c0c7d2", "#cd7f45", "#3b82f6", "#8b5cf6"]; // ذهبي، فضي، برونزي، أزرق، بنفسجي

/** العائلات: محددات العناصر داخل كل عائلة تصاميم — أي تصميم جديد داخل عائلة يدعم التخصيص تلقائياً */
export const CK_FAM = {
  r6: { root: "r6", item: ".r6-it", split: /\.r6-it(?![\w-])/, rk: (n) => `.r6-it[data-r="${n}"]`, name: ".r6-nm", val: ".r6-v", rank: ".r6-rk", icon: ".r6-ic", avBorder: ".af-f", ring: ".af-b", crown: ".af [class*=crown],.r6-crown", deco: ".r6-d", line: ".r6-x", fx: ".r6-fx>*,.r6-sheen,.r6-wv", accent: "--rc" },
  l7: { root: "l7", item: ".l7-row", mat: ".l7-art .l7-body", rk: (n) => `.l7-row[data-r="${n}"]`, name: ".l7-name", val: ".l7-v", rank: ".l7-rk", icon: ".l7-ici", avBorder: ".l7-av>svg", ring: ".l7-fxb,.l7-fxm", crown: ".l7-crw", deco: ".l7-art .l7-orn", line: ".l7-art .l7-ul,.l7-art .l7-uldraw,.l7-art .l7-ulflow", fx: ".l7-fxf,.l7-rays,.l7-pass" },
  lb: { root: "lb", item: ".lr", split: /\.lr-card(?![\w-])/, splitItem: ".lr-card", rk: (n) => `.lr.r${n}`, name: ".lr-nm", val: ".lr-vl", rank: ".lr-rk", icon: ".lr-vl svg", avBorder: ".lr-av", ring: ".lr-av::before", crown: ".lr-av .crown", deco: ".lr-deco", line: ".lr-ln", fx: ".lr-fx", accent: "--acc" },
  board: { root: "sh", item: ".rows>.r", split: /\.r(?![\w-])/, rk: (n) => `.rows>.r.r${n}`, name: ".nm", val: ".vl b", rank: ".rk", icon: ".vl svg", avBorder: ".av", ring: ".av::after", crown: ".av .crown", deco: ".deco", line: ".step", fx: ".fxl", accent: "--acc" },
  dg: { root: "dg", item: ".dg-track,.dg-ringw,.dg-sw,.dg-iw,.dg-big", split: /\.dg-(track|fill)(?![\w-])/, rk: () => ".dg", name: ".dg-t", val: ".dg-c", rank: ".dg-g", icon: ".dg-sv", avBorder: ".dg-so", ring: ".dg-rf", crown: ".dg-p", deco: ".dg-segs", line: ".dg-track::after", fx: ".dg-fill::after", accent: "--dg-fc" },
  rr: { root: "rr", item: ".rr-row", split: /\.rr-row(?![\w-])/, rk: (n) => `.rr-row:nth-child(${n})`, name: ".rr-what", val: ".rr-val", rank: ".rr-eq", icon: ".rr-ic", avBorder: ".rr-ic", ring: ".rr-ic", crown: ".rr-logo", deco: ".rr-bf", line: ".rr-row::after", fx: ".rr-row::before", accent: "--rr-tc" },
  rk: { root: "rk", item: ".rk-it", split: /\.rk-it(?![\w-])/, rk: (n) => `.rk-it:nth-child(${n})`, name: ".rk-nm", val: ".rk-v", rank: ".rk-n", icon: ".rk-v svg", avBorder: ".rk-av", ring: ".rk-av::after", crown: ".rk-crown", deco: ".rk-deco", line: ".rk-line", fx: ".rk-fx", accent: "--rc" },
};
/** عائلة العنصر من صنف الجذر */
export function ckFamily(el) {
  const c = el && el.classList; if (!c) return null;
  if (c.contains("r6")) return "r6";
  if (el.querySelector && el.querySelector(":scope .l7")) return "l7";
  if (el.querySelector && el.querySelector(":scope>.rr")) return "rr";
  if (el.querySelector && el.querySelector(":scope>.dg")) return "dg";
  if (c.contains("rk")) return "rk";
  if (el.querySelector && el.querySelector(":scope .lr")) return "lb";
  if (el.querySelector && el.querySelector(":scope>.in>.rows")) return "board";
  return null;
}
const hexOk = (x) => /^#[0-9a-f]{6}$/i.test(x || "");
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const rgba = (h, a) => { const [r, g, b] = hex2rgb(h); return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`; };
/** قيمة دور: {c:[..1-3], a:0..1, d:زاوية} → قائمة ألوان صالحة */
export function ckStops(v) { const c = (v && Array.isArray(v.c) ? v.c : []).filter(hexOk).slice(0, 3); return c; }
export function ckCSS(v) { const c = ckStops(v); if (!c.length) return ""; const a = v.a == null ? 1 : Math.max(0, Math.min(1, +v.a)); if (c.length === 1) return rgba(c[0], a); return `linear-gradient(${+v.d || 135}deg,${c.map((x) => rgba(x, a)).join(",")})`; }
/** يدمج الإعدادات: الكل ← المركز */
export function ckMerged(ck, rank) { const o = { ...(ck && ck.all) }; const r = rank && ck && ck.r && ck.r[rank]; if (r) for (const k of Object.keys(r)) if (ckStops(r[k]).length) o[k] = r[k]; return o; }
export function ckActive(ck) { if (!ck || ck.on === false) return false; const any = (o) => o && Object.keys(o).some((k) => CK_ROLE_IDS.has(k) && ckStops(o[k]).length); return any(ck.all) || (ck.r && Object.values(ck.r).some(any)); }

/* ---------- خريطة التدرج (SVG): إضاءة → [أسود، الألوان، أبيض] تحفظ الظلال والانعكاسات ---------- */
let ckSvg = null;
function ckDefs(doc) { if (ckSvg && ckSvg.isConnected && ckSvg.ownerDocument === doc) return ckSvg.firstChild;
  ckSvg = doc.createElementNS("http://www.w3.org/2000/svg", "svg"); ckSvg.setAttribute("width", "0"); ckSvg.setAttribute("height", "0"); ckSvg.setAttribute("aria-hidden", "true"); ckSvg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  ckSvg.appendChild(doc.createElementNS("http://www.w3.org/2000/svg", "defs")); (doc.body || doc.documentElement).appendChild(ckSvg); return ckSvg.firstChild; }
export function ckTable(stops, hi) { const ch = [[], [], []]; const c = stops.map(hex2rgb), last = c[c.length - 1], k = hi == null ? 0.5 : Math.max(0, Math.min(1, hi));
  // الأعلى: اللون الأخير ممزوجاً بالأبيض (k=1 أبيض تماماً) — الزجاج الأبيض الشفاف يأخذ اللون مع بقاء لمعانه
  const pts = [[0, 0, 0], ...c, last.map((x) => x + (1 - x) * k)];
  // تدرج ناعم: أسود ← الألوان ← أبيض (الأبيض يحافظ على اللمعان)
  for (const p of pts) for (let i = 0; i < 3; i++) ch[i].push(+p[i].toFixed(4)); return ch.map((x) => x.join(" ")); }
function ckFilter(doc, id, v) { const defs = ckDefs(doc); let f = doc.getElementById(id); const c = ckStops(v); if (!c.length) { if (f) f.remove(); return ""; }
  const T = ckTable(c, v.hi), a = v.a == null ? 1 : Math.max(0, Math.min(1, +v.a)), sig = T.join("|") + a; if (f && f.__sig === sig) return id;
  if (!f) { f = doc.createElementNS("http://www.w3.org/2000/svg", "filter"); f.id = id; f.setAttribute("color-interpolation-filters", "sRGB"); defs.appendChild(f); }
  f.__sig = sig;
  f.innerHTML = `<feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${T[0]}"/><feFuncG type="table" tableValues="${T[1]}"/><feFuncB type="table" tableValues="${T[2]}"/><feFuncA type="linear" slope="${a}"/></feComponentTransfer>`;
  return id; }

/* ---------- فصل طبقة الخامة: تُقرأ قواعد CSS للعائلة مرة واحدة وتُنسخ خصائص الخلفية/الحدود/الظل إلى .ck-m ---------- */
const MAT_PROPS = ["background", "background-color", "background-image", "background-size", "background-position", "background-repeat", "backdrop-filter", "-webkit-backdrop-filter", "border", "border-color", "border-width", "border-style", "border-top", "border-bottom", "border-left", "border-right", "border-image", "box-shadow", "clip-path", "mask", "-webkit-mask"];
const splitDone = new Map();
function ckSplitCSS(doc, fam) { const F = CK_FAM[fam]; if (!F || !F.split) return; const key = fam, seen = splitDone.get(doc) || new Set(); splitDone.set(doc, seen);
  const out = []; let n = 0;
  for (const sh of [...doc.styleSheets]) { let rules; try { rules = sh.cssRules; } catch (_) { continue; } if (!rules || (sh.ownerNode && sh.ownerNode.id === "b6o6-ck-split")) continue;
    for (const r of [...rules]) { if (!r.selectorText || !r.style) continue; const id = sh.ownerNode ? (sh.ownerNode.id || "") + "|" + r.selectorText : r.selectorText; if (seen.has(key + id)) continue;
      const sels = r.selectorText.split(",").map((s) => s.trim()).filter((s) => F.split.test(s) && !/::?(before|after)/.test(s.slice(s.search(F.split))) && /^[^\s>+~]*$/.test(s.slice(s.search(F.split))));
      if (!sels.length) continue; const decl = MAT_PROPS.map((p) => { const v = r.style.getPropertyValue(p); return v ? `${p}:${v}` : ""; }).filter(Boolean); if (!decl.length) continue;
      seen.add(key + id); n++;
      const sel = (x) => sels.flatMap((s) => [`.ck-mat ${s}${x}`, ...(/^[.#\[]/.test(s) ? [`.ck-mat${s}${x}`] : [])]).join(",");
      out.push(`${sel(">.ck-m")}{${decl.join(";")}}`, `${sel("")}{background:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important;border-color:transparent!important;border-image:none!important}`); } }
  if (!out.length) return; let st = doc.getElementById("b6o6-ck-split"); if (!st) { st = doc.createElement("style"); st.id = "b6o6-ck-split"; doc.head.appendChild(st); } st.textContent += "\n" + out.join("\n"); return n; }

const CK_BASE = `
.ck-m{position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:-1;filter:var(--ckf-mat,none)}
.ck-on .ck-tx-g{-webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent!important}
`;
let ckBaseOn = false;
function ckBase(doc) { if (ckBaseOn && doc.getElementById("b6o6-ck-base")) return; ckBaseOn = true; const s = doc.createElement("style"); s.id = "b6o6-ck-base"; s.textContent = CK_BASE; doc.head.appendChild(s); }
/** قواعد خاصة بالعنصر (معرّفه): متغيرات الألوان لكل مركز + المحددات */
function ckRules(fam, cls, ck, fid) { const F = CK_FAM[fam], out = [], R = `.${cls}`;
  const block = (sel, v, rank) => { const rs = []; const tx = (role, s) => { const x = v[role]; if (!x || !ckStops(x).length) return; const css = ckCSS(x); const g = ckStops(x).length > 1;
      rs.push(`${s}{${g ? `background:${css}!important;-webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent!important` : `color:${css}!important;-webkit-text-fill-color:${css}!important`}}`);
      if (role === "icon") rs.push(`${s.split(",").map((q) => q + " svg," + q + " svg *").join(",")}{fill:${rgba(ckStops(x)[0], x.a ?? 1)}!important;color:${rgba(ckStops(x)[0], x.a ?? 1)}!important}`); };
    const map = (role, s, key) => { const x = v[role]; if (!x || !ckStops(x).length || !s) return; rs.push(`${s.split(",").map((q) => sel + " " + q).join(",")}{filter:url(#${fid}-${key})!important}`); };
    tx("name", F.name.split(",").map((q) => sel + " " + q).join(","));
    tx(v.__val, F.val.split(",").map((q) => sel + " " + q).join(","));
    tx("rank", F.rank.split(",").map((q) => sel + " " + q).join(","));
    tx("icon", F.icon.split(",").map((q) => sel + " " + q).join(","));
    const mat = v.glass && ckStops(v.glass).length ? "glass" : v.bg && ckStops(v.bg).length ? "bg" : "";
    if (mat) { if (F.mat) rs.push(`${F.mat.split(",").map((q) => sel + " " + q).join(",")}{filter:url(#${fid}-mat)!important}`); else rs.push(`${sel}{--ckf-mat:url(#${fid}-mat)}`);
      if (mat === "glass" && v.bg && ckStops(v.bg).length) rs.push(`${F.mat ? sel : sel + ">.ck-m"}{background-color:${ckCSS(v.bg).startsWith("linear") ? "transparent" : ckCSS(v.bg)}}`); }
    map("avBorder", F.avBorder, "avBorder"); map("ring", F.ring, "ring"); map("crown", F.crown, "crown"); map("deco", F.deco, "deco"); map("line", F.line, "line"); map("fx", F.fx, "fx");
    if (v.fx && ckStops(v.fx).length && F.accent) rs.push(`${sel}{${F.accent}:${rgba(ckStops(v.fx)[0], 1)}!important}`);
    if (v.edge && ckStops(v.edge).length) { const c = rgba(ckStops(v.edge)[0], v.edge.a ?? 1); rs.push(F.split || F.mat ? `${F.mat ? sel : sel + ">.ck-m"}{outline:${Math.max(1, +ck.edgeW || 2)}px solid ${c};outline-offset:-${Math.max(1, +ck.edgeW || 2)}px}` : `${sel}{outline:2px solid ${c}}`); }
    if (v.glow && ckStops(v.glow).length) { const c = rgba(ckStops(v.glow)[0], v.glow.a ?? 1), k = Math.max(0, Math.min(3, ck.glowK == null ? 1 : +ck.glowK));
      rs.push(`${[F.name, F.val, F.rank].join(",").split(",").map((q) => sel + " " + q).join(",")}{text-shadow:0 0 ${(6 * k).toFixed(1)}px ${c},0 0 ${(16 * k).toFixed(1)}px ${c}!important}`);
      rs.push(`${F.mat ? sel + " " + F.mat.split(",")[0] : sel + ">.ck-m"}{box-shadow:0 0 ${(18 * k).toFixed(1)}px ${c}}`); }
    return rs.join("\n"); };
  const all = { ...(ck.all || {}) }; all.__val = ck.__val; out.push(block(`${R} ${F.item}`, all, 0));
  for (let n = 1; n <= 5; n++) { const r = ck.r && ck.r[n]; if (!r || !Object.keys(r).some((k) => ckStops(r[k]).length)) continue; const v = { ...r, __val: ck.__val }; out.push(block(`${R} ${F.rk(n)}`, v, n).replaceAll(`#${fid}-`, `#${fid}r${n}-`)); }
  return out.join("\n"); }

/** يطبق ألوان w.ck على عرض (View) — يُستدعى بعد كل apply */
export function ckApply(view) {
  const el = view && view.el, w = view && view.w; if (!el || !w) return;
  const doc = el.ownerDocument; const bgA = w.rkBgA != null && w.rkBgA !== "" && +w.rkBgA < 1 ? Math.max(0, +w.rkBgA) : null; const on = ckActive(w.ck) || bgA != null;
  const cls = "ck-w-" + String(w.id).replace(/[^\w-]/g, "_");
  if (!on) { if (view.__ck) { el.classList.remove("ck-on", "ck-mat", cls); view.__ck.st && view.__ck.st.remove(); view.__ck.mo && view.__ck.mo.disconnect(); el.querySelectorAll(".ck-m").forEach((x) => x.remove()); view.__ck = null; } return; }
  const fam = ckFamily(el); if (!fam) return;
  ckBase(doc); const F = CK_FAM[fam];
  if (F.split) ckSplitCSS(doc, fam);
  const ck = { ...(w.ck || {}), __val: w.rkSrc === "likes" || w.type === "likes" || w.lbSrc === "likes" || (w.l7Src || w.rkSrc) === "likes" ? "likeV" : "giftV" };
  // إذا اختار لوناً لعداد واحد فقط يُطبق على العدادين
  const pickVal = (o) => { if (!o) return o; const x = { ...o }; if (!ckStops(x[ck.__val]).length) x[ck.__val] = ckStops(x.likeV).length ? x.likeV : x.giftV; return x; };
  ck.all = pickVal(ck.all); if (ck.r) { const r = {}; for (const k of Object.keys(ck.r)) r[k] = pickVal(ck.r[k]); ck.r = r; }
  const fid = "ckf-" + String(w.id).replace(/[^\w-]/g, "_");
  const mk = (pre, v) => { const mat = v.glass && ckStops(v.glass).length ? v.glass : v.bg; ckFilter(doc, `${pre}-mat`, mat || {}); for (const k of ["avBorder", "ring", "crown", "deco", "line", "fx"]) ckFilter(doc, `${pre}-${k}`, v[k] || {}); };
  mk(fid, ck.all || {}); for (let n = 1; n <= 5; n++) mk(`${fid}r${n}`, (ck.r && ck.r[n]) || {});
  el.classList.add("ck-on", cls); el.classList.toggle("ck-mat", !!F.split);
  const css = ckRules(fam, cls, { all: {}, r: {}, ...ck }, fid) + (bgA != null ? `\n.${cls} ${F.mat ? F.mat : (F.splitItem || F.item) + ">.ck-m"}{opacity:${bgA}}` : "");
  const S = view.__ck || (view.__ck = {}); if (!S.st || !S.st.isConnected) { S.st = doc.createElement("style"); S.st.className = "b6o6-ck-w"; doc.head.appendChild(S.st); }
  if (S.css !== css) { S.css = css; S.st.textContent = css; }
  if (F.split) { const decor = () => { S.raf = 0; const items = el.querySelectorAll(F.splitItem || F.item); for (const it of items) if (!(it.firstElementChild && it.firstElementChild.classList.contains("ck-m"))) { const m = doc.createElement("i"); m.className = "ck-m"; m.setAttribute("aria-hidden", "true"); it.prepend(m); } };
    decor(); if (!S.mo && typeof MutationObserver !== "undefined") { S.mo = new MutationObserver(() => { if (!S.raf) { S.raf = 1; Promise.resolve().then(decor); } }); S.mo.observe(el, { childList: true, subtree: true }); } }
}
// ربط مركزي: كل عرض بعد apply يمر على نظام الألوان (لا حاجة لتعديل كل تصميم)
const ckOrigApply = View.prototype.apply;
if (!View.prototype.__ckWrapped) { View.prototype.__ckWrapped = true; View.prototype.apply = function (w, init) { const r = ckOrigApply.call(this, w, init); try { ckApply(this); } catch (_) {} return r; }; }
