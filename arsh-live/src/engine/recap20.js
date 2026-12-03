// ====== V20 — Fantastic Stream Recap & Appreciation Studio: محرك البوستر (Canvas) ======
// يرسم بوستر نهاية البث من تقرير الجلسة الحقيقي (buildReport) — لا أرقام مخترعة: أي قسم بلا بيانات يُخفى.
// كل تصميم له تكوين مختلف (موضع الصورة، طريقة الدمج، خط الاسم، شكل القوائم، الخلفية) وليس تغيير ألوان فقط.
// الرسم على Canvas حتى يكون ملف PNG/JPG المُصدَّر مطابقاً تماماً للمعاينة (خطوط عربية، صور، خلفيات).

export const RC_SIZES = [["tiktok", "ستوري تيك توك", 1080, 1920], ["insta", "ستوري إنستقرام", 1080, 1920], ["snap", "سناب شات", 1080, 1920], ["portrait", "منشور إنستقرام عمودي", 1080, 1350], ["square", "منشور مربع", 1080, 1080], ["wide", "تصميم أفقي", 1920, 1080]];
export const RC_THANKS = ["شكراً لدعمكم", "أنتم سر النجاح", "شكراً لكل من كان معنا", "ما قصرتوا يا أساطير", "أبطال بث اليوم", "شكراً من القلب", "أنتم أساس هذا الإنجاز", "ليلة جميلة بوجودكم", "دعمكم يصنع الفرق"];
export const RC_FONTS = { amiri: "'Amiri'", cinzel: "'Cinzel','Amiri'", alex: "'Alexandria','Readex Pro'", readex: "'Readex Pro','Alexandria'", changa: "'Changa','Readex Pro'", plex: "'IBM Plex Sans Arabic','Readex Pro'", oswald: "'Oswald','Changa'" };
const rc_FB = ",system-ui,Tahoma,Arial,sans-serif,'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji'";
const rc_font = (w, px, f) => `${w} ${Math.round(px)}px ${RC_FONTS[f] || RC_FONTS.readex}${rc_FB}`;
const rc_num = (v) => Math.round(+v || 0).toLocaleString("en-US");
const rc_durTxt = (ms) => { const m = Math.round((ms || 0) / 60000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60; return [d ? d + " يوم" : "", h ? h + " ساعة" : "", mm ? mm + " دقيقة" : ""].filter(Boolean).join(" و ") || "أقل من دقيقة"; };
const rc_dateTxt = (t) => { try { return new Date(t).toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { year: "numeric", month: "long", day: "numeric" }); } catch (_) { return new Date(t).toISOString().slice(0, 10); } };

/* ---------- أدوات رسم ---------- */
function rc_rr(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
function rc_lg(x, x0, y0, x1, y1, stops) { const g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function rc_rg(x, cx, cy, r0, r1, stops) { const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function rc_seeded(s) { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function rc_fitText(x, txt, maxW, px, w, f, min = 0.5) { let s = px; x.font = rc_font(w, s, f); while (x.measureText(txt).width > maxW && s > px * min) { s *= 0.94; x.font = rc_font(w, s, f); } if (x.measureText(txt).width > maxW) { let t = txt; while (t.length > 2 && x.measureText(t + "…").width > maxW) t = t.slice(0, -1); return { t: t + "…", s }; } return { t: txt, s }; }
function rc_cover(x, img, X, Y, W, H, fx = 0.5, fy = 0.35, zoom = 1) { const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height; if (!iw || !ih) return; const sc = Math.max(W / iw, H / ih) * zoom, w = iw * sc, h = ih * sc; x.drawImage(img, X + (W - w) * fx, Y + (H - h) * fy, w, h); }

/* ---------- خلفيات فنية (إجرائية أصلية) ---------- */
const rc_BG = {
  marble(x, W, H, o) { const r = rc_seeded(o.seed || 7); x.fillStyle = rc_lg(x, 0, 0, W, H, [[0, o.c0], [0.55, o.c1], [1, o.c0]]); x.fillRect(0, 0, W, H);
    for (let k = 0; k < 9; k++) { let px = r() * W, py = -40; x.beginPath(); x.moveTo(px, py); const steps = 26; for (let i = 0; i < steps; i++) { px += (r() - 0.45) * W * 0.09; py += H / steps * (0.8 + r() * 0.5); x.lineTo(px, py); }
      x.strokeStyle = o.vein.replace("A", (0.12 + r() * 0.28).toFixed(2)); x.lineWidth = 0.6 + r() * (k < 3 ? 3.2 : 1.4); x.shadowColor = o.vein.replace("A", "0.5"); x.shadowBlur = k < 3 ? 14 : 4; x.stroke(); }
    x.shadowBlur = 0; x.fillStyle = rc_rg(x, W * 0.5, H * 0.18, 0, W * 0.95, [[0, "rgba(255,255,255,.06)"], [1, "rgba(0,0,0,.55)"]]); x.fillRect(0, 0, W, H); },
  silk(x, W, H, o) { x.fillStyle = rc_lg(x, 0, 0, 0, H, [[0, o.c0], [1, o.c1]]); x.fillRect(0, 0, W, H);
    for (let i = 0; i < 7; i++) { const y0 = H * (0.08 + i * 0.14), a = H * (0.06 + (i % 3) * 0.02); x.beginPath(); x.moveTo(-50, y0); x.bezierCurveTo(W * 0.3, y0 - a * 2, W * 0.6, y0 + a * 2.4, W + 50, y0 - a); x.lineTo(W + 50, y0 - a + H * 0.09); x.bezierCurveTo(W * 0.6, y0 + a * 2.4 + H * 0.09, W * 0.3, y0 - a * 2 + H * 0.11, -50, y0 + H * 0.1); x.closePath();
      x.fillStyle = rc_lg(x, 0, y0 - a, 0, y0 + H * 0.12, [[0, "rgba(0,0,0,0)"], [0.45, o.sheen.replace("A", (0.18 + (i % 2) * 0.12).toFixed(2))], [0.55, "rgba(255,255,255," + (0.05 + (i % 2) * 0.06) + ")"], [1, "rgba(0,0,0,0)"]]); x.fill(); }
    x.fillStyle = rc_rg(x, W / 2, H * 0.4, W * 0.2, W * 1.1, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.6)"]]); x.fillRect(0, 0, W, H); },
  brushed(x, W, H, o) { x.fillStyle = rc_lg(x, 0, 0, W, 0, [[0, o.c0], [0.3, o.c1], [0.55, o.c0], [0.8, o.c1], [1, o.c0]]); x.fillRect(0, 0, W, H); const r = rc_seeded(3);
    for (let i = 0; i < H; i += 2) { x.fillStyle = `rgba(255,255,255,${(r() * 0.05).toFixed(3)})`; x.fillRect(0, i, W, 1); }
    x.fillStyle = rc_lg(x, 0, 0, W, H, [[0, "rgba(255,255,255,.18)"], [0.4, "rgba(255,255,255,0)"], [0.6, "rgba(0,0,0,.15)"], [1, "rgba(0,0,0,.45)"]]); x.fillRect(0, 0, W, H); },
  crystal(x, W, H, o) { x.fillStyle = rc_lg(x, 0, 0, 0, H, [[0, o.c0], [1, o.c1]]); x.fillRect(0, 0, W, H); const r = rc_seeded(11);
    for (let i = 0; i < 46; i++) { const cx = r() * W, cy = H * (0.55 + r() * 0.5), s = W * (0.05 + r() * 0.16); x.beginPath(); const n = 5 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + r() * 0.5, rad = s * (0.5 + r() * 0.6); x.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 1.6); } x.closePath();
      x.fillStyle = rc_lg(x, cx - s, cy - s, cx + s, cy + s, [[0, o.hi.replace("A", (0.05 + r() * 0.25).toFixed(2))], [0.5, o.mid.replace("A", (0.1 + r() * 0.2).toFixed(2))], [1, "rgba(0,0,0,.25)"]]); x.fill(); x.strokeStyle = o.hi.replace("A", "0.35"); x.lineWidth = 1.2; x.stroke(); }
    for (let i = 0; i < 70; i++) { const px = r() * W, py = r() * H * 0.9, s = r() * 3 + 0.6; x.fillStyle = `rgba(255,255,255,${(0.3 + r() * 0.6).toFixed(2)})`; x.beginPath(); x.arc(px, py, s, 0, 7); x.fill(); } },
  velvet(x, W, H, o) { x.fillStyle = rc_rg(x, W * 0.5, H * 0.3, 0, H * 0.9, [[0, o.c1], [1, o.c0]]); x.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const cx = W * (i / 8); x.fillStyle = rc_lg(x, cx - W * 0.07, 0, cx + W * 0.07, 0, [[0, "rgba(0,0,0,0)"], [0.5, i % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.28)"], [1, "rgba(0,0,0,0)"]]); x.fillRect(cx - W * 0.07, 0, W * 0.14, H); }
    x.globalAlpha = 0.07; x.strokeStyle = o.gold; x.lineWidth = 2; for (let yy = 0; yy < H; yy += W * 0.16) for (let xx = (yy / (W * 0.16)) % 2 ? W * 0.08 : 0; xx < W; xx += W * 0.16) { x.beginPath(); x.ellipse(xx, yy, W * 0.035, W * 0.06, 0, 0, 7); x.stroke(); x.beginPath(); x.ellipse(xx, yy, W * 0.06, W * 0.035, 0, 0, 7); x.stroke(); } x.globalAlpha = 1; },
  waves(x, W, H, o) { x.fillStyle = rc_lg(x, 0, 0, 0, H, [[0, o.c0], [0.55, o.c1], [1, o.c2]]); x.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) { x.fillStyle = `rgba(160,210,255,${0.05 + i * 0.012})`; x.beginPath(); x.moveTo(W * (0.15 + i * 0.16), 0); x.lineTo(W * (0.05 + i * 0.16), H * 0.7); x.lineTo(W * (0.12 + i * 0.16), H * 0.7); x.lineTo(W * (0.2 + i * 0.16), 0); x.fill(); }
    for (let l = 0; l < 6; l++) { const y0 = H * (0.72 + l * 0.05); x.beginPath(); x.moveTo(0, H); for (let xx = 0; xx <= W + 20; xx += 20) x.lineTo(xx, y0 + Math.sin(xx / (W * 0.09) + l * 1.3) * H * 0.012 + Math.sin(xx / (W * 0.031) + l) * H * 0.004); x.lineTo(W, H); x.closePath();
      x.fillStyle = rc_lg(x, 0, y0 - H * 0.02, 0, H, [[0, `rgba(${o.wave},${0.28 + l * 0.08})`], [1, "rgba(0,8,20,.95)"]]); x.fill(); x.strokeStyle = `rgba(220,245,255,${0.35 - l * 0.04})`; x.lineWidth = 1.5; x.stroke(); } },
  pearl(x, W, H, o) { x.fillStyle = rc_lg(x, 0, 0, W, H, [[0, "#fbf7f1"], [0.5, "#efe6da"], [1, "#f8f2ea"]]); x.fillRect(0, 0, W, H); const r = rc_seeded(5);
    for (let k = 0; k < 7; k++) { let px = r() * W, py = -20; x.beginPath(); x.moveTo(px, py); for (let i = 0; i < 22; i++) { px += (r() - 0.5) * W * 0.08; py += H / 22; x.lineTo(px, py); } x.strokeStyle = k < 2 ? "rgba(196,154,72,.55)" : "rgba(120,110,100,.16)"; x.lineWidth = k < 2 ? 2.2 : 1; x.stroke(); }
    for (let i = 0; i < 28; i++) { const px = r() * W, py = r() < 0.5 ? r() * H * 0.12 : H * (0.9 + r() * 0.1), s = W * (0.008 + r() * 0.012); x.fillStyle = rc_rg(x, px - s * 0.3, py - s * 0.3, 0, s, [[0, "#fff"], [0.6, "#ece4dc"], [1, "#c9bdb0"]]); x.beginPath(); x.arc(px, py, s, 0, 7); x.fill(); } },
  tech(x, W, H, o) { x.fillStyle = rc_lg(x, 0, 0, W, H, [[0, "#05070d"], [0.5, "#0b1222"], [1, "#05070d"]]); x.fillRect(0, 0, W, H);
    x.strokeStyle = "rgba(0,229,255,.07)"; x.lineWidth = 1; const s = W * 0.045; for (let yy = 0; yy < H + s; yy += s * 0.87) for (let xx = (Math.round(yy / (s * 0.87)) % 2) * s / 2; xx < W + s; xx += s) { x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; x.lineTo(xx + Math.cos(a) * s * 0.5, yy + Math.sin(a) * s * 0.5); } x.closePath(); x.stroke(); }
    x.fillStyle = rc_lg(x, 0, 0, W, 0, [[0, "rgba(255,0,110,.0)"], [0.5, "rgba(255,0,110,.10)"], [1, "rgba(0,229,255,.0)"]]); x.save(); x.translate(W / 2, H * 0.55); x.rotate(-0.35); x.fillRect(-W, -H * 0.04, W * 2, H * 0.08); x.restore();
    x.fillStyle = rc_rg(x, W / 2, H * 0.25, 0, W, [[0, "rgba(0,229,255,.12)"], [1, "rgba(0,0,0,.5)"]]); x.fillRect(0, 0, W, H); },
  signature(x, W, H, o) { x.fillStyle = rc_lg(x, 0, 0, W, H, [[0, "#070a1c"], [0.5, "#150a33"], [1, "#0a0618"]]); x.fillRect(0, 0, W, H);
    const rib = (y, a, c1, c2, w) => { x.beginPath(); x.moveTo(-60, y); x.bezierCurveTo(W * 0.25, y - a, W * 0.7, y + a * 1.4, W + 60, y - a * 0.4); x.lineWidth = w; x.strokeStyle = rc_lg(x, 0, 0, W, 0, [[0, "rgba(0,0,0,0)"], [0.3, c1], [0.7, c2], [1, "rgba(0,0,0,0)"]]); x.shadowColor = c2; x.shadowBlur = w * 1.5; x.stroke(); x.shadowBlur = 0; };
    rib(H * 0.36, H * 0.08, "rgba(124,92,255,.55)", "rgba(255,45,111,.55)", H * 0.012); rib(H * 0.4, H * 0.06, "rgba(255,45,111,.3)", "rgba(124,92,255,.35)", H * 0.005); rib(H * 0.93, -H * 0.05, "rgba(124,92,255,.4)", "rgba(255,180,60,.35)", H * 0.007);
    x.fillStyle = rc_rg(x, W / 2, H * 0.2, 0, W, [[0, "rgba(124,92,255,.22)"], [1, "rgba(0,0,0,0)"]]); x.fillRect(0, 0, W, H); },
  butterflies(x, W, H, o) { x.fillStyle = rc_lg(x, 0, 0, W, H, [[0, "#1b1530"], [0.5, "#2b2148"], [1, "#130f24"]]); x.fillRect(0, 0, W, H); const r = rc_seeded(21);
    x.fillStyle = rc_rg(x, W * 0.5, H * 0.22, 0, W * 0.8, [[0, "rgba(210,190,255,.25)"], [1, "rgba(0,0,0,0)"]]); x.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const cx = r() < 0.5 ? r() * W * 0.22 + W * 0.02 : W * 0.76 + r() * W * 0.2, cy = H * (0.05 + r() * 0.5), s = W * (0.03 + r() * 0.04), rot = (r() - 0.5) * 0.9; bfly(x, cx, cy, s, rot, `rgba(${200 + Math.round(r() * 55)},${190 + Math.round(r() * 50)},255,${(0.35 + r() * 0.4).toFixed(2)})`); }
    for (let i = 0; i < 80; i++) { x.fillStyle = `rgba(255,255,255,${(r() * 0.5).toFixed(2)})`; x.beginPath(); x.arc(r() * W, r() * H, r() * 2.2, 0, 7); x.fill(); } },
};
/** فراشة كريستالية ناعمة (رسم متجهي أصلي) */
export function bfly(x, cx, cy, s, rot, col) { x.save(); x.translate(cx, cy); x.rotate(rot); x.globalCompositeOperation = "lighter";
  const wing = (sx, top) => { x.beginPath(); x.moveTo(0, 0); top ? x.bezierCurveTo(sx * s * 1.1, -s * 1.3, sx * s * 1.6, -s * 0.2, sx * s * 0.2, s * 0.1) : x.bezierCurveTo(sx * s * 0.9, s * 0.2, sx * s * 1.0, s * 1.1, sx * s * 0.1, s * 0.5); x.closePath(); x.fillStyle = rc_rg(x, sx * s * 0.5, top ? -s * 0.4 : s * 0.4, 0, s * 1.2, [[0, col], [1, "rgba(255,255,255,0)"]]); x.fill(); x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 0.8; x.stroke(); };
  wing(1, 1); wing(-1, 1); wing(1, 0); wing(-1, 0); x.globalCompositeOperation = "source-over"; x.fillStyle = "rgba(255,255,255,.7)"; x.fillRect(-s * 0.03, -s * 0.35, s * 0.06, s * 0.9); x.restore(); }

/* ---------- الخطوط الفنية للاسم ---------- */
const rc_NAME = {
  gold: (x, t, X, Y, s, f) => { x.font = rc_font(700, s, f); x.fillStyle = "rgba(0,0,0,.55)"; x.fillText(t, X, Y + s * 0.05); x.fillStyle = rc_lg(x, 0, Y - s * 0.8, 0, Y + s * 0.1, [[0, "#fff6d2"], [0.35, "#f6d27a"], [0.55, "#b8862a"], [0.6, "#7a520b"], [0.8, "#e8b947"], [1, "#fff3c4"]]); x.fillText(t, X, Y); },
  silver: (x, t, X, Y, s, f) => { x.font = rc_font(800, s, f); for (let i = 6; i > 0; i--) { x.fillStyle = `rgba(20,24,32,${0.12 + i * 0.05})`; x.fillText(t, X, Y + i * s * 0.012); } x.fillStyle = rc_lg(x, 0, Y - s * 0.8, 0, Y + s * 0.1, [[0, "#ffffff"], [0.4, "#dfe5ee"], [0.52, "#8e97ab"], [0.6, "#c9d0de"], [1, "#ffffff"]]); x.fillText(t, X, Y); },
  crystal: (x, t, X, Y, s, f) => { x.font = rc_font(700, s, f); x.shadowColor = "rgba(140,210,255,.9)"; x.shadowBlur = s * 0.25; x.fillStyle = rc_lg(x, X - s * 3, 0, X + s * 3, 0, [[0, "rgba(255,255,255,.95)"], [0.4, "rgba(170,225,255,.75)"], [0.6, "rgba(255,255,255,.9)"], [1, "rgba(200,190,255,.8)"]]); x.fillText(t, X, Y); x.shadowBlur = 0; x.lineWidth = Math.max(1, s * 0.02); x.strokeStyle = "rgba(255,255,255,.9)"; x.strokeText(t, X, Y); },
  royal: (x, t, X, Y, s, f) => { x.font = rc_font(700, s, "amiri"); x.fillStyle = "rgba(0,0,0,.5)"; x.fillText(t, X, Y + s * 0.04); x.fillStyle = rc_lg(x, 0, Y - s, 0, Y, [[0, "#fff1c4"], [0.5, "#e9b949"], [1, "#a8741a"]]); x.fillText(t, X, Y); },
  bold3d: (x, t, X, Y, s, f, c) => { x.font = rc_font(900, s, f || "changa"); for (let i = 8; i > 0; i--) { x.fillStyle = i > 6 ? "rgba(0,0,0,.6)" : (c && c.deep) || "#7a0d3a"; x.fillText(t, X + i * s * 0.008, Y + i * s * 0.01); } x.fillStyle = rc_lg(x, 0, Y - s * 0.8, 0, Y, [[0, "#ffffff"], [1, (c && c.top) || "#ffd1e2"]]); x.fillText(t, X, Y); },
  outline: (x, t, X, Y, s, f, c) => { x.font = rc_font(800, s, f); x.lineWidth = s * 0.035; x.strokeStyle = (c && c.line) || "#e8c46a"; x.strokeText(t, X, Y); x.fillStyle = "rgba(255,255,255,.06)"; x.fillText(t, X, Y); },
  plain: (x, t, X, Y, s, f, c) => { x.font = rc_font(800, s, f); x.fillStyle = (c && c.col) || "#fff"; x.fillText(t, X, Y); },
  neon: (x, t, X, Y, s, f) => { x.font = rc_font(900, s, f || "oswald"); x.shadowColor = "#00e5ff"; x.shadowBlur = s * 0.35; x.fillStyle = "#e9fdff"; x.fillText(t, X, Y); x.shadowColor = "#ff006e"; x.shadowBlur = s * 0.15; x.fillText(t, X, Y); x.shadowBlur = 0; },
  dark: (x, t, X, Y, s, f) => { x.font = rc_font(700, s, f); x.fillStyle = rc_lg(x, 0, Y - s, 0, Y, [[0, "#3a2a14"], [1, "#1c140a"]]); x.fillText(t, X, Y); },
  brand: (x, t, X, Y, s, f) => { x.font = rc_font(900, s, f); x.shadowColor = "rgba(255,45,111,.55)"; x.shadowBlur = s * 0.3; x.fillStyle = rc_lg(x, X - s * 3, 0, X + s * 3, 0, [[0, "#ffffff"], [0.5, "#ffd6e6"], [1, "#d9ccff"]]); x.fillText(t, X, Y); x.shadowBlur = 0; },
};
export const RC_NAME_STYLES = [["gold", "ذهبية فاخرة"], ["silver", "فضية معدنية"], ["crystal", "كريستالية"], ["royal", "عربية ملكية"], ["bold3d", "عريضة ثلاثية الأبعاد"], ["outline", "شفافة بحدود أنيقة"], ["plain", "بسيطة"], ["neon", "ألعاب مضيئة"], ["brand", "هوية بطوط"]];

/* ---------- العشرة الأولى (نماذج للمراجعة) ---------- */
export const RC_DESIGNS = [
  { id: "rc_marbleWine", n: 1, grp: "Black Luxury", name: "رخام أسود عنابي", bg: ["marble", { c0: "#0a0708", c1: "#1d1215", vein: "rgba(150,40,60,A)", seed: 9 }], photo: "fadeTop", nameS: "gold", nameF: "cinzel", tone: { tx: "#f4ece6", mut: "rgba(244,236,230,.6)", acc: "#c9a24a", acc2: "#8a2236", panel: "rgba(20,10,12,.55)", line: "rgba(201,162,74,.35)" }, list: "plaque", cols: 2 },
  { id: "rc_silkGold", comp: "rc_podium", n: 2, grp: "Royal Gold", name: "حرير أسود وذهبي", bg: ["silk", { c0: "#050403", c1: "#140e05", sheen: "rgba(230,180,80,A)" }], photo: "arch", nameS: "gold", nameF: "amiri", tone: { tx: "#fff6e0", mut: "rgba(255,240,210,.62)", acc: "#e8b53c", acc2: "#fff1b8", panel: "rgba(0,0,0,.35)", line: "rgba(232,181,60,.45)" }, list: "hairline", cols: 2 },
  { id: "rc_platinum", n: 3, grp: "Royal Silver", name: "فضي بلاتيني", bg: ["brushed", { c0: "#1a1d23", c1: "#2c313b" }], photo: "hex", nameS: "silver", nameF: "alex", tone: { tx: "#f2f5fa", mut: "rgba(230,236,245,.62)", acc: "#d9dde3", acc2: "#9aa3b5", panel: "rgba(255,255,255,.06)", line: "rgba(220,228,240,.3)" }, list: "cards", cols: 2 },
  { id: "rc_crystalBlue", n: 4, grp: "Crystal", name: "كريستال أزرق", bg: ["crystal", { c0: "#020a1c", c1: "#06204a", hi: "rgba(170,225,255,A)", mid: "rgba(60,130,255,A)" }], photo: "behind", nameS: "crystal", nameF: "alex", tone: { tx: "#eef8ff", mut: "rgba(220,240,255,.65)", acc: "#8fd3ff", acc2: "#3b82f6", panel: "rgba(120,190,255,.08)", line: "rgba(160,220,255,.35)" }, list: "glass", cols: 2 },
  { id: "rc_velvet", comp: "rc_podium", n: 5, grp: "Black Luxury", name: "مخمل ملكي", bg: ["velvet", { c0: "#14040c", c1: "#4a0b26", gold: "#e8b53c" }], photo: "oval", nameS: "royal", nameF: "amiri", tone: { tx: "#fff1e6", mut: "rgba(255,230,210,.6)", acc: "#e8b53c", acc2: "#b3123f", panel: "rgba(0,0,0,.3)", line: "rgba(232,181,60,.4)" }, list: "rc_laurel", cols: 2 },
  { id: "rc_cineWave", n: 6, grp: "Ocean", name: "موج سينمائي", bg: ["waves", { c0: "#01060f", c1: "#062a4a", c2: "#020812", wave: "40,140,220" }], photo: "fullBleed", nameS: "plain", nameF: "oswald", tone: { tx: "#ffffff", mut: "rgba(220,240,255,.7)", acc: "#7dd3fc", acc2: "#0ea5e9", panel: "rgba(2,20,40,.5)", line: "rgba(125,211,252,.35)" }, list: "ticket", cols: 2 },
  { id: "rc_butterfly", n: 7, grp: "Soft Luxury", name: "فراشات كريستالية", bg: ["butterflies", {}], photo: "soft", nameS: "crystal", nameF: "alex", tone: { tx: "#f6f0ff", mut: "rgba(235,225,255,.65)", acc: "#d6c2ff", acc2: "#ff9ccf", panel: "rgba(255,255,255,.07)", line: "rgba(214,194,255,.35)" }, list: "pill", cols: 2 },
  { id: "rc_pearl", n: 8, grp: "Soft Luxury", name: "لؤلؤ أبيض", bg: ["pearl", {}], photo: "arch", nameS: "dark", nameF: "amiri", light: true, tone: { tx: "#2a2016", mut: "rgba(42,32,22,.6)", acc: "#b8862a", acc2: "#8a6a3a", panel: "rgba(255,255,255,.55)", line: "rgba(184,134,42,.35)" }, list: "hairline", cols: 2 },
  { id: "rc_gaming", comp: "side", n: 9, grp: "Gaming Elite", name: "ألعاب احترافي", bg: ["tech", {}], photo: "slash", nameS: "neon", nameF: "oswald", tone: { tx: "#e9fdff", mut: "rgba(200,240,255,.62)", acc: "#00e5ff", acc2: "#ff006e", panel: "rgba(0,229,255,.06)", line: "rgba(0,229,255,.35)" }, list: "score", cols: 2 },
  { id: "rc_signature", comp: "side", n: 10, grp: "B6O6 Signature", name: "توقيع بطوط ستريم", bg: ["signature", {}], photo: "ring", nameS: "brand", nameF: "alex", tone: { tx: "#ffffff", mut: "rgba(235,225,255,.68)", acc: "#ff2d6f", acc2: "#7c5cff", panel: "rgba(255,255,255,.06)", line: "rgba(255,45,111,.35)" }, list: "brand", cols: 2 },
];
export const RC_BY_ID = Object.fromEntries(RC_DESIGNS.map((d) => [d.id, d]));
export function rcDefaults() { return { design: "rc_marbleWine", size: "tiktok", name: "", thanks: RC_THANKS[0], topSup: 5, topLike: 5, showAmount: true, showDate: true, showDur: true, showTotals: true, showAvatars: true, nameStyle: "", photoMode: "", photoZoom: 1, photoX: 0.5, photoY: 0.35, photoAlpha: 1, sections: ["supporters", "likers"] }; }

/* ---------- الصورة الشخصية: طرق دمج احترافية ---------- */
function rc_drawPhoto(x, img, mode, W, H, L, D, o) { const T = D.tone; const zoom = +o.photoZoom || 1, fx = o.photoX ?? 0.5, fy = o.photoY ?? 0.35; x.save(); x.globalAlpha = o.photoAlpha ?? 1;
  const fadeMask = (X, Y, w, h, top, bottom, side) => { x.globalCompositeOperation = "destination-out"; if (bottom) { x.fillStyle = rc_lg(x, 0, Y + h * (1 - bottom), 0, Y + h, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,1)"]]); x.fillRect(X, Y + h * (1 - bottom) - 1, w, h * bottom + 2); } if (top) { x.fillStyle = rc_lg(x, 0, Y, 0, Y + h * top, [[0, "rgba(0,0,0,1)"], [1, "rgba(0,0,0,0)"]]); x.fillRect(X, Y, w, h * top); } if (side) { x.fillStyle = rc_lg(x, X, 0, X + w * side, 0, [[0, "rgba(0,0,0,1)"], [1, "rgba(0,0,0,0)"]]); x.fillRect(X, Y, w * side, h); x.fillStyle = rc_lg(x, X + w * (1 - side), 0, X + w, 0, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,1)"]]); x.fillRect(X + w * (1 - side), Y, w * side, h); } x.globalCompositeOperation = "source-over"; };
  const glow = (cx, cy, r, c) => { x.fillStyle = rc_rg(x, cx, cy, 0, r, [[0, c], [1, "rgba(0,0,0,0)"]]); x.fillRect(cx - r, cy - r, r * 2, r * 2); };
  const P = L.photo; // {x,y,w,h}
  if (!img) { x.restore(); return; }
  if (mode === "fadeTop" || mode === "fullBleed" || mode === "behind" || mode === "soft") {
    const c = document.createElement("canvas"); c.width = Math.ceil(P.w); c.height = Math.ceil(P.h); const cx = c.getContext("2d"); rc_cover(cx, img, 0, 0, P.w, P.h, fx, fy, zoom);
    const xx = cx; const save = x; x = xx; fadeMask(0, 0, P.w, P.h, mode === "behind" ? 0.15 : 0, mode === "fullBleed" ? 0.42 : 0.55, mode === "soft" || mode === "behind" ? 0.22 : 0.08); x = save;
    if (mode !== "fullBleed") glow(P.x + P.w / 2, P.y + P.h * 0.45, P.w * 0.7, T.acc + "33");
    x.globalAlpha = (o.photoAlpha ?? 1) * (mode === "behind" ? 0.55 : 1); x.drawImage(c, P.x, P.y);
  } else {
    const cx = P.x + P.w / 2, cy = P.y + P.h / 2; glow(cx, cy, P.w * 0.85, T.acc + "40"); x.save(); x.beginPath();
    if (mode === "arch") { const r = P.w / 2; x.moveTo(P.x, P.y + P.h); x.lineTo(P.x, P.y + r); x.arc(cx, P.y + r, r, Math.PI, 0); x.lineTo(P.x + P.w, P.y + P.h); x.closePath(); }
    else if (mode === "hex") { for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k - Math.PI / 2; x.lineTo(cx + Math.cos(a) * P.w / 2, cy + Math.sin(a) * P.h / 2); } x.closePath(); }
    else if (mode === "oval") x.ellipse(cx, cy, P.w / 2, P.h / 2, 0, 0, 7);
    else if (mode === "slash") { x.moveTo(P.x + P.w * 0.12, P.y); x.lineTo(P.x + P.w, P.y); x.lineTo(P.x + P.w * 0.88, P.y + P.h); x.lineTo(P.x, P.y + P.h); x.closePath(); }
    else x.arc(cx, cy, P.w / 2, 0, 7);
    const path = new Path2D(); x.clip(); rc_cover(x, img, P.x, P.y, P.w, P.h, fx, fy, zoom);
    x.fillStyle = rc_lg(x, 0, P.y + P.h * 0.6, 0, P.y + P.h, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.35)"]]); x.fillRect(P.x, P.y, P.w, P.h); x.restore();
    // الإطار
    x.lineWidth = Math.max(3, P.w * 0.014); x.strokeStyle = rc_lg(x, P.x, P.y, P.x + P.w, P.y + P.h, [[0, T.acc2], [0.5, T.acc], [1, T.acc2]]); x.beginPath();
    if (mode === "arch") { const r = P.w / 2; x.moveTo(P.x, P.y + P.h); x.lineTo(P.x, P.y + r); x.arc(cx, P.y + r, r, Math.PI, 0); x.lineTo(P.x + P.w, P.y + P.h); x.stroke(); x.lineWidth /= 2.5; x.beginPath(); const r2 = r + P.w * 0.035; x.moveTo(cx - r2, P.y + P.h + P.w * 0.02); x.lineTo(cx - r2, P.y + r); x.arc(cx, P.y + r, r2, Math.PI, 0); x.lineTo(cx + r2, P.y + P.h + P.w * 0.02); x.stroke(); }
    else if (mode === "hex") { for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k - Math.PI / 2; x.lineTo(cx + Math.cos(a) * P.w / 2, cy + Math.sin(a) * P.h / 2); } x.closePath(); x.stroke(); }
    else if (mode === "oval") { x.ellipse(cx, cy, P.w / 2, P.h / 2, 0, 0, 7); x.stroke(); x.lineWidth /= 3; x.beginPath(); x.ellipse(cx, cy, P.w / 2 + P.w * 0.03, P.h / 2 + P.w * 0.03, 0, 0, 7); x.stroke(); }
    else if (mode === "slash") { x.moveTo(P.x + P.w * 0.12, P.y); x.lineTo(P.x + P.w, P.y); x.lineTo(P.x + P.w * 0.88, P.y + P.h); x.lineTo(P.x, P.y + P.h); x.closePath(); x.strokeStyle = T.acc; x.shadowColor = T.acc; x.shadowBlur = 18; x.stroke(); x.shadowBlur = 0; }
    else { x.arc(cx, cy, P.w / 2, 0, 7); x.stroke(); x.lineWidth /= 2.5; x.strokeStyle = T.acc2; x.beginPath(); x.arc(cx, cy, P.w / 2 + P.w * 0.045, -Math.PI * 0.9, Math.PI * 0.4); x.stroke(); }
  }
  x.restore(); }

/* ---------- التخطيط حسب المقاس (بدون تمديد) ---------- */
function rc_layout(W, H, D, o, sec) { const portrait = H > W * 1.2, wide = W > H * 1.2, pad = Math.round(Math.min(W, H) * 0.06), safeT = portrait && H / W > 1.7 ? H * 0.09 : pad, safeB = portrait && H / W > 1.7 ? H * 0.13 : pad; const L = { pad, safeT, safeB, wide };
  const pm = o.photoMode || D.photo, big = ["fadeTop", "fullBleed", "behind", "soft"].includes(pm);
  if (wide) { const pw = W * 0.36; L.photo = big ? { x: 0, y: 0, w: W * 0.46, h: H } : { x: pad * 1.4, y: H * 0.16, w: pw * 0.8, h: pw * (pm === "arch" ? 1.05 : pm === "oval" ? 0.95 : 0.8) }; L.nameY = big ? H * 0.8 : L.photo.y + L.photo.h + H * 0.12; L.nameX = big ? W * 0.23 : L.photo.x + L.photo.w / 2; L.nameW = W * 0.4; L.lists = { x: W * 0.5, y: pad * 1.2, w: W * 0.5 - pad, h: H - pad * 2.4 }; return L; }
  if (D.comp === "side" && !big) { const pw2 = W * 0.4; L.photo = { x: W - pad - pw2, y: safeT + H * 0.01, w: pw2, h: pm === "slash" ? pw2 * 1.05 : pw2 }; L.nameX = pad + (W - pad * 2 - pw2) / 2; L.nameW = W - pad * 3 - pw2; L.nameY = L.photo.y + L.photo.h * 0.48; const lt = L.photo.y + L.photo.h + H * 0.035; L.lists = { x: pad, y: lt, w: W - pad * 2, h: H - lt - safeB - H * 0.035 }; return L; }
  const ph = portrait ? H * (big ? 0.42 : D.comp === "rc_podium" ? 0.155 : 0.24) : H * (big ? 0.42 : 0.3), pw = big ? W : (pm === "slash" ? W * 0.62 : ph * (pm === "arch" ? 0.78 : pm === "oval" ? 0.82 : 1));
  L.photo = big ? { x: 0, y: 0, w: W, h: ph } : { x: (W - pw) / 2, y: safeT + (portrait ? H * 0.015 : 0), w: pw, h: pm === "slash" ? ph * 0.85 : ph };
  L.nameX = W / 2; L.nameW = W - pad * 2; L.nameY = big ? ph * (pm === "fullBleed" ? 0.9 : 0.93) : L.photo.y + L.photo.h + (portrait ? H * 0.065 : H * 0.09);
  const listTop = L.nameY + (portrait ? H * 0.09 : H * 0.14); L.lists = { x: pad, y: listTop, w: W - pad * 2, h: H - listTop - safeB - (portrait ? H * 0.01 : H * 0.03) }; return L; }

/* ---------- القوائم ---------- */
function rc_drawList(x, D, title, ic, rows, box, imgs, o, unit, kind) { const T = D.tone, n = rows.length; if (!n) return; const st = o.listStyle || D.list;
  const th = o._th || Math.min(box.h * 0.1, box.w * 0.13), rowH = o._rowH || Math.min((box.h - th * 1.4) / Math.max(n, 3), box.w * 0.19); let y = box.y;
  // العنوان
  x.textAlign = "center"; x.direction = "rtl"; const tf = rc_fitText(x, title, box.w, th * 0.62, 700, D.nameF === "amiri" ? "amiri" : "alex"); x.font = rc_font(700, tf.s, D.nameF === "amiri" ? "amiri" : "alex"); x.fillStyle = T.acc; x.fillText(tf.t, box.x + box.w / 2, y + th * 0.62);
  x.strokeStyle = T.line; x.lineWidth = 1.5; x.beginPath(); x.moveTo(box.x + box.w * 0.18, y + th * 0.95); x.lineTo(box.x + box.w * 0.82, y + th * 0.95); x.stroke(); rc_diamond(x, box.x + box.w / 2, y + th * 0.95, th * 0.08, T.acc);
  y += th * 1.35;
  rows.forEach((r, i) => { const Y = y + i * rowH, h = rowH * 0.84, X = box.x, w = box.w, rkN = r.rk || i + 1, first = rkN === 1;
    // جسم الصف حسب أسلوب القائمة
    if (st === "plaque" || st === "cards" || st === "glass" || st === "brand") { rc_rr(x, X, Y, w, h, h * (st === "brand" ? 0.5 : 0.22)); x.fillStyle = first ? rc_lg(x, X, 0, X + w, 0, [[0, T.acc + "33"], [1, T.panel]]) : T.panel; x.fill(); x.strokeStyle = first ? T.acc : T.line; x.lineWidth = first ? 2 : 1; x.stroke();
      if (st === "glass") { x.fillStyle = rc_lg(x, 0, Y, 0, Y + h * 0.5, [[0, "rgba(255,255,255,.14)"], [1, "rgba(255,255,255,0)"]]); rc_rr(x, X + 2, Y + 2, w - 4, h * 0.48, h * 0.2); x.fill(); } }
    else if (st === "pill") { rc_rr(x, X + w * 0.03, Y, w * 0.94, h, h / 2); x.fillStyle = T.panel; x.fill(); x.strokeStyle = T.line; x.lineWidth = 1; x.stroke(); }
    else if (st === "ticket") { x.fillStyle = T.panel; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + w, Y); x.lineTo(X + w - h * 0.25, Y + h); x.lineTo(X, Y + h); x.closePath(); x.fill(); x.fillStyle = first ? T.acc : T.acc2; x.fillRect(X + w - 5, Y, 5, h); }
    else if (st === "score") { x.fillStyle = T.panel; x.beginPath(); x.moveTo(X + h * 0.3, Y); x.lineTo(X + w, Y); x.lineTo(X + w - h * 0.3, Y + h); x.lineTo(X, Y + h); x.closePath(); x.fill(); x.strokeStyle = first ? T.acc2 : T.line; x.lineWidth = first ? 2 : 1; x.stroke(); }
    else { /* hairline / rc_laurel */ x.strokeStyle = T.line; x.lineWidth = 1; x.beginPath(); x.moveTo(X + w * 0.04, Y + h + rowH * 0.08); x.lineTo(X + w * 0.96, Y + h + rowH * 0.08); x.stroke(); }
    const cy = Y + h / 2, rkW = h * 0.95; let cx = X + w - h * 0.25;
    // رقم المركز
    x.textAlign = "center"; const rk = String(rkN).padStart(2, "0"); x.font = rc_font(800, h * (first ? 0.46 : 0.4), st === "score" ? "oswald" : "cinzel"); x.fillStyle = first ? rc_lg(x, 0, cy - h * 0.3, 0, cy + h * 0.2, [[0, "#fff6d2"], [0.5, T.acc], [1, T.acc2]]) : T.mut; x.fillText(rk, cx - rkW / 2, cy + h * 0.15); cx -= rkW;
    // الصورة
    if (o.showAvatars !== false) { const ar = h * 0.36, ax = cx - ar - h * 0.05; const im = r.av && imgs[r.av]; x.save(); x.beginPath(); x.arc(ax, cy, ar, 0, 7); x.clip(); if (im) rc_cover(x, im, ax - ar, cy - ar, ar * 2, ar * 2, 0.5, 0.5); else { x.fillStyle = rc_lg(x, ax - ar, cy - ar, ax + ar, cy + ar, [[0, T.acc2], [1, T.acc]]); x.fillRect(ax - ar, cy - ar, ar * 2, ar * 2); x.fillStyle = "#fff"; x.font = rc_font(800, ar, "alex"); x.textAlign = "center"; x.fillText([...String(r.name || "?").trim()][0] || "?", ax, cy + ar * 0.36); } x.restore();
      x.lineWidth = first ? 3 : 1.5; x.strokeStyle = first ? T.acc : T.line; x.beginPath(); x.arc(ax, cy, ar + 1.5, 0, 7); x.stroke(); if (first) rc_crown(x, ax, cy - ar * 1.05, ar * 0.75, T); cx = ax - ar - h * 0.18; }
    // القيمة (يسار) والاسم (بين)
    x.textAlign = "left"; x.direction = "ltr"; const vtxt = rc_num(r.v) + (unit ? " " + unit : ""); x.font = rc_font(800, h * 0.38, "readex"); const vw = x.measureText(vtxt).width; x.fillStyle = first ? T.acc : T.tx; x.fillText(vtxt, X + h * 0.32, cy + h * 0.13);
    x.textAlign = "right"; x.direction = "rtl"; const nf = rc_fitText(x, r.name || "—", cx - (X + h * 0.32 + vw + h * 0.3), h * (first ? 0.42 : 0.38), 700, "alex"); x.font = rc_font(700, nf.s, "alex"); x.fillStyle = T.tx; x.fillText(nf.t, cx, cy + h * 0.13);
    if (st === "rc_laurel" && first) rc_laurel(x, X + w / 2, Y + h / 2, w * 0.5, h, T.acc);
  });
}
/** منصة الثلاثة الأوائل: الأول في الوسط أعلى وأكبر — راقٍ بدون مبالغة */
function rc_podium(x, D, top, box, imgs, o, unit, title) { const T = D.tone; x.textAlign = "center"; x.direction = "rtl"; const th = box.h * 0.12;
  x.font = rc_font(700, th * 0.62, D.nameF === "amiri" ? "amiri" : "alex"); x.fillStyle = T.acc; x.fillText(title, box.x + box.w / 2, box.y + th * 0.62);
  const slots = [[0.5, 0, 1], [0.8, 1, 0.8], [0.2, 2, 0.8]]; // RTL: الثاني يمين والثالث يسار
  for (const [fx, i, sc] of slots) { const r = top[i]; if (!r) continue; const ar = box.h * 0.19 * sc, cx = box.x + box.w * fx, cy = box.y + th + box.h * (i ? 0.3 : 0.24);
    x.fillStyle = rc_rg(x, cx, cy, ar * 0.5, ar * 2, [[0, T.acc + "40"], [1, "rgba(0,0,0,0)"]]); x.fillRect(cx - ar * 2, cy - ar * 2, ar * 4, ar * 4);
    const im = r.av && imgs[r.av]; x.save(); x.beginPath(); x.arc(cx, cy, ar, 0, 7); x.clip(); if (im) rc_cover(x, im, cx - ar, cy - ar, ar * 2, ar * 2, 0.5, 0.5); else { x.fillStyle = rc_lg(x, cx - ar, cy - ar, cx + ar, cy + ar, [[0, T.acc2], [1, T.acc]]); x.fillRect(cx - ar, cy - ar, ar * 2, ar * 2); x.fillStyle = "#fff"; x.font = rc_font(800, ar, "alex"); x.fillText([...String(r.name || "?").trim()][0] || "?", cx, cy + ar * 0.36); } x.restore();
    x.lineWidth = i ? 2.5 : 4; x.strokeStyle = i ? T.line : rc_lg(x, cx - ar, cy - ar, cx + ar, cy + ar, [[0, "#fff6d2"], [0.5, T.acc], [1, T.acc2]]); x.beginPath(); x.arc(cx, cy, ar + 3, 0, 7); x.stroke();
    if (!i) rc_crown(x, cx, cy - ar * 1.18, ar * 0.42, T);
    const bs = box.h * 0.19; x.font = rc_font(800, bs * 0.34, "cinzel"); x.fillStyle = i ? T.mut : T.acc; x.fillText(String(i + 1).padStart(2, "0"), cx, cy + ar + bs * 0.42);
    const nf = rc_fitText(x, r.name || "—", box.w * 0.3, bs * 0.36, 700, "alex"); x.font = rc_font(700, nf.s, "alex"); x.fillStyle = T.tx; x.fillText(nf.t, cx, cy + ar + bs * 0.82);
    x.direction = "ltr"; x.font = rc_font(800, bs * 0.32, "readex"); x.fillStyle = i ? T.tx : T.acc; x.fillText(rc_num(r.v) + (unit ? " " + unit : ""), cx, cy + ar + bs * 1.18); x.direction = "rtl"; } }
function rc_diamond(x, cx, cy, s, c) { x.fillStyle = c; x.beginPath(); x.moveTo(cx, cy - s); x.lineTo(cx + s, cy); x.lineTo(cx, cy + s); x.lineTo(cx - s, cy); x.closePath(); x.fill(); }
/** تاج صغير أنيق (غير كرتوني): خطوط رفيعة وأحجار صغيرة */
function rc_crown(x, cx, cy, s, T) { x.save(); x.translate(cx, cy); x.beginPath(); x.moveTo(-s, s * 0.35); x.lineTo(-s * 0.9, -s * 0.3); x.lineTo(-s * 0.45, s * 0.05); x.lineTo(0, -s * 0.55); x.lineTo(s * 0.45, s * 0.05); x.lineTo(s * 0.9, -s * 0.3); x.lineTo(s, s * 0.35); x.closePath(); x.fillStyle = rc_lg(x, 0, -s * 0.6, 0, s * 0.4, [[0, "#fff6d2"], [0.5, T.acc], [1, "#7a520b"]]); x.fill(); x.lineWidth = 1; x.strokeStyle = "rgba(0,0,0,.35)"; x.stroke(); for (const px of [-s * 0.9, 0, s * 0.9]) { x.fillStyle = "#fff"; x.beginPath(); x.arc(px, px ? -s * 0.32 : -s * 0.57, s * 0.08, 0, 7); x.fill(); } x.restore(); }
function rc_laurel(x, cx, cy, w, h, c) { x.save(); x.globalAlpha = 0.18; x.fillStyle = c; for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(cx + sd * (w * 0.55 + k * h * 0.12), cy - k * h * 0.06 + h * 0.2, h * 0.12, h * 0.05, sd * (0.6 + k * 0.1), 0, 7); x.fill(); } x.restore(); }
function rc_logo(x, X, Y, s, T) { x.save(); x.textAlign = "center"; x.direction = "ltr"; x.font = rc_font(800, s, "oswald"); x.fillStyle = T.mut; x.fillText("B6O6", X, Y); x.font = rc_font(600, s * 0.42, "alex"); x.fillText("STREAMING  ·  بطوط ستريم", X, Y + s * 0.62); x.restore(); }

/* ---------- الرسم الكامل ---------- */
export const RC_LIST_DEF = { supporters: ["أعلى الداعمين", "🏆", "coins"], likers: ["أعلى المكبسين", "❤️", ""], donors: ["أعلى داعمي الدونيشن", "💰", "cur"], commenters: ["أكثر المعلقين", "💬", ""], sharers: ["أكثر المشاركين", "🔁", ""] };
export function rcDraw(cv, rep, o, imgs = {}) { o = { ...rcDefaults(), ...o }; const D = RC_BY_ID[o.design] || RC_DESIGNS[0]; const S = RC_SIZES.find((s) => s[0] === o.size) || RC_SIZES[0]; const W = o.size === "custom" ? +o.w || 1080 : S[2], H = o.size === "custom" ? +o.h || 1920 : S[3];
  cv.width = W; cv.height = H; const x = cv.getContext("2d"); x.textBaseline = "alphabetic"; const T = D.tone;
  if (!o.transparent) (rc_BG[D.bg[0]] || rc_BG.marble)(x, W, H, D.bg[1]); if (o.bgImg && imgs[o.bgImg]) { rc_cover(x, imgs[o.bgImg], 0, 0, W, H); x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(0, 0, W, H); }
  const secs = (o.sections || ["supporters", "likers"]).filter((k) => RC_LIST_DEF[k] && rep.lists && (rep.lists[k] || []).length);
  const L = rc_layout(W, H, D, o, secs);
  rc_drawPhoto(x, o.photoImg && imgs[o.photoImg], o.photoMode || D.photo, W, H, L, D, o);
  // الاسم + الشكر
  const nm = o.name || rep.creator || ""; const ns = Math.min(W, H) * (L.wide ? 0.08 : 0.105); x.textAlign = "center"; x.direction = "rtl";
  if (nm) { const f = rc_fitText(x, nm, L.nameW, ns, 800, D.nameF); (rc_NAME[o.nameStyle || D.nameS] || rc_NAME.gold)(x, f.t, L.nameX, L.nameY, f.s, D.nameF, T.nameC); }
  const th = o.thanks || ""; if (th) { const tf = rc_fitText(x, th, L.nameW, ns * 0.4, 600, "alex"); x.font = rc_font(600, tf.s, "alex"); x.fillStyle = o.thanksColor || T.mut; x.fillText(tf.t, L.nameX, L.nameY + ns * 0.62); }
  // سطر الإحصائيات (البيانات الفعلية فقط)
  const st = []; if (o.showTotals) { const t = rep.totals || {}; if (t.likes) st.push(["❤️", rc_num(t.likes), "تكبيسة"]); if (t.gifts) st.push(["💎", rc_num(t.gifts), "كوينز"]); if (o.showAmount && t.donations) st.push(["💰", rc_num(t.donations), t.donationCurrency || ""]); if (t.follows) st.push(["➕", rc_num(t.follows), "متابع"]); }
  if (o.showDur && rep.durationMs) st.push(["⏱️", rc_durTxt(rep.durationMs), ""]);
  let ly = L.lists.y; if (st.length) { const sh = Math.min(W, H) * 0.085, sw = L.lists.w / st.length; st.forEach(([ic, v, u], i) => { const cx = L.lists.x + L.lists.w - sw * (i + 0.5); x.textAlign = "center"; x.direction = "rtl"; x.font = rc_font(800, sh * 0.42, "readex"); x.fillStyle = T.tx; const vf = rc_fitText(x, v, sw * 0.92, sh * 0.42, 800, "readex"); x.font = rc_font(800, vf.s, "readex"); x.fillText(vf.t, cx, ly + sh * 0.42); x.font = rc_font(500, sh * 0.26, "alex"); x.fillStyle = T.mut; x.fillText(`${ic} ${u}`.trim(), cx, ly + sh * 0.82); if (i) { x.strokeStyle = T.line; x.beginPath(); x.moveTo(cx + sw / 2, ly + sh * 0.1); x.lineTo(cx + sw / 2, ly + sh * 0.8); x.stroke(); } }); ly += sh * 1.25; }
  // القوائم
  let box = { ...L.lists, y: ly, h: L.lists.y + L.lists.h - ly }; const gap = box.w * 0.04;
  const per = (k) => +(k === "supporters" ? o.topSup : k === "likers" ? o.topLike : o.topOther || 5) || 5;
  const unitOf = (k) => RC_LIST_DEF[k][2] === "cur" ? (rep.lists && (rep.totals || {}).donationCurrency) || "" : "";
  const L2 = {}; for (const k of secs) L2[k] = rep.lists[k].slice(0, per(k));
  if (D.comp === "rc_podium" && secs[0] && L2[secs[0]].length >= 3 && !L.wide) { const k0 = secs[0], top = L2[k0].slice(0, 3), ph = Math.min(box.h * 0.46, W * 0.46); rc_podium(x, D, top, { x: box.x, y: box.y, w: box.w, h: ph }, imgs, o, unitOf(k0), RC_LIST_DEF[k0][0]); L2[k0] = L2[k0].slice(3).map((r, i) => ({ ...r, rk: i + 4 })); box = { ...box, y: box.y + ph + H * 0.012, h: box.h - ph - H * 0.012 }; }
  const live = secs.filter((k) => L2[k].length), cols = L.wide || D.comp !== "stack" ? Math.min(2, live.length) : 1;
  if (cols === 2) { const cw0 = (box.w - gap) / 2, mx = Math.max(...live.slice(0, 2).map((k) => L2[k].length), 3); o._th = Math.min(box.h * 0.1, cw0 * 0.13); o._rowH = Math.min((box.h - o._th * 1.4) / mx, cw0 * 0.19); const used = o._th * 1.35 + mx * o._rowH, spare = box.h - used; if (spare > 0) box = { ...box, y: box.y + spare * 0.35, h: used + spare * 0.1 }; }
  if (cols === 2) { const cw = (box.w - gap) / 2; live.slice(0, 2).forEach((k, i) => rc_drawList(x, D, RC_LIST_DEF[k][0], "", L2[k], { x: box.x + (i ? 0 : cw + gap), y: box.y, w: cw, h: box.h }, imgs, o, unitOf(k), k)); }
  else { const tot = live.reduce((a, k) => a + L2[k].length + 1.6, 0); let yy = box.y; live.forEach((k) => { const hh = box.h * (L2[k].length + 1.6) / tot; rc_drawList(x, D, RC_LIST_DEF[k][0], "", L2[k], { x: box.x + box.w * 0.04, y: yy, w: box.w * 0.92, h: hh * 0.97 }, imgs, o, unitOf(k), k); yy += hh; }); }
  // التاريخ + الشعار
  const fy = H - L.safeB * 0.55; if (o.showDate && rep.endedAt) { x.textAlign = "center"; x.direction = "rtl"; x.font = rc_font(500, Math.min(W, H) * 0.024, "alex"); x.fillStyle = T.mut; x.fillText(rc_dateTxt(rep.startedAt || rep.endedAt), W / 2, fy - Math.min(W, H) * 0.045); }
  rc_logo(x, W / 2, fy, Math.min(W, H) * 0.028, T);
  return { W, H }; }
/** تحميل الصور المطلوبة للرسم (الصورة الشخصية + صور الداعمين) */
export function rcLoad(rep, o) { const urls = new Set(); for (const k of Object.keys(RC_LIST_DEF)) for (const r of (rep.lists && rep.lists[k]) || []) if (r.av) urls.add(r.av); if (o && o.photoImg) urls.add(o.photoImg); if (o && o.bgImg) urls.add(o.bgImg);
  const out = {}; return Promise.all([...urls].slice(0, 80).map((u) => new Promise((res) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => { out[u] = im; res(); }; im.onerror = () => res(); im.src = u; }))).then(() => out); }
export async function rcFonts() { if (typeof document === "undefined" || !document.fonts) return; await Promise.all(["700 40px Amiri", "700 40px Cinzel", "800 40px Alexandria", "800 40px 'Readex Pro'", "900 40px Changa", "700 40px Oswald"].map((f) => document.fonts.load(f).catch(() => {}))); }
