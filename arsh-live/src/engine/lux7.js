// ====== B6O6 Streaming — Fantastic Luxury Motion V7 (المرحلة الأولى: 6 نماذج للاعتماد) ======
// التكوين المرجعي لكل صف: العداد ← الزخرفة ← اسم المستخدم ← الصورة ← رقم المركز
// كل صف قطعة رسومية واحدة بطبقات مستقلة (SVG متعدد الطبقات):
//  1 الشريط  2 الخامة  3 إطار الصورة  4 الزخرفة  5 الخط السفلي  6 الإضاءة  7 الصورة  8 الاسم والعداد  9 رقم المركز  10 التتويج
// احتساب البيانات (l7Update) منفصل تماماً عن المؤثرات (l7Fx) حتى لا يضيع أي دعم أو تكبيس.

const L7W = 420, L7H = 66;           // أبعاد الصف بالوحدات (المتجهات تُكبَّر دون فقد تفاصيل)
const L7AX = 380, L7AY = 33, L7AR = 25; // مركز الصورة ونصف قطرها
let l7Seq = 0;

/** ألوان المراكز: ذهبي / فضي / برونزي / عادي */
export const L7_TIERS = {
  t1: ["#fff4c8", "#f2c443", "#9a6a0c", "#ffd55a"],
  t2: ["#ffffff", "#d7dce7", "#8c95aa", "#eef2fa"],
  t3: ["#ffe0c2", "#d98a4e", "#7a3e17", "#ff9a5c"],
  t4: ["#eef1f8", "#9aa4bd", "#4f5874", "#b9c2d8"],
};

// ---------------- أدوات ----------------
function l7Fmt(n) {
  n = Math.max(0, Math.round(+n || 0));
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.?0+$/, "") + "M";
  if (n >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  return n.toLocaleString("en-US");
}
function l7Esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function l7Stops(id, arr, attrs) {
  return `<linearGradient id="${id}" ${attrs || 'x1="0" x2="1" y1="0" y2="0"'}>${arr.map(([o, c, op]) => `<stop offset="${o}" style="stop-color:${c}${op != null ? ";stop-opacity:" + op : ""}"/>`).join("")}</linearGradient>`;
}
function l7Tier(rank) { return rank === 1 ? "t1" : rank === 2 ? "t2" : rank === 3 ? "t3" : "t4"; }

// ---------------- أيقونات المصادر ----------------
const L7_ICONS = {
  heart: `<svg viewBox="0 0 24 24" class="l7-ic"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.5.7-1.3 2.2-2.5 4.3-2.5 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" fill="var(--l7ic,#ff3d7f)"/><path d="M6.6 6.6c-1.5.2-2.6 1.5-2.4 3" stroke="#fff" stroke-opacity=".7" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`,
  coin: `<svg viewBox="0 0 24 24" class="l7-ic"><circle cx="12" cy="12" r="9.5" fill="#f5b81c" stroke="#9a6a0c" stroke-width="1.2"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#fff1b8" stroke-width="1.2"/><path d="M12 8v8M9.8 10.2h3.6a1.6 1.6 0 010 3.2H10" stroke="#8a5a06" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`,
  gift: `<svg viewBox="0 0 24 24" class="l7-ic"><rect x="3.5" y="9" width="17" height="11.5" rx="2" fill="#ff4f8b"/><rect x="2.5" y="6.5" width="19" height="4" rx="1.4" fill="#ff7aa8"/><rect x="10.8" y="6.5" width="2.4" height="14" fill="#ffd34d"/><path d="M12 6.5C9 2.5 5.5 4.5 8 6.5M12 6.5c3-4 6.5-2 4 0" stroke="#ffd34d" stroke-width="1.6" fill="none"/></svg>`,
};

// ---------------- صور تجريبية أصلية (رسم متجهي من إنتاجنا — مرخّصة للاستخدام) ----------------
const L7_PEOPLE = [
  { bg: ["#3a2a6a", "#0e0b25"], skin: "#e9b892", hair: "#1b120c", style: "long", shirt: "#7c5cff" },
  { bg: ["#16455c", "#06141f"], skin: "#c98e63", hair: "#ffffff", style: "ghutra", shirt: "#f3f3f3" },
  { bg: ["#5a2236", "#1a0710"], skin: "#f1c7a6", hair: "#2b1a12", style: "hijab", shirt: "#c43d6b", scarf: "#7a1f3d" },
  { bg: ["#1f4a2e", "#071a0f"], skin: "#a86e47", hair: "#0d0a08", style: "short", shirt: "#e0b341" },
  { bg: ["#4b3a12", "#170f02"], skin: "#d9a27b", hair: "#3b2416", style: "cap", shirt: "#2c6bff", cap: "#111827" },
  { bg: ["#24306a", "#090d26"], skin: "#efc09c", hair: "#5b3a1f", style: "bun", shirt: "#ff8a3d" },
];
/** يولّد صورة شخصية تجريبية (ليست دوائر حروف) */
export function l7DemoAvatar(i) {
  const p = L7_PEOPLE[i % L7_PEOPLE.length];
  const hair = {
    long: `<path d="M27 47c-2-20 9-30 23-30s25 10 23 30c-1 12 4 22 6 28H21c2-6 7-16 6-28z" fill="${p.hair}"/>`,
    ghutra: `<path d="M24 50c-1-20 11-31 26-31s27 11 26 31l6 28H18z" fill="#f7f7f7"/><path d="M24 50c-1-20 11-31 26-31s27 11 26 31" fill="none" stroke="#d9d9d9" stroke-width="2"/><rect x="30" y="22" width="40" height="6" rx="3" fill="#1d1d1d"/>`,
    hijab: `<path d="M22 54c-2-24 11-36 28-36s30 12 28 36l4 26H18z" fill="${p.scarf}"/>`,
    short: `<path d="M31 40c0-11 8-17 19-17s19 6 19 17c-3-5-8-7-19-7s-16 2-19 7z" fill="${p.hair}"/>`,
    cap: `<path d="M29 39c0-12 9-18 21-18s21 6 21 18z" fill="${p.cap}"/><path d="M50 37h26c2 0 2 3 0 3H50z" fill="${p.cap}"/>`,
    bun: `<circle cx="50" cy="19" r="8" fill="${p.hair}"/><path d="M30 42c0-12 9-19 20-19s20 7 20 19c-4-6-10-8-20-8s-16 2-20 8z" fill="${p.hair}"/>`,
  }[p.style];
  const front = p.style === "hijab" ? `<path d="M33 40c2-9 9-13 17-13s15 4 17 13c-3 14-9 21-17 21s-14-7-17-21z" fill="${p.skin}"/>` : `<ellipse cx="50" cy="43" rx="15" ry="17.5" fill="${p.skin}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g" cx=".3" cy=".25" r=".9"><stop offset="0" stop-color="${p.bg[0]}"/><stop offset="1" stop-color="${p.bg[1]}"/></radialGradient><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/>${p.style === "long" || p.style === "ghutra" || p.style === "hijab" ? hair : ""}<rect x="43" y="55" width="14" height="14" rx="5" fill="${p.skin}"/><path d="M14 100c2-18 16-30 36-30s34 12 36 30z" fill="${p.shirt}"/><path d="M14 100c2-18 16-30 36-30s34 12 36 30z" fill="url(#s)"/>${front}${p.style !== "long" && p.style !== "ghutra" && p.style !== "hijab" ? hair : ""}<ellipse cx="44" cy="37" rx="6" ry="4" fill="#fff" opacity=".12"/></svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

// =====================================================================
// الزخارف الجانبية (الطبقة 4) — كل زخرفة مرسومة يدوياً بطبقات
// =====================================================================
const L7_ORN = {
  /** عين بنفسجية كريستالية — مطابقة للمرجع */
  eye: (u) => `<g class="l7-orn l7-orn-eye">
    <defs>${l7Stops(u + "ey", [[0, "#2a0f73"], [0.45, "#7b45ff"], [0.8, "#cdb2ff"], [1, "#f4ecff"]])}
    <radialGradient id="${u}ir" cx=".45" cy=".45" r=".6"><stop offset="0" stop-color="#1a0b45"/><stop offset=".7" stop-color="#0a0420"/><stop offset="1" stop-color="#6c3cff"/></radialGradient></defs>
    <path class="l7-glow" d="M98 36C116 24 141 18 170 21c-12 5-18 10-20 14-8 9-28 11-52 1z" fill="#8b5cf6" opacity=".55"/>
    <path d="M98 36C116 24 141 18 170 21c-12 5-18 10-20 14-8 9-28 11-52 1z" fill="url(#${u}ey)"/>
    <path d="M104 35c14-6 30-9 46-10" stroke="#fff" stroke-opacity=".55" stroke-width=".8" fill="none"/>
    <ellipse cx="137" cy="31.5" rx="8.6" ry="5.4" fill="url(#${u}ir)"/>
    <ellipse class="l7-pupil" cx="138" cy="31.4" rx="2.1" ry="3.9" fill="#000"/>
    <circle class="l7-glint" cx="134.6" cy="29.6" r="1.4" fill="#fff"/>
    <path d="M88 38l16-2M84 41l14-3" stroke="#a78bfa" stroke-opacity=".45" stroke-width=".8" stroke-linecap="round"/></g>`,
  /** زخرفة ملكية ذهبية متناظرة (أرابيسك) */
  filigree: (u) => `<g class="l7-orn l7-orn-fil"><defs>${l7Stops(u + "fg", [[0, "#7a520b"], [0.3, "#f7d77a"], [0.5, "#fff5cf"], [0.72, "#d9a93a"], [1, "#6b4708"]], 'x1="0" x2="0" y1="0" y2="1"')}</defs>
    <g class="l7-glow" fill="none" stroke="#f2c443" stroke-width="3" opacity=".35"><path d="M124 33C116 22 104 21 101 28c-2 5 3 9 7 7 3-2 2-6-1-6M124 33C116 44 104 45 101 38M144 33c8-11 20-12 23-5 2 5-3 9-7 7-3-2-2-6 1-6M144 33c8 11 20 12 23 5"/></g>
    <g fill="none" stroke="url(#${u}fg)" stroke-width="1.7" stroke-linecap="round">
      <path d="M124 33C116 22 104 21 101 28c-2 5 3 9 7 7 3-2 2-6-1-6"/>
      <path d="M124 33C116 44 104 45 101 38c-2-5 3-9 7-7 3 2 2 6-1 6"/>
      <path d="M144 33c8-11 20-12 23-5 2 5-3 9-7 7-3-2-2-6 1-6"/>
      <path d="M144 33c8 11 20 12 23 5 2-5-3-9-7-7-3 2-2 6 1 6"/>
      <path d="M113 33h8M147 33h8" stroke-width="1.2"/></g>
    <path d="M118 27l3 6-3 6M150 27l-3 6 3 6" fill="none" stroke="#fff3c4" stroke-width=".9" opacity=".8"/>
    <path class="l7-gem" d="M134 23l9 10-9 10-9-10z" fill="url(#${u}fg)" stroke="#4a3004" stroke-width=".7"/>
    <path d="M134 23l3.6 10L134 43l-3.6-10z M125 33h18" fill="#fff" fill-opacity=".4" stroke="#fff8dc" stroke-width=".5"/>
    <circle cx="134" cy="33" r="2.2" fill="#e11d48" stroke="#fff3c4" stroke-width=".6"/></g>`,
  /** ألماسة مقطوعة (Brilliant) مع وهج نجمي */
  diamond: (u) => `<g class="l7-orn l7-orn-dia"><defs>${l7Stops(u + "dg", [[0, "#e9fbff"], [0.5, "#7fd3ff"], [1, "#1f6fb8"]], 'x1="0" x2="1" y1="0" y2="1"')}</defs>
    <path d="M104 33h22M144 33h22" stroke="#bfe9ff" stroke-opacity=".7" stroke-width="1"/>
    <g class="l7-dia-g"><path d="M124 27h20l6 6-16 12-16-12z" fill="url(#${u}dg)" stroke="#e9fbff" stroke-width=".7"/>
    <path d="M124 27l4 6h12l4-6M118 33h32M128 33l6 12 6-12M128 33l6-6 6 6" fill="none" stroke="#ffffff" stroke-opacity=".75" stroke-width=".6"/>
    <path d="M126 28l3 4h5z" fill="#fff" opacity=".8"/></g>
    <g transform="translate(146 26)"><path class="l7-flare" d="M0-6L1 -1 6 0 1 1 0 6-1 1-6 0-1-1z" fill="#fff"/></g></g>`,
  /** فراشة ألماسية بجناحين يرفرفان */
  butterfly: (u) => `<g class="l7-orn l7-orn-bf"><defs>${l7Stops(u + "bw", [[0, "#ffffff"], [0.5, "#f5c6e4"], [1, "#b57bff"]], 'x1="0" x2="1" y1="0" y2="1"')}</defs>
    <path d="M100 34c10-2 18 2 24 0M146 34c6 2 14-2 22 0" stroke="#fbd5ea" stroke-opacity=".7" stroke-width=".9" fill="none"/>
    <g class="l7-bfw l7-bfw-l"><path d="M134 33c-4-9-15-14-19-9-3 5 4 9 9 10-6 1-11 5-8 9 4 4 13-2 18-10z" fill="url(#${u}bw)" stroke="#fff" stroke-width=".6"/><circle cx="121" cy="28" r="1.3" fill="#fff"/><circle cx="123" cy="39" r="1" fill="#fff"/></g>
    <g class="l7-bfw l7-bfw-r"><path d="M135 33c4-9 15-14 19-9 3 5-4 9-9 10 6 1 11 5 8 9-4 4-13-2-18-10z" fill="url(#${u}bw)" stroke="#fff" stroke-width=".6"/><circle cx="148" cy="28" r="1.3" fill="#fff"/><circle cx="146" cy="39" r="1" fill="#fff"/></g>
    <rect x="133.4" y="26" width="2.2" height="15" rx="1.1" fill="#fff"/><path d="M134 26c-1-3-3-4-5-5M135 26c1-3 3-4 5-5" stroke="#fff" stroke-width=".6" fill="none"/></g>`,
  /** خدوش مخالب بنفسجية متوهجة */
  claw: (u) => `<g class="l7-orn l7-orn-claw"><defs>${l7Stops(u + "cl", [[0, "#2b0b5e", 0], [0.4, "#8b5cf6"], [0.75, "#e9d5ff"], [1, "#ffffff"]])}</defs>
    <g class="l7-glow" opacity=".7">${[0, 1, 2].map((k) => `<path d="M${102 + k * 6} ${44 - k * 1}L${160 + k * 4} ${20 + k * 5}l-2 3z" fill="#a855f7"/>`).join("")}</g>
    ${[0, 1, 2].map((k) => `<path class="l7-slash" style="animation-delay:${k * 0.12}s" d="M${102 + k * 6} ${44 - k * 1}C${125 + k * 5} ${35 + k * 2} ${145 + k * 4} ${25 + k * 4} ${162 + k * 4} ${19 + k * 5}l-1.5 3.4C${143 + k * 4} ${29 + k * 4} ${122 + k * 5} ${38 + k * 2} ${102 + k * 6} ${44 - k * 1}z" fill="url(#${u}cl)"/>`).join("")}</g>`,
  /** فاصل فضي بسيط للتصميم الشفاف */
  silverDiv: (u) => `<g class="l7-orn l7-orn-sd"><defs>${l7Stops(u + "sd", [[0, "#ffffff", 0], [0.5, "#ffffff"], [1, "#ffffff", 0]], 'gradientUnits="userSpaceOnUse" x1="104" x2="164" y1="0" y2="0"')}</defs>
    <path d="M104 33h60" stroke="url(#${u}sd)" stroke-width="1"/><path class="l7-gem" d="M134 27l5 6-5 6-5-6z" fill="#f4f7ff" stroke="#9aa4bd" stroke-width=".6"/><path d="M134 27l1.8 6-1.8 6z" fill="#b7c0d6"/></g>`,
};

// =====================================================================
// الشرائط والخامات (الطبقات 1 و2 و5 و6)
// =====================================================================
const RX0 = 6, RX1 = 372, RY0 = 13, RY1 = 53, RR = 20;
function l7Clip(u) { return `<clipPath id="${u}c"><rect x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="${RY1 - RY0}" rx="${RR}"/></clipPath>`; }
function l7Under(u, kind) {
  // الخط السفلي: لون المركز + جريان ضوئي — نوع الحركة يختلف حسب التصميم
  return `<g class="l7-ul l7-ul-${kind}"><defs>${l7Stops(u + "ul", [[0, "var(--tc)", 0], [0.35, "var(--tc)", 0.9], [1, "var(--tb)"]])}</defs>
   <rect x="176" y="46.2" width="172" height="2.2" rx="1.1" fill="url(#${u}ul)"/>
   <rect class="l7-ulflow" x="176" y="45.7" width="26" height="3.2" rx="1.6" fill="#fff" opacity=".9"/></g>`;
}
function l7Capsule(u, fill, rim) {
  return `<g class="l7-cap"><defs>${l7Stops(u + "cp", fill, 'x1="0" x2="0" y1="0" y2="1"')}${l7Stops(u + "cg", [[0, "#fff", 0.3], [1, "#fff", 0]], 'x1="0" x2="0" y1="0" y2="1"')}</defs>
   <rect x="16" y="20" width="80" height="26" rx="13" fill="url(#${u}cp)" stroke="${rim}" stroke-width="1"/>
   <rect x="24" y="21.6" width="64" height="4.5" rx="2.2" fill="url(#${u}cg)" opacity=".6"/></g>`;
}

const L7_BODY = {
  /** فضي-كحلي كما في المرجع + انعكاس ضوئي يمر */
  navySilver: (u) => `<defs>${l7Stops(u + "b", [[0, "#060b20"], [0.42, "#0c1434"], [0.62, "#323c5e"], [0.8, "#aeb6ca"], [0.93, "#eef1f7"], [1, "#ffffff"]])}
     ${l7Stops(u + "r", [[0, "#ffffff"], [0.5, "#8c95ab"], [1, "#f1f4fa"]], 'x1="0" x2="0" y1="0" y2="1"')}
     ${l7Stops(u + "sh", [[0, "#fff", 0], [0.5, "#fff", 0.55], [1, "#fff", 0]])}${l7Clip(u)}</defs>
   <rect class="l7-rib" x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="${RY1 - RY0}" rx="${RR}" fill="url(#${u}b)" stroke="url(#${u}r)" stroke-width="1.7"/>
   <g clip-path="url(#${u}c)"><rect x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="13" fill="#fff" opacity=".10"/>
     <path d="M${RX0} ${RY1 - 3}H${RX1}" stroke="#000" stroke-opacity=".35" stroke-width="5"/>
     <g class="l7-sheen"><polygon points="0,${RY0} 34,${RY0} 14,${RY1} -20,${RY1}" fill="url(#${u}sh)"/></g></g>`,
  /** ذهب مصقول على أسود + خطوط ذهبية تتشكل تدريجياً */
  royalGold: (u) => `<defs>${l7Stops(u + "b", [[0, "#0d0903"], [0.45, "#1c1307"], [0.68, "#5e400f"], [0.84, "#d4a234"], [0.94, "#fbe6a0"], [1, "#fff7d9"]])}
     ${l7Stops(u + "r", [[0, "#fff1b8"], [0.5, "#a8740f"], [1, "#ffe08a"]], 'x1="0" x2="0" y1="0" y2="1"')}
     ${l7Stops(u + "sh", [[0, "#fff3c4", 0], [0.5, "#fff3c4", 0.6], [1, "#fff3c4", 0]])}${l7Clip(u)}</defs>
   <rect class="l7-rib" x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="${RY1 - RY0}" rx="${RR}" fill="url(#${u}b)" stroke="url(#${u}r)" stroke-width="1.8"/>
   <rect x="${RX0 + 3}" y="${RY0 + 3}" width="${RX1 - RX0 - 6}" height="${RY1 - RY0 - 6}" rx="${RR - 3}" fill="none" stroke="#f2c443" stroke-opacity=".35" stroke-width=".7"/>
   <g clip-path="url(#${u}c)"><rect x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="12" fill="#fff" opacity=".08"/>
     <path class="l7-draw" d="M${RX0 + 22} ${RY0 + 3.2}H${RX1 - 22}" stroke="#ffe08a" stroke-width="1.2" stroke-linecap="round" pathLength="100"/>
     <path class="l7-draw l7-draw2" d="M${RX1 - 22} ${RY1 - 3.2}H${RX0 + 22}" stroke="#d4a234" stroke-width="1" stroke-linecap="round" pathLength="100"/>
     <g class="l7-sheen l7-sheen-slow"><polygon points="0,${RY0} 22,${RY0} 2,${RY1} -20,${RY1}" fill="url(#${u}sh)"/></g></g>`,
  /** كريستال جليدي بأوجه متلألئة (انعكاسات كريستالية متغيرة) */
  iceFacet: (u) => {
    const tri = [];
    const J = [0, 7, -5, 9, -3, 6, -8, 4, -6, 8, -2, 5, -7, 3, 0]; let x = 132; for (let k = 0; k < 15; k++) { const w = 13 + ((k * 7) % 9), m = 19 + J[k]; tri.push(`<polygon class="l7-facet" style="animation-delay:${((k * 0.37) % 3).toFixed(2)}s" points="${x},${RY0} ${x + w},${RY0} ${x + w * 0.45},${m + 14} ${x - 4},${RY1}" fill="#fff"/>`, `<polygon class="l7-facet" style="animation-delay:${((k * 0.53 + 1) % 3).toFixed(2)}s" points="${x + w * 0.45},${m + 14} ${x + w},${RY0} ${x + w + 4},${RY1} ${x - 4},${RY1}" fill="#bfe9ff"/>`); x += w; }
    return `<defs>${l7Stops(u + "b", [[0, "#03111f"], [0.42, "#082544"], [0.64, "#1c5f96"], [0.82, "#7cc9f2"], [0.94, "#dff5ff"], [1, "#ffffff"]])}
     ${l7Stops(u + "r", [[0, "#f2fbff"], [0.5, "#6fb6e0"], [1, "#e8f8ff"]], 'x1="0" x2="0" y1="0" y2="1"')}${l7Clip(u)}</defs>
   <rect class="l7-rib" x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="${RY1 - RY0}" rx="${RR}" fill="url(#${u}b)" stroke="url(#${u}r)" stroke-width="1.6"/>
   <g clip-path="url(#${u}c)">${tri.join("")}<rect x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="12" fill="#fff" opacity=".12"/></g>`;
  },
  /** لؤلؤ وردي وحركة حريرية داخل الشريط */
  pearlSilk: (u) => {
    const pearls = []; for (let x = 120; x < 352; x += 8.5) pearls.push(`<circle cx="${x}" cy="${RY0 + 0.4}" r="1.7" fill="url(#${u}pl)"/>`);
    return `<defs>${l7Stops(u + "b", [[0, "#1f0b27"], [0.42, "#3b1647"], [0.64, "#8d5596"], [0.82, "#e8bcd9"], [0.94, "#fbe6f1"], [1, "#fffafd"]])}
     ${l7Stops(u + "r", [[0, "#ffffff"], [0.5, "#d7a6c6"], [1, "#fff3fa"]], 'x1="0" x2="0" y1="0" y2="1"')}
     ${l7Stops(u + "sk", [[0, "#fff", 0], [0.5, "#fff", 0.28], [1, "#fff", 0]], 'x1="0" x2="0" y1="0" y2="1"')}
     <radialGradient id="${u}pl" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f6dbe9"/><stop offset="1" stop-color="#b58aa6"/></radialGradient>${l7Clip(u)}</defs>
   <rect class="l7-rib" x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="${RY1 - RY0}" rx="${RR}" fill="url(#${u}b)" stroke="url(#${u}r)" stroke-width="1.6"/>
   <g clip-path="url(#${u}c)"><g class="l7-silk"><path d="M-400 30c40-14 60 14 100 0s60 14 100 0 60 14 100 0 60 14 100 0 60 14 100 0 60 14 100 0 60 14 100 0 60 14 100 0v10c-40 14-60-14-100 0s-60-14-100 0-60-14-100 0-60-14-100 0-60-14-100 0-60-14-100 0-60-14-100 0-60-14-100 0z" fill="url(#${u}sk)"/></g>
   <rect x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="12" fill="#fff" opacity=".1"/></g>${pearls.join("")}`;
  },
  /** أسود كربوني بحافة بنفسجية + طاقة تمر خلف الاسم */
  carbonViolet: (u) => `<defs>${l7Stops(u + "b", [[0, "#040306"], [0.5, "#0a0711"], [0.76, "#160d29"], [0.92, "#33185f"], [1, "#5a2fbf"]])}
     <pattern id="${u}cb" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#fff" opacity=".05"/><rect x="3" y="3" width="3" height="3" fill="#fff" opacity=".05"/></pattern>
     <radialGradient id="${u}en" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c084fc" stop-opacity=".85"/><stop offset=".5" stop-color="#7c3aed" stop-opacity=".35"/><stop offset="1" stop-color="#7c3aed" stop-opacity="0"/></radialGradient>${l7Clip(u)}</defs>
   <rect class="l7-glow" x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="${RY1 - RY0}" rx="${RR}" fill="none" stroke="#8b5cf6" stroke-width="3" opacity=".6"/>
   <rect class="l7-rib" x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="${RY1 - RY0}" rx="${RR}" fill="url(#${u}b)" stroke="#a78bfa" stroke-width="1.3"/>
   <g clip-path="url(#${u}c)"><rect x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="${RY1 - RY0}" fill="url(#${u}cb)"/>
     <g class="l7-energy"><ellipse cx="0" cy="33" rx="60" ry="15" fill="url(#${u}en)"/></g>
     <rect x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="11" fill="#fff" opacity=".05"/></g>`,
  /** شفاف: خطوط فضية فقط */
  pureLines: (u) => `<defs>${l7Stops(u + "pl", [[0, "#ffffff", 0], [0.45, "#e9edf6", 0.75], [1, "#ffffff"]], 'gradientUnits="userSpaceOnUse" x1="60" x2="352" y1="0" y2="0"')}</defs>
   <path d="M60 ${RY0 + 2}H352" stroke="url(#${u}pl)" stroke-width="1.3"/>
   <path class="l7-hair" d="M60 ${RY1 - 2}H352" stroke="url(#${u}pl)" stroke-width=".8" opacity=".6"/>
   <path d="M300 ${RY0 + 2}H352" stroke="#fff" stroke-width="1.6" opacity=".55" stroke-linecap="round"/>`,
};

// =====================================================================
// إطارات الصور (الطبقة 3) — SVG بحجم 80×80 حول الصورة
// =====================================================================
function l7FrameWrap(inner) { return `<svg class="l7-frame" viewBox="0 0 80 80" width="80" height="80">${inner}</svg>`; }
export const L7_FRAMES = {
  /** كريستالي بأوجه + بريق يدور حول الحافة (كما في المرجع) */
  crystal: (u) => {
    const seg = [];
    for (let k = 0; k < 26; k++) {
      const a0 = (k / 26) * Math.PI * 2, a1 = ((k + 1) / 26) * Math.PI * 2, r0 = 25.6, r1 = k % 2 ? 29.6 : 30.6;
      const p = (r, a) => `${(40 + r * Math.cos(a)).toFixed(2)},${(40 + r * Math.sin(a)).toFixed(2)}`;
      seg.push(`<polygon points="${p(r0, a0)} ${p(r1, a0 + 0.03)} ${p(r1, a1 - 0.03)} ${p(r0, a1)}" fill="${["var(--ta)", "var(--tb)", "#ffffff", "var(--td)", "var(--ta)", "#ffffff"][k % 6]}" opacity="${k % 3 ? 0.92 : 0.7}"/>`);
    }
    return l7FrameWrap(`<circle class="l7-glow" cx="40" cy="40" r="30" fill="none" stroke="var(--tc)" stroke-width="3" opacity=".55"/>
      <g class="l7-spin-slow">${seg.join("")}</g>
      <circle cx="40" cy="40" r="25.5" fill="none" stroke="#fff" stroke-width="1"/>
      <circle cx="40" cy="40" r="30.8" fill="none" stroke="var(--td)" stroke-width=".8" opacity=".9"/>
      <circle class="l7-orbitglint" cx="40" cy="40" r="28" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="9 167"/>`);
  },
  /** ذهب ملكي محفور */
  royal: (u) => {
    const ticks = []; for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; ticks.push(`<line x1="${40 + 27.6 * Math.cos(a)}" y1="${40 + 27.6 * Math.sin(a)}" x2="${40 + 29.6 * Math.cos(a)}" y2="${40 + 29.6 * Math.sin(a)}" stroke="var(--td)" stroke-width=".8"/>`); }
    return l7FrameWrap(`<defs>${l7Stops(u + "fr", [[0, "var(--ta)"], [0.45, "var(--tb)"], [0.7, "var(--tc)"], [1, "var(--ta)"]], 'x1="0" x2="1" y1="0" y2="1"')}</defs>
      <circle class="l7-glow" cx="40" cy="40" r="31" fill="none" stroke="var(--tb)" stroke-width="3" opacity=".5"/>
      <circle cx="40" cy="40" r="28.6" fill="none" stroke="url(#${u}fr)" stroke-width="5.4"/>${ticks.join("")}
      <circle cx="40" cy="40" r="25.6" fill="none" stroke="#fff8dc" stroke-width=".9"/><circle cx="40" cy="40" r="31.6" fill="none" stroke="var(--tc)" stroke-width=".8"/>
      <circle class="l7-orbitglint" cx="40" cy="40" r="28.6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="6 174"/>`);
  },
  /** حلقة ألماسية متعددة الأوجه */
  facet: (u) => {
    const g = []; for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, x = 40 + 28.4 * Math.cos(a), y = 40 + 28.4 * Math.sin(a); g.push(`<path class="l7-twk" style="animation-delay:${(k * 0.31) % 2.4}s" d="M${x} ${y - 3.2}l2.6 3.2-2.6 3.2-2.6-3.2z" fill="#fff" stroke="var(--tb)" stroke-width=".5"/>`); }
    return l7FrameWrap(`<circle class="l7-glow" cx="40" cy="40" r="30" fill="none" stroke="var(--tc)" stroke-width="3" opacity=".55"/>
      <circle cx="40" cy="40" r="28.4" fill="none" stroke="var(--tb)" stroke-width="4.4" opacity=".55"/><circle cx="40" cy="40" r="25.6" fill="none" stroke="#e9fbff" stroke-width="1"/>
      <circle cx="40" cy="40" r="31" fill="none" stroke="#e9fbff" stroke-width=".6"/>${g.join("")}`);
  },
  /** حلقة لؤلؤ */
  pearl: (u) => {
    const g = []; for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; g.push(`<circle cx="${(40 + 28.2 * Math.cos(a)).toFixed(2)}" cy="${(40 + 28.2 * Math.sin(a)).toFixed(2)}" r="2.6" fill="url(#${u}pp)"/>`); }
    return l7FrameWrap(`<defs><radialGradient id="${u}pp" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="var(--ta)"/><stop offset="1" stop-color="var(--tc)"/></radialGradient></defs>
      <circle class="l7-glow" cx="40" cy="40" r="30" fill="none" stroke="var(--tb)" stroke-width="3" opacity=".45"/>
      <circle cx="40" cy="40" r="25.6" fill="none" stroke="#fff" stroke-width="1"/><g class="l7-spin-slow">${g.join("")}</g>`);
  },
  /** أوبسيديان بأوجه بنفسجية */
  obsidian: (u) => {
    const seg = []; for (let k = 0; k < 14; k++) { const a0 = (k / 14) * Math.PI * 2, a1 = ((k + 1) / 14) * Math.PI * 2; const p = (r, a) => `${(40 + r * Math.cos(a)).toFixed(2)},${(40 + r * Math.sin(a)).toFixed(2)}`; seg.push(`<polygon points="${p(25.6, a0)} ${p(30.6, a0 + 0.1)} ${p(30.6, a1 - 0.1)} ${p(25.6, a1)}" fill="${k % 2 ? "#120a22" : "#241044"}" stroke="#7c3aed" stroke-width=".5"/>`); }
    return l7FrameWrap(`<circle class="l7-glow" cx="40" cy="40" r="30.5" fill="none" stroke="#a855f7" stroke-width="3" opacity=".6"/>${seg.join("")}
      <circle cx="40" cy="40" r="25.5" fill="none" stroke="var(--tb)" stroke-width="1.1"/><circle cx="40" cy="40" r="31" fill="none" stroke="var(--tb)" stroke-width=".7" opacity=".8"/>
      <circle class="l7-orbitglint" cx="40" cy="40" r="28" fill="none" stroke="#e9d5ff" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="5 171"/>`);
  },
  /** إطار كريستالي رفيع دون خلفية */
  outline: (u) => l7FrameWrap(`<circle cx="40" cy="40" r="26.2" fill="none" stroke="#fff" stroke-width="1.4"/><circle cx="40" cy="40" r="29.4" fill="none" stroke="var(--tb)" stroke-width="1" opacity=".9"/>
      <circle class="l7-orbitglint" cx="40" cy="40" r="29.4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="7 178"/>`),
};

// =====================================================================
// مكتبة المؤثرات حول الصور (نواة الـ 50 مؤثراً) — كل مؤثر: طبقة خلفية + أمامية
// صُممت لتبقى على محيط الإطار فلا تغطي وجه المستخدم.
// =====================================================================
function l7OrbitKF() {
  // مسار إهليلجي ثلاثي الأبعاد: يمر خلف الصورة (z منخفض/صغير/باهت) ثم أمامها (z مرتفع/كبير)
  let s = "@keyframes l7orb{";
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2, x = Math.cos(a) * 38, y = Math.sin(a) * 12 - 4, f = Math.sin(a);
    s += `${((i / 24) * 100).toFixed(2)}%{transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(0.72 + 0.38 * (f + 1) / 2).toFixed(2)});opacity:${(0.55 + 0.45 * (f + 1) / 2).toFixed(2)};z-index:${f > 0 ? 6 : 1}}`;
  }
  return s + "}";
}
const L7_DIA = `<svg viewBox="0 0 20 20" width="13" height="13"><path d="M4 6h12l3 3-9 9-9-9z" fill="#e9fbff" stroke="#7fd3ff" stroke-width=".8"/><path d="M4 6l3 3h6l3-3M1 9h18M7 9l3 9 3-9M7 9l3-3 3 3" fill="none" stroke="#5fb6e8" stroke-width=".6"/><path d="M5 6.6l2 2h3z" fill="#fff"/></svg>`;
const L7_BF = (c) => `<div class="l7-bf"><i class="l7-bfl"><svg viewBox="0 0 12 16"><path d="M12 8C9 1 2-1 1 3c-1 3 3 4 6 5-4 0-6 3-5 5 2 3 7-1 10-5z" fill="${c}" stroke="#fff" stroke-width=".5"/></svg></i><i class="l7-bfr"><svg viewBox="0 0 12 16"><path d="M0 8c3-7 10-9 11-5 1 3-3 4-6 5 4 0 6 3 5 5-2 3-7-1-10-5z" fill="${c}" stroke="#fff" stroke-width=".5"/></svg></i></div>`;

export const L7_FX = {
  glint: { name: "انعكاسات كريستالية", back: () => "", front: () => `<i class="l7fx-star" style="--x:-21px;--y:-20px"></i><i class="l7fx-star" style="--x:22px;--y:14px;animation-delay:1.3s"></i>` },
  wings: {
    name: "أجنحة ملكية تفتح وتغلق",
    back: (u) => {
      const fe = []; // ريش منفصل يتفرّع من جذر واحد قرب الصورة
      for (let k = 0; k < 7; k++) {
        const a = ((-168 + k * 13) * Math.PI) / 180, L = 54 - k * 4.2, w = 6.2 - k * 0.35, rx = 58, ry = 44;
        const tx = rx + Math.cos(a) * L, ty = ry + Math.sin(a) * L, nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
        const mx = rx + Math.cos(a) * L * 0.55, my = ry + Math.sin(a) * L * 0.55;
        fe.push(`<path d="M${rx} ${ry}Q${(mx + nx).toFixed(1)} ${(my + ny).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}Q${(mx - nx).toFixed(1)} ${(my - ny).toFixed(1)} ${rx} ${ry}z" fill="url(#${u}wg)" stroke="#6b4708" stroke-width=".45"/><path d="M${rx} ${ry}L${(rx + Math.cos(a) * L * 0.9).toFixed(1)} ${(ry + Math.sin(a) * L * 0.9).toFixed(1)}" stroke="#fff3c4" stroke-width=".5" opacity=".8"/>`);
      }
      const defs = `<defs>${l7Stops(u + "wg", [[0, "#fff3c4"], [0.45, "#f2c443"], [1, "#8a5a06"]], 'x1="1" x2="0" y1="1" y2="0"')}</defs>`;
      return `<svg class="l7fx-wing l7fx-wing-l" viewBox="0 0 60 50" width="72" height="60">${defs}${fe.join("")}</svg><svg class="l7fx-wing l7fx-wing-r" viewBox="0 0 60 50" width="72" height="60"><g transform="translate(60 0) scale(-1 1)">${fe.join("")}</g></svg>`;
    },
    front: () => "",
  },
  orbit: { name: "ألماس يدور بمسار ثلاثي الأبعاد", back: () => "", front: () => [0, 1, 2, 3].map((k) => `<i class="l7fx-orb" style="animation-delay:${-k * 1.15}s">${L7_DIA}</i>`).join("") },
  butterflies: { name: "فراشات ترفرف فعلياً", back: () => "", front: () => [["#f9c6e4", 0, "a"], ["#ffffff", -2.2, "b"], ["#c9a7ff", -4.1, "c"]].map(([c, d, p]) => `<div class="l7fx-bfp l7fx-bfp-${p}" style="animation-delay:${d}s">${L7_BF(c)}</div>`).join("") },
  lightning: {
    name: "برق يمر حول الإطار", back: () => "",
    front: () => `<svg class="l7fx-bolt" viewBox="0 0 110 110" width="110" height="110">${[["M55 14l-4 7 5 2-6 9", 0], ["M92 48l-7 3 3 5-8 4", 0.55], ["M20 70l7-2-2 6 8-1", 1.1], ["M70 94l-3-7 6-1-5-7", 1.6]].map(([d, dl]) => `<g class="l7fx-bz" style="animation-delay:${dl}s"><path d="${d}" stroke="#c084fc" stroke-width="3.2" fill="none" stroke-linejoin="round" opacity=".55"/><path d="${d}" stroke="#fff" stroke-width="1.2" fill="none" stroke-linejoin="round"/></g>`).join("")}</svg>`,
  },
  flame: { name: "لهب سينمائي ناعم", back: () => `<div class="l7fx-flames">${[0, 1, 2, 3, 4, 5, 6].map((k) => `<i style="--a:${-75 + k * 25}deg;animation-delay:${-k * 0.23}s"></i>`).join("")}</div>`, front: () => "" },
  stars: { name: "نجوم تلمع وتختفي", back: () => "", front: () => [[-30, -14, 0], [28, -22, 0.7], [33, 18, 1.4], [-26, 24, 2.1], [0, -36, 2.8]].map(([x, y, d]) => `<i class="l7fx-star" style="--x:${x}px;--y:${y}px;animation-delay:${d}s"></i>`).join("") },
  halo: { name: "هالة ضوئية أمام الصورة وخلفها", back: () => `<i class="l7fx-halo"></i>`, front: () => `<i class="l7fx-arc"></i>` },
  particles: { name: "جزيئات ذهبية تتجمع", back: () => "", front: () => Array.from({ length: 12 }, (_, k) => `<i class="l7fx-pt" style="--a:${k * 30}deg;animation-delay:${-(k * 0.19).toFixed(2)}s"></i>`).join("") },
  shards: { name: "شظايا جليدية تتشكل", back: () => "", front: () => Array.from({ length: 8 }, (_, k) => `<i class="l7fx-sh" style="--a:${k * 45 + 10}deg;animation-delay:${-(k * 0.4).toFixed(2)}s"></i>`).join("") },
};

/** التاج الطائف فوق المتصدر (الطبقة 10) */
function l7Crown(u) {
  return `<svg class="l7-crown" viewBox="0 0 40 28" width="34" height="24"><defs>${l7Stops(u + "cr", [[0, "#fff3c4"], [0.45, "#f2c443"], [1, "#8a5a06"]], 'x1="0" x2="0" y1="0" y2="1"')}</defs>
    <path d="M4 22L2 7l9 7 9-12 9 12 9-7-2 15z" fill="url(#${u}cr)" stroke="#5a3b05" stroke-width=".8" stroke-linejoin="round"/>
    <rect x="4" y="21" width="32" height="4.5" rx="1.5" fill="url(#${u}cr)" stroke="#5a3b05" stroke-width=".7"/>
    <circle cx="20" cy="14" r="2.4" fill="#e11d48" stroke="#fff" stroke-width=".6"/><circle cx="11" cy="17" r="1.6" fill="#2563eb"/><circle cx="29" cy="17" r="1.6" fill="#16a34a"/>
    <circle cx="2" cy="7" r="1.6" fill="#fff3c4"/><circle cx="20" cy="2" r="1.8" fill="#fff3c4"/><circle cx="38" cy="7" r="1.6" fill="#fff3c4"/>
    <path d="M7 22l-1.5-10" stroke="#fff" stroke-opacity=".6" stroke-width=".8"/></svg>`;
}

// =====================================================================
// V8 — Fantastic Exclusive Collection: أصول الدفعة الأولى (10 تصاميم حصرية)
// كل تصميم يختلف في الخامة والتكوين والحركة — وليس اللون فقط. الأولوية للشفافية الحقيقية.
// =====================================================================
const L7_BRAND = ["#9fd0ff", "#4d8dff", "#1546c9"];
function l7Rib(u, fill, stroke, sw) { return `<rect class="l7-rib" x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="${RY1 - RY0}" rx="${RR}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`; }
function l7Beam(u, c) { // ضوء ناعم يمر خلف الاسم — شريط متدرّج بلا خط حاد حتى لا يبدو كشطب للنص
  return `<defs>${l7Stops(u + "bm", [[0, c, 0], [0.5, c, 0.5], [1, c, 0]])}<radialGradient id="${u}bv" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="${u}bk"><rect x="0" y="22" width="110" height="22" fill="url(#${u}bv)"/></mask></defs><g class="l7-beam"><rect x="0" y="22" width="110" height="22" fill="url(#${u}bm)" mask="url(#${u}bk)"/></g>`;
}
Object.assign(L7_BODY, {
  /** زجاج شبحي خفيف: تعبئة شبه معدومة + حافة ضوئية + خط ضوئي خلف الاسم */
  ghostGlass: (u) => `<defs>${l7Stops(u + "gt", [[0, "#fff", 0.42], [1, "#fff", 0]], 'x1="0" x2="0" y1="0" y2="1"')}${l7Stops(u + "gf", [[0, "#ffffff", 0.02], [0.6, "#ffffff", 0.07], [1, "#ffffff", 0.14]])}${l7Clip(u)}</defs>
   ${l7Rib(u, `url(#${u}gf)`, "rgba(255,255,255,.55)", 1)}
   <g clip-path="url(#${u}c)"><rect x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="9" fill="url(#${u}gt)"/><path d="M${RX0 + 20} ${RY1 - 1}H${RX1 - 20}" stroke="#000" stroke-opacity=".18" stroke-width="1"/>
   <polygon points="236,${RY0} 248,${RY0} 232,${RY1} 220,${RY1}" fill="#fff" opacity=".07"/></g>${l7Beam(u, "#ffffff")}`,
  /** بدون أي خلفية إطلاقاً */
  none: () => "",
  /** شريط بلاتيني نحيف تحت الاسم فقط (بلا خلفية) + ومضات ألماسية تجري عليه */
  slimPlatinum: (u) => `<defs>${l7Stops(u + "sp", [[0, "#ffffff"], [0.35, "#c9d0de"], [0.55, "#f4f7fc"], [0.8, "#7d879e"], [1, "#e4e9f2"]], 'x1="0" x2="0" y1="0" y2="1"')}${l7Stops(u + "sf", [[0, "#fff", 0], [0.3, "#fff", 1], [1, "#fff", 1]], 'gradientUnits="userSpaceOnUse" x1="96" x2="200" y1="0" y2="0"')}
     <mask id="${u}sm"><rect x="96" y="38" width="262" height="10" fill="url(#${u}sf)"/></mask></defs>
   <g mask="url(#${u}sm)"><rect x="96" y="40" width="262" height="5.4" rx="2.7" fill="url(#${u}sp)" stroke="#5d6680" stroke-width=".4"/><rect x="100" y="40.6" width="254" height="1.4" rx=".7" fill="#fff" opacity=".85"/></g>
   ${[0, 1, 2].map((k) => `<g class="l7-dglint" style="animation-delay:${-k * 1.3}s"><path d="M0-5L1-1 5 0 1 1 0 5-1 1-5 0-1-1z" fill="#fff" transform="translate(0 42.7)"/></g>`).join("")}`,
  /** كحلي ليلي بحافتين فضيتين وغبار نجوم + خط فضي يمر خلف الاسم */
  midnight: (u) => { const st = [[40, 20], [150, 44], [210, 18], [260, 47], [300, 24], [120, 22], [330, 40], [70, 46]].map(([x, y], k) => `<circle class="l7-dust" style="animation-delay:${-k * 0.7}s" cx="${x}" cy="${y}" r="${k % 3 ? 0.6 : 0.9}" fill="#fff"/>`).join("");
    return `<defs>${l7Stops(u + "b", [[0, "#04060f", 0.92], [0.6, "#0a1128", 0.92], [0.9, "#18234a", 0.95], [1, "#2c3a6b"]])}${l7Clip(u)}</defs>
   ${l7Rib(u, `url(#${u}b)`, "#c9d0de", 1.1)}<rect x="${RX0 + 2.6}" y="${RY0 + 2.6}" width="${RX1 - RX0 - 5.2}" height="${RY1 - RY0 - 5.2}" rx="${RR - 2.6}" fill="none" stroke="#c9d0de" stroke-opacity=".35" stroke-width=".5"/>
   <g clip-path="url(#${u}c)">${st}<rect x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="8" fill="#fff" opacity=".05"/></g>${l7Beam(u, "#dfe6f5")}`; },
  /** ذهب وردي معدني مع طيّات حرير ولمعان وردي */
  roseSilk: (u) => `<defs>${l7Stops(u + "b", [[0, "#220e12"], [0.46, "#4a2228"], [0.7, "#a86a62"], [0.86, "#e9b8a5"], [0.95, "#fbe3d8"], [1, "#fff5ef"]])}
     ${l7Stops(u + "r", [[0, "#fff1ea"], [0.5, "#b87a68"], [1, "#ffe2d6"]], 'x1="0" x2="0" y1="0" y2="1"')}${l7Stops(u + "fd", [[0, "#fff", 0], [0.5, "#fff", 0.22], [1, "#fff", 0]], 'x1="0" x2="0" y1="0" y2="1"')}
     ${l7Stops(u + "sh", [[0, "#ffd9cc", 0], [0.5, "#ffe9e1", 0.55], [1, "#ffd9cc", 0]])}${l7Clip(u)}</defs>
   ${l7Rib(u, `url(#${u}b)`, `url(#${u}r)`, 1.5)}
   <g clip-path="url(#${u}c)"><path d="M90 53C150 30 210 22 372 24v6C220 30 160 38 110 53z" fill="url(#${u}fd)"/><path d="M180 53c50-14 110-18 192-14v4c-80-2-130 2-172 10z" fill="url(#${u}fd)" opacity=".7"/>
   <g class="l7-sheen l7-sheen-rose"><polygon points="0,${RY0} 40,${RY0} 20,${RY1} -20,${RY1}" fill="url(#${u}sh)"/></g></g>`,
  /** أسود مصقول بخامة معدن مفرّش + لمعان معدني واقعي + لمسة ذهبية واحدة */
  brushedBlack: (u) => `<defs>${l7Stops(u + "b", [[0, "#050505"], [0.5, "#0d0d0e"], [0.85, "#1b1b1d"], [1, "#2a2a2d"]])}
     <pattern id="${u}br" width="40" height="3" patternUnits="userSpaceOnUse"><rect y="0" width="40" height=".6" fill="#fff" opacity=".05"/><rect y="1.5" width="40" height=".4" fill="#fff" opacity=".03"/></pattern>
     <radialGradient id="${u}mh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
     ${l7Stops(u + "gl", [[0, "#f2c443", 0], [1, "#f2c443"]], 'gradientUnits="userSpaceOnUse" x1="250" x2="360" y1="0" y2="0"')}${l7Clip(u)}</defs>
   ${l7Rib(u, `url(#${u}b)`, "#3a3a3e", 1.2)}
   <g clip-path="url(#${u}c)"><rect x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="${RY1 - RY0}" fill="url(#${u}br)"/>
   <g class="l7-metal"><ellipse cx="0" cy="33" rx="70" ry="30" fill="url(#${u}mh)"/><ellipse cx="0" cy="33" rx="5" ry="24" fill="url(#${u}mh)" transform="skewX(-18)"/></g>
   <rect x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="1.6" fill="#fff" opacity=".12"/></g>
   <path d="M250 ${RY0 + 0.6}H352" stroke="url(#${u}gl)" stroke-width="1.2"/>`,
  /** بلاتين جليدي مع صقيع يتشكل على الحواف */
  frostPlatinum: (u) => { const br = (x, y, a, L, k) => { const r = (a * Math.PI) / 180, ex = x + Math.cos(r) * L, ey = y + Math.sin(r) * L; let d = `M${x} ${y}L${ex.toFixed(1)} ${ey.toFixed(1)}`; for (let i = 1; i <= 3; i++) { const t = i / 4, px = x + Math.cos(r) * L * t, py = y + Math.sin(r) * L * t, l = L * (0.32 - t * 0.06); for (const s2 of [-1, 1]) { const rr = r + s2 * 0.75; d += `M${px.toFixed(1)} ${py.toFixed(1)}l${(Math.cos(rr) * l).toFixed(1)} ${(Math.sin(rr) * l).toFixed(1)}`; } } return `<path class="l7-frost" style="animation-delay:${-k * 0.8}s" pathLength="100" d="${d}"/>`; };
    return `<defs>${l7Stops(u + "b", [[0, "#151c27"], [0.45, "#273246"], [0.7, "#8592a8"], [0.86, "#d6deea"], [1, "#f6f9fd"]])}${l7Stops(u + "r", [[0, "#ffffff"], [0.5, "#a3afc2"], [1, "#eef3f9"]], 'x1="0" x2="0" y1="0" y2="1"')}${l7Clip(u)}</defs>
   ${l7Rib(u, `url(#${u}b)`, `url(#${u}r)`, 1.5)}
   <g clip-path="url(#${u}c)" fill="none" stroke="#eaf4ff" stroke-width=".7" stroke-linecap="round" opacity=".85">${br(8, 30, -20, 26, 0)}${br(8, 38, 18, 30, 1)}${br(14, 50, -40, 22, 2)}${br(16, 15, 35, 20, 3)}${br(150, 53, -70, 16, 4)}${br(200, 13, 100, 14, 5)}</g>
   <g clip-path="url(#${u}c)"><rect x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="10" fill="#fff" opacity=".1"/></g>`; },
  /** قيمنق احترافي: كربون بطرف مائل + شريط نيون + مسح ضوئي */
  gamingCarbon: (u) => `<defs>${l7Stops(u + "b", [[0, "#07090c"], [0.6, "#0d1117"], [1, "#151b24"]])}
     <pattern id="${u}cw" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#fff" opacity=".045"/><rect x="4" y="4" width="4" height="4" fill="#fff" opacity=".045"/><rect x="4" width="4" height="4" fill="#000" opacity=".2"/></pattern>
     ${l7Stops(u + "nn", [[0, "#ff2e63", 0], [0.15, "#ff2e63"], [0.35, "#00e5ff"], [1, "#00e5ff"]], 'gradientUnits="userSpaceOnUse" x1="20" x2="372" y1="0" y2="0"')}
     ${l7Stops(u + "sc", [[0, "#00e5ff", 0], [0.5, "#00e5ff", 0.35], [1, "#00e5ff", 0]])}
     <clipPath id="${u}c"><path d="M26 ${RY0}H372V${RY1}H8z"/></clipPath></defs>
   <path class="l7-rib" d="M26 ${RY0}H372V${RY1}H8z" fill="url(#${u}b)" stroke="#2b3442" stroke-width="1"/>
   <g clip-path="url(#${u}c)"><rect x="0" y="${RY0}" width="${L7W}" height="40" fill="url(#${u}cw)"/><g class="l7-scan"><rect x="0" y="${RY0}" width="26" height="40" fill="url(#${u}sc)"/></g>
   <rect x="0" y="${RY1 - 2.4}" width="${L7W}" height="2.4" fill="url(#${u}nn)"/><rect x="0" y="${RY0}" width="${L7W}" height="1" fill="#fff" opacity=".1"/></g>
   <path d="M26 ${RY0}l-4 10" stroke="#00e5ff" stroke-width="1.2" opacity=".8"/>`,
  /** B6O6 السينمائي: أزرق الهوية + وهج عدسة أنامورفي يعبر الشريط */
  cinemaBrand: (u) => `<defs>${l7Stops(u + "b", [[0, "#03060f"], [0.5, "#071233"], [0.78, "#0f2c7a"], [0.92, L7_BRAND[1]], [1, L7_BRAND[0]]])}
     ${l7Stops(u + "r", [[0, L7_BRAND[0]], [0.5, L7_BRAND[2]], [1, "#d9ecff"]], 'x1="0" x2="0" y1="0" y2="1"')}
     ${l7Stops(u + "fl", [[0, "#9fd0ff", 0], [0.5, "#e8f4ff", 1], [1, "#9fd0ff", 0]])}
     <radialGradient id="${u}fc" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#bfe0ff" stop-opacity=".6"/><stop offset="1" stop-color="#4d8dff" stop-opacity="0"/></radialGradient>${l7Clip(u)}</defs>
   ${l7Rib(u, `url(#${u}b)`, `url(#${u}r)`, 1.4)}
   <g clip-path="url(#${u}c)"><rect x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="10" fill="#fff" opacity=".07"/></g>
   <g clip-path="url(#${u}c)"><g class="l7-lens"><rect x="-140" y="32.4" width="280" height="1.2" fill="url(#${u}fl)"/><ellipse cx="0" cy="33" rx="9" ry="5" fill="url(#${u}fc)"/><circle cx="-46" cy="33" r="3" fill="#9fd0ff" opacity=".18"/><circle cx="-70" cy="33" r="5" fill="none" stroke="#9fd0ff" stroke-opacity=".2"/></g></g>`,
});

Object.assign(L7_ORN, {
  /** توقيع ذهبي بخط حر يُرسم */
  swash: (u) => `<g class="l7-orn"><defs>${l7Stops(u + "sw", [[0, "#8a5a06"], [0.5, "#ffe08a"], [1, "#d4a234"]], 'gradientUnits="userSpaceOnUse" x1="100" x2="168" y1="0" y2="0"')}</defs>
    <path class="l7-swash" pathLength="100" d="M102 38c8-11 21-12 26-6 4 5-2 10-7 7-4-2-1-8 6-8 13 0 22 7 40 3" fill="none" stroke="url(#${u}sw)" stroke-width="1.6" stroke-linecap="round"/><circle cx="167" cy="34" r="1.6" fill="#ffe08a"/></g>`,
  /** أسهم كريستالية صغيرة تتوهج بالتتابع */
  chevCrystal: (u) => `<g class="l7-orn">${[0, 1, 2].map((k) => `<path class="l7-chev" style="animation-delay:${k * 0.25}s" d="M${118 + k * 12} 27l7 6-7 6" fill="none" stroke="#f4f8ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}</g>`,
  /** ثلاث ألماسات متدرجة */
  diaTrio: (u) => `<g class="l7-orn"><defs>${l7Stops(u + "d3", [[0, "#ffffff"], [0.5, "#dfe6f2"], [1, "#8d97ad"]], 'x1="0" x2="1" y1="0" y2="1"')}</defs>
    ${[[116, 4.2, 0.2], [134, 6.4, 0], [152, 4.2, 0.4]].map(([x, r, dl]) => `<path class="l7-gem" style="animation-delay:${dl}s" d="M${x} ${33 - r}l${r} ${r}-${r} ${r}-${r}-${r}z" fill="url(#${u}d3)" stroke="#fff" stroke-width=".5"/><path d="M${x} ${33 - r}l${r * 0.35} ${r}-${r * 0.35} ${r}z" fill="#fff" opacity=".6"/>`).join("")}</g>`,
  /** هلال فضي ونجمة */
  crescent: (u) => `<g class="l7-orn"><defs>${l7Stops(u + "mn", [[0, "#ffffff"], [1, "#9aa4bd"]], 'x1="0" x2="1" y1="0" y2="1"')}</defs>
    <path d="M110 33h12M146 33h16" stroke="#c9d0de" stroke-opacity=".5" stroke-width=".8"/>
    <path d="M139 24a10 10 0 1 0 0 18 8 8 0 1 1 0-18z" fill="url(#${u}mn)"/><path class="l7-flare" d="M142 27l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="#fff"/></g>`,
  /** وردة بتلات ذهب وردي */
  rose: (u) => `<g class="l7-orn"><defs><radialGradient id="${u}ro" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fff1ea"/><stop offset=".5" stop-color="#e9a48f"/><stop offset="1" stop-color="#8a3f3a"/></radialGradient></defs>
    <path d="M104 33h14M150 33h16" stroke="#f3c7b4" stroke-opacity=".6" stroke-width=".8"/>
    <path d="M122 36c-2 4 3 8 8 6M146 36c2 4-3 8-8 6" fill="none" stroke="#9ec29a" stroke-width="1.2"/><path d="M124 40c-4 0-6-3-5-5 3 0 5 2 5 5zM144 40c4 0 6-3 5-5-3 0-5 2-5 5z" fill="#7ea67a"/>
    <g class="l7-gem"><circle cx="134" cy="32" r="8.2" fill="url(#${u}ro)"/><path d="M134 25c-4 1-6 5-4 8 2 3 7 2 8-1 1-3-1-5-4-4-2 1-2 3 0 3" fill="none" stroke="#7a2f2c" stroke-width=".8" opacity=".75"/><path d="M127 30c1 5 6 8 11 5M141 29c0 4-2 6-5 7" fill="none" stroke="#fff1ea" stroke-width=".7" opacity=".7"/></g></g>`,
  /** خط ذهبي أحادي للإصدار الأسود */
  monoGold: (u) => `<g class="l7-orn"><path d="M104 31.8h24M104 34.2h24M140 31.8h24M140 34.2h24" stroke="#f2c443" stroke-opacity=".55" stroke-width=".55"/><path class="l7-gem" d="M134 29l4 4-4 4-4-4z" fill="none" stroke="#f2c443" stroke-width="1"/><circle cx="134" cy="33" r="1.2" fill="#f2c443"/></g>`,
  /** ندفة صقيع تدور ببطء */
  flake: (u) => `<g class="l7-orn"><path d="M106 33h14M148 33h16" stroke="#eaf4ff" stroke-opacity=".55" stroke-width=".8"/><g class="l7-flake" fill="none" stroke="#f4f9ff" stroke-width="1.1" stroke-linecap="round">${[0, 60, 120].map((a) => `<g transform="rotate(${a} 134 33)"><path d="M124 33h20M127 33l-2-3M127 33l-2 3M141 33l2-3M141 33l2 3"/></g>`).join("")}<circle cx="134" cy="33" r="1.6" fill="#fff"/></g></g>`,
  /** أسهم نيون للقيمنق */
  chevrons: (u) => `<g class="l7-orn">${[0, 1, 2, 3].map((k) => `<path class="l7-chev l7-chev-n" style="animation-delay:${k * 0.15}s" d="M${112 + k * 10} 26l8 7-8 7h-4l8-7-8-7z" fill="#00e5ff"/>`).join("")}</g>`,
  /** علامة B6O6: تشغيل وموجتا بث (بدون شخصيات) */
  b6mark: (u) => `<g class="l7-orn"><defs>${l7Stops(u + "b6", [[0, L7_BRAND[0]], [1, L7_BRAND[1]]], 'x1="0" x2="1" y1="0" y2="1"')}</defs>
    <path d="M104 33h14M156 33h12" stroke="#9fd0ff" stroke-opacity=".45" stroke-width=".8"/>
    <path d="M127 26v14l12-7z" fill="url(#${u}b6)" stroke="url(#${u}b6)" stroke-width="1.6" stroke-linejoin="round"/>
    <path class="l7-wave" d="M143 28a8 8 0 0 1 0 10" fill="none" stroke="#9fd0ff" stroke-width="1.6" stroke-linecap="round"/><path class="l7-wave l7-wave2" d="M147 25a12 12 0 0 1 0 16" fill="none" stroke="#9fd0ff" stroke-width="1.4" stroke-linecap="round"/></g>`,
});

Object.assign(L7_FRAMES, {
  /** حلقة زجاجية بانكسار ضوئي */
  glass: (u) => l7FrameWrap(`<circle cx="40" cy="40" r="28.2" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="4.4"/><circle cx="40" cy="40" r="25.6" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width=".9"/><circle cx="40" cy="40" r="30.6" fill="none" stroke="var(--tb)" stroke-opacity=".8" stroke-width=".8"/>
    <path d="M18 30a24 24 0 0 1 14-14" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/><circle class="l7-orbitglint" cx="40" cy="40" r="28.2" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 173" opacity=".9"/>`),
  /** حلقتان ذهبيتان رفيعتان ونقطة ضوء تدور */
  goldThin: (u) => l7FrameWrap(`<circle cx="40" cy="40" r="26.2" fill="none" stroke="var(--tb)" stroke-width="1.4"/><circle class="l7-ringdraw" pathLength="100" cx="40" cy="40" r="29.8" fill="none" stroke="var(--ta)" stroke-width=".8"/>
    <g class="l7-orbitglint"><circle cx="40" cy="10.2" r="1.8" fill="#fff"/><circle cx="40" cy="10.2" r="3.6" fill="var(--tb)" opacity=".35"/></g>`),
  /** حلقة منشورية بقوس طيفي ناعم */
  prism: (u) => l7FrameWrap(`<defs>${l7Stops(u + "pr", [[0, "#ff9ad5", 0], [0.25, "#ffd59a"], [0.5, "#9affe0"], [0.75, "#9ac8ff"], [1, "#d59aff", 0]])}</defs>
    <circle cx="40" cy="40" r="26" fill="none" stroke="#fff" stroke-width="1.3"/><circle cx="40" cy="40" r="29.6" fill="none" stroke="var(--tb)" stroke-width=".9"/>
    <circle class="l7-orbitglint" cx="40" cy="40" r="27.8" fill="none" stroke="url(#${u}pr)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="40 135"/>`),
  /** إطار ألماسي مرصّع: 8 ألماسات تومض بالتتابع على حلقة بلاتين */
  bezelDia: (u) => { const g = []; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 - Math.PI / 2, x = 40 + 28.6 * Math.cos(a), y = 40 + 28.6 * Math.sin(a); g.push(`<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})"><path class="l7-twk2" style="animation-delay:${k * 0.35}s" d="M0-3.4l3.4 3.4-3.4 3.4-3.4-3.4z" fill="#fff" stroke="var(--tb)" stroke-width=".6"/></g>`); }
    return l7FrameWrap(`<defs>${l7Stops(u + "pt", [[0, "#ffffff"], [0.5, "var(--tb)"], [1, "var(--td)"]], 'x1="0" x2="1" y1="0" y2="1"')}</defs><circle cx="40" cy="40" r="28.6" fill="none" stroke="url(#${u}pt)" stroke-width="3.2"/><circle cx="40" cy="40" r="25.5" fill="none" stroke="#fff" stroke-width=".9"/>${g.join("")}`); },
  /** إطار القمر: حلقة فضية وظل يدور مثل أطوار القمر */
  moon: (u) => l7FrameWrap(`<circle cx="40" cy="40" r="28" fill="none" stroke="var(--tb)" stroke-width="3"/><circle cx="40" cy="40" r="25.5" fill="none" stroke="#fff" stroke-width=".9"/>
    <circle class="l7-moonsh" cx="40" cy="40" r="28" fill="none" stroke="#04060f" stroke-opacity=".75" stroke-width="3.4" stroke-dasharray="60 116" stroke-linecap="round"/><circle cx="40" cy="40" r="31" fill="none" stroke="#dfe6f5" stroke-opacity=".35" stroke-width=".6"/>`),
  /** ذهب وردي بأربع براعم */
  roseRing: (u) => l7FrameWrap(`<defs>${l7Stops(u + "rr", [[0, "#fff1ea"], [0.5, "var(--tb)"], [1, "#8a3f3a"]], 'x1="0" x2="1" y1="0" y2="1"')}<radialGradient id="${u}bd" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff1ea"/><stop offset="1" stop-color="#c46a5c"/></radialGradient></defs>
    <circle cx="40" cy="40" r="28.2" fill="none" stroke="url(#${u}rr)" stroke-width="3.4"/><circle cx="40" cy="40" r="25.5" fill="none" stroke="#fff1ea" stroke-width=".9"/>
    <g class="l7-spin-slow">${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a} 40 40)"><circle cx="40" cy="11.8" r="3" fill="url(#${u}bd)"/><path d="M38 9.6c1 1.2 3 1.2 4 0" stroke="#7a2f2c" stroke-width=".5" fill="none"/></g>`).join("")}</g>`),
  /** إطار الساعة الفاخرة: علامات دقائق ذهبية تدور ببطء */
  bezel: (u) => { const t = []; for (let k = 0; k < 60; k++) { const a = (k / 60) * Math.PI * 2, big = k % 15 === 0, r0 = big ? 26.6 : 28.2; t.push(`<line x1="${(40 + r0 * Math.cos(a)).toFixed(2)}" y1="${(40 + r0 * Math.sin(a)).toFixed(2)}" x2="${(40 + 30.2 * Math.cos(a)).toFixed(2)}" y2="${(40 + 30.2 * Math.sin(a)).toFixed(2)}" stroke="${big ? "var(--ta)" : "var(--tb)"}" stroke-width="${big ? 1.6 : 0.5}"/>`); }
    return l7FrameWrap(`<circle cx="40" cy="40" r="28.4" fill="none" stroke="#0b0b0c" stroke-width="5"/><g class="l7-spin-slow l7-spin-watch">${t.join("")}</g><circle cx="40" cy="40" r="25.6" fill="none" stroke="var(--tb)" stroke-width=".8"/><circle cx="40" cy="40" r="31.2" fill="none" stroke="#3a3a3e" stroke-width=".8"/>
      <circle class="l7-orbitglint" cx="40" cy="40" r="31.2" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="10 186" opacity=".7"/>`); },
  /** حلقة بلاتين بأشواك صقيع تتنفس */
  frost: (u) => { const s = []; for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, L = k % 2 ? 3 : 5; s.push(`<path class="l7-spike" style="animation-delay:${-k * 0.2}s" d="M${(40 + 29 * Math.cos(a - 0.05)).toFixed(2)} ${(40 + 29 * Math.sin(a - 0.05)).toFixed(2)}L${(40 + (29 + L) * Math.cos(a)).toFixed(2)} ${(40 + (29 + L) * Math.sin(a)).toFixed(2)}L${(40 + 29 * Math.cos(a + 0.05)).toFixed(2)} ${(40 + 29 * Math.sin(a + 0.05)).toFixed(2)}z" fill="#f4f9ff"/>`); }
    return l7FrameWrap(`<circle cx="40" cy="40" r="27.4" fill="none" stroke="var(--tb)" stroke-width="3.2"/><circle cx="40" cy="40" r="25.5" fill="none" stroke="#fff" stroke-width=".9"/>${s.join("")}`); },
  /** حلقة HUD مقسّمة تدور + مؤشر */
  hud: (u) => l7FrameWrap(`<g class="l7-orbitglint l7-hudspin"><circle cx="40" cy="40" r="29.4" fill="none" stroke="#00e5ff" stroke-width="2" stroke-dasharray="30 16.2"/></g>
    <g class="l7-hudrev"><circle cx="40" cy="40" r="32.4" fill="none" stroke="#00e5ff" stroke-opacity=".5" stroke-width=".8" stroke-dasharray="2 4"/></g>
    <circle cx="40" cy="40" r="26" fill="none" stroke="var(--tb)" stroke-width="1.4"/><path d="M40 4.6l2.4 4h-4.8z" fill="#ff2e63"/>`),
  /** حلقتان بلون الهوية تدوران بعكس بعض */
  dualRing: (u) => l7FrameWrap(`<circle cx="40" cy="40" r="26" fill="none" stroke="var(--tb)" stroke-width="1.3"/>
    <g class="l7-orbitglint"><circle cx="40" cy="40" r="29" fill="none" stroke="#9fd0ff" stroke-width="1.6" stroke-dasharray="46 136.2" stroke-linecap="round"/></g>
    <g class="l7-hudrev"><circle cx="40" cy="40" r="31.8" fill="none" stroke="#4d8dff" stroke-width="1" stroke-dasharray="30 169.8" stroke-linecap="round"/></g>
    <circle cx="40" cy="40" r="29" fill="none" stroke="#4d8dff" stroke-opacity=".25" stroke-width=".6"/>`),
});

Object.assign(L7_FX, {
  glassWings: {
    name: "أجنحة شفافة للمتصدر",
    back: (u) => {
      const fe = [];
      for (let k = 0; k < 6; k++) {
        const a = ((-165 + k * 15) * Math.PI) / 180, L = 52 - k * 4.4, w = 6.4 - k * 0.4, rx = 58, ry = 44;
        const tx = rx + Math.cos(a) * L, ty = ry + Math.sin(a) * L, nx = -Math.sin(a) * w, ny = Math.cos(a) * w, mx = rx + Math.cos(a) * L * 0.55, my = ry + Math.sin(a) * L * 0.55;
        fe.push(`<path d="M${rx} ${ry}Q${(mx + nx).toFixed(1)} ${(my + ny).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}Q${(mx - nx).toFixed(1)} ${(my - ny).toFixed(1)} ${rx} ${ry}z" fill="url(#${u}gw)" stroke="#fff" stroke-opacity=".75" stroke-width=".5"/>`);
      }
      const defs = `<defs>${l7Stops(u + "gw", [[0, "#ffffff", 0.55], [0.6, "#dbe8ff", 0.22], [1, "#ffffff", 0.05]], 'x1="1" x2="0" y1="1" y2="0"')}</defs>`;
      return `<svg class="l7fx-wing l7fx-wing-l" viewBox="0 0 60 50" width="72" height="60">${defs}${fe.join("")}</svg><svg class="l7fx-wing l7fx-wing-r" viewBox="0 0 60 50" width="72" height="60"><g transform="translate(60 0) scale(-1 1)">${fe.join("")}</g></svg>`;
    },
    front: () => "",
  },
  petals: { name: "بتلات ورد بمسارات طبيعية", back: () => "", front: () => [[0, -38, 0], [1, 30, -2.6], [2, -6, -5.1], [3, 40, -7.3]].map(([k, x, d]) => `<i class="l7fx-petal" style="--px:${x}px;animation-delay:${d}s"><i></i></i>`).join("") },
  energy: { name: "قوس طاقة يطارد الإطار", back: () => "", front: () => `<svg class="l7fx-bolt" viewBox="0 0 110 110" width="110" height="110"><circle class="l7fx-chase" cx="55" cy="55" r="33" fill="none" stroke="#00e5ff" stroke-width="1.6" stroke-dasharray="14 193" stroke-linecap="round"/><circle class="l7fx-chase l7fx-chase2" cx="55" cy="55" r="33" fill="none" stroke="#ff2e63" stroke-width="1.2" stroke-dasharray="8 199" stroke-linecap="round"/></svg>` },
  none: { name: "بدون مؤثر", back: () => "", front: () => "" },
});

// خطوط سفلية خاصة
const L7_UL = {
  none: () => "",
  /** خط ذهبي يُرسم من اليمين لليسار وينتهي بالتفاف خطّي */
  swashLine: (u) => `<g class="l7-ul"><defs>${l7Stops(u + "ul", [[0, "var(--tc)", 0], [0.4, "var(--tc)", 0.9], [1, "var(--tb)"]], 'gradientUnits="userSpaceOnUse" x1="180" x2="350" y1="0" y2="0"')}</defs>
    <path class="l7-uldraw" pathLength="100" d="M350 47.3H200c-8 0-14-3-12-7 2-3 7-1 6 2" fill="none" stroke="url(#${u}ul)" stroke-width="1.8" stroke-linecap="round"/></g>`,
};
L7_ORN.quill = (u) => `<g class="l7-orn"><defs>${l7Stops(u + "ql", [[0, "#ffffff", 0.95], [1, "#cfe0ff", 0.35]], 'x1="0" x2="1" y1="0" y2="0"')}</defs>
    <path d="M104 33h10M156 33h10" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/>
    <g class="l7-gem"><path d="M116 38C126 26 142 22 154 24c-6 4-10 9-16 12-7 3-14 3-22 2z" fill="url(#${u}ql)" stroke="#fff" stroke-width=".6"/><path d="M116 38c12-6 24-10 38-14" stroke="#fff" stroke-width=".7" fill="none"/>${[0, 1, 2, 3].map((k) => `<path d="M${126 + k * 6} ${34 - k * 1.8}l3 ${3 - k * 0.3}" stroke="#fff" stroke-opacity=".7" stroke-width=".5"/>`).join("")}</g></g>`;

// =====================================================================
// النماذج الستة
// =====================================================================
export const L7_DESIGNS = [
  { id: "l7_crystalEye", col: "midnight", name: "Crystal Eye — العين الكريستالية", note: "مطابق في التكوين للمرجع", body: "navySilver", orn: "eye", frame: "crystal", fx: "glint", ul: "flow", cap: [[[0, "#ffffff"], [1, "#dfe3ee"]], "#ffffff"], cnt: "#0b1230", nm: "#ffffff", motion: "glide", crown: true },
  { id: "l7_royalGold", col: "royal", name: "Royal Gold — الذهب الملكي", note: "ذهب مصقول وأجنحة ملكية", body: "royalGold", orn: "filigree", frame: "royal", fx: "wings", ul: "draw", cap: [[[0, "#1a1206"], [1, "#050301"]], "#f2c443"], cnt: "#ffe08a", nm: "#fff8e1", motion: "lift", crown: true },
  { id: "l7_diamond", col: "diamond", name: "Diamond Crystal — الألماس الكريستالي", note: "أوجه جليدية وألماس يدور ثلاثي الأبعاد", body: "iceFacet", orn: "diamond", frame: "facet", fx: "orbit", ul: "spark", cap: [[[0, "#ffffff"], [1, "#d8f1ff"]], "#e9fbff"], cnt: "#0b3a63", nm: "#ffffff", motion: "flip", crown: true, ic: "#4fb3ff" },
  { id: "l7_butterfly", col: "butterfly", name: "Butterfly Diamond — الفراشات", note: "لؤلؤ وحرير وفراشات ترفرف", body: "pearlSilk", orn: "butterfly", frame: "pearl", fx: "butterflies", ul: "flow", cap: [[[0, "#3b1647"], [1, "#1f0b27"]], "#f5c6e4"], cnt: "#ffe3f2", nm: "#ffffff", motion: "float", crown: true, ic: "#ff6fae" },
  { id: "l7_blackViolet", col: "black", name: "Black Panther — الأسود البنفسجي", note: "كربون أسود وبرق بنفسجي", body: "carbonViolet", orn: "claw", frame: "obsidian", fx: "lightning", ul: "pulse", cap: [[[0, "#1a1030"], [1, "#07040d"]], "#a78bfa"], cnt: "#ffffff", nm: "#ffffff", motion: "dash", crown: true, ic: "#c084fc" },
  { id: "l7_pureSilver", col: "ghost", name: "Pure Silver — الشفاف الاحترافي", note: "بدون خلفية: خطوط فضية وخط سفلي ذهبي", body: "pureLines", orn: "silverDiv", frame: "outline", fx: "stars", ul: "flow", cap: null, cnt: "#ffffff", nm: "#ffffff", motion: "glide", crown: true, transparent: true },
  // ---------- V8 — الدفعة الحصرية الأولى (10) ----------
  { id: "l8_ghostGlass", v: 8, col: "ghost", name: "Ghost Glass — الزجاج الشبحي", note: "زجاج شبه معدوم + خط ضوئي يمر خلف الاسم", body: "ghostGlass", orn: "chevCrystal", frame: "glass", fx: "halo", ul: "flow", cap: null, cnt: "#ffffff", nm: "#ffffff", motion: "fade", sup: "ring", transparent: true },
  { id: "l8_goldSignature", v: 8, col: "white", name: "Golden Signature — التوقيع الذهبي", note: "بدون أي خلفية: توقيع ذهبي يُرسم تحت الاسم", body: "none", orn: "swash", frame: "goldThin", fx: "particles", ul: "swashLine", cap: null, cnt: "#ffe08a", nm: "#ffffff", motion: "glide", sup: "gold", transparent: true },
  { id: "l8_crystalWings", v: 8, col: "ghost", name: "Crystal Wings — الأجنحة الشفافة", note: "شفاف بالكامل + أجنحة زجاجية للمتصدر", body: "none", orn: "quill", frame: "prism", fx: "glassWings", ul: "flow", cap: null, cnt: "#ffffff", nm: "#ffffff", motion: "swing", sup: "shards", transparent: true, crown: false },
  { id: "l8_diamondElite", v: 8, col: "diamond", name: "Diamond Elite — نخبة الألماس", note: "شريط بلاتيني نحيف ومضات ألماسية وإطار مرصّع", body: "slimPlatinum", orn: "diaTrio", frame: "bezelDia", fx: "none", ul: "none", cap: null, cnt: "#ffffff", nm: "#ffffff", motion: "sweep", sup: "shards", transparent: true },
  { id: "l8_midnight", v: 8, col: "midnight", name: "Midnight — منتصف الليل", note: "كحلي ليلي وهلال فضي وإطار بأطوار القمر", body: "midnight", orn: "crescent", frame: "moon", fx: "stars", ul: "flow", cap: [[[0, "#121a36"], [1, "#05070f"]], "#c9d0de"], cnt: "#ffffff", nm: "#ffffff", motion: "rise3d", sup: "ring", ic: "#dfe6f5" },
  { id: "l8_rose", v: 8, col: "rose", name: "Rose Luxury — الورد الفاخر", note: "ذهب وردي وحرير وبتلات تتساقط طبيعياً", body: "roseSilk", orn: "rose", frame: "roseRing", fx: "petals", ul: "flow", cap: [[[0, "#3a1a1f"], [1, "#1a0a0d"]], "#f3c7b4"], cnt: "#ffe9e1", nm: "#ffffff", motion: "float", sup: "petals", ic: "#ff7a9a" },
  { id: "l8_black", v: 8, col: "black", name: "Black Edition — الإصدار الأسود", note: "معدن أسود مفرّش ولمعان واقعي وإطار ساعة فاخرة", body: "brushedBlack", orn: "monoGold", frame: "bezel", fx: "none", ul: "draw", cap: [[[0, "#161618"], [1, "#050505"]], "#f2c443"], cnt: "#f7d77a", nm: "#ffffff", motion: "sweep", sup: "ring" },
  { id: "l8_icePlatinum", v: 8, col: "ice", name: "Ice Platinum — البلاتين الجليدي", note: "صقيع يتشكل على الحواف وندفة تدور وشظايا", body: "frostPlatinum", orn: "flake", frame: "frost", fx: "shards", ul: "spark", cap: [[[0, "#ffffff"], [1, "#e3ecf6"]], "#ffffff"], cnt: "#1b2a44", nm: "#ffffff", motion: "flip", sup: "shards", ic: "#6fb6e0" },
  { id: "l8_gaming", v: 8, col: "gaming", name: "Gaming Elite — نخبة القيمنق", note: "كربون بطرف مائل ونيون ومسح ضوئي وحلقة HUD", body: "gamingCarbon", orn: "chevrons", frame: "hud", fx: "energy", ul: "pulse", cap: [[[0, "#121821"], [1, "#07090c"]], "#00e5ff"], cnt: "#ffffff", nm: "#ffffff", motion: "snap", sup: "ring", ic: "#ff2e63" },
  { id: "l8_b6o6", v: 8, col: "b6o6", name: "B6O6 Cinematic — توقيع المنصة", note: "أزرق الهوية ووهج عدسة سينمائي وحلقتان متعاكستان", body: "cinemaBrand", orn: "b6mark", frame: "dualRing", fx: "halo", ul: "flow", cap: [[[0, "#0a1636"], [1, "#030712"]], "#9fd0ff"], cnt: "#ffffff", nm: "#ffffff", motion: "cine", sup: "flare", ic: "#9fd0ff" },
];
/** المجموعات (Stream Collections) */
export const L7_COLLECTIONS = { diamond: "Diamond Elite", royal: "Royal Gold", ghost: "Ghost Collection", butterfly: "Butterfly Luxury", midnight: "Midnight", ice: "Ice Platinum", black: "Black Edition", rose: "Rose Luxury", gaming: "Gaming Elite", white: "White Signature", cinema: "Cinematic", b6o6: "B6O6 Exclusive" };
export const L7_BY_ID = Object.fromEntries(L7_DESIGNS.map((d) => [d.id, d]));

// =====================================================================
// CSS
// =====================================================================
const L7_CSS = `
.l7{position:relative;direction:ltr;width:calc(${L7W}px*var(--l7s,1));font-family:var(--l7font,"Alexandria","Poppins",sans-serif);--l7sp:1;pointer-events:none}
.l7-in{position:relative;width:${L7W}px;transform:scale(var(--l7s,1));transform-origin:0 0}
.l7-row{position:absolute;left:0;width:${L7W}px;height:${L7H}px;will-change:transform;contain:layout style}
.l7-row svg{overflow:visible}
.l7-art{position:absolute;inset:0;z-index:1;opacity:var(--l7ribop,1)}
.l7-m .l7-art{transform:scaleX(-1)}
.l7-cnt{position:absolute;z-index:2;left:16px;top:20px;width:80px;height:26px;display:flex;align-items:center;justify-content:center;gap:4px;font:700 13px/1 "Poppins","Alexandria",sans-serif;color:var(--l7cnt);letter-spacing:.2px;font-variant-numeric:tabular-nums}
.l7-m .l7-cnt{left:auto;right:16px}
.l7.l7-tr .l7-cnt{-webkit-text-stroke:2.6px #000;paint-order:stroke fill;font-size:14px}
.l7-ic{width:14px;height:14px;flex:none}
.l7-name{position:absolute;z-index:2;left:170px;width:170px;top:17px;height:26px;text-align:right;font-weight:700;font-size:calc(15px*var(--l7nz,1));line-height:26px;color:var(--l7name);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-text-stroke:var(--l7stk,0) #000;paint-order:stroke fill;text-shadow:0 1px 2px rgba(0,0,20,.55)}
.l7-m .l7-name{left:auto;right:170px;text-align:left}
.l7-av{position:absolute;left:${L7AX - 55}px;top:${L7AY - 55}px;width:110px;height:110px}
.l7-m .l7-av{left:${L7W - L7AX - 55}px}
.l7-img{position:absolute;left:${55 - L7AR}px;top:${55 - L7AR}px;width:${L7AR * 2}px;height:${L7AR * 2}px;border-radius:50%;object-fit:cover;z-index:3;background:#111}
.l7-frame{position:absolute;left:15px;top:15px;z-index:4}
.l7-fxb{position:absolute;inset:0;z-index:0;opacity:var(--l7fxop,1)}
.l7-fxf{position:absolute;inset:0;opacity:var(--l7fxop,1)}
.l7-fxf>*,.l7-fxb>*{position:absolute;left:50%;top:50%}
.l7-fxf>*{z-index:5}
.l7-rk{position:absolute;left:${L7AX + 10}px;top:${L7AY + 10}px;width:calc(18px*var(--l7rz,1));height:calc(18px*var(--l7rz,1));border-radius:50%;z-index:7;display:flex;align-items:center;justify-content:center;font:800 calc(10px*var(--l7rz,1))/1 "Poppins",sans-serif;color:#1d1405;background:radial-gradient(circle at 35% 30%,var(--ta),var(--tb) 55%,var(--tc));box-shadow:0 0 0 1.4px #fff,0 0 8px var(--tb);}
.l7-m .l7-rk{left:${L7W - L7AX - 28}px}
.l7-crown{position:absolute;left:${L7AX - 17}px;top:-16px;z-index:8;filter:drop-shadow(0 2px 3px rgba(0,0,0,.45));animation:l7bob calc(2.6s/var(--l7sp)) ease-in-out infinite;opacity:0;transition:opacity .4s}
.l7-m .l7-crown{left:${L7W - L7AX - 17}px}
.l7-row.r1 .l7-crown{opacity:1}
.l7-row.t1{--ta:${L7_TIERS.t1[0]};--tb:${L7_TIERS.t1[1]};--tc:${L7_TIERS.t1[3]};--td:${L7_TIERS.t1[2]}}
.l7-row.t2{--ta:${L7_TIERS.t2[0]};--tb:${L7_TIERS.t2[1]};--tc:${L7_TIERS.t2[3]};--td:${L7_TIERS.t2[2]}}
.l7-row.t3{--ta:${L7_TIERS.t3[0]};--tb:${L7_TIERS.t3[1]};--tc:${L7_TIERS.t3[3]};--td:${L7_TIERS.t3[2]}}
.l7-row.t4{--ta:${L7_TIERS.t4[0]};--tb:${L7_TIERS.t4[1]};--tc:${L7_TIERS.t4[3]};--td:${L7_TIERS.t4[2]}}
.l7-row.t4 .l7-fxf>*,.l7-row.t4 .l7-fxb{opacity:.55}
.l7-row.t4 .l7-glow{opacity:.25}
/* حركات الشريط — مختلفة لكل تصميم */
.l7 .l7-sheen,.l7 .l7-energy,.l7 .l7-silk,.l7 .l7-ulflow{transform-box:view-box}
.l7-sheen{animation:l7sheen calc(5.2s/var(--l7sp)) cubic-bezier(.45,.05,.3,1) infinite}
.l7-sheen-slow{animation-duration:calc(7s/var(--l7sp))}
@keyframes l7sheen{0%{transform:translateX(-40px)}55%,100%{transform:translateX(420px)}}
.l7-draw{stroke-dasharray:100 100;animation:l7draw calc(6s/var(--l7sp)) ease-in-out infinite}
.l7-draw2{animation-delay:-3s}
@keyframes l7draw{0%{stroke-dashoffset:100;opacity:0}10%{opacity:1}45%{stroke-dashoffset:0;opacity:1}75%{stroke-dashoffset:0;opacity:.0}100%{stroke-dashoffset:0;opacity:0}}
.l7-facet{opacity:.05;animation:l7facet calc(3s/var(--l7sp)) ease-in-out infinite}
@keyframes l7facet{0%,100%{opacity:.03}50%{opacity:.22}}
.l7-silk{animation:l7silk calc(6s/var(--l7sp)) linear infinite}
@keyframes l7silk{to{transform:translateX(400px)}}
.l7-energy{animation:l7energy calc(3.6s/var(--l7sp)) ease-in-out infinite}
@keyframes l7energy{0%{transform:translateX(120px);opacity:0}20%{opacity:1}80%{opacity:1}100%{transform:translateX(360px);opacity:0}}
.l7-ulflow{animation:l7ul calc(3.2s/var(--l7sp)) ease-in-out infinite}
@keyframes l7ul{0%{transform:translateX(0);opacity:0}15%{opacity:.9}85%{opacity:.9}100%{transform:translateX(146px);opacity:0}}
.l7-ul-pulse .l7-ulflow{fill:#e9d5ff;animation-duration:calc(1.8s/var(--l7sp))}
.l7-ul-spark .l7-ulflow{width:8px;rx:4px;filter:drop-shadow(0 0 3px #bfe9ff)}
.l7-ul-draw .l7-ulflow{fill:#fff3c4}
.l7-hair{animation:l7hair calc(4s/var(--l7sp)) ease-in-out infinite}
@keyframes l7hair{50%{opacity:.95}}
.l7-orn .l7-glint,.l7-orn .l7-gem,.l7-orn .l7-flare,.l7-orn .l7-bfw,.l7-orn .l7-pupil{transform-box:fill-box}
.l7-orn-eye .l7-glint{animation:l7tw 3.4s ease-in-out infinite}
.l7-orn-eye .l7-pupil{transform-origin:center;animation:l7pupil 6s ease-in-out infinite}
@keyframes l7pupil{0%,44%,56%,100%{transform:scaleY(1)}50%{transform:scaleY(.15)}}
.l7-orn .l7-gem{transform-origin:center;animation:l7gem calc(3s/var(--l7sp)) ease-in-out infinite}
@keyframes l7gem{50%{filter:brightness(1.5)}}
.l7-orn-dia .l7-flare{animation:l7tw 2.6s ease-in-out infinite;transform-origin:center}
.l7-bfw-l{transform-origin:right center;animation:l7flapL calc(.9s/var(--l7sp)) ease-in-out infinite alternate}
.l7-bfw-r{transform-origin:left center;animation:l7flapR calc(.9s/var(--l7sp)) ease-in-out infinite alternate}
@keyframes l7flapL{to{transform:scaleX(.35)}}@keyframes l7flapR{to{transform:scaleX(.35)}}
.l7-slash{animation:l7slash calc(3.4s/var(--l7sp)) ease-out infinite}
@keyframes l7slash{0%{opacity:.35}6%{opacity:1;filter:brightness(1.8)}30%,100%{opacity:.8;filter:none}}
.l7-glow{filter:blur(2.2px)}
.l7-spin-slow{transform-box:view-box;transform-origin:40px 40px;animation:l7spin calc(26s/var(--l7sp)) linear infinite}
.l7-orbitglint{transform-box:view-box;transform-origin:40px 40px;animation:l7spin calc(3.4s/var(--l7sp)) linear infinite}
.l7-twk{transform-box:fill-box;transform-origin:center;animation:l7tw calc(2.4s/var(--l7sp)) ease-in-out infinite}
@keyframes l7spin{to{transform:rotate(360deg)}}
@keyframes l7tw{0%,100%{opacity:.3;transform:scale(.6)}50%{opacity:1;transform:scale(1.15)}}
@keyframes l7bob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-3px) rotate(4deg)}}
/* المؤثرات */
.l7fx-star{width:10px;height:10px;margin:-5px;transform:translate(var(--x),var(--y));background:#fff;clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);animation:l7star calc(2.8s/var(--l7sp)) ease-in-out infinite;filter:drop-shadow(0 0 3px var(--tb))}
@keyframes l7star{0%,100%{opacity:0;transform:translate(var(--x),var(--y)) scale(.2) rotate(0)}45%{opacity:1;transform:translate(var(--x),var(--y)) scale(1) rotate(45deg)}70%{opacity:0;transform:translate(var(--x),var(--y)) scale(.3) rotate(90deg)}}
.l7fx-wing{position:absolute;top:50%;margin-top:-62px;filter:drop-shadow(0 0 4px rgba(242,196,67,.45))}
.l7fx-wing-l{left:50%;margin-left:-86px;transform-origin:97% 88%;animation:l7wingL calc(3.2s/var(--l7sp)) ease-in-out infinite}
.l7fx-wing-r{left:50%;margin-left:14px;transform-origin:3% 88%;animation:l7wingR calc(3.2s/var(--l7sp)) ease-in-out infinite}
@keyframes l7wingL{0%,100%{transform:rotate(14deg) scale(.82)}50%{transform:rotate(-6deg) scale(1)}}
@keyframes l7wingR{0%,100%{transform:rotate(-14deg) scale(.82)}50%{transform:rotate(6deg) scale(1)}}
.l7-row:not(.r1) .l7fx-wing{display:none}
.l7fx-orb{width:13px;height:13px;margin:-6.5px;animation:l7orb calc(4.6s/var(--l7sp)) linear infinite;filter:drop-shadow(0 0 3px #7fd3ff)}
${l7OrbitKF()}
.l7fx-bfp{width:22px;height:16px;margin:-8px -11px}
.l7fx-bfp-a{animation:l7bfa calc(7s/var(--l7sp)) ease-in-out infinite}
.l7fx-bfp-b{animation:l7bfb calc(8s/var(--l7sp)) ease-in-out infinite}
.l7fx-bfp-c{animation:l7bfc calc(9s/var(--l7sp)) ease-in-out infinite}
@keyframes l7bfa{0%,100%{transform:translate(-36px,-18px) rotate(-15deg)}33%{transform:translate(-8px,-38px) rotate(10deg)}66%{transform:translate(30px,-24px) rotate(20deg)}}
@keyframes l7bfb{0%,100%{transform:translate(34px,16px) rotate(15deg)}50%{transform:translate(18px,-34px) rotate(-10deg)}}
@keyframes l7bfc{0%,100%{transform:translate(-30px,22px) rotate(-10deg)}50%{transform:translate(-40px,-10px) rotate(12deg)}}
.l7-bf{position:relative;width:22px;height:16px;perspective:70px;filter:drop-shadow(0 0 3px rgba(255,182,220,.8))}
.l7-bf i{position:absolute;top:0;width:11px;height:16px;display:block}
.l7-bf svg{width:100%;height:100%;display:block}
.l7-bfl{left:0;transform-origin:100% 50%;animation:l7wl .22s ease-in-out infinite alternate}
.l7-bfr{left:11px;transform-origin:0 50%;animation:l7wr .22s ease-in-out infinite alternate}
@keyframes l7wl{from{transform:rotateY(0)}to{transform:rotateY(68deg)}}@keyframes l7wr{from{transform:rotateY(0)}to{transform:rotateY(-68deg)}}
.l7fx-bolt{margin:-55px}
.l7fx-bz{opacity:0;animation:l7bz calc(2.2s/var(--l7sp)) steps(1) infinite}
@keyframes l7bz{0%{opacity:1}4%{opacity:.2}7%{opacity:1}12%,100%{opacity:0}}
.l7fx-flames{width:0;height:0}
.l7fx-flames i{position:absolute;left:-6px;top:-40px;width:12px;height:22px;border-radius:50% 50% 50% 50%/70% 70% 30% 30%;background:radial-gradient(ellipse at 50% 80%,#fff3c4,#ff9f1c 45%,rgba(255,60,0,0) 75%);transform-origin:6px 40px;transform:rotate(var(--a));animation:l7flame calc(.9s/var(--l7sp)) ease-in-out infinite alternate;filter:blur(.6px)}
@keyframes l7flame{from{transform:rotate(var(--a)) scaleY(.8)}to{transform:rotate(var(--a)) scaleY(1.25) translateY(-2px)}}
.l7fx-halo{width:84px;height:84px;margin:-42px;border-radius:50%;background:radial-gradient(circle,var(--tc) 0,rgba(0,0,0,0) 68%);opacity:.55;animation:l7halo calc(2.8s/var(--l7sp)) ease-in-out infinite}
@keyframes l7halo{50%{opacity:.9;transform:scale(1.08)}}
.l7fx-arc{width:70px;height:70px;margin:-35px;border-radius:50%;border:1.6px solid transparent;border-top-color:#fff;border-left-color:rgba(255,255,255,.4);animation:l7spin calc(2.4s/var(--l7sp)) linear infinite}
.l7fx-pt{width:3.4px;height:3.4px;margin:-1.7px;border-radius:50%;background:#ffe08a;box-shadow:0 0 4px #f2c443;animation:l7pt calc(2.3s/var(--l7sp)) ease-in infinite}
@keyframes l7pt{0%{transform:rotate(var(--a)) translateX(52px);opacity:0}25%{opacity:1}100%{transform:rotate(calc(var(--a) + 40deg)) translateX(30px);opacity:0}}
.l7fx-sh{width:6px;height:10px;margin:-5px -3px;background:linear-gradient(#fff,#7fd3ff);clip-path:polygon(50% 0,100% 100%,0 100%);animation:l7sh calc(3.2s/var(--l7sp)) ease-in-out infinite}
@keyframes l7sh{0%,100%{transform:rotate(var(--a)) translateY(-31px) scale(0);opacity:0}40%,60%{transform:rotate(calc(var(--a) + 12deg)) translateY(-34px) scale(1);opacity:.95}}
/* التفاعل */
.l7-row.hot{--l7sp:2.4}
.l7-row.hot .l7-frame{z-index:4;filter:drop-shadow(0 0 6px var(--tb)) brightness(1.15)}
.l7-row.flash .l7-rib{animation:l7flash .9s ease-out}
@keyframes l7flash{20%{filter:brightness(1.7) saturate(1.2)}}
.l7-pass{position:absolute;left:0;top:13px;width:60px;height:40px;background:linear-gradient(100deg,transparent,rgba(255,255,255,.75),transparent);transform:skewX(-20deg);mix-blend-mode:screen;border-radius:8px;animation:l7pass .8s ease-out forwards;z-index:1}
.l7-m .l7-pass{animation-name:l7passm}
@keyframes l7pass{from{transform:translateX(0) skewX(-20deg);opacity:1}to{transform:translateX(330px) skewX(-20deg);opacity:0}}
@keyframes l7passm{from{transform:translateX(330px) skewX(-20deg);opacity:1}to{transform:translateX(0) skewX(-20deg);opacity:0}}
.l7-plus{position:absolute;left:40px;top:4px;font:800 15px/1 "Poppins",sans-serif;color:#fff;-webkit-text-stroke:3px rgba(10,8,30,.75);paint-order:stroke fill;text-shadow:0 0 8px var(--tb);animation:l7plus 1.4s ease-out forwards;z-index:9}
.l7-m .l7-plus{left:auto;right:40px}
@keyframes l7plus{0%{transform:translateY(8px) scale(.6);opacity:0}20%{transform:translateY(0) scale(1.15);opacity:1}100%{transform:translateY(-22px) scale(1);opacity:0}}
.l7-burst{position:absolute;left:50%;top:50%;width:0;height:0;z-index:6}
.l7-burst i{position:absolute;width:4px;height:4px;margin:-2px;border-radius:50%;background:var(--ta);box-shadow:0 0 6px var(--tb);animation:l7burst .9s ease-out forwards}
@keyframes l7burst{from{transform:rotate(var(--a)) translateX(24px);opacity:1}to{transform:rotate(var(--a)) translateX(54px);opacity:0}}
.l7-rays{position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px;z-index:0;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,224,138,.55) 0 6deg,transparent 6deg 22deg);-webkit-mask:radial-gradient(circle,#000 20%,transparent 70%);mask:radial-gradient(circle,#000 20%,transparent 70%);animation:l7rays 2.4s ease-out forwards}
@keyframes l7rays{0%{transform:scale(.3) rotate(0);opacity:0}20%{opacity:1}100%{transform:scale(1.2) rotate(60deg);opacity:0}}
.l7-row.crowned .l7-crown{animation:l7crownDrop .9s cubic-bezier(.2,1.6,.4,1) 1, l7bob 2.6s ease-in-out .9s infinite}
@keyframes l7crownDrop{0%{transform:translateY(-40px) scale(1.6);opacity:0}100%{transform:none;opacity:1}}
/* الأداء والإخفاء */
.l7.l7-off *,.l7.l7-off *::before{animation-play-state:paused!important}
.l7.l7-lite .l7-glow,.l7.l7-lite .l7fx-pt,.l7.l7-lite .l7fx-flames,.l7.l7-lite .l7-facet{display:none}
.l7.l7-lite .l7-frame,.l7.l7-lite .l7fx-orb{filter:none!important}
.l7.no-rib .l7-art{display:none}.l7.no-orn .l7-orn{display:none}.l7.no-crown .l7-crown{display:none}.l7.no-ul .l7-ul{display:none}
.l7.no-fx .l7-fxf,.l7.no-fx .l7-fxb{display:none}.l7.no-rk .l7-rk{display:none}.l7.no-cnt .l7-cnt,.l7.no-cnt .l7-cap{display:none}
`;
const L7_CSS2 = `
.l7 .l7-beam,.l7 .l7-dglint,.l7 .l7-metal,.l7 .l7-scan,.l7 .l7-lens{transform-box:view-box}
.l7-beam{animation:l7beam calc(4.2s/var(--l7sp)) ease-in-out infinite}
@keyframes l7beam{0%{transform:translateX(150px);opacity:0}15%{opacity:1}70%{opacity:1}85%,100%{transform:translateX(300px);opacity:0}}
.l7-dglint{animation:l7dg calc(3.9s/var(--l7sp)) ease-in-out infinite}
@keyframes l7dg{0%{transform:translateX(110px) scale(.2);opacity:0}20%{transform:translateX(170px) scale(1);opacity:1}60%{opacity:1;transform:translateX(290px) scale(.8)}80%,100%{transform:translateX(350px) scale(.2);opacity:0}}
.l7-dust{animation:l7dust calc(3.6s/var(--l7sp)) ease-in-out infinite}
@keyframes l7dust{0%,100%{opacity:.15}50%{opacity:.9}}
.l7-sheen-rose{animation-duration:calc(6.4s/var(--l7sp))}
.l7-metal{animation:l7metal calc(7.5s/var(--l7sp)) cubic-bezier(.5,0,.5,1) infinite}
@keyframes l7metal{0%{transform:translateX(-80px)}60%,100%{transform:translateX(480px)}}
.l7-frost{stroke-dasharray:100 100;animation:l7frost calc(6s/var(--l7sp)) ease-out infinite}
@keyframes l7frost{0%{stroke-dashoffset:100;opacity:0}10%{opacity:.9}55%{stroke-dashoffset:0;opacity:.9}85%,100%{stroke-dashoffset:0;opacity:0}}
.l7-scan{animation:l7scan calc(2.8s/var(--l7sp)) linear infinite}
@keyframes l7scan{0%{transform:translateX(10px);opacity:0}10%{opacity:1}90%{opacity:1}100%{transform:translateX(360px);opacity:0}}
.l7-lens{animation:l7lens calc(6s/var(--l7sp)) cubic-bezier(.45,.05,.4,1) infinite}
@keyframes l7lens{0%{transform:translateX(-60px);opacity:0}8%{opacity:1}50%{opacity:1}58%,100%{transform:translateX(470px);opacity:0}}
.l7-orn .l7-flare,.l7-orn .l7-flake,.l7-orn .l7-chev,.l7-twk2,.l7-spike{transform-box:fill-box;transform-origin:center}
.l7-orn .l7-flare{animation:l7tw 2.6s ease-in-out infinite}
.l7-swash{stroke-dasharray:100 100;animation:l7swash calc(7s/var(--l7sp)) ease-in-out infinite}
@keyframes l7swash{0%{stroke-dashoffset:100}35%,85%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}
.l7-uldraw{stroke-dasharray:100 100;animation:l7swash calc(7s/var(--l7sp)) ease-in-out infinite;animation-delay:.6s}
.l7-chev{opacity:.25;animation:l7chev calc(1.6s/var(--l7sp)) ease-in-out infinite}
@keyframes l7chev{0%,100%{opacity:.2}40%{opacity:1}}
.l7-chev-n{filter:drop-shadow(0 0 3px #00e5ff)}
.l7-flake{animation:l7spin calc(14s/var(--l7sp)) linear infinite}
.l7-wave{animation:l7wave calc(1.8s/var(--l7sp)) ease-out infinite}.l7-wave2{animation-delay:.35s}
@keyframes l7wave{0%,100%{opacity:.15}40%{opacity:1}}
.l7-ringdraw{stroke-dasharray:100 100;transform-box:view-box;transform-origin:40px 40px;transform:rotate(-90deg);animation:l7ring calc(5s/var(--l7sp)) ease-in-out infinite}
@keyframes l7ring{0%{stroke-dashoffset:100}50%,80%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:.2}}
.l7-twk2{animation:l7tw2 calc(2.8s/var(--l7sp)) ease-in-out infinite}
@keyframes l7tw2{0%,70%,100%{transform:scale(.8);filter:none}80%{transform:scale(1.5);filter:drop-shadow(0 0 3px #fff)}}
.l7-moonsh{transform-box:view-box;transform-origin:40px 40px;animation:l7spin calc(14s/var(--l7sp)) linear infinite}
.l7-spin-watch{animation-duration:calc(60s/var(--l7sp))}
.l7-spike{animation:l7spike calc(2.4s/var(--l7sp)) ease-in-out infinite}
@keyframes l7spike{50%{opacity:.35;transform:scale(.6)}}
.l7-hudspin{animation-duration:calc(8s/var(--l7sp))}
.l7-hudrev{transform-box:view-box;transform-origin:40px 40px;animation:l7spin calc(12s/var(--l7sp)) linear infinite reverse}
.l7fx-chase{transform-box:view-box;transform-origin:55px 55px;animation:l7spin calc(2.2s/var(--l7sp)) linear infinite}
.l7fx-chase2{animation-duration:calc(3.1s/var(--l7sp));animation-direction:reverse}
.l7fx-petal{width:0;height:0;animation:l7petal calc(10s/var(--l7sp)) linear infinite}
.l7fx-petal>i{position:absolute;left:-4px;top:-5px;width:8px;height:10px;border-radius:80% 0 80% 0;background:linear-gradient(135deg,#fff1ea,#f3a8a0 60%,#c46a5c);animation:l7petalr calc(2.6s/var(--l7sp)) ease-in-out infinite alternate;box-shadow:0 0 3px rgba(255,180,170,.6)}
@keyframes l7petal{0%{transform:translate(var(--px),-46px);opacity:0}8%{opacity:1}30%{transform:translate(calc(var(--px) + 9px),-20px)}55%{transform:translate(calc(var(--px) - 6px),6px)}80%{transform:translate(calc(var(--px) + 7px),30px);opacity:.9}100%{transform:translate(var(--px),46px);opacity:0}}
@keyframes l7petalr{from{transform:rotate(-30deg) rotateX(10deg)}to{transform:rotate(60deg) rotateX(70deg) rotateY(30deg)}}
/* ردود فعل الدعم الخاصة بكل تصميم */
.l7-burst .l7-shock{position:absolute;width:56px;height:56px;margin:-28px;border-radius:50%;border:2px solid var(--ta);box-shadow:0 0 10px var(--tb);animation:l7shock .9s ease-out forwards}
.l7-burst.big .l7-shock{border-width:3px;animation-duration:1.2s}
@keyframes l7shock{from{transform:scale(.8);opacity:1}to{transform:scale(2.1);opacity:0}}
.l7-burst i{animation-delay:var(--d,0s)}
.l7-burst.big i{width:5px;height:5px;animation-duration:1.2s}
.l7-burst.sup-petals i{width:7px;height:9px;margin:-4px;border-radius:80% 0 80% 0;background:linear-gradient(135deg,#fff1ea,#f3a8a0);box-shadow:none;animation-name:l7burstp}
@keyframes l7burstp{from{transform:rotate(var(--a)) translateX(22px) rotate(0);opacity:1}to{transform:rotate(var(--a)) translateX(58px) rotate(220deg);opacity:0}}
.l7-burst.sup-shards i{width:5px;height:9px;margin:-4px -2px;border-radius:0;background:linear-gradient(#fff,#9ad8ff);clip-path:polygon(50% 0,100% 100%,0 100%);box-shadow:none;animation-name:l7bursts}
@keyframes l7bursts{from{transform:rotate(var(--a)) translateX(24px) rotate(90deg);opacity:1}to{transform:rotate(var(--a)) translateX(60px) rotate(90deg) scale(.4);opacity:0}}
.l7-lensfx{position:absolute;left:0;top:32px;width:${L7W}px;height:2px;z-index:6;background:linear-gradient(90deg,transparent,#e8f4ff 40%,#fff 50%,#e8f4ff 60%,transparent);box-shadow:0 0 10px #4d8dff;animation:l7lensfx .9s ease-out forwards}
@keyframes l7lensfx{0%{transform:scaleX(.1);opacity:0}30%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1.1);opacity:0}}
.l7.l7-lite .l7-dust,.l7.l7-lite .l7-frost,.l7.l7-lite .l7fx-petal{display:none}
`;
export function ensureL7CSS(doc) {
  doc = doc || document;
  if (doc.getElementById("l7css")) return;
  const s = doc.createElement("style"); s.id = "l7css"; s.textContent = L7_CSS + L7_CSS2; doc.head.appendChild(s);
}

// =====================================================================
// بناء الصف
// =====================================================================
function l7RowHTML(d, o) {
  const u = "l7u" + ++l7Seq + "_";
  const capFill = d.cap ? l7Capsule(u, d.cap[0], d.cap[1]) : "";
  const art = `<svg class="l7-art" viewBox="0 0 ${L7W} ${L7H}" width="${L7W}" height="${L7H}">${L7_BODY[d.body](u)}${capFill}${(L7_ORN[o.orn || d.orn] || L7_ORN.eye)(u)}${(L7_UL[d.ul] || l7Under)(u, d.ul)}</svg>`;
  const fx = L7_FX[o.fx || d.fx] || L7_FX.glint;
  return `${art}
   <div class="l7-cnt"><span class="l7-ici">${L7_ICONS[o.icon || "heart"]}</span><b class="l7-v">0</b></div>
   <div class="l7-name"></div>
   <div class="l7-av"><div class="l7-fxb">${fx.back(u)}</div><img class="l7-img" alt="">${(L7_FRAMES[o.frame || d.frame] || L7_FRAMES.crystal)(u)}<div class="l7-fxf">${fx.front(u)}</div></div>
   ${l7Crown(u)}<div class="l7-rk">1</div>`;
}

// =====================================================================
// المتحكم: l7Mount(el, opts) → { update(rows), fx(id, ev), set(opts), destroy() }
// =====================================================================
export function l7Mount(host, opts) {
  ensureL7CSS(host.ownerDocument);
  let o = Object.assign({ design: "l7_crystalEye", n: 5, gap: 6, scale: 1, mirror: false, icon: "heart", lite: false, clock: () => performance.now() }, opts || {});
  let d = L7_BY_ID[o.design] || L7_DESIGNS[0];
  const root = host.ownerDocument.createElement("div");
  root.className = "l7"; const inner = host.ownerDocument.createElement("div"); inner.className = "l7-in"; root.appendChild(inner); host.appendChild(root);
  const later = (f, ms) => (o.later ? o.later(f, ms) : setTimeout(f, ms));
  const rows = new Map(); // id → {el, value, shown, rank, tw}
  let order = [], leader = null, raf = 0;

  function applyVars() {
    const s = root.style;
    s.setProperty("--l7s", o.scale); s.setProperty("--l7cnt", o.cntColor || d.cnt); s.setProperty("--l7name", o.nameColor || d.nm);
    if (o.font) s.setProperty("--l7font", o.font); else s.removeProperty("--l7font");
    s.setProperty("--l7stk", (o.stroke != null ? o.stroke : d.transparent ? 2.6 : 0) + "px");
    s.setProperty("--l7fxop", o.fxOpacity != null ? o.fxOpacity : 1); s.setProperty("--l7ribop", o.ribOpacity != null ? o.ribOpacity : 1);
    s.setProperty("--l7nz", o.nameSize || 1); s.setProperty("--l7rz", o.rankSize || 1);
    if (d.ic) s.setProperty("--l7ic", d.ic); else s.removeProperty("--l7ic");
    root.classList.toggle("l7-m", !!o.mirror); root.classList.toggle("l7-tr", !!d.transparent); root.classList.toggle("l7-lite", !!o.lite);
    for (const k of ["rib", "orn", "crown", "ul", "fx", "rk", "cnt"]) root.classList.toggle("no-" + k, !!(o.hide && o.hide[k]) || (k === "crown" && d.crown === false));
    inner.style.height = Math.max(1, Math.min(o.n, order.length || o.n)) * (L7H + o.gap) + 34 + "px";
    root.style.height = `calc(${inner.style.height} * var(--l7s,1))`;
  }
  function build(id, r) {
    const el = host.ownerDocument.createElement("div");
    el.className = "l7-row t4"; el.innerHTML = l7RowHTML(d, o); el.dataset.id = id;
    inner.appendChild(el);
    const st = { el, value: r.value, shown: r.value, rank: 0 };
    el.querySelector(".l7-v").textContent = l7Fmt(r.value);
    rows.set(id, st); return st;
  }
  function fill(st, r) {
    st.el.querySelector(".l7-name").textContent = r.name || "";
    const img = st.el.querySelector(".l7-img");
    if (r.avatar && img.getAttribute("src") !== r.avatar) { img.referrerPolicy = "no-referrer"; img.onerror = () => { img.onerror = null; if (o.fallback) img.src = o.fallback(r.name); }; img.setAttribute("src", r.avatar); }
  }
  function tween(st, to) {
    st.from = st.shown; st.to = to; st.t0 = o.clock(); st.tw = true;
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    raf = 0; let more = false; const now = o.clock();
    for (const st of rows.values()) {
      if (!st.tw) continue;
      const k = Math.min(1, (now - st.t0) / 900), e = 1 - Math.pow(1 - k, 3);
      st.shown = st.from + (st.to - st.from) * e;
      st.el.querySelector(".l7-v").textContent = l7Fmt(st.shown);
      if (k < 1) more = true; else st.tw = false;
    }
    if (more) raf = requestAnimationFrame(tick);
  }
  const MOTIONS = {
    glide: (dy) => [{ transform: `translateY(${dy}px)` }, { transform: "translateY(0)" }],
    lift: (dy, up) => [{ transform: `translateY(${dy}px)` }, { transform: `translateY(${dy / 2}px) scale(${up ? 1.06 : 0.97})`, filter: up ? "drop-shadow(0 6px 10px rgba(242,196,67,.55))" : "none", offset: 0.5 }, { transform: "translateY(0)" }],
    flip: (dy, up) => [{ transform: `translateY(${dy}px) perspective(600px) rotateX(0)` }, { transform: `translateY(${dy / 2}px) perspective(600px) rotateX(${up ? 70 : -70}deg)`, offset: 0.5 }, { transform: "translateY(0) perspective(600px) rotateX(0)" }],
    float: (dy, up) => [{ transform: `translateY(${dy}px)` }, { transform: `translateY(${dy * 0.4}px) translateX(${up ? -10 : 8}px)`, offset: 0.6 }, { transform: "translateY(0)" }],
    fade: (dy) => [{ transform: `translateY(${dy}px)`, opacity: 1 }, { transform: `translateY(${dy * 0.6}px)`, opacity: 0.15, offset: 0.35 }, { transform: `translateY(${dy * 0.2}px)`, opacity: 0.2, offset: 0.55 }, { transform: "translateY(0)", opacity: 1 }],
    swing: (dy, up) => [{ transform: `translateY(${dy}px) rotate(0)` }, { transform: `translateY(${dy * 0.45}px) rotate(${up ? -2.2 : 1.6}deg)`, offset: 0.55 }, { transform: "translateY(0) rotate(0)" }],
    sweep: (dy, up) => [{ transform: `translateY(${dy}px) translateX(0)` }, { transform: `translateY(${dy * 0.5}px) translateX(${up ? -26 : 18}px)`, offset: 0.5 }, { transform: "translateY(0) translateX(0)" }],
    rise3d: (dy, up) => [{ transform: `translateY(${dy}px) perspective(700px) translateZ(0)` }, { transform: `translateY(${dy * 0.5}px) perspective(700px) translateZ(${up ? 60 : -40}px)`, offset: 0.5 }, { transform: "translateY(0) perspective(700px) translateZ(0)" }],
    snap: (dy) => [{ transform: `translateY(${dy}px)` }, { transform: `translateY(${-Math.sign(dy) * 4}px)`, offset: 0.7 }, { transform: `translateY(${Math.sign(dy) * 1.5}px)`, offset: 0.85 }, { transform: "translateY(0)" }],
    cine: (dy, up) => [{ transform: `translateY(${dy}px) scale(1)`, filter: "brightness(1)" }, { transform: `translateY(${dy * 0.5}px) scale(${up ? 1.05 : 0.98})`, filter: `brightness(${up ? 1.6 : 0.8})`, offset: 0.45 }, { transform: "translateY(0) scale(1)", filter: "brightness(1)" }],
    dash: (dy, up) => [{ transform: `translateY(${dy}px)`, filter: "none" }, { transform: `translateY(${dy * 0.15}px) skewX(${up ? -8 : 6}deg)`, filter: up ? "drop-shadow(0 0 8px #a855f7)" : "none", offset: 0.6 }, { transform: "translateY(0)", filter: "none" }],
  };
  /** تحديث البيانات فقط — لا يعيد بناء القائمة ولا يصفر العدادات */
  function update(list) {
    const sorted = list.slice().sort((a, b) => (b.value || 0) - (a.value || 0)).slice(0, o.n);
    const seen = new Set(), H = L7H + o.gap, prevTop = new Map();
    for (const [id, st] of rows) prevTop.set(id, st.top);
    sorted.forEach((r, i) => {
      const id = String(r.id); seen.add(id);
      let st = rows.get(id), isNew = !st;
      if (!st) st = build(id, r);
      fill(st, r);
      if (r.value !== st.value) { st.value = r.value; tween(st, r.value); }
      const rank = i + 1, top = i * H + 20;
      const el = st.el;
      el.classList.remove("t1", "t2", "t3", "t4", "r1"); el.classList.add(l7Tier(rank)); if (rank === 1) el.classList.add("r1");
      el.querySelector(".l7-rk").textContent = rank;
      el.style.top = top + "px"; el.style.zIndex = String(100 - rank);
      const was = prevTop.get(id);
      if (isNew) el.animate([{ opacity: 0, transform: "translateX(24px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: "cubic-bezier(.2,.8,.2,1)" });
      else if (was != null && was !== top) {
        const up = top < was; if (up) el.style.zIndex = "200";
        const a = el.animate(MOTIONS[d.motion](was - top, up), { duration: up ? 900 : 750, easing: "cubic-bezier(.22,.9,.25,1)" });
        a.onfinish = () => { el.style.zIndex = String(100 - rank); };
      }
      st.top = top; st.rank = rank;
    });
    for (const [id, st] of rows) if (!seen.has(id)) { const el = st.el; rows.delete(id); el.animate([{ opacity: 1 }, { opacity: 0, transform: "translateX(-20px)" }], { duration: 400 }).onfinish = () => el.remove(); }
    order = sorted.map((r) => String(r.id));
    const nl = order[0] || null;
    if (nl && leader && nl !== leader) crown(nl);
    leader = nl; applyVars();
  }
  /** مؤثر تتويج احترافي عند تغيّر المتصدر */
  function crown(id) {
    const st = rows.get(id); if (!st) return;
    const el = st.el; el.classList.remove("crowned"); void el.offsetWidth; el.classList.add("crowned");
    const av = el.querySelector(".l7-av"); av.querySelectorAll(".l7-rays").forEach((x) => x.remove());
    const r = host.ownerDocument.createElement("i"); r.className = "l7-rays"; av.appendChild(r); later(() => r.remove(), 2500);
    pass(el); later(() => el.classList.remove("crowned"), 1000);
  }
  function pass(el) {
    if (el.querySelector(".l7-pass")) return; // منع تراكم المؤثرات
    const p = host.ownerDocument.createElement("i"); p.className = "l7-pass"; el.appendChild(p); later(() => p.remove(), 850);
  }
  /** المؤثرات التفاعلية فقط (منفصلة عن الاحتساب): ev = {kind:'tap'|'support', amount} */
  function fx(id, ev) {
    const st = rows.get(String(id)); if (!st) return;
    const el = st.el;
    el.classList.add("hot"); const hn = (st.hotN = (st.hotN || 0) + 1); later(() => { if (st.hotN === hn) el.classList.remove("hot"); }, ev && ev.kind === "support" ? 2200 : 1300);
    pass(el);
    if (ev && ev.kind === "support") {
      el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
      if (o.showPlus !== false && ev.amount) { el.querySelectorAll(".l7-plus").forEach((x) => x.remove()); const p = host.ownerDocument.createElement("b"); p.className = "l7-plus"; p.textContent = "+" + l7Fmt(ev.amount); el.appendChild(p); later(() => p.remove(), 1450); }
      const sup = d.sup || "gold", big = (ev.amount || 0) >= (o.bigAt || 5000);
      const av = el.querySelector(".l7-av"); if (!av.querySelector(".l7-burst")) { // قوة المؤثر تتفاعل مع قيمة الدعم
        const b = host.ownerDocument.createElement("div"); b.className = "l7-burst sup-" + sup + (big ? " big" : "");
        const n = sup === "ring" ? 0 : big ? 18 : 12;
        b.innerHTML = (sup === "ring" || big ? `<b class="l7-shock"></b>` : "") + Array.from({ length: n }, (_, k) => `<i style="--a:${((k * 360) / n).toFixed(1)}deg;--d:${(k % 3) * 0.06}s"></i>`).join("");
        av.appendChild(b); later(() => b.remove(), 1300);
      }
      if (sup === "flare" && !el.querySelector(".l7-lensfx")) { const f = host.ownerDocument.createElement("i"); f.className = "l7-lensfx"; el.appendChild(f); later(() => f.remove(), 1000); }
    }
  }
  function set(no) {
    const redo = no.design && no.design !== o.design || no.fx !== undefined && no.fx !== o.fx || no.frame !== undefined && no.frame !== o.frame || no.orn !== undefined && no.orn !== o.orn || no.icon && no.icon !== o.icon;
    o = Object.assign(o, no); d = L7_BY_ID[o.design] || L7_DESIGNS[0];
    if (redo) for (const st of rows.values()) { // تغيير التصميم لا يصفّر العدادات
      const cls = st.el.className, v = st.el.querySelector(".l7-v").textContent, nm = st.el.querySelector(".l7-name").textContent, src = st.el.querySelector(".l7-img").getAttribute("src");
      st.el.innerHTML = l7RowHTML(d, o); st.el.className = cls; st.el.querySelector(".l7-v").textContent = v; st.el.querySelector(".l7-name").textContent = nm; if (src) st.el.querySelector(".l7-img").setAttribute("src", src);
      st.el.querySelector(".l7-rk").textContent = st.rank;
    }
    applyVars();
  }
  // إيقاف الحركات غير الظاهرة
  let io = null; const doc = host.ownerDocument;
  const vis = () => root.classList.toggle("l7-off", doc.hidden);
  doc.addEventListener("visibilitychange", vis);
  if (typeof IntersectionObserver !== "undefined") { io = new IntersectionObserver((es) => es.forEach((e) => root.classList.toggle("l7-off", !e.isIntersecting || doc.hidden))); io.observe(root); }
  applyVars();
  return { root, update, fx, set, crown, destroy() { if (io) io.disconnect(); doc.removeEventListener("visibilitychange", vis); cancelAnimationFrame(raf); root.remove(); } };
}
