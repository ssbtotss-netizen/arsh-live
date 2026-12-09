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

function videoArgs(enc, o) {
  const kbps = Math.max(300, Math.round(+o.bitrate || 6000)), fps = +o.fps || 30, g = fps * 2;
  const common = ["-b:v", kbps + "k", "-maxrate", kbps + "k", "-bufsize", kbps * 2 + "k", "-g", String(g), "-keyint_min", String(g)];
  if (enc === "nvenc") return ["-c:v", "h264_nvenc", "-preset", o.preset || "p5", "-tune", "ll", "-rc", "cbr", "-profile:v", "high", "-bf", "2", ...common];
  if (enc === "amf") return ["-c:v", "h264_amf", "-usage", "lowlatency", "-quality", o.preset === "quality" ? "quality" : "balanced", "-rc", "cbr", "-profile:v", "high", ...common];
  if (enc === "qsv") return ["-c:v", "h264_qsv", "-preset", o.preset || "medium", "-look_ahead", "0", "-profile:v", "high", ...common];
  return ["-c:v", "libx264", "-preset", o.preset || "veryfast", "-profile:v", "high", "-x264-params", `nal-hrd=cbr:force-cfr=1:keyint=${g}:min-keyint=${g}:scenecut=0`, ...common];
}

const resOf = (r) => { const m = /^(\d{3,4})x(\d{3,4})$/.exec(String(r || "")); return m ? { w: +m[1], h: +m[2] } : null; };
/** يقبل رابط + مفتاح ويرجع عنوان البث النهائي (بدون كشف المفتاح في السجل) */
function rtmpTarget(url, key) { url = String(url || "").trim(); key = String(key || "").trim(); if (!url) return ""; if (!key) return url; return url.replace(/\/+$/, "") + "/" + key.replace(/^\/+/, ""); }
const redact = (s) => String(s).replace(/(rtmps?:\/\/[^\s]*?\/)([^\s\/]{6,})(?=\s|$|\|)/g, "$1••••••");

/** مجموعات الترميز: المخرجات بنفس الإعدادات تتشارك ترميزاً واحداً (tee)، المختلفة تأخذ عملية مستقلة.
 *  كل مجموعة = عملية FFmpeg واحدة؛ فشل منصة لا يوقف البقية (onfail=ignore). */
function groupOutputs(outputs, available) {
  const groups = new Map();
  for (const o of outputs) { const enc = pickEncoder(o.enc, available), r = resOf(o.res);
    const k = [enc, o.bitrate, o.fps, r ? r.w + "x" + r.h : "", o.preset || ""].join("|");
    if (!groups.has(k)) groups.set(k, { enc, bitrate: o.bitrate, fps: o.fps, res: r, preset: o.preset, targets: [] });
    groups.get(k).targets.push(o); }
  return [...groups.values()];
}

/**
 * أمر FFmpeg لمجموعة: فيديو خام BGRA من stdin (من المسرح) + صوت PCM s16le 48k ستيريو (من المكسر) عبر TCP محلي
 * (o.audioIn = tcp://127.0.0.1:PORT?listen=1) — الأنبوب الإضافي pipe:3 لا يعمل بثبات مع FFmpeg على ويندوز.
 * o.inW/o.inH حجم اللوحة، o.inFps معدل الإطارات المرسَلة.
 */
function buildArgs(g, o) {
  const fps = +g.fps || 30, inW = o.inW, inH = o.inH;
  const vf = []; if (g.res && (g.res.w !== inW || g.res.h !== inH)) vf.push(`scale=${g.res.w}:${g.res.h}:flags=bicubic`);
  // NVENC يستقبل BGRA مباشرة ويحوّل الألوان على كرت الشاشة: بدون تحويل على المعالج (كان يأخذ وقت كبير على 1080×1920 بـ60 إطار)
  const gpuRgb = g.enc === "nvenc" && !vf.length; if (!gpuRgb) vf.push(`format=${ENCODERS[g.enc].pix}`);
  const a = ["-hide_banner", "-loglevel", "warning", "-stats_period", "1", "-progress", "pipe:1", "-nostats", "-filter_threads", "4",
    "-f", "rawvideo", "-pix_fmt", o.pixIn || "bgra", "-s", `${inW}x${inH}`, "-framerate", String(o.inFps || fps), "-i", "pipe:0",
    "-f", "s16le", "-ar", "48000", "-ac", "2", "-i", o.audioIn || "pipe:3",
    "-map", "0:v", "-map", "1:a", ...(vf.length ? ["-vf", vf.join(",")] : []), "-fps_mode", "cfr", "-r", String(fps),
    ...videoArgs(g.enc, g), "-c:a", "aac", "-profile:a", "aac_low", "-b:a", (o.abitrate || 160) + "k", "-ar", "48000", "-ac", "2"]; // الصوت يوصل 48k ستيريو جاهز ومضبوط التوقيت: بدون aresample async (كان يمط/يضغط الصوت)
  const outs = g.targets.map((t) => t.file ? `[f=${t.fileFmt || "matroska"}]${t.file.replace(/[\[\]|]/g, "_")}` : `[f=flv:onfail=ignore]${rtmpTarget(t.url, t.key)}`);
  if (outs.length === 1 && g.targets[0].file) a.push("-f", g.targets[0].fileFmt || "matroska", g.targets[0].file);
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
function probeArgs(enc) { return ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=black:s=256x144:r=30:d=0.3", "-c:v", ENCODERS[enc].ff, "-f", "null", "-"]; }

/** منفذ محلي فاضي لاستقبال صوت المكسر */
function freePort() { const net = require("net"); return new Promise((res, rej) => { const s = net.createServer(); s.unref(); s.on("error", rej); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => res(p)); }); }); }
/** اتصال بمدخل الصوت في FFmpeg (ينتظر حتى يجهز المستمع) — يرجع socket للكتابة */
function connectAudio(port, tries) { const net = require("net"); tries = tries == null ? 400 : tries;
  return new Promise((res, rej) => { const go = (n) => { const s = net.connect(port, "127.0.0.1"); s.once("connect", () => { s.setNoDelay(true); res(s); }); s.once("error", () => { s.destroy(); if (n <= 0) rej(new Error("audio connect")); else setTimeout(() => go(n - 1), 50); }); }; go(tries); }); }
module.exports = { freePort, connectAudio, ENCODERS, ORDER, pickEncoder, videoArgs, groupOutputs, buildArgs, parseProgress, probeArgs, rtmpTarget, redact, resOf };
