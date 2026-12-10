/* B6O6 STUDIO V32.1 — مكتبة التوزيعات + المناطق الآمنة لمنصات البث + معاينات SVG من نفس بيانات التوزيع
   كل توزيع: خانات بإحداثيات نسبية (0..1) للوحة الطولية v والعرضية h. نفس البيانات تُستخدم للمعاينة وللتطبيق الفعلي. */
(function (G) {
  "use strict";
  // أنواع الخانات: اللون والأيقونة في المعاينة + الإضافة المرتبطة من مكتبة بطوط ستريم
  const SLOT = {
    game: { ar: "اللعبة", c: "#3b82f6", i: "🎮" }, screen: { ar: "مشاركة الشاشة", c: "#3b82f6", i: "🖥" },
    cam: { ar: "الكاميرا", c: "#f472b6", i: "📷" }, cam2: { ar: "ضيف 1", c: "#c084fc", i: "🎙" }, cam3: { ar: "ضيف 2", c: "#a78bfa", i: "🎙" }, cam4: { ar: "ضيف 3", c: "#818cf8", i: "🎙" },
    chat: { ar: "الشات", c: "#22c55e", i: "💬", plug: "uchat" }, likes: { ar: "أعلى المكبسين", c: "#f59e0b", i: "👆", plug: "topLikes" }, gifts: { ar: "أعلى الداعمين", c: "#eab308", i: "🎁", plug: "topGifts" },
    timer: { ar: "مؤقت السابثون", c: "#ef4444", i: "⏱", plug: "subathon" }, rules: { ar: "قوانين السابثون", c: "#fb7185", i: "📜", plug: "srules" }, goal: { ar: "هدف البث", c: "#14b8a6", i: "🎯", plug: "likeGoal" },
    alerts: { ar: "الأليرتات", c: "#f97316", i: "🔔", plug: "alerts" }, lastSup: { ar: "آخر داعم", c: "#fbbf24", i: "⭐", plug: "lastGift" }, lastFol: { ar: "آخر متابع", c: "#38bdf8", i: "➕", plug: "lastFollow" },
    fcount: { ar: "عداد المتابعين", c: "#0ea5e9", i: "👥", plug: "fcount" }, donate: { ar: "الدونيشن", c: "#10b981", i: "💸", plug: "lastDon" },
    title: { ar: "العنوان", c: "#e5e7eb", i: "T" }, names: { ar: "أسماء الضيوف", c: "#d1d5db", i: "🏷" }, sponsor: { ar: "شعار الراعي", c: "#94a3b8", i: "🏷" }, avatar: { ar: "شخصية تفاعلية", c: "#f0abfc", i: "🧸" },
  };
  // [x, y, w, h] نسبي. cs = شكل الكاميرا: rect | round | circle | bare
  const L = [
    { id: "g_classic", cat: "gaming", n: "Gaming Classic", d: "الكاميرا فوق، اللعبة بالمنتصف، الإضافات في المناطق الآمنة", bg: "night",
      v: { cam: [.27, .16, .46, .175], likes: [.03, .16, .23, .175], gifts: [.74, .16, .23, .175], game: [0, .34, 1, .26], alerts: [.15, .36, .7, .08] },
      h: { game: [0, 0, 1, 1], cam: [.74, .03, .24, .24], likes: [.015, .2, .19, .42], gifts: [.79, .32, .19, .4], alerts: [.32, .03, .36, .16] } },
    { id: "g_full", cat: "gaming", n: "Gaming Full Screen", d: "اللعبة تملأ الشاشة، والكاميرا صغيرة في زاوية آمنة", bg: null,
      v: { game: [0, 0, 1, 1], cam: [.56, .16, .38, .17] }, h: { game: [0, 0, 1, 1], cam: [.78, .04, .2, .2] } },
    { id: "g_pro", cat: "gaming", n: "Gaming Pro", d: "اللعبة بالمنتصف، الكاميرا فوق، قوائم المكبسين والداعمين بأماكن مخصصة", bg: "royal",
      v: { cam: [.3, .16, .4, .17], likes: [.03, .16, .25, .17], gifts: [.72, .16, .25, .17], game: [0, .34, 1, .26], goal: [.12, .53, .76, .05] },
      h: { game: [.18, .1, .64, .64], cam: [.83, .1, .16, .22], likes: [.01, .1, .16, .5], gifts: [.83, .36, .16, .4], goal: [.25, .8, .5, .08], chat: [.01, .63, .16, .34] } },
    { id: "g_bottomcam", cat: "gaming", n: "Gaming Bottom Cam", d: "اللعبة فوق والكاميرا تحت", bg: "night",
      v: { game: [0, .16, 1, .26], cam: [.27, .43, .46, .17], likes: [.03, .43, .23, .17], gifts: [.74, .43, .23, .17] },
      h: { game: [0, 0, 1, .74], cam: [.38, .75, .24, .24], likes: [.02, .77, .2, .21], gifts: [.78, .77, .2, .21] } },
    { id: "g_minimal", cat: "gaming", n: "Gaming Minimal", d: "اللعبة والكاميرا فقط بدون ازدحام", bg: null, cs: "round",
      v: { game: [0, .16, 1, .28], cam: [.3, .45, .4, .15] }, h: { game: [0, 0, 1, 1], cam: [.03, .72, .18, .25] } },
    { id: "g_subathon", cat: "subathon", n: "Gaming Subathon", d: "اللعبة والكاميرا ومؤقت السابثون والقوانين والداعمين", bg: "gold",
      v: { timer: [.15, .16, .7, .07], cam: [.03, .235, .45, .16], rules: [.52, .235, .45, .16], game: [0, .4, 1, .2] },
      h: { game: [.2, .14, .6, .6], timer: [.3, .015, .4, .12], cam: [.81, .14, .18, .24], rules: [.81, .4, .18, .36], gifts: [.01, .14, .18, .45], likes: [.01, .6, .18, .38] } },
    { id: "p_solo", cat: "podcast", n: "Podcast — مقدم واحد", d: "كاميرا كبيرة مع العنوان والشات", bg: "aurora", cs: "rect",
      v: { cam: [.05, .16, .9, .38], title: [.08, .545, .84, .05] }, h: { cam: [.04, .1, .6, .76], title: [.04, .87, .6, .08], chat: [.67, .1, .3, .76] } },
    { id: "p_duo", cat: "podcast", n: "Podcast — مقدم وضيف", d: "كاميرتين متجاورتين مع أسماء وعنوان الحلقة", bg: "night", cs: "rect",
      v: { title: [.1, .16, .8, .04], cam: [.05, .205, .9, .19], cam2: [.05, .4, .9, .19], names: [.1, .36, .8, .035] },
      h: { cam: [.03, .15, .46, .62], cam2: [.51, .15, .46, .62], names: [.03, .79, .94, .06], title: [.2, .03, .6, .09], donate: [.35, .87, .3, .11] } },
    { id: "chat_main", cat: "chatting", n: "Just Chatting", d: "كاميرا كبيرة + هدف البث + آخر داعم", bg: "aurora", cs: "rect",
      v: { cam: [0, .16, 1, .44], lastSup: [.06, .17, .45, .06], goal: [.1, .53, .8, .05] }, h: { cam: [.02, .04, .68, .92], chat: [.72, .04, .26, .62], goal: [.72, .7, .26, .1], lastSup: [.72, .82, .26, .14] } },
    { id: "brb", cat: "break", n: "استراحة / البث يبدأ قريباً", d: "خلفية فاخرة مع عنوان ومؤقت", bg: "aurora",
      v: { title: [.08, .25, .84, .1], timer: [.15, .37, .7, .09] }, h: { title: [.15, .32, .7, .16], timer: [.3, .52, .4, .16] } },
  ];
  const CATS = [["gaming", "Gaming — الألعاب", "🎮"], ["podcast", "Podcast — البودكاست", "🎙"], ["chatting", "Just Chatting — السوالف", "💬"], ["subathon", "Subathon — السابثون", "⏱"], ["reaction", "Reaction — الرياكشن", "😲"], ["challenges", "Challenges — التحديات", "🏆"], ["irl", "IRL — البث الواقعي", "🚶"], ["interviews", "Interviews — المقابلات", "🎤"], ["screen", "Screen Sharing — مشاركة الشاشة", "🖥"], ["custom", "Custom — ترتيب مخصص", "✎"]];
  // التصنيفات اللي ما لها توزيعات خاصة بعد (المرحلة الأولى) تستخدم الأقرب لها
  const CAT_MAP = { gaming: ["subathon"], reaction: ["gaming", "chatting"], challenges: ["gaming", "subathon"], irl: ["chatting"], interviews: ["podcast"], screen: ["gaming"], custom: ["gaming", "podcast", "chatting", "subathon", "break"] };
  const forCat = (cat) => L.filter((l) => l.cat === cat || (CAT_MAP[cat] || []).includes(l.cat) || (cat === "subathon" && l.cat === "subathon"));

  // مكان الكاميرا: يغيّر خانة الكاميرا (والمحتوى الرئيسي عند «كاميرا كبيرة») — بنسب نسبية
  const CAMPOS = [["top", "أعلى الشاشة"], ["bottom", "أسفل الشاشة"], ["tr", "أعلى اليمين"], ["tl", "أعلى اليسار"], ["br", "أسفل اليمين"], ["bl", "أسفل اليسار"], ["center", "منتصف الشاشة"], ["bigcam", "كاميرا كبيرة ولعبة صغيرة"], ["biggame", "لعبة كبيرة وكاميرا صغيرة"], ["none", "بدون كاميرا"]];
  const CAMSHAPE = [["rect", "مستطيلة"], ["round", "زوايا ناعمة"], ["circle", "دائرية"], ["bare", "بدون إطار"]];
  function placeCam(slots, pos, cv) { const s = JSON.parse(JSON.stringify(slots)); if (!s.cam && pos !== "none") s.cam = cv === "v" ? [.25, .12, .5, .2] : [.78, .04, .2, .2];
    const V = cv === "v", main = s.game ? "game" : s.screen ? "screen" : null, w = V ? .46 : .22, h = V ? .16 : .26;
    const P = { top: V ? [.27, .1, w, h] : [.39, .03, w, h], bottom: V ? [.27, .56, w, h] : [.39, .71, w, h], tr: V ? [.5, .14, w, h] : [.76, .04, w, h], tl: V ? [.04, .14, w, h] : [.02, .04, w, h], br: V ? [.5, .6, w, h] : [.76, .7, w, h], bl: V ? [.04, .6, w, h] : [.02, .7, w, h], center: V ? [.18, .3, .64, .22] : [.33, .3, .34, .4] };
    if (pos === "none") { delete s.cam; return s; }
    if (P[pos]) s.cam = P[pos];
    if (pos === "bigcam") { s.cam = V ? [0, .09, 1, .4] : [0, 0, .7, 1]; if (main) s[main] = V ? [.28, .5, .44, .14] : [.71, .06, .28, .28]; }
    if (pos === "biggame") { if (main) s[main] = V ? [0, .12, 1, .45] : [0, 0, 1, 1]; s.cam = V ? [.6, .58, .36, .12] : [.8, .03, .18, .2]; }
    return s; }

  /* ---------------- المناطق الآمنة (تقريبية، قابلة للتحديث من safezones.json على الخادم) ----------------
     تُعرّف بإحداثيات شاشة الجوال، وتنحوّل لإحداثيات البث حسب مقاس كل جوال (تيك توك يملأ الشاشة ويقص الأطراف في الجوالات الطويلة). */
  let ZONES = {
    ver: "2026-12-10", note: "محاكاة تقريبية لواجهة المشاهد — تختلف حسب الجهاز ونسخة التطبيق",
    devices: [{ id: "tall", n: "جوال طويل (19.5:9)", a: 9 / 19.5 }, { id: "std", n: "جوال (20:9)", a: 9 / 20 }, { id: "old", n: "جوال قديم (16:9)", a: 9 / 16 }],
    tiktok_v: [
      { n: "شريط الجوال (الوقت والبطارية)", k: "red", r: [0, 0, 1, .045] },
      { n: "معلومات الحساب والمتابعة", k: "red", r: [.02, .045, .55, .065] },
      { n: "عدد المشاهدين وزر الإغلاق", k: "red", r: [.6, .045, .4, .065] },
      { n: "شريط الترتيب والأحداث العلوية", k: "yellow", r: [.02, .11, .7, .045] },
      { n: "إشعارات الهدايا والدخول", k: "yellow", r: [.02, .5, .7, .1] },
      { n: "تعليقات تيك توك", k: "red", r: [.02, .6, .72, .29] },
      { n: "التكبيس والقلوب المتطايرة", k: "yellow", r: [.8, .5, .2, .39] },
      { n: "خانة التعليق وأزرار الهدايا والمشاركة", k: "red", r: [0, .89, 1, .11] },
    ],
    safe_v: { cam: [.1, .16, .8, .32], text: [.08, .16, .84, .3], lists: [.04, .16, .44, .32] },
    youtube_h: [{ n: "عنوان البث (يظهر عند اللمس)", k: "yellow", r: [0, 0, .6, .09] }, { n: "أزرار التحكم بالمشغّل", k: "yellow", r: [0, .88, 1, .12] }],
    twitch_h: [{ n: "أزرار التحكم بالمشغّل", k: "yellow", r: [0, .88, 1, .12] }],
    kick_h: [{ n: "أزرار التحكم بالمشغّل", k: "yellow", r: [0, .88, 1, .12] }],
  };
  /** يحوّل منطقة من إحداثيات شاشة الجوال إلى إحداثيات البث الطولي (Cover-fit) */
  function toStream(r, a) { const s = 9 / 16; if (a <= s) { const vis = a / s, c = (1 - vis) / 2; return [c + r[0] * vis, r[1], r[2] * vis, r[3]]; } const vis = s / a, c = (1 - vis) / 2; return [r[0], c + r[1] * vis, r[2], r[3] * vis]; }
  /** المناطق لكل منصة/اتجاه: أحمر = يتغطى بأي جهاز، أصفر = ممكن يتغطى أو يتقص في بعض الأجهزة */
  function zonesFor(platform, cv) { const out = [];
    if (cv === "v") { for (const z of ZONES.tiktok_v) for (const d of ZONES.devices) out.push({ n: z.n, k: z.k, r: toStream(z.r, d.a), dev: d.id });
      for (const d of ZONES.devices) { const c = toStream([0, 0, 1, 1], d.a); if (c[0] > .001) { out.push({ n: "يتقص في " + d.n, k: "yellow", r: [0, 0, c[0], 1], dev: d.id }, { n: "يتقص في " + d.n, k: "yellow", r: [1 - c[0], 0, c[0], 1], dev: d.id }); } }
      return out; }
    return (ZONES[(platform || "youtube") + "_h"] || ZONES.youtube_h).map((z) => ({ ...z })); }
  const overlap = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));

  /** معاينة SVG حقيقية من بيانات التوزيع نفسها */
  function svg(slots, cv, opt) { opt = opt || {}; const W = cv === "v" ? 90 : 160, H = cv === "v" ? 160 : 90, cs = opt.cs || "round";
    const box = (k, r) => { const S = SLOT[k] || { c: "#888", i: "?" }, x = r[0] * W, y = r[1] * H, w = Math.max(r[2] * W, 3), h = Math.max(r[3] * H, 3); if (!r[2] || !r[3]) return "";
      const camLike = /^cam/.test(k), rx = camLike ? (cs === "circle" ? Math.min(w, h) / 2 : cs === "rect" ? 1 : cs === "bare" ? 0 : 4) : k === "game" || k === "screen" ? 1 : 3;
      const fill = k === "game" || k === "screen" ? "url(#gg)" : S.c, op = k === "game" || k === "screen" ? 1 : .88;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx.toFixed(1)}" fill="${fill}" fill-opacity="${op}" stroke="${cs === "bare" && camLike ? "none" : "rgba(255,255,255,.55)"}" stroke-width=".6"/>` + (w > 10 && h > 7 ? `<text x="${(x + w / 2).toFixed(1)}" y="${(y + h / 2 + 3).toFixed(1)}" font-size="${Math.min(9, h * .6, w * .5).toFixed(1)}" text-anchor="middle">${S.i}</text>` : ""); };
    const order = ["game", "screen", "cam", "cam2", "cam3", "cam4", "avatar"], keys = Object.keys(slots).sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
    const bg = opt.bg ? `<rect width="${W}" height="${H}" fill="url(#bgg)"/>` : `<rect width="${W}" height="${H}" fill="#0c1220"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" class="lsvg ${cv}"><defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset=".5" stop-color="#2563eb"/><stop offset="1" stop-color="#0f766e"/></linearGradient><linearGradient id="bgg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b0764"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs>${bg}${keys.map((k) => box(k, slots[k])).join("")}</svg>`; }

  G.B6L = { SLOT, LAYOUTS: L, CATS, forCat, CAMPOS, CAMSHAPE, placeCam, get ZONES() { return ZONES; }, setZones(z) { if (z && z.tiktok_v && z.devices) ZONES = z; }, zonesFor, toStream, overlap, svg };
})(typeof window !== "undefined" ? window : globalThis);
