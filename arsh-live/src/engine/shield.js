/* V27.2 — حالة حماية الدقائق الأخيرة بجانب مؤقت السابثون داخل البث (في زاوية العنصر نفسه حتى لا تنقص خارج الشاشة).
   تعتمد على s.shieldIn الذي يحسبه الخادم (نفس قرار المنع)، ولا تغطي أرقام المؤقت. */
import { View } from "./view.js";
import { esc } from "./defs.js";
import { shieldCfg } from "./clock.js";

const SHP = View.prototype, shOrigRefresh = SHP.refresh;
const SH_ICON = '<svg viewBox="0 0 24 24"><path d="M12 2.5 4.5 5.5v6c0 4.6 3.2 8.6 7.5 10 4.3-1.4 7.5-5.4 7.5-10v-6z" fill="currentColor" opacity=".22"/><path d="M12 2.5 4.5 5.5v6c0 4.6 3.2 8.6 7.5 10 4.3-1.4 7.5-5.4 7.5-10v-6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m8.6 12.2 2.4 2.4 4.6-4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SH_LOCK = '<svg viewBox="0 0 24 24"><defs><linearGradient id="shlk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="currentColor"/><stop offset="1" stop-color="#fff" stop-opacity=".55"/></linearGradient></defs><path d="M7.5 10V7.6a4.5 4.5 0 0 1 9 0V10" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M5.5 10h13l-1 10.5h-11z" fill="url(#shlk)" opacity=".9"/><path d="M5.5 10h13l-1 10.5h-11zM12 10l-3.2 10.5M12 10l3.2 10.5M5.9 14.6h12.2" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".8"/></svg>';
const SH_METAL = '<svg viewBox="0 0 24 24"><defs><linearGradient id="shmt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="currentColor"/><stop offset=".6" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="currentColor"/></linearGradient></defs><path d="M12 2 4 5.2v6.3c0 4.9 3.4 9.1 8 10.5 4.6-1.4 8-5.6 8-10.5V5.2z" fill="url(#shmt)"/><path d="M12 4.3 6.2 6.6v4.9c0 3.7 2.5 6.9 5.8 8.1 3.3-1.2 5.8-4.4 5.8-8.1V6.6z" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".9"/><path d="m8.8 11.9 2.2 2.2 4.3-4.5" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/** الأشكال المعروضة للاختيار (الأشكال القديمة badge/icon/text تبقى تعمل لمن اختارها سابقاً) */
export const SH_STYLES = { silver: "درع فضي متحرك", gold: "درع ذهبي معدني", crystal: "قفل كريستالي", line: "خط حماية متحرك", clear: "«الوقت محمي» شفافة", noreduce: "ممنوع الإنقاص", protected: "PROTECTED", safe: "SAFE MODE" };
export const SH_STYLE_COLOR = { silver: "#dfe6f2", gold: "#e9c46a", crystal: "#9fe3ff", line: "#e9c46a", clear: "#ffffff", noreduce: "#ff6b81", protected: "#e9c46a", safe: "#5eead4" };
export function shieldBadgeHTML(o) {
  const st = o.style || "badge";
  if (st === "line") return `<i class="shb-ln"></i>`;
  const label = st === "safe" ? "SAFE MODE" : st === "protected" ? "PROTECTED" : st === "noreduce" ? "ممنوع الإنقاص" : (o.text || "الوقت محمي");
  const icon = st === "crystal" ? SH_LOCK : (st === "silver" || st === "gold") ? SH_METAL : SH_ICON;
  const noIcon = st === "text" || st === "clear" || st === "noreduce";
  return (noIcon ? "" : `<i class="shb-i">${icon}</i>`) + (st === "icon" ? "" : `<b class="shb-t">${esc(label)}</b>`);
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
.shb[data-st=silver],.shb[data-st=gold]{background-image:linear-gradient(110deg,transparent 30%,#ffffff38 45%,transparent 60%),linear-gradient(180deg,#141821e6,#05070de6);background-size:250% 100%,100% 100%;border-color:color-mix(in srgb,var(--shc) 70%,#fff 10%);animation:shbSheen 3.4s linear infinite}
.shb[data-st=silver] .shb-t,.shb[data-st=gold] .shb-t{background:linear-gradient(180deg,#fff,var(--shc) 55%,color-mix(in srgb,var(--shc) 55%,#000));-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 1px 0 #0009)}
.shb.on[data-st=silver] .shb-i,.shb.on[data-st=gold] .shb-i{animation:shbPulse 2.6s ease-in-out infinite}
.shb[data-st=crystal]{background:linear-gradient(160deg,color-mix(in srgb,var(--shc) 22%,transparent),#0a1220cc 60%);backdrop-filter:blur(6px);border-color:color-mix(in srgb,var(--shc) 75%,#fff 20%);box-shadow:0 0 22px -4px var(--shc),inset 0 1px 0 #ffffff55}
.shb.on[data-st=crystal] .shb-i{animation:shbGlint 2.8s ease-in-out infinite}
.shb[data-st=clear],.shb[data-st=noreduce]{background:none;border:0;box-shadow:none;padding:.1em .2em;text-shadow:0 0 10px var(--shc),0 2px 2px #000a}
.shb[data-st=clear] .shb-t{opacity:.88;letter-spacing:.04em}
.shb[data-st=noreduce]{font-weight:800}
.shb[data-st=protected],.shb[data-st=safe]{letter-spacing:.14em;font-family:"Oswald","Orbitron","Alexandria",sans-serif}
.shb[data-st=line]{left:6%!important;right:6%!important;top:auto!important;bottom:2px!important;translate:none!important;padding:0;height:calc(var(--shs,1)*4px);border-radius:9px;border:0;background:color-mix(in srgb,var(--shc) 35%,transparent);box-shadow:0 0 12px -2px var(--shc);overflow:hidden}
.shb-ln{position:absolute;inset:0;background:linear-gradient(90deg,transparent,var(--shc),#fff,var(--shc),transparent);background-size:40% 100%;background-repeat:no-repeat;animation:shbRun 2.2s linear infinite}
.shb.on[data-anim=none],.shb.on[data-anim=none] *{animation:none!important}
@keyframes shbGlint{0%,100%{filter:drop-shadow(0 0 2px var(--shc))}50%{filter:drop-shadow(0 0 9px #fff) brightness(1.25)}}
@keyframes shbRun{from{background-position:-60% 0}to{background-position:160% 0}}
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
