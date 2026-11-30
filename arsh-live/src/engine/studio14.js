// ====== V14 — Fantastic Unified Stream Studio: بيانات المحرر (المنصات، التخطيطات، المناطق الآمنة، تعليمات برامج البث) ======
// كل شيء هنا بيانات ودوال صافية: يُستخدم في المحرر والاختبارات. مشهد المعاينة (الكاميرا/اللعبة التجريبية) يُحفظ في layout.scene
// ولا يرسمه رابط OBS إطلاقاً — الرابط يعرض إضافات بطوط ستريم فقط فوق خلفية شفافة.

/** المنصات والمقاسات — مقاسات مدعومة فعلياً: TikTok LIVE Studio (عمودي/أفقي + مصدر «رابط»)، OBS (أي مقاس)، Kick حد أقصى 1920×1080،
 *  YouTube Shorts LIVE يتطلب بثاً عمودياً، Twitch حتى 1080p */
export const S14_PLATFORMS = [
  { id: "tt_v", app: "tiktok", name: "TikTok LIVE Studio", orient: "v", w: 1080, h: 1920 },
  { id: "tt_h", app: "tiktok", name: "TikTok LIVE Studio", orient: "h", w: 1920, h: 1080 },
  { id: "obs_v", app: "obs", name: "OBS Studio", orient: "v", w: 1080, h: 1920 },
  { id: "obs_h", app: "obs", name: "OBS Studio", orient: "h", w: 1920, h: 1080 },
  { id: "yts_v", app: "youtube", name: "YouTube Shorts LIVE", orient: "v", w: 1080, h: 1920, note: "يظهر في خلاصة Shorts فقط إذا كان البث عمودياً" },
  { id: "yt_h", app: "youtube", name: "YouTube LIVE", orient: "h", w: 1920, h: 1080 },
  { id: "kick_h", app: "kick", name: "Kick", orient: "h", w: 1920, h: 1080, note: "أقصى دقة يقبلها Kick هي 1920×1080" },
  { id: "twitch_h", app: "twitch", name: "Twitch", orient: "h", w: 1920, h: 1080 },
  { id: "hd_v", app: "obs", name: "جودة HD عمودية", orient: "v", w: 720, h: 1280 },
  { id: "hd_h", app: "obs", name: "جودة HD أفقية", orient: "h", w: 1280, h: 720 },
  { id: "custom", app: "obs", name: "مقاس مخصص", orient: "c", w: 0, h: 0 },
];
export const S14_PLAT_BY_ID = Object.fromEntries(S14_PLATFORMS.map((p) => [p.id, p]));
/** مقاس المنصة → مفتاح المشهد (canvas) الموجود في المنصة (لا نكسر التخطيطات القديمة) */
export function s14CanvasKey(p, cw, ch) {
  if (!p) return "vertical";
  if (p.id === "custom") return `custom:${Math.round(cw)}x${Math.round(ch)}`;
  if (p.w === 1080 && p.h === 1920) return "vertical"; if (p.w === 1920 && p.h === 1080) return "horizontal";
  if (p.w === 720 && p.h === 1280) return "hdv"; if (p.w === 1280 && p.h === 720) return "hd";
  return `custom:${p.w}x${p.h}`;
}

// مستطيلات بنسب من الشاشة [x, y, w, h]
const s14R = (x, y, w, h) => ({ x, y, w, h });
/** 20 تخطيطاً جاهزاً — cam/cam2/game مناطق المعاينة، slots أماكن مقترحة لعناصر بطوط ستريم حسب النوع */
export const S14_TEMPLATES = [
  { id: "v_camTop", o: "v", name: "الكاميرا فوق واللعبة تحت", cam: s14R(0, 0, 1, 0.375), game: s14R(0, 0.375, 1, 0.625), slots: [["gifts", s14R(0.6, 0.02, 0.38, 0.22)], ["subathon", s14R(0.22, 0.3, 0.56, 0.065)]] },
  { id: "v_gameTop", o: "v", name: "اللعبة فوق والكاميرا تحت", game: s14R(0, 0, 1, 0.5), cam: s14R(0, 0.5, 1, 0.5), slots: [["subathon", s14R(0.22, 0.465, 0.56, 0.065)], ["gifts", s14R(0.6, 0.54, 0.38, 0.22)]] },
  { id: "v_pip", o: "v", name: "كاميرا صغيرة أعلى اللعبة", game: s14R(0, 0, 1, 1), cam: s14R(0.04, 0.11, 0.38, 0.2), slots: [["gifts", s14R(0.58, 0.11, 0.38, 0.22)], ["subathon", s14R(0.04, 0.32, 0.38, 0.05)]] },
  { id: "v_bigCam", o: "v", name: "كاميرا كبيرة ولعبة صغيرة", cam: s14R(0, 0, 1, 0.68), game: s14R(0.04, 0.6, 0.92, 0.29), slots: [["gifts", s14R(0.6, 0.11, 0.38, 0.22)]] },
  { id: "v_gameFull", o: "v", name: "بث ألعاب بملء الشاشة", game: s14R(0, 0, 1, 1), slots: [["gifts", s14R(0.6, 0.11, 0.38, 0.22)], ["likes", s14R(0.02, 0.11, 0.38, 0.22)]] },
  { id: "v_chat", o: "v", name: "بث سوالف بدون لعبة", cam: s14R(0, 0, 1, 1), slots: [["gifts", s14R(0.6, 0.11, 0.38, 0.22)], ["uchat", s14R(0.02, 0.36, 0.5, 0.22)]] },
  { id: "v_subathon", o: "v", name: "بث سابثون", cam: s14R(0, 0, 1, 0.55), game: s14R(0, 0.55, 1, 0.45), slots: [["subathon", s14R(0.12, 0.11, 0.76, 0.08)], ["srules", s14R(0.02, 0.2, 0.42, 0.3)], ["gifts", s14R(0.56, 0.2, 0.42, 0.24)]] },
  { id: "v_challenge", o: "v", name: "بث تحديات", cam: s14R(0, 0, 1, 1), slots: [["battle", s14R(0.04, 0.11, 0.92, 0.12)], ["likes", s14R(0.02, 0.25, 0.42, 0.24)], ["gifts", s14R(0.56, 0.25, 0.42, 0.24)]] },
  { id: "v_podcast", o: "v", name: "بث بودكاست", cam: s14R(0, 0, 1, 0.5), cam2: s14R(0, 0.5, 1, 0.5), slots: [["uchat", s14R(0.52, 0.12, 0.46, 0.2)]] },
  { id: "v_pro", o: "v", name: "بث عمودي احترافي مخصص", cam: s14R(0.04, 0.11, 0.92, 0.36), game: s14R(0.04, 0.48, 0.92, 0.12), slots: [["subathon", s14R(0.04, 0.61, 0.92, 0.06)]] },
  { id: "h_camRight", o: "h", name: "اللعبة بملء الشاشة والكاميرا يمين", game: s14R(0, 0, 1, 1), cam: s14R(0.76, 0.03, 0.22, 0.3), slots: [["gifts", s14R(0.78, 0.36, 0.2, 0.36)], ["subathon", s14R(0.02, 0.03, 0.24, 0.1)]] },
  { id: "h_camLeft", o: "h", name: "اللعبة بملء الشاشة والكاميرا يسار", game: s14R(0, 0, 1, 1), cam: s14R(0.02, 0.03, 0.22, 0.3), slots: [["gifts", s14R(0.02, 0.36, 0.2, 0.36)], ["subathon", s14R(0.74, 0.03, 0.24, 0.1)]] },
  { id: "h_side", o: "h", name: "الكاميرا واللعبة بجانب بعضهما", cam: s14R(0, 0.12, 0.4, 0.76), game: s14R(0.4, 0.12, 0.6, 0.76), slots: [["subathon", s14R(0.36, 0.02, 0.28, 0.09)]] },
  { id: "h_chat", o: "h", name: "بث سوالف احترافي", cam: s14R(0, 0, 1, 1), slots: [["uchat", s14R(0.7, 0.2, 0.28, 0.6)], ["gifts", s14R(0.02, 0.2, 0.22, 0.4)]] },
  { id: "h_podcast", o: "h", name: "بث بودكاست لشخصين", cam: s14R(0, 0, 0.5, 1), cam2: s14R(0.5, 0, 0.5, 1), slots: [["uchat", s14R(0.36, 0.7, 0.28, 0.27)]] },
  { id: "h_subathon", o: "h", name: "بث سابثون أفقي", game: s14R(0, 0, 0.72, 1), cam: s14R(0.72, 0, 0.28, 0.42), slots: [["subathon", s14R(0.73, 0.44, 0.26, 0.12)], ["srules", s14R(0.73, 0.58, 0.26, 0.4)]] },
  { id: "h_comp", o: "h", name: "بث تنافسي", game: s14R(0, 0, 1, 1), cam: s14R(0.39, 0.02, 0.22, 0.27), slots: [["battle", s14R(0.25, 0.86, 0.5, 0.12)], ["likes", s14R(0.02, 0.3, 0.2, 0.4)], ["gifts", s14R(0.78, 0.3, 0.2, 0.4)]] },
  { id: "h_clear", o: "h", name: "بث ألعاب بتصميم شفاف", game: s14R(0, 0, 1, 1), cam: s14R(0.77, 0.68, 0.21, 0.28), slots: [["gifts", s14R(0.02, 0.03, 0.2, 0.36)]] },
  { id: "h_cinema", o: "h", name: "بث سينمائي", game: s14R(0, 0.12, 1, 0.76), cam: s14R(0.78, 0.6, 0.2, 0.26), slots: [["subathon", s14R(0.36, 0.015, 0.28, 0.09)], ["gifts", s14R(0.02, 0.135, 0.2, 0.34)]] },
  { id: "h_pro", o: "h", name: "تخطيط أفقي مخصص", game: s14R(0.02, 0.04, 0.66, 0.92), cam: s14R(0.7, 0.04, 0.28, 0.4), slots: [["gifts", s14R(0.7, 0.46, 0.28, 0.32)], ["subathon", s14R(0.7, 0.8, 0.28, 0.16)]] },
];
export const S14_TPL_BY_ID = Object.fromEntries(S14_TEMPLATES.map((t) => [t.id, t]));

/** المناطق التي قد تغطيها واجهة التطبيق عند المشاهد (تقريبية — تختلف حسب الجهاز وإصدار التطبيق، وقابلة للتعديل) */
export const S14_SAFE = {
  tiktok_v: [
    { k: "top", name: "معلومات الحساب وعدد المشاهدين", r: s14R(0, 0, 1, 0.1) },
    { k: "gifts", name: "أزرار الهدايا والتفاعل", r: s14R(0.85, 0.42, 0.15, 0.47) },
    { k: "comments", name: "منطقة التعليقات", r: s14R(0, 0.6, 0.8, 0.3) },
    { k: "input", name: "منطقة كتابة التعليقات", r: s14R(0, 0.9, 1, 0.1) },
  ],
  tiktok_h: [
    { k: "top", name: "معلومات الحساب وعدد المشاهدين", r: s14R(0, 0, 1, 0.12) },
    { k: "comments", name: "منطقة التعليقات", r: s14R(0, 0.55, 0.38, 0.33) },
    { k: "gifts", name: "أزرار الهدايا والتفاعل", r: s14R(0.91, 0.3, 0.09, 0.55) },
    { k: "input", name: "منطقة كتابة التعليقات", r: s14R(0, 0.88, 1, 0.12) },
  ],
  youtube_v: [
    { k: "top", name: "اسم القناة وأزرار الأعلى", r: s14R(0, 0, 1, 0.08) },
    { k: "gifts", name: "أزرار الإعجاب والمشاركة", r: s14R(0.84, 0.45, 0.16, 0.42) },
    { k: "comments", name: "منطقة الدردشة", r: s14R(0, 0.62, 0.8, 0.28) },
    { k: "input", name: "منطقة كتابة الرسائل", r: s14R(0, 0.9, 1, 0.1) },
  ],
  edges: [
    { k: "edgeT", name: "الحافة العليا (قد تُقص على بعض الشاشات)", r: s14R(0, 0, 1, 0.035) },
    { k: "edgeB", name: "الحافة السفلى (قد تُقص على بعض الشاشات)", r: s14R(0, 0.965, 1, 0.035) },
  ],
};
export function s14SafeFor(platId) {
  const p = S14_PLAT_BY_ID[platId] || S14_PLAT_BY_ID.tt_v;
  if (p.app === "tiktok") return p.orient === "h" ? S14_SAFE.tiktok_h : S14_SAFE.tiktok_v;
  if (p.app === "youtube" && p.orient === "v") return S14_SAFE.youtube_v;
  return S14_SAFE.edges;
}
/** نسبة تغطية منطقة لعنصر (0..1 من مساحة العنصر) */
export function s14Cover(w, r) {
  const ix = Math.max(0, Math.min(w.x + w.w, r.x + r.w) - Math.max(w.x, r.x)), iy = Math.max(0, Math.min(w.y + w.h, r.y + r.h) - Math.max(w.y, r.y));
  return w.w > 0 && w.h > 0 ? (ix * iy) / (w.w * w.h) : 0;
}
/** العناصر الظاهرة التي تحجب واجهة التطبيق ربعها أو أكثر */
export function s14Warnings(widgets, platId, thr = 0.25) {
  const Z = s14SafeFor(platId), out = [];
  for (const w of widgets || []) {
    if (!w || w.visible === false || w.s14bg) continue;
    const hits = Z.filter((z) => s14Cover(w, z.r) >= thr).map((z) => z.name);
    if (hits.length) out.push({ id: w.id, name: w.name, zones: hits });
  }
  return out;
}
/** نسب → بكسل */
export const s14Px = (r, cv) => (r ? { x: Math.round(r.x * cv.w), y: Math.round(r.y * cv.h), w: Math.round(r.w * cv.w), h: Math.round(r.h * cv.h) } : null);
/** قص المصدر لملء منطقة بدون تمديد (مثل «ملء مع القص»): مقاس المصدر الأصلي → مقدار القص بالبكسل من كل جهة */
export function s14Crop(srcW, srcH, W, H) {
  if (!(srcW > 0 && srcH > 0 && W > 0 && H > 0)) return null;
  const sc = Math.max(W / srcW, H / srcH), vw = W / sc, vh = H / sc;
  const cx = Math.round((srcW - vw) / 2), cy = Math.round((srcH - vh) / 2);
  return { scale: Math.round(sc * 10000) / 10000, left: cx, right: srcW - Math.round(vw) - cx, top: cy, bottom: srcH - Math.round(vh) - cy };
}
/** مشهد المعاينة الافتراضي لمقاس */
export function s14DefaultScene(orient) { const t = S14_TPL_BY_ID[orient === "h" ? "h_camRight" : "v_camTop"]; return { tpl: t.id, cam: t.cam ? { ...t.cam } : null, cam2: null, game: t.game ? { ...t.game } : null, mock: true, safe: true, swap: false }; }
/** تطبيق تخطيط: يحسب مناطق الكاميرا واللعبة ويقترح أماكن العناصر (لا يحذف أي عنصر) */
export function s14ApplyTemplate(layout, tplId) {
  const t = S14_TPL_BY_ID[tplId]; if (!t || !layout) return { moved: [], missing: [] };
  const sc = layout.scene || (layout.scene = s14DefaultScene(t.o));
  sc.tpl = t.id; sc.cam = t.cam ? { ...t.cam } : null; sc.cam2 = t.cam2 ? { ...t.cam2 } : null; sc.game = t.game ? { ...t.game } : null; sc.swap = false;
  const moved = [], missing = [], used = new Set();
  for (const [type, r] of t.slots || []) {
    const w = (layout.widgets || []).find((x) => x.type === type && !used.has(x.id) && !x.locked && !x.s14bg);
    if (!w) { missing.push(type); continue; }
    used.add(w.id); Object.assign(w, { x: r.x, y: r.y, w: r.w, h: r.h, pos: "custom", visible: true }); moved.push(w.id);
  }
  return { moved, missing };
}
/** عكس ترتيب الكاميرا واللعبة */
export function s14Swap(sc) { if (!sc || !sc.cam || !sc.game) return false; const a = sc.cam; sc.cam = sc.game; sc.game = a; sc.swap = !sc.swap; return true; }
/** تعليمات برنامج البث حسب المنصة والمقاس */
export function s14Guide(platId, cv, sc) {
  const p = S14_PLAT_BY_ID[platId] || S14_PLAT_BY_ID.tt_v, W = cv.w, H = cv.h, g = s14Gcd(W, H), ratio = `${W / g}:${H / g}`;
  const rows = [];
  const add = (r, n) => { const px = s14Px(r, cv); if (px) rows.push({ name: n, ...px }); };
  if (sc) { add(sc.cam, sc.cam2 ? "الكاميرا 1" : "الكاميرا"); add(sc.cam2, "الكاميرا 2"); add(sc.game, "اللعبة"); }
  rows.push({ name: "الرابط الموحد", x: 0, y: 0, w: W, h: H });
  let steps;
  if (p.app === "tiktok") steps = [
    `عرض الشاشة: ${W} بكسل — ارتفاع الشاشة: ${H} بكسل — نسبة الأبعاد ${ratio} (${p.orient === "h" ? "اختر الوضع الأفقي Landscape" : "اختر الوضع العمودي Portrait"}).`,
    "إضافة مصدر ← «رابط» (Link — في بعض الإصدارات «صفحة ويب») ثم الصق الرابط الموحد.",
    `عرض مصدر الرابط: ${W} — ارتفاع مصدر الرابط: ${H}.`, "الموقع الأفقي: 0 — الموقع العمودي: 0.",
    "اجعل مصدر الرابط فوق الكاميرا واللعبة في قائمة المصادر.",
    "إذا لم يتح لك البرنامج إدخال المقاس مباشرة: اسحب زوايا المصدر حتى يلتصق بحواف الشاشة الأربع — بما أن نسبة الرابط مطابقة لنسبة الشاشة فلن يتمدد.",
  ];
  else steps = [
    `Settings ← Video ← Base (Canvas) Resolution: ${W}×${H}.`,
    `Output (Scaled) Resolution: حسب جودة البث المطلوبة${p.app === "kick" ? " (Kick يقبل حتى 1920×1080)" : p.app === "twitch" ? " (Twitch حتى 1080p)" : ""} — بنفس النسبة ${ratio}.`,
    `Sources ← + ← Browser Source ← الصق الرابط الموحد ← Width: ${W} و Height: ${H}.`,
    "Position X: 0 — Position Y: 0 (من Edit Transform أو Ctrl+E).",
    "اجعل Browser Source أعلى مصادر الكاميرا واللعبة.",
    "عطّل «Shutdown source when not visible» حتى تبقى البيانات متصلة.",
  ];
  if (p.note) steps.push(p.note);
  const text = [`${p.name} — ${p.orient === "h" ? "بث أفقي" : p.orient === "v" ? "بث عمودي" : "مقاس مخصص"} \u2066${W}×${H}\u2069`, ...steps.map((s, i) => `${i + 1}. ${s}`), "", "المقاسات (بكسل):", ...rows.map((r) => `${r.name}: ${r.w}×${r.h} عند X=${r.x}, Y=${r.y}`)].join("\n");
  return { plat: p, ratio, steps, rows, text };
}
function s14Gcd(a, b) { a = Math.round(a); b = Math.round(b); while (b) [a, b] = [b, a % b]; return a || 1; }
