/* B6O6 STUDIO — نموذج المشاهد والمصادر المشترك بين الواجهة والمسرح (Stage). بدون اعتماديات. */
(function (G) {
  const uid = (p) => (p || "x") + "_" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const CANVAS_PRESETS = { h: { w: 1920, h: 1080, label: "عرضي 1920×1080" }, v: { w: 1080, h: 1920, label: "طولي 1080×1920" } };
  /** أنواع المصادر: video = له صورة، audio = له صوت، dev = يحتاج البرنامج على الويندوز */
  const SOURCE_TYPES = {
    camera: { ar: "كاميرا", en: "Camera", video: 1, dev: 1, icon: "cam" },
    game: { ar: "التقاط لعبة", en: "Game Capture", video: 1, dev: 1, icon: "game" },
    display: { ar: "التقاط الشاشة", en: "Display Capture", video: 1, dev: 1, icon: "screen" },
    window: { ar: "التقاط نافذة", en: "Window Capture", video: 1, dev: 1, icon: "window" },
    mic: { ar: "ميكروفون", en: "Microphone", audio: 1, dev: 1, global: 1, icon: "mic" },
    desktop: { ar: "صوت الكمبيوتر", en: "Desktop Audio", audio: 1, dev: 1, global: 1, icon: "speaker" },
    image: { ar: "صورة", en: "Image", video: 1, icon: "image" },
    gif: { ar: "ملف GIF", en: "GIF", video: 1, icon: "gif" },
    video: { ar: "فيديو", en: "Video", video: 1, audio: 1, icon: "video" },
    text: { ar: "نص", en: "Text", video: 1, icon: "text" },
    browser: { ar: "رابط متصفح", en: "Browser", video: 1, audio: 1, icon: "globe" },
    bg: { ar: "خلفية متحركة", en: "Animated Background", video: 1, icon: "bg" },
    plugin: { ar: "إضافة بطوط ستريم", en: "B6O6 Plugin", video: 1, audio: 1, icon: "b6" },
    blur: { ar: "منطقة خصوصية (تغبيش)", en: "Privacy Blur", video: 1, icon: "blur" },
    avatar: { ar: "شخصية تفاعلية", en: "Interactive Avatar", video: 1, icon: "avatar" },
  };
  const TRANSITIONS = { cut: "قطع", fade: "تلاشي", slide: "انزلاق", zoom: "تكبير", swipe: "مسح" };
  const BG_PRESETS = {
    aurora: { ar: "شفق", css: "linear-gradient(120deg,#0b1020,#1b2b6b,#5b1f7a,#0b1020)" },
    gold: { ar: "ذهبي فاخر", css: "linear-gradient(120deg,#0a0805,#3b2a0c,#a67c2d,#2b1d07,#0a0805)" },
    ocean: { ar: "محيط", css: "linear-gradient(120deg,#021526,#03346e,#0d7377,#021526)" },
    night: { ar: "ليل نجد", css: "linear-gradient(160deg,#05060a,#111827,#1f2937,#05060a)" },
    rose: { ar: "وردي", css: "linear-gradient(120deg,#1a0710,#5a1a33,#b0466b,#1a0710)" },
    neon: { ar: "نيون", css: "linear-gradient(120deg,#05010f,#3a0ca3,#f72585,#4cc9f0,#05010f)" },
  };
  function defaultState() {
    const s1 = { id: uid("sc"), name: "المشهد الرئيسي", items: { h: [], v: [] } };
    return { v: 1, canvases: { h: { on: true, w: 1920, h: 1080 }, v: { on: false, w: 1080, h: 1920 } }, sources: {}, scenes: [s1], program: s1.id,
      transition: { type: "fade", ms: 300 }, audio: { master: { vol: 1 } }, outputs: [], rec: { format: "mkv", canvas: "h" }, hotkeys: {}, plugins: { canvas: "horizontal", widgets: [] }, ui: {} };
  }
  function normItem(it, cv) { it = it || {}; const W = cv.w, H = cv.h;
    return { id: it.id || uid("it"), src: String(it.src || ""), x: +it.x || 0, y: +it.y || 0, w: Math.max(4, +it.w || W / 2), h: Math.max(4, +it.h || H / 2), rot: +it.rot || 0,
      crop: { l: clamp(+((it.crop || {}).l) || 0, 0, .9), t: clamp(+((it.crop || {}).t) || 0, 0, .9), r: clamp(+((it.crop || {}).r) || 0, 0, .9), b: clamp(+((it.crop || {}).b) || 0, 0, .9) },
      hidden: !!it.hidden, locked: !!it.locked, opacity: it.opacity == null ? 1 : clamp(+it.opacity, 0, 1), fit: it.fit || "fill",
      ...(Array.isArray(it.nat) && it.nat.length === 2 && it.nat.every((v) => +v > 0) ? { nat: [+it.nat[0], +it.nat[1]] } : {}) }; }
  // V32: إعدادات الجودة المتقدمة لكل مخرج (فارغ = تلقائي)
  function normQ(q) { q = q && typeof q === "object" ? q : {}; const pick = (v, L) => L.includes(v) ? v : "";
    return { level: pick(q.level, ["eco", "balanced", "high", "ultra", "best", "custom"]), adv: !!q.adv, codec: pick(q.codec, ["h264", "hevc", "av1"]), rc: pick(q.rc, ["cbr", "vbr", "cqp"]), cq: q.cq ? clamp(+q.cq, 10, 40) : "", keyint: q.keyint ? clamp(+q.keyint, 1, 10) : "",
      preset: String(q.preset || "").slice(0, 12), profile: pick(q.profile, ["high", "main", "baseline"]), bf: q.bf === "" || q.bf == null ? "" : clamp(+q.bf, 0, 4), lookahead: q.lookahead ? clamp(+q.lookahead, 0, 32) : "", aq: q.aq === false ? false : "", multipass: pick(q.multipass, ["qres", "fullres"]), scaler: pick(q.scaler, ["bilinear", "bicubic", "lanczos", "area"]), color: pick(q.color, ["exact", "fast"]) }; }
  function normState(s) { const d = defaultState(); s = s && typeof s === "object" ? s : {};
    const o = { ...d, ...s, canvases: { h: { ...d.canvases.h, ...((s.canvases || {}).h || {}) }, v: { ...d.canvases.v, ...((s.canvases || {}).v || {}) } }, sources: { ...(s.sources || {}) }, transition: { ...d.transition, ...(s.transition || {}) }, audio: { ...d.audio, ...(s.audio || {}) }, plugins: { ...d.plugins, ...(s.plugins || {}) } };
    for (const k of ["h", "v"]) { const c = o.canvases[k]; c.w = clamp(Math.round(+c.w || CANVAS_PRESETS[k].w), 160, 7680); c.h = clamp(Math.round(+c.h || CANVAS_PRESETS[k].h), 160, 7680); }
    o.scenes = (Array.isArray(s.scenes) && s.scenes.length ? s.scenes : d.scenes).map((sc) => ({ id: sc.id || uid("sc"), name: String(sc.name || "مشهد").slice(0, 60), items: { h: (sc.items && sc.items.h || []).map((i) => normItem(i, o.canvases.h)).filter((i) => o.sources[i.src]), v: (sc.items && sc.items.v || []).map((i) => normItem(i, o.canvases.v)).filter((i) => o.sources[i.src]) } }));
    if (!o.scenes.some((x) => x.id === o.program)) o.program = o.scenes[0].id;
    o.outputs = (Array.isArray(s.outputs) ? s.outputs : []).map((x) => ({ id: x.id || uid("out"), platform: x.platform || "custom", name: x.name || x.platform || "RTMP", url: String(x.url || ""), on: x.on !== false, canvas: x.canvas === "v" ? "v" : "h", enc: x.enc || "auto", bitrate: clamp(Math.round(+x.bitrate || 6000), 500, 50000), res: x.res || "", fps: [24, 25, 30, 48, 50, 60].includes(+x.fps) ? +x.fps : 30, q: normQ(x.q) }));
    return o; }
  /** تحويل إحداثيات: احتواء/تغطية مصدر داخل اللوحة */
  function fitRect(nw, nh, W, H, mode) { const r = mode === "cover" ? Math.max(W / nw, H / nh) : Math.min(W / nw, H / nh); const w = Math.round(nw * r), h = Math.round(nh * r); return { x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w, h }; }
  // V32: متطلبات كل منصة (من صفحاتها الرسمية): أقصى Bitrate/دقة/إطارات، الصيغ المقبولة، ومستويات الجودة السهلة
  // TikTok (Streamlabs/TikTok LIVE): حد 10Mbps، 1080p60 = 8000، 1080p30 = 6000، 720p60 = 4000، 720p30 = 3200
  // YouTube: H.264/HEVC/AV1 عبر RTMP، CBR، مفتاح كل 2 ث، Rec.709 لـSDR، 1080p30 ≈ 10Mbps، 1080p60 ≈ 12Mbps
  // Twitch: H.264 فقط، حد 6000، 1080p60 · Kick: H.264 فقط، 1000–8000، CBR، 1080p60
  const PLATFORMS = {
    tiktok: { name: "TikTok LIVE", url: "", note: "تيك توك يعطي رابط ومفتاح البث فقط للحسابات اللي عندها صلاحية البث من برامج خارجية — من «LIVE Studio» أو «Stream Key» في إعدادات اللايف.", canvas: "v", bitrate: 6000, fps: 30, res: "1080x1920", max: 10000, maxRes: 1920, codecs: ["h264"],
      levels: { eco: ["720x1280", 30, 3200], balanced: ["1080x1920", 30, 6000], high: ["1080x1920", 60, 8000], ultra: ["1080x1920", 60, 10000] } },
    youtube: { name: "YouTube", url: "rtmp://a.rtmp.youtube.com/live2", canvas: "h", bitrate: 10000, fps: 30, res: "1920x1080", max: 51000, maxRes: 3840, codecs: ["h264", "hevc", "av1"],
      levels: { eco: ["1280x720", 30, 4000], balanced: ["1920x1080", 30, 10000], high: ["1920x1080", 60, 12000], ultra: ["2560x1440", 60, 24000] } },
    kick: { name: "Kick", url: "", note: "انسخ Stream URL و Stream Key من لوحة Kick ← Settings ← Stream.", canvas: "h", bitrate: 6000, fps: 30, res: "1920x1080", max: 8000, maxRes: 1920, codecs: ["h264"],
      levels: { eco: ["1280x720", 30, 3000], balanced: ["1920x1080", 30, 4500], high: ["1920x1080", 60, 6000], ultra: ["1920x1080", 60, 8000] } },
    twitch: { name: "Twitch", url: "rtmp://live.twitch.tv/app", canvas: "h", bitrate: 6000, fps: 30, res: "1920x1080", max: 6000, maxRes: 1920, codecs: ["h264"],
      levels: { eco: ["1280x720", 30, 3000], balanced: ["1280x720", 60, 4500], high: ["1920x1080", 60, 6000], ultra: ["1920x1080", 60, 6000] } },
    custom: { name: "RTMP مخصص", url: "", canvas: "h", bitrate: 6000, fps: 30, res: "", max: 50000, maxRes: 3840, codecs: ["h264", "hevc", "av1"],
      levels: { eco: ["1280x720", 30, 2500], balanced: ["1920x1080", 30, 4500], high: ["1920x1080", 60, 6000], ultra: ["1920x1080", 60, 9000] } },
  };

  G.B6S = { uid, clamp, CANVAS_PRESETS, SOURCE_TYPES, TRANSITIONS, BG_PRESETS, PLATFORMS, defaultState, normState, normItem, fitRect };
})(typeof window !== "undefined" ? window : globalThis);
