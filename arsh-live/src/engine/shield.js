/* V27.2 — حالة حماية الدقائق الأخيرة بجانب مؤقت السابثون داخل البث (في زاوية العنصر نفسه حتى لا تنقص خارج الشاشة).
   تعتمد على s.shieldIn الذي يحسبه الخادم (نفس قرار المنع)، ولا تغطي أرقام المؤقت. */
import { View } from "./view.js";
import { esc } from "./defs.js";
import { shieldCfg } from "./clock.js";

const SHP = View.prototype, shOrigRefresh = SHP.refresh;
const SH_ICON = '<svg viewBox="0 0 24 24"><path d="M12 2.5 4.5 5.5v6c0 4.6 3.2 8.6 7.5 10 4.3-1.4 7.5-5.4 7.5-10v-6z" fill="currentColor" opacity=".22"/><path d="M12 2.5 4.5 5.5v6c0 4.6 3.2 8.6 7.5 10 4.3-1.4 7.5-5.4 7.5-10v-6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m8.6 12.2 2.4 2.4 4.6-4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const SH_STYLES = { badge: "أيقونة + كتابة", icon: "أيقونة درع فقط", text: "كتابة فقط", safe: "SAFE MODE", protected: "PROTECTED" };
export function shieldBadgeHTML(o) {
  const label = o.style === "safe" ? "SAFE MODE" : o.style === "protected" ? "PROTECTED" : (o.text || "الوقت محمي");
  return (o.style === "text" ? "" : `<i class="shb-i">${SH_ICON}</i>`) + (o.style === "icon" ? "" : `<b class="shb-t">${esc(label)}</b>`);
}
let shCss = false;
function shEnsureCSS() { if (shCss || typeof document === "undefined") return; shCss = true; const st = document.createElement("style"); st.id = "b6o6-shield"; st.textContent = SHIELD_CSS; document.head.appendChild(st) }
export const SHIELD_CSS = `
.shb{position:absolute;z-index:30;display:flex;align-items:center;gap:.35em;pointer-events:none;color:var(--shc,#e9c46a);font:700 calc(var(--shs,1)*clamp(10px,2.2vmin,20px))/1 "Alexandria","Cairo",sans-serif;white-space:nowrap;padding:.38em .7em;border-radius:999px;background:linear-gradient(180deg,#0b0f1acc,#05070dcc);border:1px solid color-mix(in srgb,var(--shc,#e9c46a) 55%,transparent);box-shadow:0 0 18px -4px var(--shc,#e9c46a);opacity:0;transform:scale(.8);transition:opacity .35s,transform .35s}
.shb.on{opacity:1;transform:scale(1)}
.shb-i{display:block;width:1.25em;height:1.25em}.shb-i svg{width:100%;height:100%;display:block}
.shb-t{letter-spacing:.02em;text-shadow:0 1px 0 #0008}
.shb[data-st=icon]{padding:.3em;border-radius:50%}
.shb[data-pos=right]{right:6px;top:6px}.shb[data-pos=left]{left:6px;top:6px}.shb[data-pos=top]{left:50%;top:6px;translate:-50% 0}.shb[data-pos=bottom]{left:50%;bottom:6px;translate:-50% 0}
.shb.on[data-anim=gold] .shb-i,.shb.on[data-anim=silver] .shb-i{animation:shbPulse 2.4s ease-in-out infinite}
.shb.on[data-anim=gold]{background-image:linear-gradient(110deg,transparent 30%,#fff3 45%,transparent 60%),linear-gradient(180deg,#0b0f1acc,#05070dcc);background-size:250% 100%,100% 100%;animation:shbSheen 3.2s linear infinite}
.shb.on[data-anim=silver]{--shc:#dfe6f2;background-image:linear-gradient(110deg,transparent 30%,#ffffff40 45%,transparent 60%),linear-gradient(180deg,#0b0f1acc,#05070dcc);background-size:250% 100%,100% 100%;animation:shbSheen 3.6s linear infinite}
@keyframes shbPulse{50%{filter:drop-shadow(0 0 6px var(--shc,#e9c46a));transform:scale(1.08)}}
@keyframes shbSheen{from{background-position:150% 0,0 0}to{background-position:-100% 0,0 0}}
@media (prefers-reduced-motion:reduce){.shb,.shb *{animation:none!important}}
.rb-row.rb-lk{opacity:.62;filter:saturate(.5)}.rb-row.rb-shield{--rc:#e9c46a}
`;
/** تحديث شارة الحماية لعنصر السابثون */
SHP.shieldBadge = function (src) {
  const w = this.w; if (w.type !== "subathon" || !this.el) return;
  const s = src && src.C && src.C.subathon; if (!s) return;
  const c = shieldCfg(s), o = Object.assign({}, c.ov, w.shieldOv || {}), show = o.show !== false && w.shieldBadge !== false && c.on;
  let b = this.shb;
  if (!show) { if (b) { b.remove(); this.shb = null } return }
  shEnsureCSS();
  if (!b || !b.isConnected) { b = this.shb = document.createElement("div"); b.className = "shb"; this.el.appendChild(b); if (getComputedStyle(this.el).position === "static") this.el.style.position = "relative" }
  const sig = JSON.stringify(o); if (b.dataset.sig !== sig) { b.dataset.sig = sig; b.innerHTML = shieldBadgeHTML(o); b.dataset.st = o.style; b.dataset.pos = o.pos; b.dataset.anim = o.anim; b.style.setProperty("--shc", o.color); b.style.setProperty("--shs", String(o.size || 1)) }
  b.classList.toggle("on", !!s.shieldIn);
};
SHP.refresh = function (src, silent) { const r = shOrigRefresh.call(this, src, silent); try { if (this.w && this.w.type === "subathon") this.shieldBadge(src) } catch (e) { } return r };
