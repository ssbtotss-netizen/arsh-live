// B6O6 STUDIO V32 — قياس دقة الألوان (ΔE) لمسار البث الكامل: لوحة ألوان معروفة ← الالتقاط ← الدمج ← الترميز ← فك الترميز كمشغّل حقيقي
"use strict";
const COLORS = [[220, 40, 40], [40, 190, 60], [40, 70, 220], [255, 200, 0], [0, 200, 220], [200, 60, 200], [232, 180, 150], [255, 140, 0], [128, 128, 128], [20, 20, 20], [5, 5, 5], [250, 250, 250]];
const NAMES = ["أحمر", "أخضر", "أزرق", "أصفر", "سماوي", "بنفسجي", "لون البشرة", "برتقالي", "رمادي", "ظل غامق", "أسود تقريباً", "أبيض تقريباً"];
// اللوحة 960×540: 4 أعمدة × 3 صفوف، كل خانة 200×140، تبدأ (40,30)، فراغ 30
const cell = (i) => ({ x: 40 + (i % 4) * 230, y: 30 + Math.floor(i / 4) * 170, w: 200, h: 140 });
function chartHtml() { return `<!doctype html><html><head><title>B6O6 Color Chart</title><style>html,body{margin:0;width:960px;height:540px;overflow:hidden;background:#3a3a3a}i{position:absolute;display:block}b{position:absolute;left:40px;top:528px;font:10px sans-serif;color:#fff}</style></head><body>${COLORS.map((c, i) => { const r = cell(i); return `<i style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;background:rgb(${c})"></i>`; }).join("")}</body></html>`; }
// sRGB → Lab (D65) → ΔE76
function lab(c) { const f = (v) => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; const [r, g, b] = c.map(f);
  const X = (r * .4124 + g * .3576 + b * .1805) / .95047, Y = r * .2126 + g * .7152 + b * .0722, Z = (r * .0193 + g * .1192 + b * .9505) / 1.08883, t = (v) => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
  return [116 * t(Y) - 16, 500 * (t(X) - t(Y)), 200 * (t(Y) - t(Z))]; }
const dE = (a, b) => { const A = lab(a), B = lab(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
/** يقيس الخانات من صورة RGB/BGRA بحجم W×H (اللوحة ممتدة على كامل الصورة) */
function measure(buf, W, H, bpp, bgr) { const sx = W / 960, sy = H / 540, res = [];
  COLORS.forEach((ref, i) => { const r = cell(i), cx = Math.round((r.x + r.w / 2) * sx), cy = Math.round((r.y + r.h / 2) * sy), R = Math.round(25 * Math.min(sx, sy)); let s = [0, 0, 0], n = 0;
    for (let y = cy - R; y < cy + R; y++) for (let x = cx - R; x < cx + R; x++) { const o = (y * W + x) * bpp; s[0] += buf[o + (bgr ? 2 : 0)]; s[1] += buf[o + 1]; s[2] += buf[o + (bgr ? 0 : 2)]; n++; }
    const got = s.map((v) => Math.round(v / n)); res.push({ name: NAMES[i], ref, got, dE: +dE(ref, got).toFixed(2) }); });
  const d = res.map((x) => x.dE); return { mean: +(d.reduce((a, b) => a + b, 0) / d.length).toFixed(2), max: +Math.max(...d).toFixed(2), patches: res }; }
module.exports = { COLORS, NAMES, chartHtml, measure, dE, cell };
