// ====== V8 — WOW Effects: مؤثر سينمائي قصير وفخم عند الأحداث المميزة ثم يعود البث لوضعه ======
// يعمل كعنصر «kit» بنوع wow. الاحتساب منفصل: هذا العنصر يقرأ الأحداث فقط ولا يغيّر أي بيانات.
import { View } from "./view.js";
import { esc, avatar } from "./defs.js";

export const WOW_EVENTS = {
  top: { label: "متصدر جديد في قائمة التكبيس أو الداعمين", icon: "👑" },
  gift: { label: "هدية تيك توك مرتفعة القيمة", icon: "🎁" },
  don: { label: "دعم مالي كبير (دونيشن)", icon: "💸" },
  likes: { label: "تجاوز هدف التكبيس", icon: "❤️" },
  dong: { label: "اكتمال هدف الدعم المالي للجلسة", icon: "🎯" },
};
export const WOW_FX = { crown: "تتويج ذهبي", diamonds: "انفجار ألماسي", flare: "وهج سينمائي", wings: "أجنحة ملكية", shock: "موجة طاقة" };
export const WOW_SOUNDS = { none: "بدون صوت", chime: "رنين فاخر", fanfare: "فانفار التتويج", boom: "ضربة سينمائية" };
export const WOW_DEFAULTS = {
  color: "#f2c443", wowDur: 4.5, wowSnd: "chime", wowVol: 0.6, wowFull: false,
  wowTop: true, wowTopFx: "crown", wowGift: true, wowGiftMin: 1000, wowGiftFx: "diamonds",
  wowDon: true, wowDonMin: 50, wowDonFx: "flare", wowLikes: true, wowLikesStep: 10000, wowLikesFx: "shock",
  wowDong: false, wowDongTarget: 500, wowDongFx: "wings",
};
const wowFmt = (n) => { n = +n || 0; return n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M" : n >= 1e4 ? (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K" : Math.round(n).toLocaleString("en-US"); };

let wowAC = null;
/** أصوات مركّبة داخل المتصفح (بدون ملفات خارجية) */
export function wowSound(kind, vol) {
  if (!kind || kind === "none" || typeof window === "undefined") return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    wowAC = wowAC || new AC(); const ac = wowAC, t0 = ac.currentTime + 0.02, out = ac.createGain(); out.gain.value = Math.max(0, Math.min(1, +vol || 0.6)) * 0.5; out.connect(ac.destination);
    const tone = (f, t, d, type, g) => { const o = ac.createOscillator(), e = ac.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, t); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g || 0.6, t + 0.02); e.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(e); e.connect(out); o.start(t); o.stop(t + d + 0.05); return o; };
    if (kind === "chime") [1318.5, 1760, 2093, 2637].forEach((f, i) => tone(f, t0 + i * 0.09, 1.1, "sine", 0.35));
    else if (kind === "fanfare") { [[523.3, 0], [659.3, 0.14], [784, 0.28], [1046.5, 0.42]].forEach(([f, d]) => { tone(f, t0 + d, 0.5, "triangle", 0.4); tone(f * 2, t0 + d, 0.35, "sine", 0.12); }); tone(1046.5, t0 + 0.56, 1.2, "triangle", 0.45); }
    else if (kind === "boom") { const o = tone(160, t0, 1.4, "sine", 0.9); o.frequency.exponentialRampToValueAtTime(38, t0 + 1.2); tone(2093, t0 + 0.05, 0.9, "sine", 0.15); }
  } catch (_) {}
}
function wowFeathers(cls) {
  let s = ""; for (let k = 0; k < 7; k++) { const a = ((-168 + k * 13) * Math.PI) / 180, L = 54 - k * 4.2, w = 6.2 - k * 0.35, rx = 58, ry = 44; const tx = rx + Math.cos(a) * L, ty = ry + Math.sin(a) * L, nx = -Math.sin(a) * w, ny = Math.cos(a) * w, mx = rx + Math.cos(a) * L * 0.55, my = ry + Math.sin(a) * L * 0.55; s += `<path d="M${rx} ${ry}Q${(mx + nx).toFixed(1)} ${(my + ny).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}Q${(mx - nx).toFixed(1)} ${(my - ny).toFixed(1)} ${rx} ${ry}z" fill="url(#wowwg)" stroke="#6b4708" stroke-width=".4"/>`; }
  return `<svg class="${cls}" viewBox="0 0 60 50"><defs><linearGradient id="wowwg" x1="1" x2="0" y1="1" y2="0"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="var(--wc)"/><stop offset="1" stop-color="#8a5a06"/></linearGradient></defs>${cls.includes("-r") ? `<g transform="translate(60 0) scale(-1 1)">${s}</g>` : s}</svg>`;
}
export const WOW_LAYERS = {
  crown: () => `<i class="wow-rays"></i><svg class="wow-crown" viewBox="0 0 40 28"><path d="M4 22L2 7l9 7 9-12 9 12 9-7-2 15z" fill="var(--wc)" stroke="#5a3b05" stroke-width=".8"/><rect x="4" y="21" width="32" height="4.5" rx="1.5" fill="var(--wc)" stroke="#5a3b05" stroke-width=".7"/><circle cx="20" cy="14" r="2.4" fill="#e11d48"/></svg>${Array.from({ length: 18 }, (_, k) => `<i class="wow-pt" style="--a:${k * 20}deg;--d:${(k % 6) * 0.05}s"></i>`).join("")}`,
  diamonds: () => Array.from({ length: 22 }, (_, k) => `<i class="wow-dm" style="--a:${k * 16.4}deg;--r:${90 + (k % 4) * 30}px;--d:${(k % 5) * 0.04}s"></i>`).join("") + `<i class="wow-glow"></i>`,
  flare: () => `<i class="wow-flare"></i><i class="wow-flare wow-flare2"></i><i class="wow-glow"></i>`,
  wings: () => wowFeathers("wow-wing wow-wing-l") + wowFeathers("wow-wing wow-wing-r") + `<i class="wow-glow"></i>`,
  shock: () => `<i class="wow-ring"></i><i class="wow-ring" style="animation-delay:.18s"></i><i class="wow-ring" style="animation-delay:.36s"></i><i class="wow-glow"></i>`,
};
const WOW_CSS = `
.kit-wow{pointer-events:none;overflow:visible}
.kit-wow.wow-full{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:9999}
.wow-st{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;container-type:size}
.wow-fx{position:relative;width:min(92cqw,150cqh);aspect-ratio:2/1;display:flex;align-items:center;justify-content:center;--wc:#f2c443;animation:wowLife var(--wd,4.5s) cubic-bezier(.2,.8,.2,1) forwards;font-family:"Alexandria","IBM Plex Sans Arabic",sans-serif}
.wow-full .wow-fx::before{content:"";position:fixed;inset:0;background:radial-gradient(circle,rgba(0,0,0,.35),rgba(0,0,0,.7));animation:wowDim var(--wd,4.5s) ease forwards;z-index:-1}
@keyframes wowDim{0%,100%{opacity:0}10%,85%{opacity:1}}
@keyframes wowLife{0%{opacity:0;transform:scale(.6)}9%{opacity:1;transform:scale(1.06)}14%{transform:scale(1)}86%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.08)}}
.wow-card{position:relative;z-index:3;display:flex;flex-direction:column;align-items:center;gap:1.2cqh;text-align:center}
.wow-av{width:26cqh;height:26cqh;border-radius:50%;object-fit:cover;border:.9cqh solid var(--wc);box-shadow:0 0 4cqh var(--wc),0 0 0 .5cqh rgba(255,255,255,.7) inset;background:#111}
.wow-t{white-space:nowrap;font-weight:800;font-size:5.4cqh;color:var(--wc);letter-spacing:.2px;text-shadow:0 .4cqh 1.6cqh rgba(0,0,0,.7)}
.wow-n{font-weight:800;font-size:9cqh;color:#fff;-webkit-text-stroke:.5cqh rgba(0,0,0,.55);paint-order:stroke fill;text-shadow:0 0 3cqh var(--wc);max-width:90cqw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wow-v{font:800 6cqh/1 "Poppins","Alexandria",sans-serif;color:#fff;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--wc) 60%,#000),transparent);padding:.8cqh 6cqh;border-radius:99px}
.wow-fx>i,.wow-fx>svg{position:absolute;left:50%;top:42%;pointer-events:none}
.wow-rays{width:110cqh;height:110cqh;margin:-55cqh;border-radius:50%;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--wc) 70%,transparent) 0 5deg,transparent 5deg 18deg);-webkit-mask:radial-gradient(circle,#000 15%,transparent 68%);mask:radial-gradient(circle,#000 15%,transparent 68%);animation:wowSpin 6s linear infinite}
.wow-crown{width:24cqh;margin-left:-12cqh;margin-top:-40cqh;z-index:4;filter:drop-shadow(0 1cqh 1.5cqh rgba(0,0,0,.5));animation:wowCrown 1s cubic-bezier(.2,1.6,.4,1) .25s both}
@keyframes wowCrown{from{transform:translateY(-30cqh) scale(1.8);opacity:0}to{transform:none;opacity:1}}
.wow-pt{width:1.2cqh;height:1.2cqh;margin:-.6cqh;border-radius:50%;background:#fff3c4;box-shadow:0 0 1.5cqh var(--wc);animation:wowPt 1.6s ease-out var(--d) both}
@keyframes wowPt{from{transform:rotate(var(--a)) translateX(60cqh);opacity:0}30%{opacity:1}to{transform:rotate(calc(var(--a) + 60deg)) translateX(16cqh);opacity:0}}
.wow-dm{width:3cqh;height:3cqh;margin:-1.5cqh;background:linear-gradient(135deg,#fff,#9ad8ff 60%,#3b82f6);clip-path:polygon(50% 0,100% 40%,50% 100%,0 40%);filter:drop-shadow(0 0 1cqh #9ad8ff);animation:wowDm 1.4s cubic-bezier(.1,.8,.3,1) var(--d) both}
@keyframes wowDm{from{transform:rotate(var(--a)) translateX(0) scale(.3);opacity:0}20%{opacity:1}to{transform:rotate(var(--a)) translateX(var(--r)) rotate(180deg) scale(1);opacity:0}}
.wow-glow{width:70cqh;height:70cqh;margin:-35cqh;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--wc) 55%,transparent),transparent 65%);animation:wowGlow 2.2s ease-in-out infinite}
@keyframes wowGlow{50%{transform:scale(1.12);opacity:.75}}
.wow-flare{width:180cqh;height:.8cqh;margin:-.4cqh -90cqh;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--wc) 70%,#fff) 35%,#fff 50%,color-mix(in srgb,var(--wc) 70%,#fff) 65%,transparent);box-shadow:0 0 3cqh var(--wc);animation:wowFlare 1.6s cubic-bezier(.4,0,.2,1) both}
.wow-flare2{top:62%;animation-delay:.25s;height:.4cqh;opacity:.7}
@keyframes wowFlare{from{transform:scaleX(0);opacity:0}35%{transform:scaleX(1);opacity:1}to{transform:scaleX(1.2);opacity:.15}}
.wow-wing{width:62cqh;top:auto!important;bottom:50%;z-index:1;filter:drop-shadow(0 0 2cqh color-mix(in srgb,var(--wc) 60%,transparent))}
.wow-wing-l{margin-left:-70cqh;transform-origin:97% 88%;animation:wowWingL 1.2s cubic-bezier(.2,1.4,.4,1) both}
.wow-wing-r{margin-left:8cqh;transform-origin:3% 88%;animation:wowWingR 1.2s cubic-bezier(.2,1.4,.4,1) both}
@keyframes wowWingL{from{transform:rotate(40deg) scale(.3);opacity:0}to{transform:none;opacity:1}}
@keyframes wowWingR{from{transform:rotate(-40deg) scale(.3);opacity:0}to{transform:none;opacity:1}}
.wow-ring{width:40cqh;height:40cqh;margin:-20cqh;border-radius:50%;border:.8cqh solid var(--wc);box-shadow:0 0 3cqh var(--wc),inset 0 0 2cqh var(--wc);animation:wowRing 1.4s ease-out both}
@keyframes wowRing{from{transform:scale(.3);opacity:1}to{transform:scale(3.2);opacity:0}}
@keyframes wowSpin{to{transform:rotate(360deg)}}
.wow-fx .wow-card{animation:wowCard .8s cubic-bezier(.2,1.3,.4,1) .15s both}
@keyframes wowCard{from{transform:translateY(6cqh) scale(.85);opacity:0}to{transform:none;opacity:1}}
`;
let wowCssOn = false;
export function ensureWowCSS() { if (wowCssOn || typeof document === "undefined") return; wowCssOn = true; const s = document.createElement("style"); s.id = "b6o6-wow"; s.textContent = WOW_CSS; document.head.appendChild(s); }

Object.assign(View.prototype, {
  wowInit(o) { ensureWowCSS(); this.el.classList.toggle("wow-full", !!o.wowFull); this.el.insertAdjacentHTML("afterbegin", `<div class="wow-st"></div>`); this.kit.W = { q: [], busy: false, likes: 0, don: 0, top: {} }; },
  /** حدث حقيقي أو تجربة — يقرر هل يستحق مؤثر WOW */
  wowPush(ev, demo) {
    const K = this.kit, o = K.o, W = K.W; if (!W) return;
    const u = ev.user || {}, nm = String(ev.name || u.name || u.display_name || u.nickname || "").slice(0, 28), av = ev.avatar || u.avatar || u.profilePictureUrl || "";
    if (ev.type === "wowdemo") { const k = ev.kind || "top", D = { top: ["👑 متصدر جديد في التكبيس", "526K ❤"], gift: ["🎁 هدية أسد!", "29,999 كوينز"], don: ["💸 دعم كبير", "250 SAR"], likes: ["❤️ تجاوزنا 100K تكبيس", ""], dong: ["🎯 اكتمل هدف الدعم", "500 SAR"] }[k] || ["✨", ""]; return this.wowPlay(k, { t: D[0], n: ev.name || "نورة", av: ev.avatar || "", v: D[1] }); }
    if (ev.type === "gift" && o.wowGift) { const v = +ev.value || 0; if (v >= (+o.wowGiftMin || 1000) || (demo && v > 0)) this.wowPlay("gift", { t: `🎁 ${esc(ev.gift || "هدية")} قيمة عالية`, n: nm, av, v: wowFmt(v) + " كوينز" }); }
    if (ev.type === "donation" && (ev.verified || ev.test) && !ev.refunded) {
      const a = +ev.amount || 0, cur = String(ev.currency || "").toUpperCase();
      if (o.wowDon && a >= (+o.wowDonMin || 50)) this.wowPlay("don", { t: "💸 دعم كبير", n: ev.anonymous ? "داعم مجهول" : nm, av: ev.anonymous ? "" : av, v: `${wowFmt(a)} ${cur}` });
      if (o.wowDong) { const T = +o.wowDongTarget || 500, before = W.don; W.don += a; if (before < T && W.don >= T) this.wowPlay("dong", { t: "🎯 اكتمل هدف الدعم!", n: nm, av, v: `${wowFmt(T)} ${cur}` }); }
    }
    if (ev.type === "like" && o.wowLikes) { const S = Math.max(100, +o.wowLikesStep || 10000), b = Math.floor(W.likes / S); W.likes += Math.max(1, +ev.count || 1); const a = Math.floor(W.likes / S); if (a > b) this.wowPlay("likes", { t: `❤️ تجاوزنا ${wowFmt(a * S)} تكبيس`, n: nm, av, v: "" }); }
  },
  /** تغيّر المتصدر من بيانات البث الحقيقية */
  wowSync(src) {
    const K = this.kit, o = K && K.o, W = K && K.W; if (!W || !o.wowTop) return; const D = src && src.D; if (!D) return;
    for (const sc of ["likes", "gifts"]) {
      let top = null; for (const r of Object.values(D[sc] || {})) if (r && r.v > 0 && (!top || r.v > top.v)) top = r;
      if (!top) continue; const prev = W.top[sc]; W.top[sc] = top.k;
      if (prev && prev !== top.k) this.wowPlay("top", { t: `👑 متصدر جديد · ${sc === "likes" ? "التكبيس" : "الداعمين"}`, n: String(top.name || "").slice(0, 28), av: top.av || "", v: wowFmt(top.v) + (sc === "likes" ? " ❤" : " 🪙") });
    }
  },
  wowPlay(kind, p) {
    const W = this.kit.W; if (W.q.length >= 3) W.q.shift(); W.q.push({ kind, p }); if (!W.busy) this.wowNext();
  },
  wowNext() {
    const K = this.kit, W = K && K.W; if (!W) return; const it = W.q.shift(); if (!it) { W.busy = false; return; } W.busy = true;
    const o = K.o, fx = o["wow" + { top: "Top", gift: "Gift", don: "Don", likes: "Likes", dong: "Dong" }[it.kind] + "Fx"] || "crown", dur = Math.max(2, Math.min(15, +o.wowDur || 4.5));
    const st = this.el.querySelector(".wow-st"); if (!st) { W.busy = false; return; }
    const c = /^#[0-9a-f]{3,8}$/i.test(o.color || "") ? o.color : "#f2c443";
    const avs = it.p.av ? esc(it.p.av) : avatar(it.p.n || "?");
    st.innerHTML = `<div class="wow-fx wow-${fx}" style="--wc:${c};--wd:${dur}s">${(WOW_LAYERS[fx] || WOW_LAYERS.crown)()}<div class="wow-card"><img class="wow-av" src="${avs}" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${avatar(String(it.p.n || "?")).replace(/'/g, "%27")}'"><b class="wow-t">${it.p.t}</b>${it.p.n ? `<b class="wow-n">${esc(it.p.n)}</b>` : ""}${it.p.v ? `<span class="wow-v">${esc(it.p.v)}</span>` : ""}</div></div>`;
    if (!this.opts.mute && !this.opts.editor) wowSound(o.wowSnd || "chime", o.wowVol);
    clearTimeout(W.t); W.t = setTimeout(() => { st.innerHTML = ""; W.t = setTimeout(() => this.wowNext(), 350); }, dur * 1000);
  },
});
