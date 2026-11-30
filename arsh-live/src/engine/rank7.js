// ====== V7/V8 داخل عنصر «rank»: تصاميم Fantastic Luxury/Exclusive المعتمدة ======
// يعمل عندما يكون w.rkD معرف تصميم من L7_BY_ID. البيانات من rkRows (نفس مصادر V5)، والمؤثرات منفصلة عن الاحتساب.
import { View } from "./view.js";
import { avatar } from "./defs.js";
import { L7_BY_ID, l7Mount, l7DemoAvatar } from "./lux7.js";
import { rkRows, rkDemoRows } from "./rank.js";

/** هل التصميم من مكتبة V7/V8؟ */
export function rkIsL7(w) { return !!(w && w.rkD && L7_BY_ID[w.rkD]); }
/** بيانات تجريبية بصور شخصية مرسومة (بدل دوائر الحروف) */
function l7DemoRows(src, n) { return rkDemoRows(src, n).map((r, i) => ({ ...r, av: l7DemoAvatar(i) })); }
const L7_ROW_H = 72, L7_PAD = 34, L7_NAT_W = 432;
/** خيارات المحرك من إعدادات العنصر */
export function l7OptsOf(w) {
  const c = (x) => (/^#[0-9a-f]{3,8}$/i.test(x || "") ? x : "");
  const H = w.l7Hide && typeof w.l7Hide === "object" ? w.l7Hide : {};
  const src = w.rkSrc || "likes";
  return {
    design: w.rkD, n: [3, 5, 10].includes(+w.rkN) ? +w.rkN : Math.max(1, Math.min(10, +w.rkN || 5)),
    mirror: !!w.l7Mir, icon: src === "likes" ? "heart" : src === "gifts" || src === "lastgift" || src === "weekgift" ? "gift" : "coin",
    fx: w.l7Fx || undefined, frame: w.l7Frame || undefined, orn: w.l7Orn || undefined,
    hide: { rib: !!H.rib, orn: !!H.orn, crown: !!H.crown, ul: !!H.ul, fx: !!H.fx, rk: !!H.rk, cnt: !!H.cnt },
    nameColor: c(w.rkNameC) || undefined, cntColor: c(w.rkValC) || undefined,
    font: w.l7Font ? `"${String(w.l7Font).replace(/["<>]/g, "")}",sans-serif` : undefined,
    stroke: w.l7Stk != null && w.l7Stk !== "" ? +w.l7Stk : undefined,
    fxOpacity: w.l7FxOp != null && w.l7FxOp !== "" ? +w.l7FxOp : undefined, ribOpacity: w.l7RibOp != null && w.l7RibOp !== "" ? +w.l7RibOp : undefined,
    gap: w.l7Gap != null && w.l7Gap !== "" ? Math.max(0, Math.min(40, +w.l7Gap)) : 6,
    nameSize: +w.rkNameS || 1, rankSize: +w.l7RkS || 1,
    lite: w.rkQ === "lite" || !!w.l7Lite, still: !!w.l7Still, speed: +w.l7Spd || 1,
    crown: w.l7Crown || undefined, crowns: Object.fromEntries([[1, w.l7Crown], [2, w.l7Crown2], [3, w.l7Crown3]].filter(([, v]) => v)),
    showPlus: w.l7Plus !== false, bigAt: +w.l7BigAt || (src === "don" ? 50 : 5000),
  };
}

Object.assign(View.prototype, {
  applyL7(w, W, H) {
    const e = this.el, ed = this.opts.editor, o = l7OptsOf(w);
    e.className = `wd rk l7w${ed ? " " + (w.locked ? "locked" : "") + (w.visible ? "" : " hid") + (this.opts.sel === w.id ? " sel" : "") : ""}`;
    if (!ed) e.style.display = w.visible === false ? "none" : "";
    const listH = o.n * (66 + o.gap) + L7_PAD;
    const sc = Math.max(0.2, Math.min(W / L7_NAT_W, H / listH) * (+w.rkScale || 1));
    const wrap = `<div class="l7w-in" style="position:absolute;inset:0;display:flex;align-items:flex-start;justify-content:${this.opts.pvCenter ? "center" : o.mirror ? "flex-start" : "flex-end"};${w.rkAlignV === "c" ? "align-items:center;" : ""}"></div>`;
    if (this.l7c) { try { this.l7c.destroy(); } catch (_) {} }
    e.innerHTML = wrap + (ed ? '<div class="rh"></div><div class="lockb">🔒</div>' : "");
    const host = e.querySelector(".l7w-in");
    this.l7c = l7Mount(host, { ...o, scale: sc, fallback: (n) => avatar(String(n || "?")) });
    const R = this.l7c.root;
    if (o.speed !== 1) R.style.setProperty("--l7sp", String(o.speed));
    R.classList.toggle("l7-off", !!o.still);
    this.l7 = { w, o, vals: new Map(), key: "" };
  },
  l7RowsNow(src) {
    const w = this.w, n = this.l7.o.n;
    if (this.rkDemoUntil > Date.now() || this.opts.rkDemo) return this.l7Demo || (this.l7Demo = l7DemoRows(w.rkSrc, n));
    return rkRows({ ...w, rkN: n }, src);
  },
  refreshL7(src, force) {
    const L = this.l7; if (!L || !this.l7c) return;
    const rows = this.l7RowsNow(src).slice(0, L.o.n);
    const key = rows.map((r) => r.k + ":" + r.v + ":" + (r.av || "")).join("|");
    if (key === L.key && !force) return; L.key = key;
    const list = rows.map((r) => ({ id: String(r.k), name: String(r.name || "").slice(0, 24), avatar: r.av || avatar(String(r.name || "?")), value: +r.v || 0 }));
    const host = this.el.querySelector(".l7w-in"); let em = host && host.querySelector(".l7-empty");
    if (!list.length) { if (host && !em) host.insertAdjacentHTML("beforeend", `<div class="l7-empty" style="position:absolute;inset:auto 0 auto 0;top:40%;text-align:center;font:700 22px Alexandria,sans-serif;color:#fff;opacity:.75;text-shadow:0 2px 6px #000">بانتظار أول تفاعل</div>`); }
    else if (em) em.remove();
    // الاحتساب أولاً (تحديث دون إعادة بناء)، ثم المؤثرات منفصلة
    this.l7c.update(list);
    const kind = (this.w.rkSrc || "likes") === "likes" ? "tap" : "support";
    for (const r of list) { const old = L.vals.get(r.id); if (old != null && r.value > old && !L.o.still) this.l7c.fx(r.id, { kind, amount: r.value - old }); L.vals.set(r.id, r.value); }
  },
  /** تجربة تغيّر المراكز / وصول دعم — بيانات تجريبية فقط، لا تمس البث */
  l7TestShuffle() {
    this.rkDemoUntil = Date.now() + 15000; const n = this.l7.o.n;
    const base = this.l7Demo || (this.l7Demo = l7DemoRows(this.w.rkSrc, n));
    const last = base[base.length - 1]; if (!last) return;
    this.l7Demo = base.map((r) => (r === last ? { ...r, v: base[0].v + Math.max(1, Math.round(base[0].v * 0.08)) } : r));
    this.refreshL7(null, true);
  },
  l7TestSupport() {
    this.rkDemoUntil = Date.now() + 15000; const n = this.l7.o.n;
    const base = this.l7Demo || (this.l7Demo = l7DemoRows(this.w.rkSrc, n));
    if (!this.l7.key) this.refreshL7(null, true);
    const i = Math.min(base.length - 1, 2), add = (this.w.rkSrc || "likes") === "likes" ? 300 : 1000;
    this.l7Demo = base.map((r, k) => (k === i ? { ...r, v: r.v + add } : r));
    this.refreshL7(null, true);
  },
});
