// B6O6 STUDIO — بناء أوامر FFmpeg (ترميز + بث RTMP لعدة منصات + تسجيل). بدون اعتماديات، قابل للاختبار.
"use strict";

const ENCODERS = {
  nvenc: { ff: "h264_nvenc", label: "NVIDIA NVENC", pix: "nv12" },
  amf: { ff: "h264_amf", label: "AMD AMF", pix: "nv12" },
  qsv: { ff: "h264_qsv", label: "Intel Quick Sync", pix: "nv12" },
  x264: { ff: "libx264", label: "x264 (المعالج)", pix: "yuv420p" },
};
const ORDER = ["nvenc", "amf", "qsv", "x264"];

/** اختيار المرمّز: auto = أفضل مرمّز رسومي متاح فعلاً على الجهاز، وإلا x264 */
function pickEncoder(want, available) {
  const av = new Set(available && available.length ? available : ["x264"]);
  if (want && want !== "auto" && av.has(want)) return want;
  return ORDER.find((k) => av.has(k)) || "x264";
}

// V32 — أسماء المرمّزات لكل صيغة (H.264 / HEVC / AV1). x264 = H.264 فقط على المعالج.
const CODEC_FF = { nvenc: { h264: "h264_nvenc", hevc: "hevc_nvenc", av1: "av1_nvenc" }, amf: { h264: "h264_amf", hevc: "hevc_amf", av1: "av1_amf" }, qsv: { h264: "h264_qsv", hevc: "hevc_qsv", av1: "av1_qsv" }, x264: { h264: "libx264" } };
const codecOf = (enc, c) => (CODEC_FF[enc] && CODEC_FF[enc][c] ? c : "h264");
/** x264 تلقائي حسب أنوية المعالج (مثل اقتراح OBS): كل ما زادت الأنوية نقدر نبطئ الـpreset = جودة أعلى بنفس الـBitrate */
const x264Auto = (cores) => (cores >= 16 ? "fast" : cores >= 12 ? "faster" : "veryfast");

/**
 * إعدادات الترميز. o: { bitrate, fps, keyint(ث), rc: cbr|vbr|cqp, cq, preset, profile, bf, lookahead, aq, multipass, codec, hq, cores }
 * hq: إعدادات الجودة العالية (NVENC tune=hq + Spatial AQ، AMF transcoding + VBAQ) — تُفعّل فقط إذا نجح فحصها على الجهاز.
 */
function videoArgs(enc, o) {
  const kbps = Math.max(300, Math.round(+o.bitrate || 6000)), fps = +o.fps || 30, ks = Math.max(1, Math.min(10, +o.keyint || 2)), g = Math.round(fps * ks);
  const codec = codecOf(enc, o.codec || "h264"), ff = CODEC_FF[enc][codec], rc = ["cbr", "vbr", "cqp"].includes(o.rc) ? o.rc : "cbr", cq = Math.max(10, Math.min(40, +o.cq || 20));
  const hq = o.hq !== false, aq = o.aq !== false, bf = o.bf == null || o.bf === "" ? 2 : Math.max(0, Math.min(4, +o.bf));
  const rate = rc === "cbr" ? ["-b:v", kbps + "k", "-maxrate", kbps + "k", "-bufsize", kbps * 2 + "k"] : rc === "vbr" ? ["-b:v", kbps + "k", "-maxrate", Math.round(kbps * 1.5) + "k", "-bufsize", kbps * 2 + "k"] : [];
  const gop = ["-g", String(g), "-keyint_min", String(g)];
  const prof = codec === "h264" ? (o.profile === "main" || o.profile === "baseline" ? o.profile : "high") : "main";
  if (enc === "nvenc") return ["-c:v", ff, "-preset", /^p[1-7]$/.test(o.preset) ? o.preset : "p5", "-tune", hq ? "hq" : "ll",
    "-rc", rc === "cqp" ? "constqp" : rc, ...(rc === "cqp" ? ["-qp", String(cq)] : rate), ...(hq && aq ? ["-spatial-aq", "1", "-aq-strength", "8"] : []),
    ...(+o.lookahead > 0 ? ["-rc-lookahead", String(Math.min(32, +o.lookahead))] : []), ...(o.multipass === "qres" || o.multipass === "fullres" ? ["-multipass", o.multipass] : []),
    "-profile:v", prof, "-bf", String(bf), ...gop];
  if (enc === "amf") return ["-c:v", ff, "-usage", hq ? "transcoding" : "lowlatency", "-quality", ["speed", "balanced", "quality"].includes(o.preset) ? o.preset : "quality",
    "-rc", rc === "cqp" ? "cqp" : rc === "vbr" ? "vbr_peak" : "cbr", ...(rc === "cqp" ? ["-qp_i", String(cq), "-qp_p", String(cq)] : rate), ...(hq && aq ? ["-vbaq", "1"] : []),
    ...(codec === "h264" ? ["-profile:v", prof] : []), ...gop];
  if (enc === "qsv") return ["-c:v", ff, "-preset", ["veryfast", "faster", "fast", "medium", "slow", "slower", "veryslow"].includes(o.preset) ? o.preset : "medium",
    ...(codec === "h264" ? ["-look_ahead", "0", "-profile:v", prof] : []), ...(rc === "cqp" ? ["-global_quality", String(cq)] : rate), ...gop];
  const pre = ["ultrafast", "superfast", "veryfast", "faster", "fast", "medium", "slow"].includes(o.preset) ? o.preset : x264Auto(+o.cores || 4);
  return ["-c:v", "libx264", "-preset", pre, "-profile:v", prof, "-bf", String(bf),
    ...(rc === "cqp" ? ["-crf", String(cq)] : ["-x264-params", `${rc === "cbr" ? "nal-hrd=cbr:" : ""}force-cfr=1:keyint=${g}:min-keyint=${g}:scenecut=0`, ...rate]), ...gop];
}

/* V32 True Color: ألوان SDR قياسية Rec.709 (المطلوبة من YouTube وغيره) بنطاق محدود (16–235) وتحويل RGB→YUV مرة وحدة فقط.
   قبلها: التحويل على المعالج كان BT.601 بدون أي وسم بالملف، والمشغلات تفترض 709 للفيديو HD = الألوان تتغير (الأحمر/الأخضر/البشرة).
   NVENC مع إدخال BGRA مباشر: كرت الشاشة يحوّل بمصفوفة BT.601 دائماً (من كود FFmpeg) فنوسمها 601 بشكل صحيح،
   ومع خيار «ألوان دقيقة 709» نحوّل نحن قبل NVENC (يستهلك معالج أكثر). */
function colorArgs(enc, gpuRgb) { return gpuRgb ? ["-colorspace", "bt470bg", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"] : ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"]; }
/** مسار الألوان: gpu601 = NVENC يحوّل BGRA على كرت الشاشة (BT.601 موسوم) · rec709 = تحويل Rec.709 دقيق قبل الترميز */
function colorPath(g, inW, inH) { const scaled = g.res && (g.res.w !== inW || g.res.h !== inH); return g.enc === "nvenc" && !scaled && (g.color === "fast" || (g.color !== "exact" && (+g.fps || 30) > 30)) ? "gpu601" : "rec709"; }
const SCALERS = ["bilinear", "bicubic", "lanczos", "area", "spline"];
const resOf = (r) => { const m = /^(\d{3,4})x(\d{3,4})$/.exec(String(r || "")); return m ? { w: +m[1], h: +m[2] } : null; };
/** يقبل رابط + مفتاح ويرجع عنوان البث النهائي (بدون كشف المفتاح في السجل) */
function rtmpTarget(url, key) { url = String(url || "").trim(); key = String(key || "").trim(); if (!url) return ""; if (!key) return url; return url.replace(/\/+$/, "") + "/" + key.replace(/^\/+/, ""); }
const redact = (s) => String(s).replace(/(rtmps?:\/\/[^\s]*?\/)([^\s\/]{6,})(?=\s|$|\|)/g, "$1••••••");

/** مجموعات الترميز: المخرجات بنفس الإعدادات تتشارك ترميزاً واحداً (tee)، المختلفة تأخذ عملية مستقلة.
 *  كل مجموعة = عملية FFmpeg واحدة؛ فشل منصة لا يوقف البقية (onfail=ignore). */
function groupOutputs(outputs, available) {
  const groups = new Map();
  for (let o of outputs) { o = { ...o, ...Object.fromEntries(Object.entries(o.q || {}).filter(([, v]) => v !== "" && v != null)) }; if (o.codec && o.codec !== "h264" && !["youtube", "custom"].includes(o.platform)) o.codec = "h264"; // تيك توك/تويتش/كيك: H.264 فقط
    const enc = pickEncoder(o.enc, available), r = resOf(o.res);
    const Q = { codec: o.codec || "h264", rc: o.rc || "cbr", cq: o.cq, keyint: o.keyint || 2, profile: o.profile || "", bf: o.bf, lookahead: o.lookahead || 0, aq: o.aq, multipass: o.multipass || "", scaler: o.scaler || "", color: o.color || "", hq: o.hq };
    const k = [enc, o.bitrate, o.fps, r ? r.w + "x" + r.h : "", o.preset || "", JSON.stringify(Q)].join("|");
    if (!groups.has(k)) groups.set(k, { enc, bitrate: o.bitrate, fps: o.fps, res: r, preset: o.preset, ...Q, targets: [] });
    groups.get(k).targets.push(o); }
  return [...groups.values()];
}

/**
 * أمر FFmpeg لمجموعة: فيديو خام BGRA من stdin (من المسرح) + صوت PCM s16le 48k ستيريو (من المكسر) عبر TCP محلي
 * (o.audioIn = tcp://127.0.0.1:PORT?listen=1) — الأنبوب الإضافي pipe:3 لا يعمل بثبات مع FFmpeg على ويندوز.
 * o.inW/o.inH حجم اللوحة، o.inFps معدل الإطارات المرسَلة.
 */
function buildArgs(g, o) {
  const fps = +g.fps || 30, inW = o.inW, inH = o.inH, scaled = g.res && (g.res.w !== inW || g.res.h !== inH), sc = SCALERS.includes(g.scaler) ? g.scaler : "bicubic";
  // NVENC يستقبل BGRA مباشرة ويحوّل الألوان على كرت الشاشة (بدون ضغط على المعالج) — إلا لو اخترت «ألوان دقيقة 709» أو فيه تحجيم
  // الألوان: «تلقائي» = تحويل Rec.709 دقيق على المعالج (≈3ms للإطار 1080×1920) لحد 30 إطار، وفوقها NVENC يحوّل على كرت الشاشة (BT.601 موسوم صح)
  const gpuRgb = colorPath(g, inW, inH) === "gpu601", legacy = g.color === "legacy601"; // legacy601: سلوك ما قبل V32 للمقارنة في الفحص فقط
  const vf = legacy ? [...(scaled ? [`scale=${g.res.w}:${g.res.h}:flags=bicubic`] : []), `format=${ENCODERS[g.enc].pix}`] : gpuRgb ? [] : [`scale=${scaled ? `${g.res.w}:${g.res.h}:flags=${sc}${sc === "lanczos" ? "+accurate_rnd" : ""}:` : ""}out_color_matrix=bt709:out_range=tv`, `format=${ENCODERS[g.enc].pix}`];
  const vg = { ...g, cores: o.cores };
  const a = ["-hide_banner", "-loglevel", "warning", "-stats_period", "1", "-progress", "pipe:1", "-nostats", "-filter_threads", "4",
    // V37: الصيغة معروفة مسبقاً ⇒ بدون «فحص» للمدخلات (كان يعلّق بداية البث وينتظر ثواني من الصوت قبل ما يقرأ الصورة)
    ...(legacy ? [] : ["-probesize", "32", "-analyzeduration", "0"]), "-f", "rawvideo", "-pix_fmt", o.pixIn || "bgra", "-s", `${inW}x${inH}`, "-framerate", String(o.inFps || fps), ...(legacy ? [] : ["-color_range", "pc"]), "-i", "pipe:0",
    ...(legacy ? [] : ["-probesize", "32", "-analyzeduration", "0"]), "-f", "s16le", "-ar", "48000", "-ac", "2", "-i", o.audioIn || "pipe:3",
    "-map", "0:v", "-map", "1:a", ...(vf.length ? ["-vf", vf.join(",")] : []), "-fps_mode", "cfr", "-r", String(fps),
    ...videoArgs(g.enc, vg), ...(legacy ? [] : colorArgs(g.enc, gpuRgb)), "-c:a", "aac", "-profile:a", "aac_low", "-b:a", (o.abitrate || g.abitrate || 160) + "k", "-ar", "48000", "-ac", "2"]; // الصوت يوصل 48k ستيريو جاهز ومضبوط التوقيت: بدون aresample async (كان يمط/يضغط الصوت)
  const outs = g.targets.map((t) => t.file ? `[f=${t.fileFmt || "matroska"}${t.fileFmt === "mp4" ? ":movflags=+frag_keyframe+empty_moov+default_base_moof" : ""}]${t.file.replace(/[\[\]|]/g, "_")}` : `[f=flv:onfail=ignore]${rtmpTarget(t.url, t.key)}`);
  // MP4 مجزّأ: لو انطفى الجهاز أو البرنامج فجأة يبقى الملف يشتغل (MP4 العادي يخرب كامل)
  if (outs.length === 1 && g.targets[0].file) a.push(...(g.targets[0].fileFmt === "mp4" ? ["-movflags", "+frag_keyframe+empty_moov+default_base_moof"] : []), "-f", g.targets[0].fileFmt || "matroska", g.targets[0].file);
  // V37: البث يمر عبر المرحّل (relay.js) — المرمّز يكتب FLV محلياً ولا يتوقف أبداً بسبب الشبكة
  else if (o.flvOut && g.targets.every((t) => !t.file)) a.push("-f", "flv", "-flvflags", "no_duration_filesize+no_metadata", o.flvOut);
  else if (outs.length === 1) a.push("-f", "flv", "-flvflags", "no_duration_filesize", rtmpTarget(g.targets[0].url, g.targets[0].key));
  else a.push("-f", "tee", "-use_fifo", "1", outs.join("|"));
  return a;
}

/** تحليل -progress: الإطارات/المعدل/المفقود/السرعة/البت ريت */
function parseProgress(chunk, st) {
  st = st || {}; for (const line of String(chunk).split(/\r?\n/)) { const i = line.indexOf("="); if (i < 1) continue; const k = line.slice(0, i), v = line.slice(i + 1).trim();
    if (k === "frame") st.frame = +v; else if (k === "fps") st.fps = +v; else if (k === "drop_frames") st.drop = +v; else if (k === "dup_frames") st.dup = +v;
    else if (k === "speed") st.speed = parseFloat(v) || 0; else if (k === "bitrate") st.kbps = parseFloat(v) || 0; else if (k === "total_size") st.bytes = +v || 0; else if (k === "progress") st.state = v; }
  return st;
}

/** فحص المرمّزات المتاحة فعلياً (أمر تجريبي قصير لكل مرمّز) */
function probeArgs(enc, codec, hq) { if (!codec) return ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=black:s=256x144:r=30:d=0.3", "-c:v", ENCODERS[enc].ff, "-f", "null", "-"];
  // فحص فعلي للصيغة + إعدادات الجودة العالية بنفس الخيارات اللي بنستخدمها (بعض الكروت القديمة ما تدعم AQ/HEVC/AV1)
  return ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=s=1280x720:r=30:d=0.5", "-pix_fmt", enc === "nvenc" && !codec.startsWith("x") ? "bgra" : "nv12", ...videoArgs(enc, { bitrate: 3000, fps: 30, codec, hq }), "-f", "null", "-"]; }

/** منفذ محلي فاضي لاستقبال صوت المكسر */
function freePort() { const net = require("net"); return new Promise((res, rej) => { const s = net.createServer(); s.unref(); s.on("error", rej); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => res(p)); }); }); }
/** اتصال بمدخل الصوت في FFmpeg (ينتظر حتى يجهز المستمع) — يرجع socket للكتابة */
function connectAudio(port, tries) { const net = require("net"); tries = tries == null ? 400 : tries;
  return new Promise((res, rej) => { const go = (n) => { const s = net.connect(port, "127.0.0.1"); s.once("connect", () => { s.setNoDelay(true); res(s); }); s.once("error", () => { s.destroy(); if (n <= 0) rej(new Error("audio connect")); else setTimeout(() => go(n - 1), 50); }); }; go(tries); }); }
module.exports = { freePort, connectAudio, ENCODERS, ORDER, CODEC_FF, SCALERS, codecOf, colorPath, x264Auto, colorArgs, pickEncoder, videoArgs, groupOutputs, buildArgs, parseProgress, probeArgs, rtmpTarget, redact, resOf };
